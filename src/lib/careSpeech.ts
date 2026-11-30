import type { SpeechVoice } from './callProtocol';
import { Pcm16Resampler } from './pcmResampler';
import {
  normalizeCloudSttLanguageCode,
  normalizeCloudTtsLanguageCode,
  normalizeToSupportedLocale,
  type CloudSttLanguageCode,
  type CloudTtsLanguageCode,
} from './userLanguage';

/**
 * EchoBridge Care 全6言語対応の音声合成（TTS）・音声認識（STT）クライアントヘルパー。
 *
 * - TTS: 全6言語で `/api/tts`（Google Cloud Text-to-Speech API）を優先呼び出しして Audio 再生し、
 *   未設定・通信エラー・タイムアウト時はブラウザの `window.speechSynthesis` に自動フォールバックする。
 *   FIFO 順次再生キューにより、再生中に別の自動読み上げが到着しても割り込まず完了後に順番再生する。
 *   手動の「再生」や「TTS音声OFF」時のみ `interrupt: true` / `stopCareSpeech()` で即時停止・クリアする。
 * - STT: 対応ブラウザでは `MediaRecorder` で録音し `/api/stt`（Google Cloud Speech-to-Text API）で文字起こしする
 *   （Safari 等 audio/mp4 環境は Web Audio + Pcm16Resampler で 16kHz モノラル WAV へ変換して送信）。
 *   MediaRecorder 非対応環境では Web Speech API（`SpeechRecognition`）にフォールバックする。
 */

export type CareSpeechLang =
  | 'ja-JP'
  | 'en-US'
  | 'cmn-Hans-CN'
  | 'yue-Hant-HK'
  | 'zh-TW'
  | 'cmn-TW'
  | 'cmn-Hant-TW'
  | 'zh-Hant-TW'
  | 'ko-KR'
  | 'fr-FR'
  | 'zh-CN'
  | 'zh-HK'
  | 'cmn-CN'
  | 'yue-HK';

export type CareSpeechSpeaker = 'patient' | 'provider';

export interface SpeakCareOptions {
  voice?: SpeechVoice;
  lang?: CareSpeechLang;
  /** true のとき現在再生中の音声と待機キューを即時停止・破棄して優先再生する（手動「再生」ボタン用）。 */
  interrupt?: boolean;
  /** 話者種別（患者側再生時のみ UI 進捗バーを表示する制御等に利用）。 */
  speaker?: CareSpeechSpeaker;
  onStart?: () => void;
  onProgress?: (ratio: number) => void;
  onEnd?: () => void;
}

export interface ClientSttTranscriptionResult {
  ok: boolean;
  available: boolean;
  transcript: string;
  reason?: string;
}

type SpeechEngineOutcome = 'cloud' | 'device' | 'none';

interface QueuedSpeechItem {
  text: string;
  options: SpeakCareOptions;
  generation: number;
  resolveStart: (outcome: SpeechEngineOutcome) => void;
}

export interface CareSpeechProgressSnapshot {
  speaking: boolean;
  progress: number;
  ratio: number;
  speaker: CareSpeechSpeaker;
  text: string;
}

const SERVER_SPEECH_PROGRESS_SNAPSHOT: CareSpeechProgressSnapshot = {
  speaking: false,
  progress: 0,
  ratio: 0,
  speaker: 'patient',
  text: '',
};

const SILENT_WAV_DATA_URI =
  'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';

const CLOUD_TTS_FETCH_TIMEOUT_MS = 5_000;
const CLOUD_TTS_COOLDOWN_MS = 60_000;
const CLOUD_STT_FETCH_TIMEOUT_MS = 15_000;
const WAV_TARGET_SAMPLE_RATE = 16_000;
export const AUDIO_DURATION_FAILSAFE_BUFFER_MS = 1_500;

let sharedAudio: HTMLAudioElement | null = null;
let audioElementUnlocked = false;
let sharedAudioContext: AudioContext | null = null;
let audioContextUnlocked = false;
let activeRingtoneStop: (() => void) | null = null;
let careTtsMuted = false;

let activeAudio: HTMLAudioElement | null = null;
let activeObjectUrl: string | null = null;
let activeFetchController: AbortController | null = null;
let activeFinishCurrent: (() => void) | null = null;
let cloudTtsUnavailableUntil = 0;
let speechGeneration = 0;
let isProcessingQueue = false;
let activeQueueItem: QueuedSpeechItem | null = null;
const speechQueue: QueuedSpeechItem[] = [];

let speechProgressSnapshot: CareSpeechProgressSnapshot = SERVER_SPEECH_PROGRESS_SNAPSHOT;
const speechProgressListeners = new Set<() => void>();

function updateSpeechProgress(
  speaking: boolean,
  progress: number,
  text: string,
  speaker: CareSpeechSpeaker = 'patient',
  ratio = 0,
): void {
  if (!speaking) {
    if (!speechProgressSnapshot.speaking && speechProgressSnapshot.progress === 0) return;
    speechProgressSnapshot = SERVER_SPEECH_PROGRESS_SNAPSHOT;
    speechProgressListeners.forEach((listener) => listener());
    return;
  }
  const clamped = Math.max(0, Math.min(100, Math.round(progress)));
  const clampedRatio = Math.round(Math.max(0, Math.min(1, ratio)) * 1000) / 1000;
  if (
    speechProgressSnapshot.speaking &&
    speechProgressSnapshot.progress === clamped &&
    speechProgressSnapshot.ratio === clampedRatio &&
    speechProgressSnapshot.speaker === speaker &&
    speechProgressSnapshot.text === text
  ) {
    return;
  }
  speechProgressSnapshot = {
    speaking: true,
    progress: clamped,
    ratio: clampedRatio,
    speaker,
    text,
  };
  speechProgressListeners.forEach((listener) => listener());
}

export function subscribeCareSpeechProgress(listener: () => void): () => void {
  speechProgressListeners.add(listener);
  return () => {
    speechProgressListeners.delete(listener);
  };
}

export function getCareSpeechProgressSnapshot(): CareSpeechProgressSnapshot {
  return speechProgressSnapshot;
}

export function getServerCareSpeechProgressSnapshot(): CareSpeechProgressSnapshot {
  return SERVER_SPEECH_PROGRESS_SNAPSHOT;
}

/**
 * 読み上げ文字数に応じた初期起動・フォールバック用タイムアウト時間（2.5秒〜8秒）を算出する。
 */
export function computeSpeechFailsafeMs(text: string): number {
  const len = text.trim().length;
  return Math.min(8_000, Math.max(2_500, Math.round(2_000 + len * 140)));
}

/**
 * 実音声長（audio.duration 秒）取得後にフェイルセーフ上限を動的延長する（実長 + 1500ms）。
 */
export function computeAudioDurationFailsafeMs(durationSeconds: number): number {
  if (!Number.isFinite(durationSeconds) || durationSeconds <= 0) {
    return 2_500;
  }
  return Math.ceil(durationSeconds * 1_000) + AUDIO_DURATION_FAILSAFE_BUFFER_MS;
}

type CareAudioWindow = Window & {
  webkitAudioContext?: typeof AudioContext;
};

function getOrCreateSharedAudio(): HTMLAudioElement | null {
  if (typeof Audio === 'undefined') return null;
  if (!sharedAudio) {
    sharedAudio = new Audio();
    sharedAudio.preload = 'auto';
    if ('playsInline' in sharedAudio) {
      (sharedAudio as HTMLAudioElement & { playsInline?: boolean }).playsInline = true;
    }
    sharedAudio.setAttribute?.('playsinline', 'true');
  }
  return sharedAudio;
}

export function getUnlockedAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const win = window as CareAudioWindow;
  const AudioCtx = window.AudioContext ?? win.webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedAudioContext || sharedAudioContext.state === 'closed') {
    sharedAudioContext = new AudioCtx();
    audioContextUnlocked = false;
  }
  return sharedAudioContext;
}

/**
 * iOS Safari / Chrome / アプリ内ブラウザの Autoplay 制限を回避するため、
 * ユーザーのタップ等同期イベント内で呼び出して単一の HTMLAudioElement と AudioContext をアンロック・保持する。
 */
export function unlockCareAudio(): void {
  if (typeof window === 'undefined') return;
  const audio = getOrCreateSharedAudio();
  if (audio && !audioElementUnlocked) {
    audioElementUnlocked = true;
    if (!activeFinishCurrent && !activeAudio) {
      try {
        const targetAudio = audio;
        targetAudio.muted = true;
        targetAudio.src = SILENT_WAV_DATA_URI;
        Promise.resolve(targetAudio.play())
          .then(() => {
            if (sharedAudio === targetAudio && !activeAudio) {
              targetAudio.muted = false;
            }
          })
          .catch(() => {
            if (sharedAudio === targetAudio) {
              targetAudio.muted = false;
            }
          });
      } catch {
        audio.muted = false;
      }
    }
  }

  const ctx = getUnlockedAudioContext();
  if (ctx) {
    if (ctx.state === 'suspended' && typeof ctx.resume === 'function') {
      void ctx.resume().catch(() => {});
    }
    if (!audioContextUnlocked) {
      audioContextUnlocked = true;
      try {
        if (typeof ctx.createBuffer === 'function' && typeof ctx.createBufferSource === 'function') {
          const buffer = ctx.createBuffer(1, 1, 22050);
          const source = ctx.createBufferSource();
          source.buffer = buffer;
          if (typeof source.connect === 'function' && ctx.destination) {
            source.connect(ctx.destination);
          }
          source.start?.(0);
        }
      } catch {
        // ignore silent unlock errors
      }
    }
  }
}

export function setCareTtsMuted(muted: boolean): void {
  careTtsMuted = muted;
  if (muted) {
    stopOutgoingRingtone();
  }
}

export function isCareTtsMuted(): boolean {
  return careTtsMuted;
}

export function isOutgoingRingtoneActive(): boolean {
  return activeRingtoneStop !== null;
}

export function stopOutgoingRingtone(): void {
  if (activeRingtoneStop) {
    const fn = activeRingtoneStop;
    activeRingtoneStop = null;
    fn();
  }
}

/**
 * ユーザー操作の同期コンテキスト内で AudioContext を生成・resume() し、
 * 電話の呼び出し音（プルルル…）を即時再生開始する（音声OFF時は鳴らさない）。
 */
export function startOutgoingRingtone(): () => void {
  stopOutgoingRingtone();
  if (careTtsMuted) {
    return () => {};
  }

  const ctx = getUnlockedAudioContext();
  if (!ctx || typeof ctx.createOscillator !== 'function' || typeof ctx.createGain !== 'function') {
    return () => {};
  }

  // iOS Safari / Chrome で確実に音が鳴るよう、クリック同一イベント内で即座に resume() と無音プライミングを行う
  if (ctx.state === 'suspended' && typeof ctx.resume === 'function') {
    void ctx.resume().catch(() => {});
  }
  if (!audioContextUnlocked) {
    audioContextUnlocked = true;
    try {
      if (typeof ctx.createBuffer === 'function' && typeof ctx.createBufferSource === 'function') {
        const buffer = ctx.createBuffer(1, 1, 22050);
        const source = ctx.createBufferSource();
        source.buffer = buffer;
        if (typeof source.connect === 'function' && ctx.destination) {
          source.connect(ctx.destination);
        }
        source.start?.(0);
      }
    } catch {
      // ignore unlock errors
    }
  }

  let stopped = false;
  let cleanupTimer: ReturnType<typeof setTimeout> | null = null;
  const now = typeof ctx.currentTime === 'number' ? ctx.currentTime : 0;
  const masterGain = ctx.createGain();
  masterGain.gain?.setValueAtTime?.(0, now);
  masterGain.gain?.setValueAtTime?.(0.1, now + 0.02);
  masterGain.gain?.setValueAtTime?.(0, now + 0.95);
  masterGain.gain?.setValueAtTime?.(0.1, now + 1.45);
  masterGain.gain?.setValueAtTime?.(0, now + 2.38);

  if (ctx.destination) {
    masterGain.connect?.(ctx.destination);
  }

  const oscA = ctx.createOscillator();
  oscA.type = 'sine';
  oscA.frequency?.setValueAtTime?.(400, now);
  oscA.connect?.(masterGain);

  const oscB = ctx.createOscillator();
  oscB.type = 'sine';
  oscB.frequency?.setValueAtTime?.(420, now);
  oscB.connect?.(masterGain);

  try {
    oscA.start?.(now);
    oscB.start?.(now);
    oscA.stop?.(now + 2.48);
    oscB.stop?.(now + 2.48);
  } catch {
    // ignore
  }

  const stop = () => {
    if (stopped) return;
    stopped = true;
    if (cleanupTimer) {
      clearTimeout(cleanupTimer);
      cleanupTimer = null;
    }
    if (activeRingtoneStop === stop) {
      activeRingtoneStop = null;
    }
    try {
      const t = typeof ctx.currentTime === 'number' ? ctx.currentTime : now;
      masterGain.gain?.cancelScheduledValues?.(t);
      masterGain.gain?.setValueAtTime?.(0, t);
    } catch {
      // ignore
    }
    try {
      oscA.stop?.();
      oscB.stop?.();
      oscA.disconnect?.();
      oscB.disconnect?.();
      masterGain.disconnect?.();
    } catch {
      // ignore
    }
  };

  cleanupTimer = setTimeout(() => {
    stop();
  }, 2_600);

  activeRingtoneStop = stop;
  return stop;
}

export function hasPendingCareSpeech(): boolean {
  return Boolean(activeFinishCurrent || activeAudio || activeQueueItem || speechQueue.length > 0);
}

export function resetCareSpeechCache(): void {
  cloudTtsUnavailableUntil = 0;
  careTtsMuted = false;
  stopOutgoingRingtone();
  stopCareSpeech();
  sharedAudio = null;
  audioElementUnlocked = false;
  audioContextUnlocked = false;
  if (sharedAudioContext && typeof sharedAudioContext.close === 'function' && sharedAudioContext.state !== 'closed') {
    void sharedAudioContext.close().catch(() => {});
  }
  sharedAudioContext = null;
}

export function stopCareSpeech(): void {
  speechGeneration += 1;
  activeQueueItem = null;

  while (speechQueue.length > 0) {
    const queued = speechQueue.shift()!;
    try {
      queued.options.onProgress?.(1);
    } catch {
      // ignore
    }
    try {
      queued.options.onEnd?.();
    } catch {
      // ignore
    }
    queued.resolveStart('none');
  }

  if (activeFetchController) {
    try {
      activeFetchController.abort();
    } catch {
      // ignore
    }
    activeFetchController = null;
  }

  if (activeAudio) {
    activeAudio.onloadedmetadata = null;
    activeAudio.ondurationchange = null;
    activeAudio.onplaying = null;
    activeAudio.ontimeupdate = null;
    activeAudio.onended = null;
    activeAudio.onerror = null;
    try {
      activeAudio.pause();
    } catch {
      // ignore
    }
    activeAudio = null;
  }

  if (activeObjectUrl && typeof URL !== 'undefined' && typeof URL.revokeObjectURL === 'function') {
    URL.revokeObjectURL(activeObjectUrl);
    activeObjectUrl = null;
  } else {
    activeObjectUrl = null;
  }

  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore
    }
  }

  if (activeFinishCurrent) {
    const finish = activeFinishCurrent;
    activeFinishCurrent = null;
    finish();
  }

  updateSpeechProgress(false, 0, '');
}

export function resolveCloudTtsLanguageCode(lang: CareSpeechLang): CloudTtsLanguageCode {
  return normalizeCloudTtsLanguageCode(lang);
}

export function resolveCloudSttLanguageCode(lang: CareSpeechLang): CloudSttLanguageCode {
  return normalizeCloudSttLanguageCode(lang);
}

export function resolveBrowserTtsTag(lang: CareSpeechLang): string {
  if (/^(?:zh|cmn)(?:[-_](?:hant|tw))?[-_]tw$/i.test(lang.trim())) {
    return 'zh-TW';
  }
  const canonical = normalizeToSupportedLocale(lang);
  if (canonical === 'cmn-Hans-CN') return 'zh-CN';
  if (canonical === 'yue-Hant-HK') return 'zh-HK';
  return canonical;
}

function speakWithBrowserAsync(
  text: string,
  lang: CareSpeechLang,
  options: SpeakCareOptions,
  generation: number,
  onStarted: (outcome: SpeechEngineOutcome) => void,
): Promise<void> {
  const speaker: CareSpeechSpeaker = options.speaker ?? 'patient';
  if (
    generation !== speechGeneration ||
    typeof window === 'undefined' ||
    !('speechSynthesis' in window) ||
    typeof SpeechSynthesisUtterance === 'undefined'
  ) {
    if (speechQueue.length === 0) {
      updateSpeechProgress(false, 0, '');
    }
    onStarted('none');
    options.onProgress?.(1);
    options.onEnd?.();
    return Promise.resolve();
  }

  return new Promise<void>((resolveDone) => {
    let completed = false;
    const failsafeMs = computeSpeechFailsafeMs(text);
    let playbackStarted = false;
    let playbackStartedAt = 0;
    let maxRatio = 0;
    let maxPct = 0;
    let failsafeTimer: ReturnType<typeof setTimeout> | null = null;
    let progressTimer: ReturnType<typeof setInterval> | null = null;

    const finish = () => {
      if (completed) return;
      completed = true;
      if (failsafeTimer) {
        clearTimeout(failsafeTimer);
        failsafeTimer = null;
      }
      if (progressTimer) {
        clearInterval(progressTimer);
        progressTimer = null;
      }
      if (activeFinishCurrent === finish) {
        activeFinishCurrent = null;
      }
      if (generation === speechGeneration) {
        maxRatio = 1;
        maxPct = 100;
        updateSpeechProgress(true, 100, text, speaker, 1);
      }
      if (speechQueue.length === 0) {
        updateSpeechProgress(false, 0, '');
      }
      options.onProgress?.(1);
      options.onEnd?.();
      resolveDone();
    };
    activeFinishCurrent = finish;

    try {
      const utterance = new SpeechSynthesisUtterance(text);
      const resolvedTag = resolveBrowserTtsTag(lang);
      utterance.lang = resolvedTag;
      utterance.rate = 1.0;
      const normalizedTarget = resolvedTag.toLowerCase();
      const voices =
        typeof window.speechSynthesis.getVoices === 'function'
          ? window.speechSynthesis.getVoices()
          : [];
      // 普通話（zh-cn / zh-tw / cmn）と広東語（zh-hk / yue）を混同しないよう完全一致を優先し、次に前方一致を探す
      const exactMatched = voices.find(
        (candidate) => candidate.lang.replace('_', '-').toLowerCase() === normalizedTarget,
      );
      const fallbackPrefix =
        normalizedTarget === 'zh-hk'
          ? 'yue'
          : normalizedTarget === 'zh-tw'
          ? 'zh-cn'
          : normalizedTarget === 'zh-cn'
          ? 'cmn'
          : normalizedTarget.slice(0, 2);
      const matched =
        exactMatched ??
        (normalizedTarget === 'zh-tw'
          ? voices.find((candidate) => {
              const lc = candidate.lang.replace('_', '-').toLowerCase();
              return lc === 'cmn-tw' || lc === 'zh-hant-tw' || lc.startsWith('cmn') || lc === 'zh-cn';
            })
          : voices.find((candidate) =>
              candidate.lang.replace('_', '-').toLowerCase().startsWith(fallbackPrefix),
            ));
      if (matched) utterance.voice = matched;
      utterance.onstart = () => {
        if (completed || generation !== speechGeneration) return;
        if (!playbackStarted) {
          playbackStarted = true;
          playbackStartedAt = Date.now();
          const estimatedDurationMs = Math.max(1_200, failsafeMs - 400);
          progressTimer = setInterval(() => {
            if (completed || generation !== speechGeneration) return;
            const rawRatio = Math.min(
              0.95,
              Math.max(0, (Date.now() - playbackStartedAt) / estimatedDurationMs),
            );
            const nextRatio = Math.max(maxRatio, rawRatio);
            maxRatio = nextRatio;
            const nextPct = Math.max(maxPct, Math.min(95, Math.round(nextRatio * 100)));
            maxPct = nextPct;
            updateSpeechProgress(true, nextPct, text, speaker, nextRatio);
            options.onProgress?.(nextRatio);
          }, 50);
        }
        options.onStart?.();
      };
      utterance.onend = () => finish();
      utterance.onerror = () => finish();

      if (generation !== speechGeneration) {
        onStarted('none');
        finish();
        return;
      }

      updateSpeechProgress(true, 0, text, speaker, 0);
      options.onProgress?.(0);
      failsafeTimer = setTimeout(() => {
        try {
          window.speechSynthesis.cancel();
        } catch {
          // ignore
        }
        finish();
      }, failsafeMs);

      window.speechSynthesis.speak(utterance);
      onStarted('device');
    } catch {
      onStarted('none');
      finish();
    }
  });
}

function base64ToBlob(base64: string, mimeType: string): Blob {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return new Blob([bytes], { type: mimeType });
}

function cleanupAudioObject(audio: HTMLAudioElement | null, url: string | null): void {
  if (
    url &&
    activeObjectUrl === url &&
    typeof URL !== 'undefined' &&
    typeof URL.revokeObjectURL === 'function'
  ) {
    URL.revokeObjectURL(url);
    activeObjectUrl = null;
  }
  if (audio && activeAudio === audio) {
    activeAudio = null;
  }
}

async function playSingleItem(item: QueuedSpeechItem): Promise<void> {
  const { text, options, generation } = item;
  const speaker: CareSpeechSpeaker = options.speaker ?? 'patient';
  let startResolved = false;
  const resolveStartOnce = (outcome: SpeechEngineOutcome) => {
    if (startResolved) return;
    startResolved = true;
    item.resolveStart(outcome);
  };
  const notifySpeechEnd = () => {
    if (activeQueueItem === item) {
      activeQueueItem = null;
    }
    options.onEnd?.();
  };

  if (generation !== speechGeneration) {
    resolveStartOnce('none');
    notifySpeechEnd();
    return;
  }

  const lang = options.lang ?? 'ja-JP';
  const canTryCloud =
    Date.now() >= cloudTtsUnavailableUntil &&
    typeof Audio !== 'undefined' &&
    typeof fetch === 'function';
  const canTryBrowser =
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof SpeechSynthesisUtterance !== 'undefined';

  if (canTryCloud || canTryBrowser) {
    updateSpeechProgress(true, 0, text, speaker, 0);
    options.onProgress?.(0);
  }

  if (canTryCloud) {
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    activeFetchController = controller;
    const timer = controller
      ? setTimeout(() => controller.abort(), CLOUD_TTS_FETCH_TIMEOUT_MS)
      : null;

    let createdAudio: HTMLAudioElement | null = null;
    let createdUrl: string | null = null;

    try {
      const response = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text,
          languageCode: resolveCloudTtsLanguageCode(lang),
          voice: options.voice ?? 'female',
        }),
        ...(controller ? { signal: controller.signal } : {}),
      });

      if (generation !== speechGeneration) {
        resolveStartOnce('none');
        notifySpeechEnd();
        return;
      }

      if (response.ok) {
        const data = (await response.json()) as {
          available?: boolean;
          audio?: string;
          audioContent?: string;
          mimeType?: string;
          reason?: string;
        };

        if (generation !== speechGeneration) {
          resolveStartOnce('none');
          notifySpeechEnd();
          return;
        }

        const audioBase64 = data.audio ?? data.audioContent;
        if (data.available === false) {
          if (!data.reason || data.reason === 'not_configured' || data.reason === 'disabled') {
            cloudTtsUnavailableUntil = Date.now() + CLOUD_TTS_COOLDOWN_MS;
          }
        } else if (data.available && audioBase64) {
          const mimeType = data.mimeType || 'audio/mpeg';
          const canCreateUrl =
            typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function';
          const src = canCreateUrl
            ? (() => {
                const blob = base64ToBlob(audioBase64, mimeType);
                const objectUrl = URL.createObjectURL(blob);
                createdUrl = objectUrl;
                return objectUrl;
              })()
            : `data:${mimeType};base64,${audioBase64}`;

          const audio = getOrCreateSharedAudio();
          if (!audio) {
            throw new Error('audio_unavailable');
          }
          audio.onloadedmetadata = null;
          audio.ondurationchange = null;
          audio.onplaying = null;
          audio.ontimeupdate = null;
          audio.onended = null;
          audio.onerror = null;
          audio.muted = false;
          audio.src = src;
          audio.load?.();

          createdAudio = audio;
          activeAudio = audio;
          activeObjectUrl = createdUrl;

          let audioCompleted = false;
          const startupFailsafeMs = computeSpeechFailsafeMs(text);
          let playbackStarted = false;
          let playbackStartedAt = 0;
          let maxRatio = 0;
          let maxPct = 0;
          const markPlaybackStarted = () => {
            if (!playbackStarted) {
              playbackStarted = true;
              playbackStartedAt = Date.now();
            }
          };
          let failsafeTimer: ReturnType<typeof setTimeout> | null = null;
          let progressTimer: ReturnType<typeof setInterval> | null = null;
          let lastAppliedDurationSec = -1;
          let syncedOnPlaying = false;

          let resolveAudioDone!: () => void;
          const audioDonePromise = new Promise<void>((resolve) => {
            resolveAudioDone = resolve;
          });
          const finishAudio = (notifyEnd: boolean) => {
            if (audioCompleted) return;
            audioCompleted = true;
            if (failsafeTimer) {
              clearTimeout(failsafeTimer);
              failsafeTimer = null;
            }
            if (progressTimer) {
              clearInterval(progressTimer);
              progressTimer = null;
            }
            audio.onloadedmetadata = null;
            audio.ondurationchange = null;
            audio.onplaying = null;
            audio.ontimeupdate = null;
            audio.onended = null;
            audio.onerror = null;
            if (activeFinishCurrent === finishCancelled) {
              activeFinishCurrent = null;
            }
            cleanupAudioObject(audio, createdUrl);
            if (notifyEnd) {
              if (generation === speechGeneration) {
                maxRatio = 1;
                maxPct = 100;
                updateSpeechProgress(true, 100, text, speaker, 1);
              }
              if (speechQueue.length === 0) {
                updateSpeechProgress(false, 0, '');
              }
              options.onProgress?.(1);
              notifySpeechEnd();
            }
            resolveAudioDone();
          };
          const finishCancelled = () => {
            resolveStartOnce('none');
            finishAudio(true);
          };
          activeFinishCurrent = finishCancelled;

          const scheduleFailsafeTimeout = (ms: number) => {
            if (failsafeTimer) {
              clearTimeout(failsafeTimer);
              failsafeTimer = null;
            }
            failsafeTimer = setTimeout(() => {
              try {
                audio.pause();
              } catch {
                // ignore
              }
              finishAudio(true);
            }, ms);
          };

          const syncFailsafeToDuration = (force = false) => {
            if (audioCompleted || generation !== speechGeneration) return;
            const d = audio.duration;
            if (!Number.isFinite(d) || d <= 0) return;
            if (!force && lastAppliedDurationSec > 0 && Math.abs(d - lastAppliedDurationSec) < 0.05) {
              return;
            }
            lastAppliedDurationSec = d;
            const totalBudgetMs = computeAudioDurationFailsafeMs(d);
            const currentPosMs =
              Number.isFinite(audio.currentTime) && audio.currentTime > 0
                ? Math.floor(audio.currentTime * 1_000)
                : 0;
            const remainingMs = Math.max(
              AUDIO_DURATION_FAILSAFE_BUFFER_MS,
              totalBudgetMs - currentPosMs,
            );
            scheduleFailsafeTimeout(remainingMs);
          };

          const emitPlaybackProgress = () => {
            if (audioCompleted || generation !== speechGeneration) return;
            const cur =
              Number.isFinite(audio.currentTime) && audio.currentTime > 0
                ? audio.currentTime
                : 0;
            if (cur > 0) {
              markPlaybackStarted();
            }
            if (!playbackStarted) {
              updateSpeechProgress(true, 0, text, speaker, 0);
              return;
            }
            if (Number.isFinite(audio.duration) && audio.duration > 0) {
              syncFailsafeToDuration(false);
              const rawRatio = Math.max(0, Math.min(1, cur / audio.duration));
              const nextRatio = Math.max(maxRatio, rawRatio);
              maxRatio = nextRatio;
              const nextPct = Math.max(maxPct, Math.min(99, Math.round(nextRatio * 100)));
              maxPct = nextPct;
              updateSpeechProgress(true, nextPct, text, speaker, nextRatio);
              options.onProgress?.(nextRatio);
              return;
            }
            const elapsedMs = Math.max(0, Date.now() - playbackStartedAt);
            const estimatedDurationMs = Math.max(1_200, startupFailsafeMs - 400);
            const rawRatio = Math.min(0.95, elapsedMs / estimatedDurationMs);
            const nextRatio = Math.max(maxRatio, rawRatio);
            maxRatio = nextRatio;
            const nextPct = Math.max(maxPct, Math.min(95, Math.round(nextRatio * 100)));
            maxPct = nextPct;
            updateSpeechProgress(true, nextPct, text, speaker, nextRatio);
            options.onProgress?.(nextRatio);
          };

          let fallbackStarted = false;
          let fallbackPromise: Promise<void> | null = null;
          audio.onloadedmetadata = () => syncFailsafeToDuration(false);
          audio.ondurationchange = () => syncFailsafeToDuration(false);
          audio.onplaying = () => {
            if (generation === speechGeneration) {
              markPlaybackStarted();
              if (!syncedOnPlaying) {
                syncedOnPlaying = true;
                syncFailsafeToDuration(true);
              }
              emitPlaybackProgress();
              options.onStart?.();
            }
          };
          audio.ontimeupdate = () => emitPlaybackProgress();
          audio.onended = () => finishAudio(true);
          audio.onerror = () => {
            if (audioCompleted || generation !== speechGeneration) {
              finishAudio(true);
              return;
            }
            fallbackStarted = true;
            finishAudio(false);
            fallbackPromise = speakWithBrowserAsync(
              text,
              lang,
              { ...options, onEnd: notifySpeechEnd },
              generation,
              resolveStartOnce,
            ).then(() => {
              resolveAudioDone();
            });
          };

          updateSpeechProgress(true, 0, text, speaker, 0);
          progressTimer = setInterval(() => emitPlaybackProgress(), 50);
          scheduleFailsafeTimeout(startupFailsafeMs);
          syncFailsafeToDuration(false);

          try {
            await Promise.resolve(audio.play());
            if (generation !== speechGeneration) {
              resolveStartOnce('none');
              finishAudio(true);
              return;
            }
            syncFailsafeToDuration(false);
            if (!fallbackStarted) {
              resolveStartOnce('cloud');
            }
            await audioDonePromise;
            return;
          } catch {
            if (activeFinishCurrent === finishCancelled) {
              activeFinishCurrent = null;
            }
            if (fallbackStarted && fallbackPromise) {
              await fallbackPromise;
              return;
            }
            finishAudio(false);
          }
        }
      }
    } catch {
      cleanupAudioObject(createdAudio, createdUrl);
      if (generation !== speechGeneration) {
        resolveStartOnce('none');
        notifySpeechEnd();
        return;
      }
      // ネットワーク・再生・タイムアウト失敗時は従来どおり端末の SpeechSynthesis にフォールバックする
    } finally {
      if (timer) clearTimeout(timer);
      if (activeFetchController === controller) {
        activeFetchController = null;
      }
    }
  }

  await speakWithBrowserAsync(
    text,
    lang,
    { ...options, onEnd: notifySpeechEnd },
    generation,
    resolveStartOnce,
  );
}

async function processQueue(): Promise<void> {
  if (isProcessingQueue) return;
  isProcessingQueue = true;
  try {
    while (speechQueue.length > 0) {
      const next = speechQueue.shift()!;
      activeQueueItem = next;
      try {
        await playSingleItem(next);
      } finally {
        if (activeQueueItem === next) {
          activeQueueItem = null;
        }
      }
    }
  } finally {
    activeQueueItem = null;
    isProcessingQueue = false;
    updateSpeechProgress(false, 0, '');
  }
}

export async function speakCareText(
  text: string,
  options: SpeakCareOptions = {},
): Promise<'cloud' | 'device' | 'none'> {
  const trimmed = text.trim();
  if (!trimmed) {
    options.onProgress?.(1);
    options.onEnd?.();
    return 'none';
  }

  if (options.interrupt) {
    stopCareSpeech();
  }

  const generation = speechGeneration;
  return new Promise<SpeechEngineOutcome>((resolveStart) => {
    speechQueue.push({
      text: trimmed,
      options,
      generation,
      resolveStart,
    });
    void processQueue();
  });
}

/**
 * 読み上げの開始ではなく、再生完了（または stopCareSpeech による中断／非対応時の即時終了）まで待機する。
 */
export function speakCareTextUntilEnd(
  text: string,
  options: SpeakCareOptions = {},
): Promise<'cloud' | 'device' | 'none'> {
  if (!text.trim()) {
    options.onProgress?.(1);
    options.onEnd?.();
    return Promise.resolve('none');
  }

  return new Promise<SpeechEngineOutcome>((resolveDone) => {
    let ended = false;
    let startOutcome: SpeechEngineOutcome | null = null;
    const maybeResolve = () => {
      if (ended && startOutcome !== null) {
        resolveDone(startOutcome);
      }
    };
    void speakCareText(text, {
      ...options,
      onEnd: () => {
        ended = true;
        try {
          options.onEnd?.();
        } finally {
          maybeResolve();
        }
      },
    }).then((outcome) => {
      startOutcome = outcome;
      maybeResolve();
    });
  });
}

function writeAsciiString(view: DataView, offset: number, value: string): void {
  for (let i = 0; i < value.length; i += 1) {
    view.setUint8(offset + i, value.charCodeAt(i));
  }
}

/**
 * 任意サンプリングレートの Float32 モノラル波形を 16kHz 16-bit PCM WAV（LINEAR16）へエンコードする。
 */
export function encodeMonoWavFromFloat32(samples: Float32Array, inputSampleRate: number): Blob {
  const safeRate =
    Number.isFinite(inputSampleRate) && inputSampleRate >= 3_000 && inputSampleRate <= 768_000
      ? Math.round(inputSampleRate)
      : WAV_TARGET_SAMPLE_RATE;
  const resampler = new Pcm16Resampler(safeRate, WAV_TARGET_SAMPLE_RATE);
  const pcm16 = resampler.process(samples);
  const dataByteLength = pcm16.byteLength;
  const buffer = new ArrayBuffer(44 + dataByteLength);
  const view = new DataView(buffer);

  writeAsciiString(view, 0, 'RIFF');
  view.setUint32(4, 36 + dataByteLength, true);
  writeAsciiString(view, 8, 'WAVE');
  writeAsciiString(view, 12, 'fmt ');
  view.setUint32(16, 16, true); // PCM format chunk size
  view.setUint16(20, 1, true); // PCM format = 1
  view.setUint16(22, 1, true); // mono
  view.setUint32(24, WAV_TARGET_SAMPLE_RATE, true);
  view.setUint32(28, WAV_TARGET_SAMPLE_RATE * 2, true); // byteRate = sampleRate * 2
  view.setUint16(32, 2, true); // blockAlign = 2
  view.setUint16(34, 16, true); // bitsPerSample = 16
  writeAsciiString(view, 36, 'data');
  view.setUint32(40, dataByteLength, true);

  new Int16Array(buffer, 44, pcm16.length).set(pcm16);
  return new Blob([buffer], { type: 'audio/wav' });
}

type AudioContextWindow = Window & {
  webkitAudioContext?: typeof AudioContext;
};

/**
 * Safari 等の audio/mp4 コンテナを Google Cloud STT が受け付けられる 16kHz WAV へ変換する。
 * WebM/Opus, Ogg/Opus, WAV の場合は再エンコードせずそのまま返す。
 */
export async function convertBlobToSupportedSttAudio(
  blob: Blob,
): Promise<{ blob: Blob; mimeType: string; sampleRateHertz?: number }> {
  const mime = (blob.type || '').toLowerCase();
  if (mime.includes('webm') || mime.includes('ogg') || mime.includes('wav')) {
    return {
      blob,
      mimeType: blob.type || 'audio/webm',
    };
  }

  if (typeof window === 'undefined') {
    return { blob, mimeType: blob.type || 'audio/webm' };
  }

  const win = window as AudioContextWindow;
  const AudioCtx = window.AudioContext ?? win.webkitAudioContext;
  if (!AudioCtx) {
    return { blob, mimeType: blob.type || 'audio/webm' };
  }

  const ctx = new AudioCtx();
  try {
    const arrayBuffer = await blob.arrayBuffer();
    const decoded = await ctx.decodeAudioData(arrayBuffer);
    const channelCount = Math.max(1, decoded.numberOfChannels);
    const mono = new Float32Array(decoded.length);
    for (let ch = 0; ch < channelCount; ch += 1) {
      const channelData = decoded.getChannelData(ch);
      for (let i = 0; i < decoded.length; i += 1) {
        mono[i] += channelData[i] / channelCount;
      }
    }
    const wavBlob = encodeMonoWavFromFloat32(mono, decoded.sampleRate);
    return {
      blob: wavBlob,
      mimeType: 'audio/wav',
      sampleRateHertz: WAV_TARGET_SAMPLE_RATE,
    };
  } catch {
    return { blob, mimeType: blob.type || 'audio/webm' };
  } finally {
    if (typeof ctx.close === 'function') {
      await ctx.close().catch(() => {});
    }
  }
}

export function isCloudMediaRecordingSupported(): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return false;
  return Boolean(navigator.mediaDevices?.getUserMedia) && typeof MediaRecorder !== 'undefined';
}

export async function transcribeAudioBlob(
  blob: Blob,
  lang: CareSpeechLang,
): Promise<ClientSttTranscriptionResult> {
  if (typeof fetch !== 'function') {
    return { ok: false, available: false, transcript: '', reason: 'unsupported' };
  }

  const prepared = await convertBlobToSupportedSttAudio(blob);
  const formData = new FormData();
  const ext = prepared.mimeType.includes('wav')
    ? 'wav'
    : prepared.mimeType.includes('ogg')
    ? 'ogg'
    : 'webm';
  formData.append('audio', prepared.blob, `recording.${ext}`);
  formData.append('languageCode', resolveCloudSttLanguageCode(lang));
  if (prepared.sampleRateHertz) {
    formData.append('sampleRateHertz', String(prepared.sampleRateHertz));
  }

  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = controller
    ? setTimeout(() => controller.abort(), CLOUD_STT_FETCH_TIMEOUT_MS)
    : null;

  try {
    const response = await fetch('/api/stt', {
      method: 'POST',
      body: formData,
      ...(controller ? { signal: controller.signal } : {}),
    });
    if (!response.ok) {
      return {
        ok: false,
        available: response.status !== 503,
        transcript: '',
        reason: `http_${response.status}`,
      };
    }
    const data = (await response.json()) as Partial<ClientSttTranscriptionResult>;
    return {
      ok: Boolean(data.ok),
      available: Boolean(data.available),
      transcript: typeof data.transcript === 'string' ? data.transcript : '',
      reason: data.reason,
    };
  } catch (error) {
    const isAbort = error instanceof Error && error.name === 'AbortError';
    return {
      ok: false,
      available: true,
      transcript: '',
      reason: isAbort ? 'timeout' : 'network_error',
    };
  } finally {
    if (timer) clearTimeout(timer);
  }
}

/**
 * 文字起こし結果を既存の入力欄テキストへ自然に追記する（自動送信せず、ユーザー確認を可能にする）。
 */
export function appendVoiceTranscript(
  existing: string,
  transcript: string,
  maxLength?: number,
): string {
  const addition = transcript.trim();
  if (!addition) return existing;

  let combined: string;
  if (!existing.trim()) {
    combined = addition;
  } else if (/[\s\n。、，．？！,.?!：:（(「『]$/.test(existing) || /^[。、，．？！,.?!）)」』\s]/.test(addition)) {
    combined = `${existing}${addition}`;
  } else {
    combined = `${existing.trimEnd()} ${addition}`;
  }

  if (typeof maxLength === 'number' && maxLength > 0 && combined.length > maxLength) {
    return combined.slice(0, maxLength);
  }
  return combined;
}

interface BrowserSpeechRecognitionAlternative {
  transcript: string;
}

interface BrowserSpeechRecognitionResult {
  readonly isFinal: boolean;
  readonly length: number;
  [index: number]: BrowserSpeechRecognitionAlternative;
}

interface BrowserSpeechRecognitionResultList {
  readonly length: number;
  [index: number]: BrowserSpeechRecognitionResult;
}

interface BrowserSpeechRecognitionEvent {
  readonly results: BrowserSpeechRecognitionResultList;
}

interface BrowserSpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((event: BrowserSpeechRecognitionEvent) => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}

type SpeechRecognitionConstructor = new () => BrowserSpeechRecognitionInstance;

type SpeechWindow = Window & {
  SpeechRecognition?: SpeechRecognitionConstructor;
  webkitSpeechRecognition?: SpeechRecognitionConstructor;
};

export function isBrowserSpeechRecognitionSupported(): boolean {
  if (typeof window === 'undefined') return false;
  const win = window as SpeechWindow;
  return typeof (win.SpeechRecognition ?? win.webkitSpeechRecognition) === 'function';
}

export interface BrowserSpeechSession {
  stop(): void;
  abort(): void;
}

export interface StartBrowserSpeechOptions {
  lang: CareSpeechLang;
  onInterim?: (text: string) => void;
  onFinal: (text: string) => void;
  onError?: (reason: string) => void;
  onEnd?: () => void;
}

export function startBrowserSpeechRecognition(
  options: StartBrowserSpeechOptions,
): BrowserSpeechSession | null {
  if (typeof window === 'undefined') return null;
  const win = window as SpeechWindow;
  const RecognitionCtor = win.SpeechRecognition ?? win.webkitSpeechRecognition;
  if (!RecognitionCtor) return null;

  const recognition = new RecognitionCtor();
  recognition.lang = /^(?:zh|cmn)(?:[-_](?:hant|tw))?[-_]tw$/i.test(options.lang.trim())
    ? 'zh-TW'
    : resolveCloudSttLanguageCode(options.lang);
  recognition.interimResults = true;
  recognition.continuous = true;

  let finalTranscript = '';
  let interimTranscript = '';
  let finished = false;

  recognition.onresult = (event) => {
    let finalBuf = '';
    let interimBuf = '';
    for (let i = 0; i < event.results.length; i += 1) {
      const res = event.results[i];
      const chunk = res[0]?.transcript ?? '';
      if (res.isFinal) {
        finalBuf += chunk;
      } else {
        interimBuf += chunk;
      }
    }
    finalTranscript = finalBuf;
    interimTranscript = interimBuf;
    options.onInterim?.((finalTranscript + interimTranscript).trim());
  };

  recognition.onerror = (event) => {
    options.onError?.(event.error ?? 'speech_error');
  };

  recognition.onend = () => {
    if (finished) return;
    finished = true;
    const combined = (finalTranscript + interimTranscript).trim();
    if (combined) {
      options.onFinal(combined);
    }
    options.onEnd?.();
  };

  try {
    recognition.start();
  } catch {
    options.onError?.('start_failed');
    return null;
  }

  return {
    stop() {
      try {
        recognition.stop();
      } catch {
        // ignore
      }
    },
    abort() {
      finished = true;
      try {
        recognition.abort();
      } catch {
        // ignore
      }
    },
  };
}

"use client";

import React, { useState, useRef, useEffect, useEffectEvent, useCallback } from 'react';
import Link from 'next/link';
import { Mic, Phone, PhoneOff, RotateCcw, Volume2 } from 'lucide-react';
import { CallNotice, MockModeNotice } from '@/components/AiStatusBadge';
import { DemoDataNotice } from '@/components/DemoDataNotice';
import { AppHeader, CallStatus } from '@/components/AppHeader';
import type { CallStatusTone } from '@/components/AppHeader';
import { PlaybackProgress } from '@/components/PlaybackProgress';
import { buttonClass, cx } from '@/components/ui';
import { useCallChannel, useCallSocket } from '@/hooks/useCallChannel';
import {
  CALL_CLOSED_NOTICES,
  CALL_ERROR_NOTICES,
  RECONNECTING_NOTICE,
  SEAT_TAKEN_NOTICE,
} from '@/lib/callNotices';
import { STT_SAMPLE_RATE_HZ, normalizeInviteCode, parseInviteFromHash } from '@/lib/callProtocol';
import type {
  CallPhase,
  CallSnapshot,
  CallTurn,
  ClientMessage,
  PlaybackStatus,
  RecordingFailureReason,
  ServerMessage,
  SpeechEngine,
  SpeechStatus,
} from '@/lib/callProtocol';
import { CALL_PURPOSE_PROFILES, DEFAULT_CALL_PURPOSE } from '@/lib/callPurpose';
import type { CallPurpose } from '@/lib/callPurpose';
import { loadSpokenSeq, saveSpokenSeq } from '@/lib/callSession';
import { createDeviceVoice, createHtmlAudioOutput } from '@/lib/browserSpeech';
import { Pcm16Resampler } from '@/lib/pcmResampler';
import { SpeechPlaybackQueue } from '@/lib/speechPlayback';
import type { SpeechQueueState } from '@/lib/speechPlayback';

/** 押してから、サーバーの受け付けとマイクの準備がそろうまでは録音中と表示しない。 */
type RecordingPhase = 'idle' | 'awaiting_server' | 'opening_mic' | 'recording';

type HospitalCallState = 'idle' | 'ringing' | 'connected' | 'ended';

const PHASE_TO_CALL_STATE: Record<CallPhase, HospitalCallState> = {
  ringing: 'ringing',
  connected: 'connected',
  ending: 'ended',
  ended: 'ended',
};

const PATIENT_DISCONNECTED_NOTICE = '相手の接続が切れています。';

const IDLE_SPEECH: SpeechQueueState = { seq: null, phase: 'idle', blocked: false, deviceVoiceMissing: false };

/** これより短く押したら「押して開始・もう一度押して終了」、長く押したら離したときに終える。 */
const HOLD_THRESHOLD_MS = 400;

/** 押して開始したまま止め忘れたときに、録音を終える上限。 */
const MAX_LATCHED_RECORDING_MS = 60_000;

/** 押す・離す・キーの操作の直後に届くクリックは、同じ操作として扱い、二重に処理しない。 */
const CLICK_AFTER_GESTURE_MS = 700;

/** 録音の操作欄に出す、認識途中の文の長さ。全文は字幕に出す。 */
const LIVE_TAIL_LENGTH = 36;

/** マイクの部品が止まったまま始まったときに、再開を待つ上限。 */
const AUDIO_RESUME_TIMEOUT_MS = 1_000;

/** 録音中と表示してから、マイクの音が1つも届かないまま終えたら、マイクの不具合として知らせるまでの時間。 */
const NO_AUDIO_NOTICE_MS = 1_000;

/** 切断中に送れなかった再生の報告を、つなぎ直すまで持っておく数。古いものから捨てる。 */
const MAX_UNSENT_REPORTS = 40;

interface UnsentReport {
  /** 報告した時の席。別の通話に入り直したら送らない。 */
  seatToken: string;
  seq: number;
  status: PlaybackStatus;
  engine: SpeechEngine;
}

/** 相手の画面の字幕の1行。この画面から見て、EchoBridgeを使う人が「相手」。 */
interface CaptionLine {
  id: string;
  who: 'caller' | 'me' | 'notice';
  text: string;
  seq?: number;
}

function turnToCaption(turn: CallTurn): CaptionLine {
  return {
    id: String(turn.seq),
    who: turn.sender === '患者' ? 'caller' : 'me',
    text: turn.text,
    seq: turn.seq,
  };
}

type AudioContextWindow = typeof window & { webkitAudioContext?: typeof AudioContext };

/** サンプリングレートは指定しない。端末と違うレートを指定すると、iPhoneで音が欠ける報告がある（src/lib/pcmResampler.ts）。 */
function createAudioContext(): AudioContext {
  const AudioCtx = window.AudioContext || (window as AudioContextWindow).webkitAudioContext;
  return new AudioCtx();
}

/** リンクで開いた招待コードを取り出し、アドレスバーと履歴からは消す。 */
function takeInviteFromUrl(): string | null {
  const code = parseInviteFromHash(window.location.hash);
  if (code) window.history.replaceState(null, '', window.location.pathname);
  return code;
}

/** マイクを開けなかった理由。ブラウザのエラーの名前から分ける。 */
type MicFailure = 'mic_denied' | 'mic_missing' | 'mic_busy' | 'mic_insecure' | 'mic_unsupported' | 'mic_failed';

/**
 * 録音の後に出す知らせ。サーバーの失敗の理由に、文字にならなかった場合と、マイクの問題を足す。
 * 画面の中に出す。alert はアプリ内のブラウザで出ないことがあり、出ると通話の画面が隠れる。
 */
type RecordingNotice = RecordingFailureReason | 'no_speech' | 'no_audio' | 'not_ready' | MicFailure;

const RECORDING_FAILURE_LABELS: Record<RecordingNotice, string> = {
  start_failed: '録音を開始できませんでした。音声は送られていません。',
  stream_failed: '音声認識が中断しました。もう一度話してください。',
  no_speech: '声を聞き取れませんでした。相手には何も届いていません。もう一度話してください。',
  not_ready:
    'マイクの準備ができる前に止めたため、録音していません。相手には何も届いていません。もう一度押し、「録音中です」と表示されてから話してください。',
  no_audio: 'マイクの音を受け取れませんでした。相手には何も届いていません。もう一度押してください。続くときは画面を読み込み直してください。',
  mic_denied: 'マイクの使用が許可されていません。ブラウザの設定で、このサイトのマイクを許可してください。',
  mic_missing: 'マイクが見つかりません。マイクを接続してから、もう一度押してください。',
  mic_busy: 'マイクを使えませんでした。ほかのアプリがマイクを使っていないか確かめてください。',
  mic_insecure: 'このページではマイクを使えません。https:// で始まるアドレスで開いてください。',
  mic_unsupported: 'このブラウザではマイクを使えません。SafariかChromeで開き直してください。',
  mic_failed: 'マイクを開けませんでした。もう一度押してください。',
};

/** このブラウザで録音できるか。できなければ理由を返す。アプリ内のブラウザや http のページでは使えない。 */
function micUnavailableReason(): MicFailure | null {
  if (typeof window !== 'undefined' && window.isSecureContext === false) return 'mic_insecure';
  if (typeof navigator === 'undefined' || typeof navigator.mediaDevices?.getUserMedia !== 'function') {
    return 'mic_unsupported';
  }
  return null;
}

function micFailure(error: unknown): MicFailure {
  const name = (error as { name?: unknown } | null)?.name;
  if (name === 'NotAllowedError' || name === 'SecurityError') return 'mic_denied';
  if (name === 'NotFoundError' || name === 'OverconstrainedError') return 'mic_missing';
  if (name === 'NotReadableError' || name === 'AbortError') return 'mic_busy';
  return 'mic_failed';
}

/** 止まったまま始まった AudioContext を再開する。時間内に再開できなくても進め、音が届かなければ録音の後で知らせる。 */
function resumeAudioContext(context: AudioContext): Promise<void> {
  if (context.state !== 'suspended' || typeof context.resume !== 'function') return Promise.resolve();
  return new Promise((resolve) => {
    const timer = setTimeout(resolve, AUDIO_RESUME_TIMEOUT_MS);
    const done = () => {
      clearTimeout(timer);
      resolve();
    };
    context.resume().then(done, done);
  });
}

function describePtt(
  isConnected: boolean,
  phase: RecordingPhase,
  isLatched: boolean,
  speech: SpeechQueueState,
  isPatientSpeaking: boolean,
  speechStatus: SpeechStatus | null,
): string {
  if (!isConnected) return 'サーバーに接続していません';
  if (phase === 'recording') {
    return isLatched
      ? '録音中です。話し終えたら、もう一度押してください'
      : '録音中です。話し終えたら離してください';
  }
  if (phase !== 'idle') return '録音を準備しています。まだ話さないでください';
  if (speech.blocked) return '音声の再生が止まっています。「音声を再生する」を押してください';
  if (speech.phase === 'waiting') return '相手の文の音声を準備しています。少しお待ちください';
  if (speech.phase === 'playing') return '相手の文を読み上げています。終わってから話してください';
  if (isPatientSpeaking) return '相手が入力中です。少しお待ちください';
  if (speechStatus === 'unavailable') return '音声認識を利用できません。押すと再確認します';
  if (speechStatus !== 'ready') return '音声認識を準備しています。まだ録音できません';
  return '押すと録音を始めます';
}

function describeStatus(
  callState: HospitalCallState,
  isConnected: boolean,
  peerConnected: boolean,
): { tone: CallStatusTone; label: string } {
  if (!isConnected) return { tone: 'warning', label: '再接続中' };
  if (callState === 'ringing') return { tone: 'waiting', label: '着信中' };
  if (callState === 'connected') {
    return peerConnected ? { tone: 'live', label: '通話中' } : { tone: 'warning', label: '相手の接続待ち' };
  }
  if (callState === 'ended') return { tone: 'ended', label: '通話終了' };
  return { tone: 'idle', label: '参加前' };
}

export default function HospitalApp() {
  const [callState, setCallState] = useState<HospitalCallState>('idle');
  const [recordingPhase, setRecordingPhaseState] = useState<RecordingPhase>('idle');
  const [recordingFailure, setRecordingFailure] = useState<RecordingNotice | null>(null);
  const [speechStatus, setSpeechStatus] = useState<SpeechStatus | null>(null);
  const [isPatientSpeaking, setIsPatientSpeaking] = useState(false);
  const [peerConnected, setPeerConnected] = useState(true);
  const [inviteInput, setInviteInput] = useState('');
  const [callNotice, setCallNotice] = useState<string | null>(null);
  // 再読み込みの後は、操作があるまでブラウザが読み上げを止める。
  const [needsAudioResume, setNeedsAudioResume] = useState(false);
  const [purpose, setPurpose] = useState<CallPurpose>(DEFAULT_CALL_PURPOSE);
  const [partnerName, setPartnerName] = useState('');
  const [captions, setCaptions] = useState<CaptionLine[]>([]);
  const [liveText, setLiveText] = useState('');
  // 読み上げの状態。読んでいる・音声を待っている文は字幕で強調し、その間は録音を始めない。
  const [speech, setSpeech] = useState<SpeechQueueState>(IDLE_SPEECH);
  // 押して開始した録音（もう一度押すまで続く）か。
  const [isLatched, setIsLatched] = useState(false);
  // 開発用のモックサーバーにつないでいる。文字起こしは台本なので、画面で明示する。
  const [isMockMode, setIsMockMode] = useState(false);

  const channel = useCallChannel('hospital');

  const audioContextRef = useRef<AudioContext | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  // WebSocketの受信処理からも最新の段階を読めるようにする。
  const recordingPhaseRef = useRef<RecordingPhase>('idle');
  // 開いている途中のマイクが、もう不要になったかを見分ける。
  const captureAttemptRef = useRef(0);
  // 今の録音で送ったサンプルの数と、録音中と表示した時刻。マイクの音が届かない端末を見分ける。
  const capturedSamplesRef = useRef(0);
  const recordingSinceRef = useRef(0);
  // 押した時刻。マイクの準備にかかった時間をサーバーのログに残し、端末ごとの遅さを見分ける。
  const pressedAtRef = useRef(0);

  // 着信音用の管理Ref
  const ringtoneTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const ringAudioCtxRef = useRef<AudioContext | null>(null);
  const activeGainRef = useRef<GainNode | null>(null);

  // サーバーで本人の文を音声にできるか。できなければ音声を待たずに端末の声で読む。
  const ttsAvailableRef = useRef(false);
  // 字幕にある本人の文。読み直しに使う。
  const callerTextsRef = useRef(new Map<number, string>());
  // 録音ボタンの操作の状態。押している途中か、押して開始した録音か、直前の操作の時刻。
  const holdRef = useRef<'none' | 'pointer' | 'key'>('none');
  const pressStartedAtRef = useRef(0);
  const lastGestureAtRef = useRef(0);
  const latchedRef = useRef(false);
  const latchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  // 再接続で同じ発言を二度読まないよう、並べた最後の番号を覚える。
  const lastQueuedSeqRef = useRef(0);
  const isAudioBlockedRef = useRef(false);
  // 操作があったページでは、再接続しても読み上げを続けられる。
  const hasUserGestureRef = useRef(false);
  const pendingInviteRef = useRef<string | null>(null);
  // 切断中に読み終えた文の報告。送れないまま捨てると、本人の画面がその文を「読み上げ中」のまま止める。
  const unsentReportsRef = useRef<UnsentReport[]>([]);
  const captionsEndRef = useRef<HTMLDivElement>(null);
  const localIdRef = useRef(0);

  /**
   * 本人の文を順に鳴らす。サーバーの音声を優先し、作れなかった文は端末の声で読む。
   * 録音中と、再読み込みの後に操作を待っている間は鳴らさない。声が重なるうえ、読み上げ中の音声は送らないので、話した内容が欠ける。
   */
  // 描画の中では使わない。初めて使う処理（受信・操作・録音）のときに作る。
  const queueRef = useRef<SpeechPlaybackQueue | null>(null);
  const getQueue = useCallback((): SpeechPlaybackQueue => {
    queueRef.current ??= new SpeechPlaybackQueue({
      output: createHtmlAudioOutput(),
      device: createDeviceVoice(),
      isPaused: () => recordingPhaseRef.current !== 'idle' || isAudioBlockedRef.current,
      onState: setSpeech,
      onReport: (seq, status: PlaybackStatus, engine, durationMs) => {
        const duration = durationMs !== undefined ? { durationMs } : {};
        if (channel.send({ type: 'speech_playback', seq, status, engine, ...duration })) return;
        // つなぎ直して同じ席に戻ったら送る（call_joined）。
        const seatToken = channel.seatTokenRef.current;
        if (!seatToken) return;
        const unsent = unsentReportsRef.current;
        unsent.push({ seatToken, seq, status, engine });
        if (unsent.length > MAX_UNSENT_REPORTS) unsent.shift();
      },
      onSpoken: (seq) => {
        const seatToken = channel.seatTokenRef.current;
        if (seatToken) saveSpokenSeq(seatToken, seq);
      },
      onNeedAudio: (seq) => {
        channel.send({ type: 'speech_audio_request', seq });
      },
    });
    return queueRef.current;
  }, [channel]);

  /** 本人の文を並べる。再接続で同じ番号が届いても二度読まない。 */
  const queueSpeech = useCallback((text: string, seq?: number) => {
    if (seq !== undefined) {
      if (seq <= lastQueuedSeqRef.current) return;
      lastQueuedSeqRef.current = seq;
    }
    getQueue().enqueue({ text, seq, expectAudio: seq !== undefined && ttsAvailableRef.current });
  }, [getQueue]);

  /** 字幕に1行足す。同じ番号の発言は二重に並べない。 */
  const addCaption = useCallback((line: Omit<CaptionLine, 'id'> & { id?: string }) => {
    if (line.who === 'caller' && line.seq !== undefined) callerTextsRef.current.set(line.seq, line.text);
    setCaptions((prev) => {
      if (line.seq !== undefined && prev.some((existing) => existing.seq === line.seq)) return prev;
      localIdRef.current += 1;
      return [...prev, { id: line.id ?? `local-${localIdRef.current}`, ...line }];
    });
  }, []);

  // 着信音の完全停止処理
  const stopRingtone = useCallback(() => {
    if (ringtoneTimerRef.current) {
      clearInterval(ringtoneTimerRef.current);
      ringtoneTimerRef.current = null;
    }
    if (activeGainRef.current) {
      try {
        activeGainRef.current.gain.setValueAtTime(0, 0);
      } catch {}
      activeGainRef.current = null;
    }
    if (ringAudioCtxRef.current) {
      try {
        if (ringAudioCtxRef.current.state !== 'closed') {
          ringAudioCtxRef.current.close().catch(() => {});
        }
      } catch {}
      ringAudioCtxRef.current = null;
    }
  }, []);

  // 着信音の開始処理（既存の音を止めてから鳴らす）
  const startRingtone = useCallback(() => {
    stopRingtone(); // 二重再生を完全防止

    try {
      const ctx = createAudioContext();
      ringAudioCtxRef.current = ctx;

      const playRing = () => {
        if (!ringAudioCtxRef.current || ringAudioCtxRef.current.state === 'closed') return;

        try {
          const osc1 = ctx.createOscillator();
          const osc2 = ctx.createOscillator();
          const gain = ctx.createGain();
          activeGainRef.current = gain;

          osc1.type = 'sine';
          osc2.type = 'sine';
          osc1.frequency.setValueAtTime(400, ctx.currentTime);
          osc2.frequency.setValueAtTime(450, ctx.currentTime);

          gain.gain.setValueAtTime(0, ctx.currentTime);
          gain.gain.linearRampToValueAtTime(0.12, ctx.currentTime + 0.05);
          gain.gain.setValueAtTime(0.12, ctx.currentTime + 0.95);
          gain.gain.linearRampToValueAtTime(0.0001, ctx.currentTime + 1.0);

          osc1.connect(gain);
          osc2.connect(gain);
          gain.connect(ctx.destination);

          osc1.start(ctx.currentTime);
          osc2.start(ctx.currentTime);
          osc1.stop(ctx.currentTime + 1.0);
          osc2.stop(ctx.currentTime + 1.0);
        } catch {}
      };

      playRing();
      ringtoneTimerRef.current = setInterval(playRing, 3000);
    } catch {}
  }, [stopRingtone]);

  const setRecordingPhase = useCallback((phase: RecordingPhase) => {
    recordingPhaseRef.current = phase;
    setRecordingPhaseState(phase);
  }, []);

  const releaseMic = useCallback(() => {
    captureAttemptRef.current += 1;

    if (processorRef.current) {
      processorRef.current.disconnect();
      processorRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }
    if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
      audioContextRef.current.close().catch(() => {});
      audioContextRef.current = null;
    }

    setRecordingPhase('idle');
    holdRef.current = 'none';
    latchedRef.current = false;
    setIsLatched(false);
    if (latchTimerRef.current) {
      clearTimeout(latchTimerRef.current);
      latchTimerRef.current = null;
    }
    // 録音中に届いて待たせていた文を読む。
    getQueue().process();
  }, [getQueue, setRecordingPhase]);

  const beginCapture = useCallback(async () => {
    captureAttemptRef.current += 1;
    const attempt = captureAttemptRef.current;
    setRecordingPhase('opening_mic');

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (attempt !== captureAttemptRef.current) {
        // 待っている間に指を離したか、サーバーが録音を止めた。
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      mediaStreamRef.current = stream;

      // 端末の標準のレートで録り、STTの16kHzには自分で変える。
      const audioContext = createAudioContext();
      audioContextRef.current = audioContext;
      // サーバーの受け付けを待ってから作るので、操作の外になり、止まったまま始まるブラウザがある。
      await resumeAudioContext(audioContext);
      if (attempt !== captureAttemptRef.current) return;

      const resampler = new Pcm16Resampler(audioContext.sampleRate, STT_SAMPLE_RATE_HZ);
      const source = audioContext.createMediaStreamSource(stream);
      const processor = audioContext.createScriptProcessor(4096, 1, 1);
      processorRef.current = processor;
      capturedSamplesRef.current = 0;

      processor.onaudioprocess = (e) => {
        // この画面が読み上げている間は送らない。ブラウザの speaking は止まった後も残ることがあるので使わない。
        if (getQueue().isPlaying) return;

        const pcm = resampler.process(e.inputBuffer.getChannelData(0));
        if (pcm.length === 0) return;
        capturedSamplesRef.current += pcm.length;
        channel.sendAudio(pcm.buffer);
      };

      source.connect(processor);
      processor.connect(audioContext.destination);
      recordingSinceRef.current = Date.now();
      setRecordingPhase('recording');
    } catch (error) {
      if (attempt !== captureAttemptRef.current) return;
      const failure = micFailure(error);
      releaseMic();
      setRecordingFailure(failure);
      channel.send({ type: 'hospital_speaking_stop', reason: failure, prepMs: Date.now() - pressedAtRef.current });
    }
  }, [channel, getQueue, releaseMic, setRecordingPhase]);

  /** 通話の音と録音を止める。画面の状態はそのまま。 */
  const stopCallMedia = useCallback(() => {
    stopRingtone();
    getQueue().clear();
    releaseMic();
  }, [getQueue, releaseMic, stopRingtone]);

  /** 通話から離れ、コードの入力画面へ戻す。 */
  const returnToLobby = useCallback(() => {
    stopCallMedia();
    setRecordingFailure(null);
    setCallState('idle');
    setIsPatientSpeaking(false);
    setNeedsAudioResume(false);
    setCaptions([]);
    setLiveText('');
    setPartnerName('');
    setPurpose(DEFAULT_CALL_PURPOSE);
    isAudioBlockedRef.current = false;
    lastQueuedSeqRef.current = 0;
    callerTextsRef.current.clear();
    unsentReportsRef.current = [];
  }, [stopCallMedia]);

  /** 切断中に送れなかった再生の報告を、同じ席に戻ったときだけ送る。サーバーは終わった文の「開始」を無視する。 */
  const flushUnsentReports = useCallback((seatToken: string) => {
    const unsent = unsentReportsRef.current;
    unsentReportsRef.current = [];
    for (const report of unsent) {
      if (report.seatToken !== seatToken) continue;
      channel.send({ type: 'speech_playback', seq: report.seq, status: report.status, engine: report.engine });
    }
  }, [channel]);

  /** サーバーの状態に画面を合わせる。切断中に送られた文は、ここから読み上げる。 */
  const applySnapshot = useCallback((snapshot: CallSnapshot, seatToken: string) => {
    const nextState = PHASE_TO_CALL_STATE[snapshot.phase];
    setCallState(nextState);
    setIsPatientSpeaking(snapshot.isPatientSpeaking);
    setPeerConnected(snapshot.peerConnected);
    setPurpose(snapshot.purpose);
    setPartnerName(snapshot.partnerName);
    setCaptions(snapshot.turns.map(turnToCaption));
    snapshot.turns
      .filter((turn) => turn.sender === '患者')
      .forEach((turn) => callerTextsRef.current.set(turn.seq, turn.text));
    setLiveText('');
    setCallNotice(null);

    if (nextState === 'ringing') {
      startRingtone();
      return;
    }
    stopRingtone();
    if (nextState !== 'connected') return;

    if (!hasUserGestureRef.current) {
      isAudioBlockedRef.current = true;
      setNeedsAudioResume(true);
    }
    lastQueuedSeqRef.current = Math.max(lastQueuedSeqRef.current, loadSpokenSeq(seatToken));
    snapshot.turns
      .filter((turn) => turn.sender === '患者')
      .forEach((turn) => queueSpeech(turn.text, turn.seq));
    // 切断中に送られた音声は届いていないので、読み残しの分を求め直す。
    getQueue().requestPendingAudio();
  }, [getQueue, queueSpeech, startRingtone, stopRingtone]);

  const handleServerMessage = useCallback((data: ServerMessage) => {
    if (data.type === 'ai_status') {
      setIsMockMode(data.backend === 'mock');
    } else if (data.type === 'tts_status') {
      ttsAvailableRef.current = data.available;
    } else if (data.type === 'speech_audio') {
      getQueue().provideAudio(data.seq, { audio: data.audio, mimeType: data.mimeType });
    } else if (data.type === 'speech_audio_failed') {
      getQueue().audioFailed(data.seq);
    } else if (data.type === 'speech_replay') {
      const text = callerTextsRef.current.get(data.seq);
      if (text) getQueue().replay(data.seq, text, ttsAvailableRef.current);
    } else if (data.type === 'speech_status') {
      setSpeechStatus(data.status);
    } else if (data.type === 'call_joined') {
      flushUnsentReports(data.seatToken);
      applySnapshot(data.snapshot, data.seatToken);
    } else if (data.type === 'call_error') {
      const notice = CALL_ERROR_NOTICES[data.code];
      if (data.code === 'call_not_found') returnToLobby();
      if (notice) setCallNotice(notice);
    } else if (data.type === 'call_closed') {
      returnToLobby();
      // 終了後の保存期限は患者の結果の話なので、病院役には知らせない。
      if (data.reason !== 'retention_expired') setCallNotice(CALL_CLOSED_NOTICES[data.reason]);
    } else if (data.type === 'peer_status') {
      setPeerConnected(data.connected);
    } else if (data.type === 'hospital_speaking_start') {
      setLiveText('');
      if (recordingPhaseRef.current === 'awaiting_server') beginCapture();
    } else if (data.type === 'transcript_interim') {
      setLiveText(data.text);
    } else if (data.type === 'hospital_speaking_stop') {
      setLiveText('');
    } else if (data.type === 'transcript_final') {
      setLiveText('');
      addCaption({ id: String(data.seq), who: 'me', text: data.text, seq: data.seq });
    } else if (data.type === 'transcript_empty') {
      // 次の録音を始めていれば、もう話し直しているので出さない。録音も止めない。
      if (recordingPhaseRef.current === 'idle') setRecordingFailure('no_speech');
    } else if (data.type === 'hospital_recording_failed') {
      setRecordingFailure(data.reason);
      releaseMic();
    } else if (data.type === 'answer_call') {
      stopRingtone(); // 念のため応答メッセージ受信時にも確実に停止
      setCallState('connected');
      addCaption({ id: String(data.seq), who: 'caller', text: data.text, seq: data.seq });
      queueSpeech(data.text, data.seq);
    } else if (data.type === 'patient_typing_notice') {
      addCaption({ who: 'notice', text: data.text });
      const audio = data.audio && data.mimeType ? { audio: data.audio, mimeType: data.mimeType } : undefined;
      getQueue().enqueue({ text: data.text, audio, expectAudio: false });
    } else if (data.type === 'patient_speech') {
      addCaption({ id: String(data.seq), who: 'caller', text: data.text, seq: data.seq });
      queueSpeech(data.text, data.seq);
    } else if (data.type === 'patient_speaking_status') {
      setIsPatientSpeaking(data.isSpeaking);
    } else if (data.type === 'call_ending') {
      // 本人は最後の一言を送ってすぐ終えることがあるので、届いた文は読み終えてから止まる。録音と着信音はすぐ止める。
      stopRingtone();
      releaseMic();
      setCallState('ended');
    }
  }, [
    addCaption,
    applySnapshot,
    beginCapture,
    flushUnsentReports,
    getQueue,
    queueSpeech,
    releaseMic,
    returnToLobby,
    stopRingtone,
  ]);

  const isConnected = useCallSocket(channel, {
    onMessage: handleServerMessage,
    onDisconnected: () => {
      setSpeechStatus(null);
      if (recordingPhaseRef.current !== 'idle') {
        setRecordingFailure('stream_failed');
        releaseMic();
      }
    },
    onSeatTaken: () => {
      returnToLobby();
      setCallNotice(SEAT_TAKEN_NOTICE);
    },
    chooseJoin: (seatToken): ClientMessage | null => {
      // リンクを開いたのは本人の操作なので、前の通話に戻るより優先する。
      const inviteCode = pendingInviteRef.current ?? takeInviteFromUrl();
      pendingInviteRef.current = null;
      if (inviteCode) return { type: 'join_call', inviteCode };
      return seatToken ? { type: 'join_call', seatToken } : null;
    },
  });

  const joinWithInvite = useEffectEvent((inviteCode: string) => {
    if (callState === 'ringing' || callState === 'connected') {
      setCallNotice('通話中は別の通話に参加できません。');
      return;
    }
    if (callState === 'ended') {
      channel.send({ type: 'leave_call' });
      channel.forgetSeat();
      returnToLobby();
    }
    setCallNotice(null);
    // 切断中ならフラグメントはもう消えているので、つながったときに使えるよう覚えておく。
    if (!channel.send({ type: 'join_call', inviteCode })) pendingInviteRef.current = inviteCode;
  });

  // 開いているタブに別の招待リンクを貼ると、再読み込みせずフラグメントだけが変わる。
  useEffect(() => {
    const onHashChange = () => {
      const inviteCode = takeInviteFromUrl();
      if (inviteCode) joinWithInvite(inviteCode);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => stopCallMedia, [stopCallMedia]);

  useEffect(() => {
    captionsEndRef.current?.scrollIntoView?.({ block: 'end' });
  }, [captions.length, liveText]);

  const handleJoinByCode = (event: React.FormEvent) => {
    event.preventDefault();
    const inviteCode = normalizeInviteCode(inviteInput);
    if (!inviteCode) return;
    hasUserGestureRef.current = true;
    getQueue().unlock();
    setCallNotice(null);
    if (channel.send({ type: 'join_call', inviteCode })) {
      setInviteInput('');
    }
  };

  const handleAnswerCall = () => {
    hasUserGestureRef.current = true;
    // あいさつは応答の後に届く。iPhoneは操作の中で一度鳴らした部品でしか後から鳴らせないので、ここで許可しておく。
    getQueue().unlock();
    // 切断中に押しても応答にはならない。再接続の帯が出ているので、着信の画面に留める。
    if (!channel.send({ type: 'answer_call' })) return;
    stopRingtone(); // ボタン押下時に即時停止
    setCallState('connected');
  };

  /** 操作があるまで止まっていた読み上げを再開する。 */
  const handleResumeAudio = () => {
    hasUserGestureRef.current = true;
    isAudioBlockedRef.current = false;
    setNeedsAudioResume(false);
    getQueue().unlock();
  };

  /** ブラウザが止めた再生を、この操作の中でやり直す。 */
  const handleUnblockAudio = () => {
    hasUserGestureRef.current = true;
    getQueue().unlock();
  };

  /** 字幕の文をもう一度聞く。録音中は鳴らさず、録音が終わってから読む。 */
  const handleReplay = (seq: number) => {
    const text = callerTextsRef.current.get(seq);
    if (!text) return;
    hasUserGestureRef.current = true;
    getQueue().unlock();
    getQueue().replay(seq, text, ttsAvailableRef.current);
  };

  const handleHangUp = () => {
    // 切断中は送れない。再接続の帯が出ているので、画面はそのままにする。
    if (!channel.send({ type: 'end_call' })) return;
    stopCallMedia();
    setCallState('ended');
  };

  /** この通話の席を手放す。患者の画面や通話の記録は消さない。 */
  const handleLeaveCall = () => {
    channel.send({ type: 'leave_call' });
    channel.forgetSeat();
    setCallNotice(null);
    returnToLobby();
  };

  // 切断中は speechStatus が null になる。unavailable で押すと、サーバーが認証を確認し直す。
  // 読み上げ中・音声を待っている間・再生が止められている間は録音しない。相手の文を聞き終えてから話す。
  const isHoldingForSpeech = speech.phase !== 'idle' || speech.blocked;
  const canStartRecording =
    !isPatientSpeaking &&
    !isHoldingForSpeech &&
    (speechStatus === 'ready' || speechStatus === 'unavailable');
  const isPreparing = recordingPhase === 'awaiting_server' || recordingPhase === 'opening_mic';
  const isRecording = recordingPhase === 'recording';

  // マイクを開くのはサーバーが受け付けた後。使えないときに許可を求めず、音声も送らない。
  const startRecording = (): boolean => {
    if (recordingPhaseRef.current !== 'idle' || !canStartRecording || getQueue().isPlaying) return false;
    // マイクを使えないページでは、サーバーに録音を頼まない。理由を出して、開き直してもらう。
    const unavailable = micUnavailableReason();
    if (unavailable) {
      setRecordingFailure(unavailable);
      return false;
    }
    setRecordingFailure(null);
    setRecordingPhase('awaiting_server');
    pressedAtRef.current = Date.now();
    if (!channel.send({ type: 'hospital_speaking_start' })) {
      setRecordingPhase('idle');
      return false;
    }
    return true;
  };

  // 終える合図は1回の操作で何度も届くことがある（離す・捕捉の解除・クリック）。2回目は何もしない。
  const stopRecording = () => {
    const phase = recordingPhaseRef.current;
    if (phase === 'idle') return;
    const now = Date.now();
    // マイクの準備ができる前に止めた（押し続けて話し、準備中に離したなど）。STTには何も届いていないので、
    // 結果を待たずに取り消す。「聞き取れなかった」と出すと、言い直せば届くと誤解される。
    if (phase !== 'recording') {
      releaseMic();
      setRecordingFailure('not_ready');
      channel.send({ type: 'hospital_speaking_stop', reason: 'not_ready', prepMs: now - pressedAtRef.current });
      return;
    }
    const prepMs = recordingSinceRef.current - pressedAtRef.current;
    // 録音中と表示してからしばらくたっても、マイクの音が1つも届いていない。認識しても空なので結果を待たずに取り消し、
    // 「聞き取れなかった」ではなくマイクの問題として知らせる。大きな声で言い直しても直らないため。
    const noAudio = capturedSamplesRef.current === 0 && now - recordingSinceRef.current >= NO_AUDIO_NOTICE_MS;
    releaseMic();
    if (noAudio) {
      setRecordingFailure('no_audio');
      channel.send({ type: 'hospital_speaking_stop', reason: 'no_audio', prepMs });
      return;
    }
    channel.send({ type: 'hospital_speech_end', prepMs });
  };

  /** 押して開始した録音にする。止め忘れても上限の時間で終える。 */
  const latchRecording = () => {
    latchedRef.current = true;
    setIsLatched(true);
    if (latchTimerRef.current) clearTimeout(latchTimerRef.current);
    latchTimerRef.current = setTimeout(stopRecording, MAX_LATCHED_RECORDING_MS);
  };

  /** 押す操作の始まり。録音中なら「もう一度押した」ので終える。 */
  const beginPress = (source: 'pointer' | 'key'): boolean => {
    lastGestureAtRef.current = Date.now();
    if (recordingPhaseRef.current !== 'idle') {
      if (holdRef.current === 'none') stopRecording();
      return false;
    }
    if (!startRecording()) return false;
    holdRef.current = source;
    pressStartedAtRef.current = Date.now();
    return true;
  };

  /** 押す操作の終わり。長く押していたら終え、短ければ押して開始した録音として続ける。 */
  const endPress = (source: 'pointer' | 'key') => {
    lastGestureAtRef.current = Date.now();
    if (holdRef.current !== source) return;
    holdRef.current = 'none';
    if (recordingPhaseRef.current === 'idle') return;
    if (Date.now() - pressStartedAtRef.current >= HOLD_THRESHOLD_MS) stopRecording();
    else latchRecording();
  };

  const onPttPointerDown = (event: React.PointerEvent<HTMLButtonElement>) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    if (!beginPress('pointer')) return;
    // 指がボタンの外へずれても、離すまで録音を続ける。捕捉できない環境でも録音は止めない。
    try {
      event.currentTarget.setPointerCapture?.(event.pointerId);
    } catch {}
  };

  const onPttKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>) => {
    if (event.key !== ' ' && event.key !== 'Enter') return;
    event.preventDefault();
    if (!event.repeat) beginPress('key');
  };

  const onPttKeyUp = (event: React.KeyboardEvent<HTMLButtonElement>) => {
    if (event.key !== ' ' && event.key !== 'Enter') return;
    event.preventDefault();
    endPress('key');
  };

  /**
   * 押す・離すを伴わないクリック（読み上げソフトや音声操作、スイッチ操作など）。
   * 押して開始し、もう一度押して終える。
   */
  const onPttClick = () => {
    if (Date.now() - lastGestureAtRef.current < CLICK_AFTER_GESTURE_MS) return;
    if (recordingPhaseRef.current === 'idle') {
      if (startRecording()) latchRecording();
    } else {
      stopRecording();
    }
  };

  // キーを押したままフォーカスが外れると、離した合図が届かない。押して開始した録音は続ける。
  const onPttBlur = () => {
    if (holdRef.current === 'key') stopRecording();
  };

  const liveTail =
    liveText.length > LIVE_TAIL_LENGTH ? `…${liveText.slice(-(LIVE_TAIL_LENGTH - 1))}` : liveText;

  const connectionNotice = !isConnected && callState !== 'idle'
    ? RECONNECTING_NOTICE
    : callState === 'connected' && !peerConnected
    ? PATIENT_DISCONNECTED_NOTICE
    : null;
  const bannerText = connectionNotice ?? callNotice;

  const status = describeStatus(callState, isConnected, peerConnected);
  const purposeLabel = CALL_PURPOSE_PROFILES[purpose].label;
  const isInCall = callState === 'connected' && !needsAudioResume;

  return (
    <div className="eb-viewport-dock-screen flex flex-col bg-canvas select-none">
      <AppHeader
        compactOnMobile={isInCall}
        status={<CallStatus tone={status.tone} label={status.label} />}
        actions={
          isInCall ? (
            <button type="button" onClick={handleHangUp} className={buttonClass('danger', 'md')}>
              <PhoneOff className="size-4" aria-hidden />
              通話を切る
            </button>
          ) : undefined
        }
      />

      {(bannerText || isMockMode) && (
        <div className="border-b border-line bg-surface">
          <div className="mx-auto max-w-[1440px] space-y-2 px-4 py-2.5 lg:px-6">
            <MockModeNotice active={isMockMode} />
            <CallNotice text={bannerText} />
          </div>
        </div>
      )}

      <main className="min-h-0 flex-1">
        {callState === 'idle' && (
          <div className="h-full overflow-y-auto">
            <form
              onSubmit={handleJoinByCode}
              className="mx-auto w-full max-w-md space-y-6 px-4 py-10 select-text lg:py-16"
            >
              <div className="space-y-2">
                <h1 className="text-[26px] font-bold leading-snug">通話に参加</h1>
                <p className="text-[15px] leading-relaxed text-ink-2 text-pretty">
                  届いた招待リンクを開くと、自動で参加します。リンクを開けないときは、相手の画面に表示されたコードを入力してください。
                </p>
              </div>
              <DemoDataNotice side="partner" />
              <label className="block space-y-2">
                <span className="block text-[15px] font-bold">通話コード</span>
                <input
                  type="text"
                  aria-label="通話コード"
                  value={inviteInput}
                  onChange={(event) => setInviteInput(event.target.value)}
                  placeholder="XXXXX-XXXXX"
                  autoComplete="off"
                  autoCapitalize="characters"
                  spellCheck={false}
                  maxLength={32}
                  className="w-full rounded-lg border border-line-strong bg-surface px-3.5 py-3 text-center text-[22px] font-bold tabular-nums text-ink placeholder:font-normal placeholder:text-ink-2/60 focus:border-voice"
                />
              </label>
              <button
                type="submit"
                disabled={!isConnected || !inviteInput.trim()}
                className={buttonClass('primary', 'lg', 'w-full')}
              >
                {isConnected ? '通話に参加する' : 'サーバーに接続しています…'}
              </button>
              <p className="border-t border-line pt-4 text-[13px] leading-relaxed text-ink-2">
                EchoBridge Careは、発話が難しい方や外国語話者がAIの支援を受けて話すための医療・生活支援通話です。相手の言葉は合成音声で読み上げられ、あなたの声は文字にして相手に届きます（相手が選べば、押して話している間の声も相手に聞こえます）。インストールとログインは不要です。
              </p>
              <p className="text-[13px] text-ink-2">
                自分から発信するときは
                <Link href="/" className="ml-1 font-bold text-voice-strong underline underline-offset-2">
                  通話の準備の画面
                </Link>
                へ。
              </p>
            </form>
          </div>
        )}

        {callState === 'ringing' && (
          <div className="h-full overflow-y-auto">
            <section
              aria-labelledby="incoming-heading"
              className="mx-auto w-full max-w-md space-y-6 px-4 py-10 lg:py-16"
            >
              <div className="space-y-3">
                <h1 id="incoming-heading" className="text-[24px] font-bold leading-snug text-balance">
                  AI音声アシスタントを使う人からの通話です
                </h1>
                <p className="text-[15px] leading-relaxed text-ink-2 text-pretty">
                  応答すると、相手が用意した文を合成音声で読み上げます。音量を上げてからお聞きください。あなたが「押して話す」で話した声は文字にして相手に届き、相手が選んだときは声も聞こえます。
                </p>
              </div>
              <dl className="divide-y divide-line rounded-xl border border-line bg-surface text-[15px]">
                <div className="flex gap-4 px-4 py-3">
                  <dt className="w-16 shrink-0 text-ink-2">目的</dt>
                  <dd className="min-w-0 font-bold">{purposeLabel}</dd>
                </div>
                {partnerName && (
                  <div className="flex gap-4 px-4 py-3">
                    <dt className="w-16 shrink-0 text-ink-2">宛先</dt>
                    <dd className="min-w-0 font-bold break-words">{partnerName}</dd>
                  </div>
                )}
              </dl>
              <DemoDataNotice side="partner" />
              <div className="grid gap-2 sm:grid-cols-2">
                <button type="button" onClick={handleAnswerCall} className={buttonClass('primary', 'lg')}>
                  <Phone className="size-5" aria-hidden />
                  応答する
                </button>
                <button type="button" onClick={handleLeaveCall} className={buttonClass('secondary', 'lg')}>
                  応答しない
                </button>
              </div>
            </section>
          </div>
        )}

        {callState === 'connected' && needsAudioResume && (
          <div className="h-full overflow-y-auto">
            <section className="mx-auto w-full max-w-md space-y-5 px-4 py-10 lg:py-16">
              <h1 className="text-[24px] font-bold leading-snug">通話に戻ります</h1>
              <p className="text-[15px] leading-relaxed text-ink-2">
                画面を読み込み直したため、読み上げが止まっています。ボタンを押すと、届いていた文から読み上げます。
              </p>
              <button type="button" onClick={handleResumeAudio} className={buttonClass('primary', 'lg', 'w-full')}>
                通話に戻る
              </button>
            </section>
          </div>
        )}

        {isInCall && (
          <div className="mx-auto flex h-full max-w-[1440px] flex-col lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(22rem,26rem)]">
            <section aria-label="字幕" className="min-h-0 flex-1 overflow-y-auto lg:border-r lg:border-line">
              <div className="mx-auto max-w-3xl px-4 py-5 lg:px-8 lg:py-6">
                <ol role="log" aria-label="字幕" className="space-y-5">
                  {captions.map((line) =>
                    line.who === 'notice' ? (
                      <li key={line.id} className="flex justify-center">
                        <p className="rounded-full bg-subtle px-3.5 py-1.5 text-center text-[13px] text-ink-2">
                          自動案内：{line.text}
                        </p>
                      </li>
                    ) : (
                      <li
                        key={line.id}
                        className={cx('flex flex-col gap-1.5', line.who === 'me' ? 'items-end' : 'items-start')}
                      >
                        <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5 px-1 text-[13px]">
                          <span className="font-bold text-ink">{line.who === 'me' ? 'あなた' : '相手'}</span>
                          <span className="text-ink-2">
                            {line.who === 'me' ? '文字起こし' : '読み上げた文'}
                          </span>
                          {line.seq !== undefined && line.seq === speech.seq && speech.phase === 'playing' && (
                            <span className="inline-flex items-center gap-1.5 font-bold text-voice-strong">
                              <span aria-hidden className="eb-live-dot size-2 rounded-full bg-voice" />
                              読み上げ中
                            </span>
                          )}
                          {line.seq !== undefined && line.seq === speech.seq && speech.phase === 'waiting' && (
                            <span className="font-bold text-ink-2">音声を準備中</span>
                          )}
                        </p>
                        <div
                          data-reading={
                            line.seq !== undefined && line.seq === speech.seq && speech.phase === 'playing'
                              ? 'true'
                              : undefined
                          }
                          className={cx(
                            'max-w-[min(40rem,88%)] rounded-xl px-4 py-3 leading-(--leading-talk) text-pretty break-words select-text',
                            line.who === 'me'
                              ? 'bg-subtle text-[16px] text-ink'
                              : 'border border-line bg-surface text-[19px] text-ink',
                            line.seq !== undefined &&
                              line.seq === speech.seq &&
                              (speech.phase === 'playing'
                                ? 'border-voice bg-voice-soft ring-2 ring-voice ring-offset-2 ring-offset-canvas'
                                : 'border-voice ring-1 ring-voice'),
                          )}
                        >
                          <p>{line.text}</p>
                          {/* 実際に鳴らしている音声の長さで進む線。文字の位置には合わせない。端末の声は長さが分からないので出さない。 */}
                          {line.seq !== undefined &&
                            line.seq === speech.seq &&
                            speech.phase === 'playing' &&
                            speech.startedAt !== undefined &&
                            speech.durationMs !== undefined && (
                              <PlaybackProgress
                                key={speech.startedAt}
                                startedAt={speech.startedAt}
                                durationMs={speech.durationMs}
                                className="mt-2"
                              />
                            )}
                        </div>
                        {line.who === 'caller' && line.seq !== undefined && (
                          <button
                            type="button"
                            onClick={() => handleReplay(line.seq as number)}
                            disabled={recordingPhase !== 'idle' || isHoldingForSpeech}
                            aria-label={`もう一度聞く：${line.text}`}
                            className="inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2 text-[14px] font-bold text-voice-strong hover:bg-voice-soft disabled:text-ink-2/60 disabled:hover:bg-transparent"
                          >
                            <RotateCcw className="size-4" aria-hidden />
                            もう一度聞く
                          </button>
                        )}
                      </li>
                    ),
                  )}
                </ol>
                {captions.length === 0 && !liveText && (
                  <p className="rounded-xl border border-dashed border-line-strong px-4 py-4 text-[14px] text-ink-2">
                    相手の文と、あなたの話した内容が、ここに文字で表示されます。
                  </p>
                )}
                {liveText && (
                  <div className="mt-5 flex flex-col items-end gap-1.5">
                    <p className="px-1 text-[13px] font-bold text-ink">あなた（認識中）</p>
                    <p className="max-w-[min(40rem,88%)] rounded-xl border border-dashed border-line-strong bg-surface px-4 py-3 text-[16px] leading-(--leading-talk) text-ink-2 text-pretty break-words select-text">
                      {liveText}
                    </p>
                  </div>
                )}
                <div ref={captionsEndRef} />
              </div>
            </section>

            <section
              aria-label="話す"
              className="shrink-0 border-t border-line bg-surface px-4 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))] lg:flex lg:flex-col lg:justify-center lg:border-t-0 lg:px-6 lg:py-6"
            >
              <div className="mx-auto w-full max-w-md space-y-3">
                {speech.blocked && (
                  <div
                    aria-live="assertive"
                    className="space-y-2 rounded-xl border border-caution-line bg-caution-soft px-4 py-3"
                  >
                    <p className="text-[15px] font-bold text-caution">ブラウザが音声の再生を止めました。</p>
                    <button
                      type="button"
                      onClick={handleUnblockAudio}
                      className={buttonClass('primary', 'lg', 'w-full')}
                    >
                      <Volume2 className="size-5" aria-hidden />
                      音声を再生する
                    </button>
                  </div>
                )}
                {speech.deviceVoiceMissing && (
                  <p className="rounded-xl border border-line bg-subtle px-4 py-3 text-[14px] leading-relaxed text-ink">
                    この端末には日本語の読み上げ音声がないため、一部の文は字幕だけで届いています。
                  </p>
                )}
                {/* 長い文で録音ボタンが押し出されないよう、高さを固定して末尾だけを出す。全文は字幕にある。 */}
                <p
                  data-testid="ptt-live"
                  aria-hidden
                  className="line-clamp-2 h-12 text-[15px] leading-6 text-ink-2 break-all"
                >
                  {liveText ? `認識中：${liveTail}` : isRecording ? '認識中…' : ''}
                </p>
                <button
                  type="button"
                  onPointerDown={onPttPointerDown}
                  onPointerUp={() => endPress('pointer')}
                  onPointerCancel={() => endPress('pointer')}
                  onKeyDown={onPttKeyDown}
                  onKeyUp={onPttKeyUp}
                  onClick={onPttClick}
                  onBlur={onPttBlur}
                  onContextMenu={(event) => event.preventDefault()}
                  disabled={recordingPhase === 'idle' && !canStartRecording}
                  aria-pressed={recordingPhase !== 'idle'}
                  aria-describedby="ptt-hint"
                  className={cx(
                    'flex min-h-28 w-full touch-none flex-col items-center justify-center gap-2 rounded-2xl text-[18px] font-bold transition-colors duration-150 disabled:cursor-not-allowed lg:min-h-40',
                    isRecording
                      ? 'bg-danger text-white'
                      : isPreparing
                      ? 'bg-caution-soft text-caution ring-2 ring-caution-line'
                      : canStartRecording
                      ? 'bg-voice text-on-voice hover:bg-voice-strong'
                      : 'bg-subtle text-ink-2',
                  )}
                >
                  <Mic className="size-8" aria-hidden />
                  押して話す
                </button>
                <p role="status" className="text-center text-[15px] font-bold text-ink">
                  {describePtt(isConnected, recordingPhase, isLatched, speech, isPatientSpeaking, speechStatus)}
                </p>
                {recordingFailure && (
                  <p role="alert" className="text-center text-[15px] font-bold text-danger">
                    {RECORDING_FAILURE_LABELS[recordingFailure]}
                  </p>
                )}
                <p id="ptt-hint" className="text-center text-[13px] leading-relaxed text-ink-2">
                  押して開始し、もう一度押すと送ります。押し続けて話し、離して送ることもできます。
                </p>
              </div>
            </section>
          </div>
        )}

        {callState === 'ended' && (
          <div className="h-full overflow-y-auto">
            <section className="mx-auto w-full max-w-md space-y-5 px-4 py-10 lg:py-16">
              <h1 className="text-[24px] font-bold leading-snug">通話が終了しました</h1>
              <p className="text-[15px] leading-relaxed text-ink-2">
                この画面の字幕は保存されません。新しい招待リンクを開くと、次の通話に参加できます。
              </p>
              <button type="button" onClick={handleLeaveCall} className={buttonClass('secondary', 'md')}>
                待機画面に戻る
              </button>
            </section>
          </div>
        )}
      </main>
    </div>
  );
}

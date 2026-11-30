// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import FaceToFaceConsultPage from '@/app/consult/page';
import { SandboxCallView } from '@/components/SandboxCallView';
import { Step0TriageView } from '@/components/Step0TriageView';
import { UserLanguageProvider } from '@/contexts/UserLanguageContext';
import { resetCareSpeechCache, speakCareText, stopCareSpeech } from '@/lib/careSpeech';
import { clearSavedConsultations, clearSavedReservations } from '@/lib/careStorage';
import { clearCustomPhrases } from '@/lib/customPhrases';
import { clearUserLanguage, saveUserLocale } from '@/lib/userLanguage';
import { FakeWebSocket } from '../helpers/fakeWebSocket';

function installMockMediaRecorder(options: { rejectPermission?: boolean } = {}) {
  const trackStop = vi.fn();
  const stopInstances: Array<() => void> = [];

  const getUserMedia = vi.fn(async () => {
    if (options.rejectPermission) {
      throw Object.assign(new Error('Permission denied'), { name: 'NotAllowedError' });
    }
    return {
      getTracks: () => [{ stop: trackStop }],
    } as unknown as MediaStream;
  });

  class FakeMediaRecorder {
    static isTypeSupported = vi.fn((type: string) => type === 'audio/webm;codecs=opus');
    mimeType = 'audio/webm;codecs=opus';
    state: 'inactive' | 'recording' = 'inactive';
    ondataavailable: ((ev: { data: Blob }) => void) | null = null;
    onstop: (() => void) | null = null;
    onerror: (() => void) | null = null;

    start() {
      this.state = 'recording';
    }

    stop() {
      if (this.state === 'inactive') return;
      this.state = 'inactive';
      const payload = new Blob([new Uint8Array(64).fill(5)], { type: this.mimeType });
      this.ondataavailable?.({ data: payload });
      void this.onstop?.();
    }

    constructor() {
      stopInstances.push(() => this.stop());
    }
  }

  Object.defineProperty(navigator, 'mediaDevices', {
    configurable: true,
    value: { getUserMedia },
  });
  vi.stubGlobal('MediaRecorder', FakeMediaRecorder);

  return { getUserMedia, trackStop, FakeMediaRecorder };
}

describe('全6言語 TTSフォールバック ＆ アクセシブル音声入力（タップ切替／600ms長押しPTT／ワンクッション確認）', () => {
  beforeEach(() => {
    FakeWebSocket.instances = [];
    vi.stubGlobal('WebSocket', FakeWebSocket);
    window.localStorage.clear();
    window.sessionStorage.clear();
    resetCareSpeechCache();
    clearSavedConsultations();
    clearSavedReservations();
    clearCustomPhrases();
    clearUserLanguage();
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.unstubAllGlobals();
    // mediaDevices モックを初期化
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: undefined,
    });
  });

  it('speakCareText は非日本語ロケール（広東語 yue-Hant-HK / フランス語 fr-FR）でも /api/tts を呼んで Audio 再生し、失敗時は window.speechSynthesis へ自動フォールバックする', async () => {
    const audioPlaySpy = vi.fn(async () => {});
    const audioInstances: Array<{
      src: string;
      onended: (() => void) | null;
    }> = [];
    class FakeAudio {
      src: string;
      onplaying: (() => void) | null = null;
      onended: (() => void) | null = null;
      onerror: (() => void) | null = null;
      pause = vi.fn();
      play = audioPlaySpy;
      constructor(src: string) {
        this.src = src;
        audioInstances.push(this);
      }
    }
    vi.stubGlobal('Audio', FakeAudio);

    const ttsBodies: Array<{ languageCode?: string; text?: string }> = [];
    vi.stubGlobal(
      'fetch',
      vi.fn(async (_url: string, init?: RequestInit) => {
        const body = JSON.parse(String(init?.body ?? '{}')) as {
          languageCode?: string;
          text?: string;
        };
        ttsBodies.push(body);
        return new Response(
          JSON.stringify({
            available: true,
            audio: btoa('fake-mp3-bytes'),
            mimeType: 'audio/mpeg',
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }),
    );

    const cantoneseMode = await speakCareText('請問邊度唔舒服？', {
      lang: 'yue-Hant-HK',
      voice: 'female',
    });
    expect(cantoneseMode).toBe('cloud');
    expect(ttsBodies[0]?.languageCode).toBe('yue-HK');
    expect(audioPlaySpy).toHaveBeenCalledTimes(1);
    audioInstances[0]?.onended?.();

    const frenchMode = await speakCareText('Bonjour, comment allez-vous ?', {
      lang: 'fr-FR',
      voice: 'male',
    });
    expect(frenchMode).toBe('cloud');
    expect(ttsBodies[1]?.languageCode).toBe('fr-FR');
    expect(audioInstances).toHaveLength(1);
    expect(audioPlaySpy).toHaveBeenCalledTimes(2);
    audioInstances[0]?.onended?.();

    // 通信エラー発生時は window.speechSynthesis に安全にフォールバックする
    const synthSpeakSpy = vi.fn();
    const synthCancelSpy = vi.fn();
    vi.stubGlobal('SpeechSynthesisUtterance', class {
      text: string;
      lang = '';
      rate = 1;
      constructor(t: string) {
        this.text = t;
      }
    });
    vi.stubGlobal('speechSynthesis', {
      cancel: synthCancelSpy,
      speak: synthSpeakSpy,
      getVoices: () => [],
    });
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        throw new Error('network down');
      }),
    );

    const fallbackMode = await speakCareText('請問邊度唔舒服？', {
      lang: 'yue-Hant-HK',
    });
    expect(fallbackMode).toBe('device');
    expect(synthSpeakSpy).toHaveBeenCalledTimes(1);
  });

  it('careSpeech の FIFO 順次再生キュー：再生中の自動読み上げを止めず、onended / onend 完了後に次を再生し、interrupt と stopCareSpeech で即時停止・クリアできる', async () => {
    const audioInstances: Array<{
      pause: ReturnType<typeof vi.fn>;
      play: ReturnType<typeof vi.fn>;
      onended: (() => void) | null;
      onplaying: (() => void) | null;
      onerror: (() => void) | null;
    }> = [];
    class FakeAudio {
      pause = vi.fn();
      play = vi.fn(async () => {});
      onended: (() => void) | null = null;
      onplaying: (() => void) | null = null;
      onerror: (() => void) | null = null;
      constructor() {
        audioInstances.push(this);
      }
    }
    vi.stubGlobal('Audio', FakeAudio);

    const cloudRequests: Array<{ text: string; languageCode: string }> = [];
    vi.stubGlobal(
      'fetch',
      vi.fn(async (_url: string, init?: RequestInit) => {
        const body = JSON.parse(String(init?.body ?? '{}')) as {
          text: string;
          languageCode: string;
        };
        cloudRequests.push(body);
        return new Response(
          JSON.stringify({
            available: true,
            audio: btoa('mp3'),
            mimeType: 'audio/mpeg',
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }),
    );

    // 1. Audio 再生中に 2 件目を追加しても pause されず、1 件目の onended 後にのみ 2 件目が再生される
    const events: string[] = [];
    const p1 = speakCareText('1番目の発話', {
      lang: 'ja-JP',
      onEnd: () => events.push('end-1'),
    });
    await expect(p1).resolves.toBe('cloud');

    const p2 = speakCareText('2番目の発話', {
      lang: 'yue-Hant-HK',
      onEnd: () => events.push('end-2'),
    });
    await Promise.resolve();
    expect(audioInstances[0]!.pause).not.toHaveBeenCalled();
    expect(cloudRequests).toHaveLength(1);
    expect(audioInstances).toHaveLength(1);

    audioInstances[0]!.onended?.();
    await expect(p2).resolves.toBe('cloud');
    expect(cloudRequests).toMatchObject([
      { text: '1番目の発話', languageCode: 'ja-JP' },
      { text: '2番目の発話', languageCode: 'yue-HK' },
    ]);
    expect(events).toEqual(['end-1']);

    // 2. interrupt: true（手動再生ボタン）時は即座に停止・キュー破棄して優先再生する
    const p3 = speakCareText('待機中の発話', {
      lang: 'ja-JP',
      onEnd: () => events.push('end-3'),
    });
    const pInterrupt = speakCareText('手動再生の発話', {
      lang: 'yue-Hant-HK',
      interrupt: true,
    });
    await expect(p3).resolves.toBe('none');
    await expect(pInterrupt).resolves.toBe('cloud');
    expect(audioInstances[0]!.pause).toHaveBeenCalledTimes(1);
    expect(cloudRequests[2]).toMatchObject({ text: '手動再生の発話', languageCode: 'yue-HK' });
    audioInstances[0]!.onended?.();

    // 3. stopCareSpeech()（TTS OFF ボタン）で再生中停止・キュークリアする
    const pActive = speakCareText('停止対象1', { lang: 'ja-JP' });
    await expect(pActive).resolves.toBe('cloud');
    const pQueued = speakCareText('停止対象2', { lang: 'ja-JP' });
    stopCareSpeech();
    await expect(pQueued).resolves.toBe('none');
    expect(audioInstances[0]!.pause).toHaveBeenCalledTimes(2);
    expect(cloudRequests).toHaveLength(4);

    // 4. 端末 speechSynthesis フォールバック時も cancel で割り込まず onend 後に次を再生する
    vi.unstubAllGlobals();
    const spokenUtterances: Array<{ text: string; lang: string; onend: (() => void) | null }> = [];
    const synthCancel = vi.fn();
    vi.stubGlobal('SpeechSynthesisUtterance', class {
      text: string;
      lang = '';
      rate = 1;
      onstart: (() => void) | null = null;
      onend: (() => void) | null = null;
      onerror: (() => void) | null = null;
      constructor(t: string) {
        this.text = t;
      }
    });
    vi.stubGlobal('speechSynthesis', {
      cancel: synthCancel,
      speak: vi.fn((u: { text: string; lang: string; onend: (() => void) | null }) => {
        spokenUtterances.push(u);
      }),
      getVoices: () => [],
    });

    const d1 = speakCareText('請問邊度唔舒服？', { lang: 'yue-Hant-HK' });
    await expect(d1).resolves.toBe('device');
    const d2 = speakCareText('本日はどのような症状ですか？', { lang: 'ja-JP' });
    await Promise.resolve();
    expect(synthCancel).not.toHaveBeenCalled();
    expect(spokenUtterances).toHaveLength(1);
    expect(spokenUtterances[0]?.lang).toBe('zh-HK');

    spokenUtterances[0]!.onend?.();
    await expect(d2).resolves.toBe('device');
    expect(spokenUtterances).toHaveLength(2);
    expect(spokenUtterances[1]?.text).toBe('本日はどのような症状ですか？');
    expect(spokenUtterances[1]?.lang).toBe('ja-JP');
    stopCareSpeech();
  });

  it('Step 0（症状入力）: タップ切替（トグル）で /api/stt へ送信して入力欄へ追記し、トリアージを自動送信しない', async () => {
    saveUserLocale('yue-Hant-HK');
    const { trackStop } = installMockMediaRecorder();

    const sttLangs: string[] = [];
    const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
      if (url.includes('/api/stt')) {
        const form = init?.body as FormData;
        sttLangs.push(String(form.get('languageCode')));
        return new Response(
          JSON.stringify({
            ok: true,
            available: true,
            transcript: '尋晚開始喉嚨痛同發燒',
            languageCode: 'yue-Hant-HK',
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }
      throw new Error(`unexpected fetch to ${url}`);
    });
    vi.stubGlobal('fetch', fetchMock);

    const onProceed = vi.fn();
    render(
      <UserLanguageProvider>
        <Step0TriageView initialSymptoms="有點頭痛" onProceedToStep1={onProceed} />
      </UserLanguageProvider>,
    );

    const micBtn = screen.getByTestId('step0-voice-input-button');
    expect(micBtn.getAttribute('aria-pressed')).toBe('false');

    // 1回目タップ（短押下）：録音開始し、pointerUp しても停止せずトグル待機する
    await act(async () => {
      fireEvent.pointerDown(micBtn, { pointerType: 'touch', button: 0 });
      fireEvent.pointerUp(micBtn);
      await Promise.resolve();
    });

    expect(micBtn.getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByTestId('step0-voice-notice').textContent).toContain('錄音中');

    // 2回目タップ：録音停止＆/api/stt文字起こし実行
    await act(async () => {
      fireEvent.pointerDown(micBtn, { pointerType: 'touch', button: 0 });
      fireEvent.pointerUp(micBtn);
    });

    await waitFor(() => {
      const textarea = screen.getByTestId('step0-symptoms-input') as HTMLTextAreaElement;
      expect(textarea.value).toBe('有點頭痛 尋晚開始喉嚨痛同發燒');
    });

    expect(sttLangs).toEqual(['yue-Hant-HK']);
    expect(trackStop).toHaveBeenCalledTimes(1);
    // ワンクッション確認：トリアージAPIは自動実行されず編集状態のまま保たれる
    expect(screen.queryByTestId('wizard-step-1')).toBeNull();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(onProceed).not.toHaveBeenCalled();
  });

  it('Step 4（模擬通話チャット）: 600ms以上の長押し（Push-to-Talk）後に指を離すと自動で文字起こしし、チャットを自動送信せず入力欄で修正可能にする', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    saveUserLocale('ko-KR');
    installMockMediaRecorder();

    const fetchMock = vi.fn(async (url: string) => {
      if (url.includes('/api/tts')) {
        return new Response(JSON.stringify({ available: false, reason: 'not_configured' }), {
          status: 200,
        });
      }
      if (url.includes('/api/sandbox-reception')) {
        return new Response(
          JSON.stringify({
            receptionistJa: '明日の午前10時30分はいかがでしょうか？',
            receptionistEn: '내일 오전 10시 30분은 어떠신가요?',
            isReservationConfirmed: false,
            suggestions: [],
            ai: { source: 'fallback', reason: 'not_configured' },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }
      if (url.includes('/api/stt')) {
        return new Response(
          JSON.stringify({
            ok: true,
            available: true,
            transcript: '내일 오전 10시 30분으로 부탁합니다',
            languageCode: 'ko-KR',
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }
      return new Response('{}', { status: 200 });
    });
    vi.stubGlobal('fetch', fetchMock);

    render(
      <UserLanguageProvider>
        <SandboxCallView intent="목이 아픕니다" voice="female" onExit={vi.fn()} />
      </UserLanguageProvider>,
    );

    await waitFor(() => {
      expect(screen.getByText(/내일 오전 10시 30분은 어떠신가요/)).toBeTruthy();
    });

    const micBtn = screen.getByTestId('sandbox-voice-input-button');

    // 長押し（650ms）して離す
    await act(async () => {
      fireEvent.pointerDown(micBtn, { pointerType: 'touch', button: 0 });
      await vi.advanceTimersByTimeAsync(650);
    });
    expect(micBtn.getAttribute('aria-pressed')).toBe('true');

    await act(async () => {
      fireEvent.pointerUp(micBtn);
    });

    await waitFor(() => {
      const input = document.getElementById('sandbox-free-input') as HTMLInputElement;
      expect(input.value).toBe('내일 오전 10시 30분으로 부탁합니다');
    });

    // 自動送信されていないこと（/api/sandbox-reception は初回挨拶の1回のみ）
    const receptionCalls = fetchMock.mock.calls.filter((call) =>
      String(call[0]).includes('/api/sandbox-reception'),
    );
    expect(receptionCalls).toHaveLength(1);
  });

  it('対面診察パネル（/consult）: マイク権限拒否時は控えめな案内を表示しつつキーボード入力を妨げず、文字起こし成功時は追記後に確認送信できる', async () => {
    saveUserLocale('fr-FR');
    const { getUserMedia } = installMockMediaRecorder({ rejectPermission: true });

    const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
      if (url.includes('/api/tts')) {
        return new Response(JSON.stringify({ available: false, reason: 'not_configured' }), {
          status: 200,
        });
      }
      if (url.includes('/api/consult')) {
        const body = JSON.parse(String(init?.body ?? '{}')) as { action?: string };
        if (body.action === 'simulate_doctor') {
          return new Response(
            JSON.stringify({
              doctorJa: 'いつ頃から症状がありますか？',
              doctorEn: 'Depuis quand avez-vous ces symptômes ?',
              suggestions: [],
              ai: { source: 'fallback', reason: 'not_configured' },
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          );
        }
        return new Response(
          JSON.stringify({
            japaneseMedicalText: '昨晩から喉の痛みがあります。',
            englishText: 'J’ai mal à la gorge depuis hier soir.',
            ai: { source: 'fallback', reason: 'not_configured' },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }
      if (url.includes('/api/stt')) {
        return new Response(
          JSON.stringify({
            ok: true,
            available: true,
            transcript: 'et j’ai 38 degrés de fièvre',
            languageCode: 'fr-FR',
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }
      return new Response('{}', { status: 200 });
    });
    vi.stubGlobal('fetch', fetchMock);

    render(<FaceToFaceConsultPage />);

    fireEvent.click(screen.getByTestId('consult-setup-next-button'));
    await act(async () => {
      fireEvent.click(screen.getByTestId('start-consult-button'));
    });

    await waitFor(() => {
      expect(screen.getByTestId('consult-voice-input-button')).toBeTruthy();
    });

    // 1. 権限拒否時：控えめな案内が出るが、入力欄は通常通り編集できること
    const consultMic = screen.getByTestId('consult-voice-input-button');
    await act(async () => {
      fireEvent.click(consultMic);
    });

    await waitFor(() => {
      expect(screen.getByTestId('consult-voice-notice').textContent).toContain('microphone');
    });
    expect(getUserMedia).toHaveBeenCalledTimes(1);

    const inputEl = screen.getByLabelText('Message destiné au médecin') as HTMLInputElement;
    fireEvent.change(inputEl, { target: { value: 'J’ai mal à la gorge' } });
    expect(inputEl.value).toBe('J’ai mal à la gorge');

    // 2. マイク許可ありに切替え、トグル録音で入力欄に追記され自動送信されないこと
    installMockMediaRecorder({ rejectPermission: false });
    await act(async () => {
      fireEvent.pointerDown(consultMic, { pointerType: 'mouse', button: 0 });
      fireEvent.pointerUp(consultMic);
    });
    expect(consultMic.getAttribute('aria-pressed')).toBe('true');

    await act(async () => {
      fireEvent.pointerDown(consultMic, { pointerType: 'mouse', button: 0 });
      fireEvent.pointerUp(consultMic);
    });

    await waitFor(() => {
      expect(inputEl.value).toBe('J’ai mal à la gorge et j’ai 38 degrés de fièvre');
    });
  });
});

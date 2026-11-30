// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import FaceToFaceConsultPage from '@/app/consult/page';
import EchoBridgeCareHomePage from '@/app/page';
import { resetCareSpeechCache } from '@/lib/careSpeech';
import {
  clearSavedConsultations,
  clearSavedReservations,
  saveConsultationRecord,
} from '@/lib/careStorage';
import { SANDBOX_CLINIC } from '@/lib/careTypes';
import { clearCustomPhrases } from '@/lib/customPhrases';
import { resetGuideStoreForTests } from '@/lib/guideStore';
import { resetHomeHubStoreForTests } from '@/lib/homeReset';
import { clearUserLanguage, saveUserLocale } from '@/lib/userLanguage';

class FakeAudio {
  static instances: FakeAudio[] = [];
  src: string;
  onplaying: (() => void) | null = null;
  onended: (() => void) | null = null;
  onerror: (() => void) | null = null;
  pause = vi.fn();
  play = vi.fn(async () => {
    this.onplaying?.();
  });

  constructor(src = '') {
    this.src = src;
    FakeAudio.instances.push(this);
  }

  finish() {
    this.onended?.();
  }
}

class FakeMediaRecorder {
  static instances: FakeMediaRecorder[] = [];
  static isTypeSupported = vi.fn(() => true);
  state: 'inactive' | 'recording' = 'inactive';
  mimeType: string;
  ondataavailable: ((event: { data: Blob }) => void) | null = null;
  onstop: (() => void | Promise<void>) | null = null;
  onerror: (() => void) | null = null;

  constructor(_stream: MediaStream, options?: { mimeType?: string }) {
    this.mimeType = options?.mimeType ?? 'audio/webm';
    FakeMediaRecorder.instances.push(this);
  }

  start() {
    this.state = 'recording';
  }

  stop() {
    this.state = 'inactive';
    this.ondataavailable?.({ data: new Blob(['voice-bytes'], { type: this.mimeType }) });
    void this.onstop?.();
  }
}

describe('EchoBridge Care 最終仕上げ5項目（UIテスト）', () => {
  const originalScrollIntoView = Element.prototype.scrollIntoView;
  const originalMediaDevices = navigator.mediaDevices;

  beforeEach(() => {
    FakeAudio.instances = [];
    FakeMediaRecorder.instances = [];
    window.history.replaceState(null, '', '/');
    window.sessionStorage.clear();
    window.localStorage.clear();
    resetHomeHubStoreForTests();
    resetGuideStoreForTests();
    resetCareSpeechCache();
    clearSavedConsultations();
    clearSavedReservations();
    clearCustomPhrases();
    clearUserLanguage();

    vi.stubGlobal('Audio', FakeAudio);
    vi.stubGlobal('MediaRecorder', FakeMediaRecorder);
    vi.stubGlobal('URL', {
      ...URL,
      createObjectURL: vi.fn(() => 'blob:mock-audio'),
      revokeObjectURL: vi.fn(),
    });
    vi.stubGlobal('scrollTo', vi.fn());
    Element.prototype.scrollIntoView = vi.fn();
  });

  afterEach(() => {
    cleanup();
    Element.prototype.scrollIntoView = originalScrollIntoView;
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: originalMediaDevices,
    });
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('Req 2: 対面診察で医師の手入力・音声入力確定時に患者言語テキスト＆患者TTS言語コードでFIFO自動再生される（手動再生時はinterrupt）', async () => {
    saveUserLocale('yue-Hant-HK');

    const ttsCalls: Array<{ text: string; languageCode: string; voice?: string }> = [];
    let simulateCount = 0;

    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: {
        getUserMedia: vi.fn(async () => ({
          getTracks: () => [{ stop: vi.fn() }],
        })),
      },
    });

    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = typeof input === 'string' ? input : String(input);
        if (url === '/api/tts') {
          const payload = JSON.parse(String(init?.body ?? '{}')) as {
            text: string;
            languageCode: string;
            voice?: string;
          };
          ttsCalls.push(payload);
          return new Response(
            JSON.stringify({
              ok: true,
              available: true,
              audioContent: 'SUQz',
              mimeType: 'audio/mpeg',
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          );
        }

        if (url === '/api/stt') {
          return new Response(
            JSON.stringify({
              ok: true,
              available: true,
              transcript: '喉の痛みはありますか？',
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          );
        }

        if (url === '/api/consult') {
          const payload = JSON.parse(String(init?.body ?? '{}')) as {
            action?: string;
            doctorJapaneseText?: string;
          };
          if (payload.action === 'simulate_doctor') {
            simulateCount += 1;
            return new Response(
              JSON.stringify({
                doctorJa: `本日はどのような症状でしょうか？(${simulateCount})`,
                doctorEn: '今日有咩唔舒服？',
                suggestions: [],
                ai: { source: 'fallback', reason: 'not_configured' },
              }),
              { status: 200, headers: { 'Content-Type': 'application/json' } },
            );
          }
          if (payload.action === 'doctor_speech') {
            const ja = payload.doctorJapaneseText ?? '';
            const yue =
              ja.includes('お熱')
                ? '幾時開始發燒㗎？'
                : ja.includes('アレルギー')
                  ? '有無藥物敏感？'
                  : '有無喉嚨痛？';
            return new Response(
              JSON.stringify({
                doctorJa: ja,
                doctorEn: yue,
                suggestions: [],
                ai: { source: 'gemini', model: 'gemini-3.5-flash-lite' },
              }),
              { status: 200, headers: { 'Content-Type': 'application/json' } },
            );
          }
        }

        return new Response(JSON.stringify({ ok: false }), { status: 404 });
      }),
    );

    render(<FaceToFaceConsultPage />);
    fireEvent.click(screen.getByTestId('consult-setup-next-button'));
    fireEvent.click(screen.getByTestId('start-consult-button'));

    await waitFor(() => {
      expect(screen.getByTestId('consult-step-2')).toBeTruthy();
      expect(FakeAudio.instances.length).toBe(1);
    });

    // 初回問診デモ音声を完了させる
    await act(async () => {
      FakeAudio.instances[0]!.finish();
    });

    // 1) 医師の手入力（Enter確定）で患者言語（広東語 yue-HK）の自動TTSが発火
    fireEvent.click(screen.getByTestId('doctor-manual-toggle-button'));
    const manualInput = screen.getByTestId('doctor-manual-input') as HTMLInputElement;
    fireEvent.change(manualInput, { target: { value: 'お熱はいつからありますか？' } });
    fireEvent.keyDown(manualInput, { key: 'Enter', code: 'Enter' });

    await waitFor(() => {
      expect(ttsCalls).toHaveLength(2);
    });
    expect(ttsCalls[1]).toEqual({
      text: '幾時開始發燒㗎？',
      languageCode: 'yue-HK',
      voice: 'male',
    });

    // 2) 再生中に2件目の医師手入力（送信ボタン確定）を行っても FIFO キューにより割り込み pause() されない
    fireEvent.click(screen.getByTestId('doctor-manual-toggle-button'));
    const manualInput2 = screen.getByTestId('doctor-manual-input') as HTMLInputElement;
    fireEvent.change(manualInput2, { target: { value: '薬のアレルギーはありますか？' } });
    fireEvent.click(screen.getByTestId('doctor-manual-send-button'));

    await waitFor(() => {
      expect(screen.getByText(/有無藥物敏感？/)).toBeTruthy();
    });
    expect(FakeAudio.instances[0]!.pause).not.toHaveBeenCalled();
    expect(ttsCalls).toHaveLength(2);

    // 1件目の再生終了後に2件目が自動再生される
    await act(async () => {
      FakeAudio.instances[0]!.finish();
    });
    await waitFor(() => {
      expect(ttsCalls).toHaveLength(3);
    });
    expect(ttsCalls[2]).toEqual({
      text: '有無藥物敏感？',
      languageCode: 'yue-HK',
      voice: 'male',
    });

    // 3) 手動「再生」ボタン押下時は明示的に interrupt: true となり、再生中の音声を pause() して優先再生する
    const userReplayButtons = document.querySelectorAll<HTMLElement>(
      '[data-testid^="consult-replay-user-lang-"]',
    );
    expect(userReplayButtons.length).toBeGreaterThan(0);
    fireEvent.click(userReplayButtons[0]!);
    expect(FakeAudio.instances[0]!.pause).toHaveBeenCalledTimes(1);
    await waitFor(() => {
      expect(ttsCalls).toHaveLength(4);
    });
    await act(async () => {
      FakeAudio.instances[0]!.finish();
    });

    // 4) 医師の音声入力 → STT確定 → 送信ボタン確定 でも患者言語（yue-HK）で自動TTSされる
    const voiceBtn = screen.getByTestId('doctor-voice-input-button');
    fireEvent.click(voiceBtn);
    await waitFor(() => {
      expect(FakeMediaRecorder.instances.length).toBe(1);
      expect(voiceBtn.getAttribute('aria-pressed')).toBe('true');
    });
    fireEvent.click(voiceBtn);
    await waitFor(() => {
      const inputEl = screen.getByTestId('doctor-manual-input') as HTMLInputElement;
      expect(inputEl.value).toBe('喉の痛みはありますか？');
    });
    fireEvent.click(screen.getByTestId('doctor-manual-send-button'));

    await waitFor(() => {
      expect(ttsCalls).toHaveLength(5);
    });
    expect(ttsCalls[4]).toEqual({
      text: '有無喉嚨痛？',
      languageCode: 'yue-HK',
      voice: 'male',
    });
  });

  it('Req 2: 海外受診モード（患者: ja-JP × 医師: yue-Hant-HK）では医師入力確定時に患者言語 ja-JP で自動TTS再生される', async () => {
    saveUserLocale('yue-Hant-HK');
    const ttsCalls: Array<{ text: string; languageCode: string }> = [];

    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = typeof input === 'string' ? input : String(input);
        if (url === '/api/tts') {
          const payload = JSON.parse(String(init?.body ?? '{}')) as {
            text: string;
            languageCode: string;
          };
          ttsCalls.push(payload);
          return new Response(
            JSON.stringify({ ok: true, available: true, audioContent: 'SUQz', mimeType: 'audio/mpeg' }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          );
        }
        if (url === '/api/consult') {
          const payload = JSON.parse(String(init?.body ?? '{}')) as { action?: string };
          if (payload.action === 'simulate_doctor') {
            return new Response(
              JSON.stringify({
                doctorJa: '本日はどのような症状ですか？',
                doctorEn: '今日有咩唔舒服？',
                suggestions: [],
              }),
              { status: 200, headers: { 'Content-Type': 'application/json' } },
            );
          }
          if (payload.action === 'doctor_speech') {
            return new Response(
              JSON.stringify({
                doctorJa: '発熱はいつからですか？',
                doctorEn: '幾時開始發燒㗎？',
                suggestions: [],
              }),
              { status: 200, headers: { 'Content-Type': 'application/json' } },
            );
          }
        }
        return new Response(JSON.stringify({ ok: false }), { status: 404 });
      }),
    );

    render(<FaceToFaceConsultPage />);
    fireEvent.click(screen.getByTestId('lang-pair-ja_en'));
    fireEvent.click(screen.getByTestId('consult-setup-next-button'));
    fireEvent.click(screen.getByTestId('start-consult-button'));

    await waitFor(() => {
      expect(screen.getByTestId('consult-step-2')).toBeTruthy();
      expect(FakeAudio.instances.length).toBe(1);
    });
    expect(ttsCalls[0]?.languageCode).toBe('yue-HK');

    await act(async () => {
      FakeAudio.instances[0]!.finish();
    });

    fireEvent.click(screen.getByTestId('doctor-manual-toggle-button'));
    fireEvent.change(screen.getByTestId('doctor-manual-input'), {
      target: { value: '幾時開始發燒㗎？' },
    });
    fireEvent.click(screen.getByTestId('doctor-manual-send-button'));

    await waitFor(() => {
      expect(ttsCalls).toHaveLength(2);
    });
    expect(ttsCalls[1]).toMatchObject({
      text: '発熱はいつからですか？',
      languageCode: 'ja-JP',
    });
  });

  it('Req 3: 保存済み診察履歴一覧とサマリーカードで日時が 24時間表記 YYYY/MM/DD HH:mm で表示される', () => {
    saveConsultationRecord({
      id: 'cons-legacy-2',
      createdAt: '2026-11-25',
      clinicName: '丸の内医院',
      clinicAddress: '東京都千代田区丸の内1-1-1',
      userLanguage: 'ja',
      userLocale: 'ja-JP',
      turns: [],
      summary: {
        chiefComplaint: '頭痛',
        diagnosticPoints: ['所見：軽度頭痛'],
        prescriptionsAndInstructions: ['休息'],
        followUp: {
          spokenText: null,
          recommendedDate: null,
          recommendedStartTime: '',
          title: '',
          details: '',
        },
        ai: { source: 'fallback', reason: 'not_configured' },
      },
    });
    saveConsultationRecord({
      id: 'cons-iso-1',
      createdAt: '2026-11-28T20:45:00',
      clinicName: '東京テストクリニック',
      clinicAddress: '東京都千代田区丸の内1-9-1',
      userLanguage: 'ja',
      userLocale: 'ja-JP',
      turns: [],
      summary: {
        chiefComplaint: '発熱と喉の痛み',
        diagnosticPoints: ['所見：咽頭発赤'],
        prescriptionsAndInstructions: ['水分補給'],
        followUp: {
          spokenText: null,
          recommendedDate: null,
          recommendedStartTime: '',
          title: '',
          details: '',
        },
        ai: { source: 'fallback', reason: 'not_configured' },
      },
    });

    render(<FaceToFaceConsultPage />);

    const timestamps = screen.getAllByTestId('saved-consultation-timestamp');
    expect(timestamps.map((el) => el.textContent?.trim())).toEqual([
      '2026/11/28 20:45',
      '2026/11/25',
    ]);

    fireEvent.click(timestamps[0]!.closest('button')!);
    expect(screen.getByTestId('summary-recorded-at').textContent).toContain('2026/11/28 20:45');
  });

  it('Req 4: 対面診察クイック返信の「いいえ」直後に「わかりました」／「明白晒」が表示されクリックで送信・表示される', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL) => {
        const url = typeof input === 'string' ? input : String(input);
        if (url === '/api/consult') {
          return new Response(
            JSON.stringify({
              doctorJa: 'お薬のアレルギーはありますか？',
              doctorEn: '有無藥物敏感？',
              suggestions: [],
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          );
        }
        return new Response(JSON.stringify({ ok: false }), { status: 404 });
      }),
    );

    const jaView = render(<FaceToFaceConsultPage />);
    fireEvent.click(screen.getByTestId('consult-setup-next-button'));
    fireEvent.click(screen.getByTestId('start-consult-button'));
    await waitFor(() => {
      expect(screen.getByTestId('consult-step-2')).toBeTruthy();
    });

    const quickBarJa = screen.getByTestId('consult-quick-phrases-scroll-container');
    const chipsJa = within(quickBarJa).getAllByRole('button');
    expect(chipsJa[0]!.textContent).toBe('はい');
    expect(chipsJa[1]!.textContent).toBe('いいえ');
    expect(chipsJa[2]!.textContent).toBe('わかりました');

    fireEvent.click(chipsJa[2]!);
    expect(screen.getByTestId('doctor-patient-message').textContent).toBe('わかりました');
    jaView.unmount();

    saveUserLocale('yue-Hant-HK');
    render(<FaceToFaceConsultPage />);
    fireEvent.click(screen.getByTestId('consult-setup-next-button'));
    fireEvent.click(screen.getByTestId('start-consult-button'));
    await waitFor(() => {
      expect(screen.getByTestId('consult-step-2')).toBeTruthy();
    });

    const quickBarYue = screen.getByTestId('consult-quick-phrases-scroll-container');
    const chipsYue = within(quickBarYue).getAllByRole('button');
    expect(chipsYue[1]!.textContent).toBe('無／唔係');
    expect(chipsYue[2]!.textContent).toBe('明白晒');
  });

  it('Req 5: Step 0・1・2・3 で必須項目未入力のまま次へを押すと多言語フロートトースト・赤枠強調・自動スクロール＆フォーカスが連動する', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL) => {
        const url = typeof input === 'string' ? input : String(input);
        if (url === '/api/clinic-search') {
          return new Response(
            JSON.stringify({
              organizedSymptoms: '発熱',
              recommendedDepartments: ['内科'],
              urgencyNote: '早めの受診をご検討ください',
              suggestedIntent: '初診予約をお願いします。',
              clinics: [SANDBOX_CLINIC],
              ai: { source: 'fallback', reason: 'not_configured' },
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          );
        }
        return new Response(JSON.stringify({ ok: false }), { status: 503 });
      }),
    );

    const view = render(<EchoBridgeCareHomePage />);

    // Step 0: 空のまま緊急度判定を押すとフローティングトースト + 赤枠 + スクロール + フォーカス
    fireEvent.click(screen.getByTestId('hub-card-triage'));
    fireEvent.click(screen.getByTestId('step0-run-triage-button'));

    const step0Toast = screen.getByTestId('step0-validation-toast');
    expect(step0Toast.getAttribute('role')).toBe('alert');
    expect(step0Toast.textContent).toContain('症状');
    const step0Input = screen.getByTestId('step0-symptoms-input') as HTMLTextAreaElement;
    expect(step0Input.getAttribute('aria-invalid')).toBe('true');
    expect(step0Input.className).toContain('border-danger');
    expect(Element.prototype.scrollIntoView).toHaveBeenCalled();
    expect(document.activeElement).toBe(step0Input);

    // 入力開始で警告が消える
    fireEvent.change(step0Input, { target: { value: '38度の発熱と喉の痛みがあります' } });
    expect(screen.queryByTestId('step0-validation-toast')).toBeNull();
    expect(step0Input.getAttribute('aria-invalid')).toBeNull();

    // Step 0 完了 -> Step 1 へ
    fireEvent.click(screen.getByTestId('step0-run-triage-button'));
    await waitFor(() => {
      expect(screen.getByTestId('triage-proceed-step1-button')).toBeTruthy();
    });
    fireEvent.click(screen.getByTestId('triage-proceed-step1-button'));
    expect(screen.getByTestId('wizard-step-1')).toBeTruthy();

    // Step 1: エリア・第1希望日時が空のまま次へ -> 両方の項目名をトースト列挙 + 赤枠 + 先頭未入力へフォーカス
    fireEvent.click(screen.getByTestId('wizard-step1-next'));
    const step1Toast = screen.getByTestId('wizard-validation-toast');
    expect(step1Toast.textContent).toContain('希望エリア');
    expect(step1Toast.textContent).toContain('第1希望日時');

    const areaInput = screen.getByTestId('wizard-area-input') as HTMLInputElement;
    const slot0Input = screen.getByTestId('preferred-slot-0') as HTMLInputElement;
    const timingSection = screen.getByTestId('unified-preferred-timing-section');
    expect(areaInput.getAttribute('aria-invalid')).toBe('true');
    expect(areaInput.className).toContain('border-danger');
    expect(slot0Input.getAttribute('aria-invalid')).toBe('true');
    expect(slot0Input.className).toContain('border-danger');
    expect(timingSection.className).toContain('border-danger');
    expect(document.activeElement).toBe(areaInput);

    // エリアを選択するとトーストが消え、残り第1希望日時だけ未入力状態で次へを押すと第1希望日時へフォーカス
    fireEvent.click(screen.getByTestId('area-preset-chip-0'));
    expect(screen.queryByTestId('wizard-validation-toast')).toBeNull();

    fireEvent.click(screen.getByTestId('wizard-step1-next'));
    const slotToast = screen.getByTestId('wizard-validation-toast');
    expect(slotToast.textContent).toContain('第1希望日時');
    expect(slotToast.textContent).not.toContain('希望エリア');
    expect(document.activeElement).toBe(slot0Input);

    fireEvent.click(screen.getByTestId('slot-preset-chip-0'));
    expect(screen.queryByTestId('wizard-validation-toast')).toBeNull();

    // Step 2 へ進み、クリニック未選択のまま次へ -> トースト + クリニック一覧赤枠 + 選択ボタンへフォーカス
    fireEvent.click(screen.getByTestId('wizard-step1-next'));
    await waitFor(() => {
      expect(screen.getByTestId('wizard-step-2')).toBeTruthy();
    });

    fireEvent.click(screen.getByTestId('wizard-step2-next'));
    const step2Toast = screen.getByTestId('wizard-validation-toast');
    expect(step2Toast.textContent).toContain('受診する病院');
    expect(screen.getByTestId('step2-clinic-error')).toBeTruthy();
    expect(screen.getByTestId('step2-clinic-list').className).toContain('border-danger');
    expect(document.activeElement).toBe(screen.getByTestId('select-sandbox-clinic-button'));

    // クリニック選択 -> Step 3 へ
    fireEvent.click(screen.getByTestId('select-sandbox-clinic-button'));
    expect(screen.getByTestId('wizard-step-3')).toBeTruthy();

    // Step 3: 医療機関名と最初に伝える用件を空にして次へ -> トースト列挙 + 赤枠 + 先頭フォーカス
    const partnerInput = document.getElementById('wizard-partner-name') as HTMLInputElement;
    const intentInput = document.getElementById('wizard-intent') as HTMLTextAreaElement;
    fireEvent.change(partnerInput, { target: { value: '' } });
    fireEvent.change(intentInput, { target: { value: '' } });
    fireEvent.click(screen.getByTestId('wizard-step3-start-call'));

    const step3Toast = screen.getByTestId('wizard-validation-toast');
    expect(step3Toast.textContent).toContain('医療機関名');
    expect(step3Toast.textContent).toContain('最初に伝える用件');
    expect(partnerInput.getAttribute('aria-invalid')).toBe('true');
    expect(partnerInput.className).toContain('border-danger');
    expect(intentInput.getAttribute('aria-invalid')).toBe('true');
    expect(intentInput.className).toContain('border-danger');
    expect(document.activeElement).toBe(partnerInput);

    fireEvent.change(partnerInput, { target: { value: 'テストクリニック' } });
    expect(screen.queryByTestId('wizard-validation-toast')).toBeNull();
    view.unmount();

    // 非日本語ロケール（简体中文）でトースト文言が中国語で表示されること
    saveUserLocale('cmn-Hans-CN');
    render(<EchoBridgeCareHomePage />);
    fireEvent.click(screen.getByTestId('hub-card-triage'));
    fireEvent.click(screen.getByTestId('step0-run-triage-button'));
    const zhToast = screen.getByTestId('step0-validation-toast');
    expect(zhToast.textContent).toContain('请填写以下必填项');
    expect(zhToast.textContent).toContain('症状');
  });
});

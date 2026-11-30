// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import FaceToFaceConsultPage from '@/app/consult/page';
import EchoBridgeCareHomePage from '@/app/page';
import { AiStatusBadge } from '@/components/AiStatusBadge';
import { AppointmentReviewCard } from '@/components/AppointmentReviewCard';
import { CareAiModeBadge } from '@/components/CareAiModeBadge';
import { LanguageSelector } from '@/components/LanguageSelector';
import { PolishReviewPanel } from '@/components/PolishReviewPanel';
import { SandboxCallView } from '@/components/SandboxCallView';
import { MobileFrameProvider } from '@/contexts/MobileFrameContext';
import { UserLanguageProvider } from '@/contexts/UserLanguageContext';
import { resetCareSpeechCache } from '@/lib/careSpeech';
import { clearSavedConsultations, clearSavedReservations } from '@/lib/careStorage';
import { clearCustomPhrases } from '@/lib/customPhrases';
import { resetHomeHubStoreForTests } from '@/lib/homeReset';
import { SHARED_UI_COPY_6, SANDBOX_QUICK_PHRASES_6 } from '@/lib/multilingual6Copy';
import {
  SUPPORTED_LOCALES,
  clearUserLanguage,
  saveUserLocale,
  type SupportedLocale,
} from '@/lib/userLanguage';
import { FakeWebSocket } from '../helpers/fakeWebSocket';

describe('EchoBridge Care 最終調整5項目（UI統合テスト）', () => {
  beforeEach(() => {
    FakeWebSocket.instances = [];
    vi.stubGlobal('WebSocket', FakeWebSocket);
    window.history.replaceState(null, '', '/');
    window.sessionStorage.clear();
    window.localStorage.clear();
    resetHomeHubStoreForTests();
    resetCareSpeechCache();
    clearSavedConsultations();
    clearSavedReservations();
    clearCustomPhrases();
    clearUserLanguage();
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it('Item 1: 言語選択カードが 🇨🇳 简体中文 / 普通话 と 🇭🇰 繁體中文 / 廣東話 の2行レイアウト（whitespace-nowrap）で統一表示される', () => {
    render(
      <UserLanguageProvider>
        <LanguageSelector />
      </UserLanguageProvider>,
    );

    const cnPrimary = screen.getByTestId('lang-option-primary-cmn-Hans-CN');
    const cnSub = screen.getByTestId('lang-option-sub-cmn-Hans-CN');
    expect(cnPrimary.textContent).toBe('🇨🇳 简体中文');
    expect(cnSub.textContent).toBe('普通话');
    expect(cnPrimary.className).toContain('whitespace-nowrap');
    expect(cnSub.className).toContain('whitespace-nowrap');

    const hkPrimary = screen.getByTestId('lang-option-primary-yue-Hant-HK');
    const hkSub = screen.getByTestId('lang-option-sub-yue-Hant-HK');
    expect(hkPrimary.textContent).toBe('🇭🇰 繁體中文');
    expect(hkSub.textContent).toBe('廣東話');
    expect(hkPrimary.className).toContain('whitespace-nowrap');
    expect(hkSub.className).toContain('whitespace-nowrap');

    for (const locale of SUPPORTED_LOCALES) {
      expect(screen.getByTestId(`lang-option-${locale}`).className).toContain('flex-col');
      expect(screen.getByTestId(`lang-option-primary-${locale}`).className).toContain(
        'whitespace-nowrap',
      );
    }
  });

  it('Item 2: Step 1 希望日時が第1→第2→第3の上詰めで入り、再クリック解除・行×削除・すべてクリア・曜日＋時間帯選択が機能する', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response(JSON.stringify({}), { status: 500 })),
    );
    render(<EchoBridgeCareHomePage />);
    fireEvent.click(screen.getByTestId('hub-card-triage'));
    fireEvent.click(screen.getByTestId('step0-fill-standard-button'));
    fireEvent.click(screen.getByTestId('step0-run-triage-button'));
    await waitFor(() => {
      expect(screen.getByTestId('triage-proceed-step1-button')).toBeTruthy();
    });
    fireEvent.click(screen.getByTestId('triage-proceed-step1-button'));
    expect(screen.getByTestId('wizard-step-1')).toBeTruthy();

    const slot0 = () => (screen.getByTestId('preferred-slot-0') as HTMLInputElement).value;
    const slot1 = () => (screen.getByTestId('preferred-slot-1') as HTMLInputElement).value;
    const slot2 = () => (screen.getByTestId('preferred-slot-2') as HTMLInputElement).value;

    // 初期状態は空で勝手に入らないこと
    expect([slot0(), slot1(), slot2()]).toEqual(['', '', '']);

    // 1つ目→2つ目→3つ目の順に上から埋まること
    fireEvent.click(screen.getByTestId('slot-preset-chip-0'));
    fireEvent.click(screen.getByTestId('slot-preset-chip-2'));
    fireEvent.click(screen.getByTestId('slot-preset-chip-4'));
    const first = slot0();
    const second = slot1();
    const third = slot2();
    expect(first).toBeTruthy();
    expect(second).toBeTruthy();
    expect(third).toBeTruthy();

    // 1つ目を再クリックで解除すると2・3番目が上から詰まること
    fireEvent.click(screen.getByTestId('slot-preset-chip-0'));
    expect(slot0()).toBe(second);
    expect(slot1()).toBe(third);
    expect(slot2()).toBe('');

    // 右端 × ボタンで第1希望を削除すると第2希望が第1希望へ繰り上がること
    fireEvent.click(screen.getByTestId('clear-slot-0'));
    expect(slot0()).toBe(third);
    expect(slot1()).toBe('');
    expect(slot2()).toBe('');

    // すべてクリアで全枠空になること
    fireEvent.click(screen.getByTestId('clear-all-slots-button'));
    expect([slot0(), slot1(), slot2()]).toEqual(['', '', '']);

    // 曜日指定 → 月 → 午後 で「月曜 午後(14:00〜17:00)」が第1希望に入り、水 → 午前 → 追加ボタンで第2希望へ追加されること
    fireEvent.click(screen.getByTestId('time-filter-weekday'));
    fireEvent.click(screen.getByTestId('weekday-chip-mon'));
    expect(slot0()).toBe('月曜 午前(9:30〜12:00)');
    fireEvent.click(screen.getByTestId('weekday-timeband-pm'));
    expect(slot0()).toBe('月曜 午後(14:00〜17:00)');

    fireEvent.click(screen.getByTestId('weekday-chip-wed'));
    fireEvent.click(screen.getByTestId('weekday-timeband-am'));
    fireEvent.click(screen.getByTestId('weekday-add-slot-button'));
    expect(slot0()).toBe('月曜 午後(14:00〜17:00)');
    expect(slot1()).toBe('水曜 午前(9:30〜12:00)');
  });

  it('Item 3: 中国語(cmn-Hans-CN)・広東語(yue-Hant-HK)で Step 0〜Step 4・/consult まで意図しない英語フォールバック文字列が出ない', async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = typeof input === 'string' ? input : input.toString();
      if (url.includes('/api/tts')) {
        return new Response(JSON.stringify({ audioBase64: '', fallback: true }), { status: 200 });
      }
      if (url.includes('/api/consult')) {
        return new Response(JSON.stringify({}), { status: 500 });
      }
      return new Response(JSON.stringify({}), { status: 500 });
    });
    vi.stubGlobal('fetch', fetchMock);

    for (const locale of ['cmn-Hans-CN', 'yue-Hant-HK'] as SupportedLocale[]) {
      cleanup();
      window.localStorage.clear();
      clearUserLanguage();
      saveUserLocale(locale);

      const { container, unmount } = render(<EchoBridgeCareHomePage />);
      fireEvent.click(screen.getByTestId(`lang-option-${locale}`));
      fireEvent.click(screen.getByTestId('hub-card-triage'));

      const step0Text = container.textContent ?? '';
      expect(step0Text).not.toMatch(/Hybrid Grounded Triage|Grounded in Official|FDMA Protocol/);

      // Step 0 症状例入力 → 判定 → Step 1 → Step 2（フォールバック検索でも英語が漏れないこと）
      fireEvent.click(screen.getByTestId('step0-fill-standard-button'));
      fireEvent.click(screen.getByTestId('step0-run-triage-button'));
      await waitFor(() => {
        expect(screen.getByTestId('triage-proceed-step1-button')).toBeTruthy();
      });
      fireEvent.click(screen.getByTestId('triage-proceed-step1-button'));
      fireEvent.click(screen.getByTestId('clinic-fill-example-button'));
      fireEvent.click(screen.getByTestId('wizard-step1-next'));
      await waitFor(() => {
        expect(screen.getByTestId('wizard-step-2')).toBeTruthy();
      });
      const step2Text = screen.getByTestId('wizard-step-2').textContent ?? '';
      expect(step2Text).not.toMatch(
        /Smart Places Mock Fallback|Near |Nearby Internal Medicine clinic|Walk-in/,
      );
      unmount();
    }

    // Step 4（SandboxCallView）で cmn-Hans-CN のフォールバック応答に英語（We have confirmed 等）が出ないこと
    cleanup();
    saveUserLocale('cmn-Hans-CN');
    const sbFallbackRender = render(
      <UserLanguageProvider>
        <SandboxCallView
          intent="发烧38度"
          voice="female"
          onExit={vi.fn()}
        />
      </UserLanguageProvider>,
    );
    await waitFor(() => {
      expect(screen.getByTestId('sandbox-call-view')).toBeTruthy();
      expect(sbFallbackRender.container.textContent).toContain('感谢致电 EchoBridge Care 模拟诊所');
    });
    const cnFirstQuickLabel = SANDBOX_QUICK_PHRASES_6['cmn-Hans-CN'][0]!.label;
    fireEvent.click(screen.getByRole('button', { name: cnFirstQuickLabel }));
    await waitFor(() => {
      const text = sbFallbackRender.container.textContent ?? '';
      expect(text).toContain('好的，已为您预留该时段');
      expect(text).not.toContain('We have confirmed');
    });
    sbFallbackRender.unmount();

    // /consult 上部のヒーローバッジ・localStorage等から意図しない英語が消えていること
    cleanup();
    saveUserLocale('cmn-Hans-CN');
    const consultRender = render(<FaceToFaceConsultPage />);
    const consultText = consultRender.container.textContent ?? '';
    expect(consultText).not.toContain('Face-to-Face Consultation');
    expect(consultText).not.toContain('(localStorage)');
  });

  it('Item 4: Step 4（SandboxCallView）と /consult の即答フレーズがボタン表記どおりに出力される', async () => {
    const sentBodies: Array<Record<string, unknown>> = [];
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === 'string' ? input : input.toString();
      if (url.includes('/api/sandbox-reception') && typeof init?.body === 'string') {
        const body = JSON.parse(init.body) as Record<string, unknown>;
        sentBodies.push(body);
        return new Response(
          JSON.stringify({
            receptionistJa: '明日の午前10時はいかがでしょうか？',
            receptionistEn: 'Tomorrow at 10 AM?',
            suggestions: [
              { text: 'お願いします。', displayText: 'はい', tag: '確認' },
              { text: '別の日時はありますか？', displayText: '別日時', tag: '変更' },
              { text: '持ち物を教えてください。', displayText: '持ち物', tag: '質問' },
            ],
            appointmentConfirmed: false,
            ai: { source: 'gemini', model: 'gemini-2.5-flash' },
          }),
          { status: 200 },
        );
      }
      if (url.includes('/api/tts')) {
        return new Response(JSON.stringify({ audioBase64: '', fallback: true }), { status: 200 });
      }
      return new Response(JSON.stringify({}), { status: 500 });
    });
    vi.stubGlobal('fetch', fetchMock);

    // Step 4: SandboxCallView (ja-JP) で「はい、お願いします」を押すと一字一句そのまま送信される
    saveUserLocale('ja-JP');
    const sbRender = render(
      <UserLanguageProvider>
        <SandboxCallView
          intent="昨日の夜から発熱があります"
          voice="female"
          onExit={vi.fn()}
        />
      </UserLanguageProvider>,
    );
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'はい、お願いします' })).toBeTruthy();
    });
    fireEvent.click(screen.getByRole('button', { name: 'はい、お願いします' }));
    await waitFor(() => {
      const userReq = sentBodies.find(
        (b) =>
          Array.isArray(b.history) &&
          (b.history as Array<{ textJa?: string }>).some((t) => t.textJa === 'はい、お願いします'),
      );
      expect(userReq).toBeTruthy();
      expect(sbRender.container.textContent).toContain('はい、お願いします');
      expect(sbRender.container.textContent).not.toContain('はい、お願いいたします。');
    });
    sbRender.unmount();

    // /consult: 「はい」「少しゆっくり話してください」がそのまま出力される
    cleanup();
    const consultRender = render(<FaceToFaceConsultPage />);
    fireEvent.click(screen.getByTestId('consult-setup-next-button'));
    fireEvent.click(screen.getByTestId('start-consult-button'));
    await waitFor(() => {
      expect(screen.getByTestId('consult-quick-phrases-bar')).toBeTruthy();
    });
    fireEvent.click(screen.getByRole('button', { name: 'はい' }));
    expect(screen.getByTestId('doctor-patient-message').textContent).toBe('はい');
    fireEvent.click(screen.getByRole('button', { name: '少しゆっくり話してください' }));
    expect(screen.getByTestId('doctor-patient-message').textContent).toBe(
      '少しゆっくり話してください',
    );
    consultRender.unmount();
  });

  it('Item 5: 全6言語で「Gemini AI 接続済」バッジへ統一され、モデル名（gemini-3.5-flash-lite / gemini-2.5-flash / sandbox-fallback）が DOM・title ともに出ない', () => {
    const geminiAi = { source: 'gemini' as const, model: 'gemini-3.5-flash-lite' };

    for (const locale of SUPPORTED_LOCALES) {
      cleanup();
      saveUserLocale(locale);
      const { container } = render(
        <UserLanguageProvider>
          <CareAiModeBadge ai={geminiAi} localeOverride={locale} />
        </UserLanguageProvider>,
      );
      expect(screen.getByTestId('care-ai-mode-badge').textContent).toBe(
        SHARED_UI_COPY_6[locale].aiGeminiActive,
      );
      expect(container.textContent).not.toMatch(/gemini-3\.5|gemini-2\.5|sandbox-fallback/i);
    }

    // AppointmentReviewCard / PolishReviewPanel / AiStatusBadge にモデル名が一切出ないこと
    cleanup();
    saveUserLocale('ja-JP');
    const reviewRender = render(
      <UserLanguageProvider>
        <MobileFrameProvider>
          <CareAiModeBadge ai={geminiAi} />
          <AiStatusBadge
            status={{ configured: true, backend: 'api_key', model: 'gemini-3.5-flash-lite' }}
            last={geminiAi}
          />
          <PolishReviewPanel
            state={{
              phase: 'reviewing',
              original: '熱があります',
              aiDraft: '発熱があります。',
              draft: '発熱があります。',
              model: 'gemini-2.5-flash',
            }}
            sendDisabled={false}
            onEditDraft={vi.fn()}
            onSend={vi.fn()}
            onClose={vi.fn()}
          />
          <AppointmentReviewCard
            appointment={{
              date: '2026-12-01',
              startTime: '10:00',
              endTime: '10:30',
              title: '内科受診',
              location: 'EchoBridge Care 模擬クリニック',
              address: '東京都千代田区丸の内1-9-1',
              details: '初診',
              spoken: { date: '明日', time: '朝10時' },
              aiFields: ['title', 'startTime'],
            }}
            source={{ kind: 'ai', model: 'gemini-3.5-flash-lite' }}
          />
        </MobileFrameProvider>
      </UserLanguageProvider>,
    );

    const html = reviewRender.container.innerHTML;
    expect(reviewRender.container.textContent).not.toMatch(
      /gemini-3\.5-flash-lite|gemini-2\.5-flash|sandbox-fallback/i,
    );
    expect(html).not.toMatch(/gemini-3\.5-flash-lite|gemini-2\.5-flash|sandbox-fallback/i);
  });
});

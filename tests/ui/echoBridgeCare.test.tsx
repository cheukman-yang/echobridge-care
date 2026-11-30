// @vitest-environment jsdom
import { StrictMode } from 'react';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import FaceToFaceConsultPage from '@/app/consult/page';
import JoinCallPage from '@/app/join/page';
import EchoBridgeCareHomePage from '@/app/page';
import { HomeHistorySection } from '@/components/HomeHistorySection';
import { SameDayVisitPanel } from '@/components/SameDayVisitPanel';
import { SandboxCallView } from '@/components/SandboxCallView';
import { resetCareSpeechCache } from '@/lib/careSpeech';
import {
  CONSULTATION_STORAGE_KEY,
  RESERVATION_STORAGE_KEY,
  clearSavedConsultations,
  clearSavedReservations,
  getSavedReservationsSnapshot,
  saveConsultationRecord,
  saveReservationRecord,
} from '@/lib/careStorage';
import { SANDBOX_CLINIC } from '@/lib/careTypes';
import {
  DEFAULT_CARE_CUSTOM_PHRASE_TEXT,
  clearCustomPhrases,
  saveCustomPhrases,
} from '@/lib/customPhrases';
import {
  GUIDE_DISMISSED_STORAGE_KEY,
  resetGuideStoreForTests,
} from '@/lib/guideStore';
import { HOME_HUB_RESET_HREF, resetHomeHubStoreForTests } from '@/lib/homeReset';
import { buildWizardOpeningMessage } from '@/lib/i18n';
import { FDMA_PROTOCOL_OFFICIAL_SOURCE_JA } from '@/lib/triage/types';
import { clearUserLanguage, saveUserLanguage, saveUserLocale } from '@/lib/userLanguage';
import { FakeWebSocket } from '../helpers/fakeWebSocket';

describe('EchoBridge Care 全フェーズ統合UI・双方向言語モード・審査員ワンタップ進行検証', () => {
  beforeEach(() => {
    FakeWebSocket.instances = [];
    vi.stubGlobal('WebSocket', FakeWebSocket);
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
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it('トップ画面（/）はサブ導線のない1画面シンプル構成（タイトル＋6言語選択カード＋開始ボタンのみ）で表示し、言語カードタップで即座に多言語切替され、Step 0以降から対面診察へ遷移できる', () => {
    render(<EchoBridgeCareHomePage />);

    // WebSocket接続がゼロ件であること（npm run dev 単体起動時のコンソール赤エラーゼロ）
    expect(FakeWebSocket.instances).toHaveLength(0);

    // 初期ファーストビューでは全画面統一ヘッダー（言語切替・ガイド・リセット）が表示され、下部サブ導線は非表示であること
    expect(screen.getByTestId('header-locale-switcher')).toBeTruthy();
    expect(screen.getByTestId('header-guide-toggle-button')).toBeTruthy();
    expect(screen.getByTestId('header-reset-button')).toBeTruthy();
    expect(screen.queryByTestId('hub-card-booking')).toBeNull();
    expect(screen.queryByTestId('hub-card-consult')).toBeNull();
    expect(screen.queryByTestId('hub-step5-dock')).toBeNull();
    expect(screen.queryByTestId('hub-history-section')).toBeNull();

    expect(screen.getByText('EchoBridge Care')).toBeTruthy();
    expect(screen.getByText('あなたの言語 / Select Your Language')).toBeTruthy();
    expect(screen.getByRole('button', { name: '🇯🇵 日本語' })).toBeTruthy();
    expect(screen.getByRole('button', { name: '🇺🇸 English' })).toBeTruthy();
    expect(screen.getByTestId('lang-option-cmn-Hans-CN')).toBeTruthy();
    expect(screen.getByTestId('lang-option-yue-Hant-HK')).toBeTruthy();
    expect(screen.getByTestId('lang-option-ko-KR')).toBeTruthy();
    expect(screen.getByTestId('lang-option-fr-FR')).toBeTruthy();

    // メインCTA「次へ：AI症状トリアージへ進む」に穏やかなリングパルス（animate-action-cue）が付与されていること
    const triagePrimaryBtn = screen.getByTestId('hub-card-triage');
    expect(triagePrimaryBtn.textContent).toContain('次へ：AI症状トリアージへ進む');
    expect(triagePrimaryBtn.className).toContain('animate-action-cue');

    // 不要な日常連絡や招待参加リンクが存在しないこと
    expect(screen.queryByText('通話の目的')).toBeNull();
    expect(screen.queryByText('日常の連絡')).toBeNull();
    expect(screen.queryByText('招待を受け取った方')).toBeNull();

    // 🇺🇸 English 選択時にスタート画面全体と開始ボタンが即座に自然な英語へ切り替わること
    fireEvent.click(screen.getByRole('button', { name: '🇺🇸 English' }));
    expect(screen.getByTestId('hub-card-triage').textContent).toContain(
      'Next: Proceed to AI Symptom Triage',
    );

    // Step 0 へ進むと、上部ヘッダーから「対面診察へ（/consult）」を引き続き利用できること
    fireEvent.click(screen.getByTestId('hub-card-triage'));
    const consultHeaderLink = screen.getByTestId('wizard-header-consult-link') as HTMLAnchorElement;
    expect(consultHeaderLink.getAttribute('href')).toBe('/consult');
  });

  it('/join で明示的にWebSocket接続を試行し失敗した場合でも、無限リトライせず静かに終了する', async () => {
    vi.useFakeTimers();
    render(<JoinCallPage />);

    expect(FakeWebSocket.instances).toHaveLength(1);
    // サーバー未起動でハンドシェイク自体が失敗（openする前にonclose発火）したケースを再現
    act(() => {
      FakeWebSocket.instances[0]?.drop(1006);
    });

    await act(async () => {
      await vi.advanceTimersByTimeAsync(15_000);
    });

    // 再接続ループが発生せず1回きりで停止していること
    expect(FakeWebSocket.instances).toHaveLength(1);
  });

  it('4ステップ電話予約ウィザード（Step 1〜4）：任意出発地のMaps反映・即答フレーズ＆登録済み文バー・完了後の対話ログ表示・動作モードバッジが動作する', async () => {
    const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
      const body = JSON.parse(String(init?.body ?? '{}')) as { action?: string };
      if (url.includes('/api/clinic-search')) {
        return new Response(
          JSON.stringify({
            organizedSymptoms: '昨夜からの38℃発熱・咽頭痛',
            organizedSymptomsEn: '38°C fever and sore throat since last night',
            recommendedDepartments: ['Internal Medicine', 'ENT'],
            urgencyNote: 'Seek immediate care if you have difficulty breathing.',
            suggestedIntent:
              'I would like to book an Internal Medicine appointment for 38°C fever and sore throat.',
            clinics: [SANDBOX_CLINIC],
            ai: { source: 'fallback', reason: 'not_configured' },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }
      if (url.includes('/api/sandbox-reception') && body.action === 'turn') {
        return new Response(
          JSON.stringify({
            receptionistJa:
              'EchoBridge Care 模擬クリニックでございます。明日の午前10時半はいかがですか？',
            receptionistEn:
              'Thank you for calling EchoBridge Care Mock Clinic. How about tomorrow at 10:30 AM?',
            isReservationConfirmed: true,
            suggestions: [
              {
                text: '明日の午前10時半でお願いします。',
                displayText: 'Tomorrow at 10:30 AM works for me, please.',
                tag: '10:30 AM',
              },
              {
                text: '午後の枠は空いていますか？',
                displayText: 'Do you have afternoon slots?',
                tag: 'Afternoon',
              },
              {
                text: '持ち物を教えてください。',
                displayText: 'What should I bring?',
                tag: 'Items',
              },
            ],
            ai: { source: 'fallback', reason: 'not_configured' },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }
      if (url.includes('/api/sandbox-reception') && body.action === 'polish') {
        return new Response(
          JSON.stringify({
            japaneseMedicalText: 'AI音声アシスタントを使用して通話しております。',
            englishText: 'I am using an AI voice assistant.',
            ai: { source: 'fallback', reason: 'not_configured' },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }
      if (url.includes('/api/tts') || url.includes('/api/care/tts')) {
        return new Response(JSON.stringify({ available: false }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      return new Response(
        JSON.stringify({
          appointment: {
            title: 'First Visit (EchoBridge Care Mock Clinic)',
            date: '2026-11-15',
            startTime: '10:30',
            endTime: '11:00',
            location: SANDBOX_CLINIC.name,
            address: SANDBOX_CLINIC.address,
            details: 'Health insurance card / ID',
            aiFields: ['title', 'date', 'startTime', 'location', 'address', 'details'],
          },
          ai: { source: 'fallback', reason: 'not_configured' },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      );
    });
    vi.stubGlobal('fetch', fetchMock);

    render(<EchoBridgeCareHomePage />);

    // 英語に切り替えて Step 0 経由で予約ウィザード Step 1 へ進む
    fireEvent.click(screen.getByRole('button', { name: '🇺🇸 English' }));
    fireEvent.click(screen.getByTestId('hub-card-triage'));
    fireEvent.click(screen.getByTestId('step0-fill-standard-button'));
    fireEvent.click(screen.getByTestId('step0-run-triage-button'));
    await waitFor(() => {
      expect(screen.getByTestId('triage-proceed-step1-button')).toBeTruthy();
    });
    fireEvent.click(screen.getByTestId('triage-proceed-step1-button'));

    // ========== Step 1/4 ==========
    expect(screen.getByTestId('wizard-step-indicator').textContent).toBe('Step 1/4');
    expect(screen.getByTestId('wizard-step-1')).toBeTruthy();

    // 必須項目が未入力の間は次へボタンはパルスせず静止し、1つだけガイド吹き出しが表示されていること
    expect(screen.getByTestId('step1-area-guide')).toBeTruthy();
    expect(screen.getByTestId('wizard-step1-next').className).not.toContain('animate-action-cue');

    // [Fill Example] ワンクリックで主訴・希望日時3候補に加えて「希望エリア」と「出発地・スタート地点」も同時に自動入力されること
    fireEvent.click(screen.getByTestId('clinic-fill-example-button'));
    expect(
      (screen.getByLabelText(/1\. Symptoms & Specific Request/) as HTMLTextAreaElement).value,
    ).toContain('38°C fever and sore throat');
    // 必須項目が満たされた後は次へボタンのみに穏やかなリングパルス（animate-action-cue）が付与されること
    expect(screen.getByTestId('clinic-fill-example-button').className).not.toContain(
      'animate-action-cue',
    );
    expect(screen.getByTestId('wizard-step1-next').className).toContain('animate-action-cue');

    expect((screen.getByTestId('preferred-slot-0') as HTMLInputElement).value).toBe(
      'Today PM (14:00–17:00)',
    );
    expect((screen.getByTestId('wizard-area-input') as HTMLInputElement).value).toBe(
      'Around Shinjuku Station',
    );
    expect((screen.getByTestId('wizard-origin-input') as HTMLInputElement).value).toBe(
      'Shinjuku Station',
    );

    // 診療科チップ選択（ENT）も切り替えられること
    fireEvent.click(screen.getByTestId('dept-chip-ent'));
    expect(screen.getByTestId('dept-chip-ent').getAttribute('aria-checked')).toBe('true');

    // Step 2 へ進む
    fireEvent.click(screen.getByTestId('wizard-step1-next'));

    // ========== Step 2/4 ==========
    await waitFor(() => {
      expect(screen.getByTestId('wizard-step-indicator').textContent).toBe('Step 2/4');
      expect(screen.getByTestId('wizard-step-2')).toBeTruthy();
    });

    // 上部ステータス付近に動作モードバッジ（Local Demo Mode）が表示されていること
    expect(screen.getAllByTestId('care-ai-mode-badge')[0]?.textContent).toContain(
      'Local Demo Mode (No API Key)',
    );

    // 最上部に [審査・検証用] 模擬クリニックがピン留め表示され、2段構成ボタンにリングパルス誘導が付いていること
    expect(screen.getByTestId('sandbox-clinic-card').textContent).toContain(
      '[For Review/Testing] EchoBridge Care Mock Clinic',
    );
    expect(screen.getByTestId('select-sandbox-clinic-button').className).toContain(
      'animate-action-cue',
    );
    fireEvent.click(screen.getByTestId('select-sandbox-clinic-button'));

    // ========== Step 3/4 ==========
    expect(screen.getByTestId('wizard-step-indicator').textContent).toBe('Step 3/4');
    expect(screen.getByTestId('wizard-step-3')).toBeTruthy();

    // Step 1・2から自動生成された最初の用件（主訴＋希望日時3候補）が入っており、通話開始ボタンのみがパルス誘導されていること
    const intentBox = screen.getByLabelText(/Opening Message/) as HTMLTextAreaElement;
    expect(intentBox.value).toContain('38°C fever and sore throat');
    expect(intentBox.value).toContain('#1 Today PM');
    expect(screen.getByTestId('setup-fill-example-button').className).not.toContain(
      'animate-action-cue',
    );
    expect(screen.getByTestId('wizard-step3-start-call').className).toContain(
      'animate-action-cue',
    );

    // 折りたたみ式の「よく使う文の登録（Optionalバッジ付き）」を開いて例文挿入・クリーン化された確定ボタンで保存できること
    fireEvent.click(screen.getByText('Saved Quick Phrases'));
    fireEvent.click(screen.getByTestId('insert-example-phrase-button'));
    expect((screen.getByLabelText('Add a Quick Phrase') as HTMLTextAreaElement).value).toContain(
      'I am using an AI voice assistant',
    );
    const confirmAddBtn = screen.getByTestId('confirm-add-custom-phrase-button');
    expect(confirmAddBtn.textContent).toBe('Confirm & Save Phrase to List');
    fireEvent.click(confirmAddBtn);

    // Step 4 通話開始
    fireEvent.click(screen.getByTestId('wizard-step3-start-call'));

    // ========== Step 4/4 ==========
    await waitFor(() => {
      expect(screen.getByTestId('wizard-step-indicator').textContent).toBe('Step 4/4');
      expect(screen.getByTestId('sandbox-call-view')).toBeTruthy();
      expect(screen.getByText(/How about tomorrow at 10:30 AM/)).toBeTruthy();
    });

    // 通話中の自由入力欄の左横に音声入力（マイク）ボタンが表示されていること
    expect(screen.getByTestId('sandbox-voice-input-button')).toBeTruthy();

    // AI3択回答候補はデフォルトでコンパクトな1行バー（絵文字なし純テキスト＋SVGアイコン1つ）に格納され、会話ログを塞がないこと
    const sandboxToggleSuggestions = screen.getByTestId('sandbox-toggle-suggestions-button');
    expect(sandboxToggleSuggestions.getAttribute('aria-expanded')).toBe('false');
    expect(sandboxToggleSuggestions.textContent).toContain('Open AI 3-Choice Replies (3)');
    expect(sandboxToggleSuggestions.textContent).not.toContain('💡');
    expect(sandboxToggleSuggestions.textContent).not.toContain('▲');
    expect(screen.queryByTestId('sandbox-suggestions')).toBeNull();

    // 常時表示バーには標準即答フレーズのみが表示され、長い登録文は「Saved Phrases (2)」トグルボタンで分離されていること
    const quickBar = screen.getByTestId('sandbox-quick-phrases-bar');
    expect(quickBar.textContent).not.toContain('I am using an AI voice assistant');
    expect(quickBar.textContent).toContain('Yes, please');
    expect(quickBar.textContent).toContain('One moment, please');
    expect(quickBar.textContent).not.toContain('Could you repeat that slowly?');
    expect(quickBar.textContent).toContain('Using text-to-speech voice');
    expect(screen.queryByTestId('sandbox-saved-phrases-panel')).toBeNull();

    const toggleSavedBtn = screen.getByTestId('sandbox-toggle-saved-phrases-button');
    expect(toggleSavedBtn.textContent).toBe('Saved Phrases (2)');
    fireEvent.click(toggleSavedBtn);
    const savedPanel = screen.getByTestId('sandbox-saved-phrases-panel');
    expect(savedPanel.textContent).toContain(DEFAULT_CARE_CUSTOM_PHRASE_TEXT.en);
    expect(savedPanel.textContent).toContain('I am using an AI voice assistant');

    // 標準即答フレーズをワンタップ送信できること
    fireEvent.click(screen.getByRole('button', { name: 'Yes, please' }));
    await waitFor(() => {
      expect(screen.getByText('はい、お願いします')).toBeTruthy();
    });

    // 通話終了 → 統合された1画面の予約完了サマリー（経路案内・持ち物・Google Calendar・折りたたみ対話ログ・対面診察引き継ぎ）
    fireEvent.click(screen.getByRole('button', { name: /End Call & Review/ }));

    await waitFor(() => {
      expect(screen.getByTestId('sandbox-call-completed')).toBeTruthy();
      expect(screen.getByTestId('reservation-saved-banner')).toBeTruthy();
      expect(screen.getByTestId('directions-origin-label').textContent).toContain(
        'Shinjuku Station',
      );

      const directionsLink = screen.getByTestId('maps-directions-link') as HTMLAnchorElement;
      expect(directionsLink.href).toContain('https://www.google.com/maps/dir/');
      const parsedDirUrl = new URL(directionsLink.href);
      expect(parsedDirUrl.searchParams.get('origin')).toBe('Shinjuku Station');

      // Google Calendar プレビューは初期状態ではデフォルト展開され、トグル操作で折りたたみ・再展開できること
      expect(screen.getByTestId('sandbox-calendar-accordion')).toBeTruthy();
      expect(screen.getByText(/Google Calendar Preview/)).toBeTruthy();
      const calendarToggle = screen.getByTestId('sandbox-calendar-toggle-button');
      expect(calendarToggle.getAttribute('aria-expanded')).toBe('true');
      expect(screen.getByTestId('sandbox-calendar-panel')).toBeTruthy();
      expect(screen.getByRole('button', { name: /Add to Google Calendar/i })).toBeTruthy();
      fireEvent.click(calendarToggle);
      expect(calendarToggle.getAttribute('aria-expanded')).toBe('false');
      expect(screen.queryByTestId('sandbox-calendar-panel')).toBeNull();
      fireEvent.click(calendarToggle);
      expect(calendarToggle.getAttribute('aria-expanded')).toBe('true');
      expect(screen.getByTestId('sandbox-calendar-panel')).toBeTruthy();

      expect(screen.getByTestId('completed-items-to-bring')).toBeTruthy();

      // 予約通話の対話ログアコーディオンが表示され、会話履歴を確認できること
      const transcriptDetails = screen.getByTestId('sandbox-call-transcript-details');
      expect(transcriptDetails.textContent).toContain(
        'View Booking Call Transcript (Saved Locally)',
      );
      expect(transcriptDetails.textContent).toContain('はい、お願いします');

      // 対面診察モード引き継ぎボタンは画面下部スティッキー固定フッターに常時表示されること
      const stickyFooter = screen.getByTestId('completed-sticky-handoff-footer');
      expect(stickyFooter.className).toContain('sticky');
      expect(stickyFooter.className).toContain('bottom-0');
      const handoffLink = screen.getByTestId('handoff-to-consult-link') as HTMLAnchorElement;
      expect(stickyFooter.contains(handoffLink)).toBe(true);
      expect(handoffLink.getAttribute('href')).toBe('/consult');
      expect(handoffLink.className).toContain('animate-action-cue');
      expect(handoffLink.textContent).toBe(
        'Arrived at the Clinic: Open Face-to-Face Mode (Carry Over Booking Info)',
      );
    });

    // localStorage に予約情報（出発地・対話ログ含む）が確実に保存されていること
    expect(window.localStorage.getItem(RESERVATION_STORAGE_KEY)).toBeTruthy();
    expect(getSavedReservationsSnapshot()).toHaveLength(1);
    expect(getSavedReservationsSnapshot()[0].clinicName).toBe(SANDBOX_CLINIC.name);
    expect(getSavedReservationsSnapshot()[0].originLocation).toBe('Shinjuku Station');
    expect(getSavedReservationsSnapshot()[0].turns?.length).toBeGreaterThanOrEqual(2);

    // 全ステップを通じて WebSocket 接続は一切作られていないこと
    expect(FakeWebSocket.instances).toHaveLength(0);
  });

  it('対面診察モード（/consult）国内フロー：予約引き継ぎ・開始直後の自動初回問診・ワンタップ質問進行ボタン・即答フレーズバー・再診日の自動展開が動作する', async () => {
    window.localStorage.setItem(
      RESERVATION_STORAGE_KEY,
      JSON.stringify([
        {
          id: 'rsv-demo-1',
          createdAt: '2026-11-13T01:00:00Z',
          clinicName: '[審査・検証用] EchoBridge Care 模擬クリニック',
          clinicNameEn: '[Review Sandbox] EchoBridge Care Mock Clinic',
          address: SANDBOX_CLINIC.address,
          date: '2026-11-15',
          startTime: '10:30',
          symptomsMemo: '昨日の夜から38度の熱と喉の痛みがあります。',
          preferredSlots: ['今日の午後（14:00〜17:00）'],
          departmentLabel: '内科',
          userLanguage: 'ja',
        },
      ]),
    );

    let simCount = 0;
    const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
      if (url.includes('/api/tts') || url.includes('/api/care/tts')) {
        return new Response(JSON.stringify({ available: false }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      const body = JSON.parse(String(init?.body ?? '{}')) as { action?: string; text?: string };
      if (body.action === 'patient_polish') {
        return new Response(
          JSON.stringify({
            japaneseMedicalText: body.text ?? '昨日の夜から38度の熱と喉の痛みがあります。',
            englishText: '38°C fever and sore throat since last night.',
            ai: { source: 'fallback', reason: 'not_configured' },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }
      if (body.action === 'simulate_doctor') {
        simCount += 1;
        if (simCount === 1) {
          return new Response(
            JSON.stringify({
              doctorJa: '本日はどのような症状でしょうか？いつ頃から痛みますか？',
              doctorEn: 'What brings you in today? When did the pain start?',
              suggestions: [
                {
                  text: '昨日の夜から喉の痛みがあり、今朝は38.0度の熱がありました。',
                  displayText: '昨日の夜から喉の痛みがあり、今朝は38.0度の熱がありました。',
                  tag: '昨夜から',
                },
                {
                  text: '3日前からです。',
                  displayText: '3日前からです。',
                  tag: '3日前から',
                },
                {
                  text: '今朝からです。',
                  displayText: '今朝からです。',
                  tag: '今朝から',
                },
              ],
              ai: { source: 'fallback', reason: 'not_configured' },
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          );
        }
        return new Response(
          JSON.stringify({
            doctorJa: '現在飲んでいるお薬やアレルギーはありますか？',
            doctorEn: 'Are you taking any medications or do you have any allergies?',
            suggestions: [
              {
                text: '現在飲んでいる薬はなく、アレルギーもありません。',
                displayText: '現在飲んでいる薬はなく、アレルギーもありません。',
                tag: '薬・アレルギーなし',
              },
              {
                text: '市販薬を飲みました。',
                displayText: '市販薬を飲みました。',
                tag: '市販薬',
              },
              {
                text: 'アレルギーがあります。',
                displayText: 'アレルギーがあります。',
                tag: 'アレルギーあり',
              },
            ],
            ai: { source: 'fallback', reason: 'not_configured' },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }
      return new Response(
        JSON.stringify({
          chiefComplaint: '昨夜からの咽頭痛と38.0度の発熱',
          chiefComplaintEn: 'Sore throat and 38.0°C fever since last night',
          diagnosticPoints: ['咽頭の発赤を確認'],
          diagnosticPointsEn: ['Mild throat inflammation confirmed'],
          prescriptionsAndInstructions: ['解熱鎮痛薬を5日分処方、安静と水分補給'],
          prescriptionsAndInstructionsEn: ['Fever reducer prescribed for 5 days; rest and hydrate'],
          followUp: {
            spokenText: '2週間後に再受診',
            recommendedDate: '2026-11-26',
            recommendedStartTime: '10:00',
            title: '再診予定（EchoBridge Care 模擬クリニック）',
            details: '主訴: 昨夜からの咽頭痛と38.0度の発熱',
          },
          ai: { source: 'fallback', reason: 'not_configured' },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      );
    });
    vi.stubGlobal('fetch', fetchMock);

    // 事前に登録文を1件保存しておく（Step 2 での即答フレーズとの分離を検証）
    saveCustomPhrases([{ id: 'cp-1', text: '筆談とテキスト読み上げで受診しています。' }]);

    render(<FaceToFaceConsultPage />);

    // WebSocket自動接続ゼロ件
    expect(FakeWebSocket.instances).toHaveLength(0);

    // ========== 準備 Step 1/2: 対話言語ペア ＆ 予約記録の選択 ==========
    expect(screen.getByTestId('consult-step-indicator').textContent).toBe('準備 Step 1/2');
    expect(screen.getByTestId('consult-setup-step-1')).toBeTruthy();
    expect(screen.queryByTestId('consult-setup-step-2')).toBeNull();

    // 選択言語（初期 ja-JP）と連動し、国内受診モードが表示され海外ペアは非表示であること
    expect(screen.getByTestId('lang-pair-ja_ja').textContent).toContain(
      '🇯🇵 患者: 日本語 ⇄ 医師: 日本語',
    );
    expect(screen.queryByTestId('lang-pair-ja_en')).toBeNull();

    // 1画面につき1つのガイド吹き出し＋主要次へCTAのみが穏やかにパルスし、予約情報を読み込んで次へ進めること
    expect(screen.getByTestId('consult-prep1-guide')).toBeTruthy();
    expect(screen.getByTestId('apply-reservation-handoff-button').className).not.toContain(
      'animate-action-cue',
    );
    expect(screen.getByTestId('consult-setup-next-button').className).toContain(
      'animate-action-cue',
    );
    fireEvent.click(screen.getByTestId('apply-reservation-handoff-button'));
    fireEvent.click(screen.getByTestId('consult-setup-next-button'));

    // ========== 準備 Step 2/2: 症状・アレルギーメモ ＆ 登録文確認 ==========
    expect(screen.getByTestId('consult-step-indicator').textContent).toBe('準備 Step 2/2');
    expect(screen.getByTestId('consult-setup-step-2')).toBeTruthy();
    expect(screen.queryByTestId('consult-setup-step-1')).toBeNull();
    expect(
      (screen.getByLabelText(/最初に医師へ見せる主訴メモ/) as HTMLTextAreaElement).value,
    ).toBe('昨日の夜から38度の熱と喉の痛みがあります。');

    // 「戻る」で準備 Step 1/2 に戻り、再度 Step 2/2 に進めること
    fireEvent.click(screen.getByTestId('consult-setup-back-button'));
    expect(screen.getByTestId('consult-setup-step-1')).toBeTruthy();
    fireEvent.click(screen.getByTestId('consult-setup-next-button'));
    expect(screen.getByTestId('consult-setup-step-2')).toBeTruthy();

    // アレルギーメモを入力して「診察を開始する（机上平置きUIへ）」で診察画面へ
    fireEvent.change(screen.getByTestId('consult-allergy-input'), {
      target: { value: 'ペニシリン系アレルギーなし' },
    });
    const startConsultBtn = screen.getByTestId('start-consult-button');
    expect(startConsultBtn.className).toContain('animate-action-cue');
    expect(startConsultBtn.textContent).toBe('診察を開始する（机上平置きUIへ）');
    fireEvent.click(startConsultBtn);

    // ========== 診察中（ワイド化された吹き出しタイムライン ＋ デフォルト格納3択バー ＋ 1行中央アクションバー） ==========
    await waitFor(() => {
      expect(screen.getByTestId('consult-step-2')).toBeTruthy();
      expect(screen.queryByTestId('consult-setup-step-2')).toBeNull();
    });

    // ページ最上部ヘッダー右上の重複した「診察終了」ボタンが削除されていること（中央バーの「診察終了・要約へ」のみ）
    expect(screen.queryByRole('button', { name: '診察終了' })).toBeNull();

    // 中央アクションバーが横並び1行（grid-cols-2 gap-2）に圧縮され、絵文字なし純テキスト＋SVGアイコン1つになっていること
    const centralBar = screen.getByTestId('consult-central-action-bar');
    expect(centralBar.className).toContain('grid-cols-2');
    expect(centralBar.className).toContain('gap-2');
    expect(screen.getByTestId('simulate-doctor-button').textContent).toBe('次の質問(デモ用)');
    expect(screen.getByTestId('end-consult-bar-button').textContent).toBe('診察終了・要約へ');

    // 上部ステータスに動作モードバッジ「ローカルデモ応答（APIキー不要）」が表示されていること
    expect(screen.getByTestId('care-ai-mode-badge').textContent).toContain(
      'ローカルデモ応答（APIキー不要）',
    );

    const doctorArea = screen.getByTestId('doctor-rotated-area');
    expect(doctorArea.style.transform).toBe('rotate(180deg)');
    expect(screen.getByTestId('doctor-patient-message').textContent).toContain(
      '昨日の夜から38度の熱と喉の痛みがあります',
    );

    // 会話ログが LINE/WhatsApp 風の吹き出しタイムライン（医師＝左寄せ items-start、患者＝右寄せ items-end）になっていること
    const timelineLog = screen.getByTestId('consult-timeline-log');
    expect(timelineLog.getAttribute('role')).toBe('log');
    const initialPatientBubbles = timelineLog.querySelectorAll('[data-testid^="timeline-turn-patient-"]');
    const initialDoctorBubbles = timelineLog.querySelectorAll('[data-testid^="timeline-turn-doctor-"]');
    expect(initialPatientBubbles.length).toBe(1);
    expect(initialPatientBubbles[0]?.className).toContain('items-end');
    expect(initialDoctorBubbles.length).toBe(1);
    expect(initialDoctorBubbles[0]?.className).toContain('items-start');

    expect(screen.getByTestId('patient-doctor-box-header').textContent).toBe(
      '🩺 医師からの質問・説明（患者用・翻訳表示）',
    );
    const doctorTranscriptBox = screen.getByTestId('patient-doctor-transcript');
    expect(doctorTranscriptBox.textContent).toContain(
      '本日はどのような症状でしょうか？いつ頃から痛みますか？',
    );

    // 医師発言到着直後は、タイムラインを隠さないよう AI3択回答候補はデフォルトで閉じた1行バーになり、リングパルスで誘導されること
    const drawerToggleBtn = screen.getByTestId('toggle-suggestions-drawer-button');
    expect(drawerToggleBtn.getAttribute('aria-expanded')).toBe('false');
    expect(drawerToggleBtn.className).toContain('animate-action-cue');
    expect(screen.getByTestId('suggestions-drawer-title').textContent).toBe(
      'AI3択回答候補を開く（3件）',
    );
    expect(screen.queryByTestId('consult-suggestions')).toBeNull();

    // 3択バーが誘導中の間、中央バーの「次の質問(デモ用)」は非ハイライト状態（誘導は1箇所のみ）であること
    const nextQuestionBtn = screen.getByTestId('simulate-doctor-button');
    expect(nextQuestionBtn.getAttribute('data-highlighted')).toBe('false');
    expect(nextQuestionBtn.className).toContain('bg-surface');
    expect(nextQuestionBtn.className).not.toContain('bg-emerald-600');
    expect(nextQuestionBtn.className).not.toContain('eb-guide-pulse');
    expect(nextQuestionBtn.className).not.toContain('animate-action-cue');

    // ユーザーが「AI3択回答候補を開く（3件）」をタップしたときだけ3択が展開されること
    fireEvent.click(drawerToggleBtn);
    expect(drawerToggleBtn.getAttribute('aria-expanded')).toBe('true');
    expect(drawerToggleBtn.className).not.toContain('animate-action-cue');
    expect(screen.getByTestId('suggestions-drawer-title').textContent).toBe(
      'AI3択回答候補を閉じる（3件）',
    );
    expect(screen.getByTestId('consult-suggestions')).toBeTruthy();

    // 3択回答ボタンをタップして医師側画面を更新 → 即座に1行バーへ自動格納され、タイムラインに右寄せ吹き出しが追加されること
    fireEvent.click(
      screen.getByRole('button', {
        name: /昨日の夜から喉の痛みがあり、今朝は38.0度の熱がありました/,
      }),
    );
    expect(screen.getByTestId('doctor-patient-message').textContent).toBe(
      '昨日の夜から喉の痛みがあり、今朝は38.0度の熱がありました。',
    );
    expect(drawerToggleBtn.getAttribute('aria-expanded')).toBe('false');
    expect(screen.queryByTestId('consult-suggestions')).toBeNull();
    expect(timelineLog.textContent).toContain(
      '昨日の夜から喉の痛みがあり、今朝は38.0度の熱がありました。',
    );

    // 患者が回答送信した直後は「返答送信済み（上の「次の質問(デモ用)」へ）」が表示され、「次の質問(デモ用)」ボタンが強調エメラルド配色＋リング枠＋穏やかなパルスで誘導されること
    expect(screen.getByTestId('suggestions-drawer-title').textContent).toBe(
      '返答送信済み（上の「次の質問(デモ用)」へ）',
    );
    expect(nextQuestionBtn.getAttribute('data-highlighted')).toBe('true');
    expect(nextQuestionBtn.className).toContain('bg-emerald-600');
    expect(nextQuestionBtn.className).toContain('ring-4');
    expect(nextQuestionBtn.className).toContain('ring-emerald-300/80');
    expect(nextQuestionBtn.className).toContain('eb-guide-pulse');
    expect(nextQuestionBtn.className).toContain('animate-action-cue');
    expect(drawerToggleBtn.className).not.toContain('animate-action-cue');

    // 「次の質問(デモ用)」を押すと次の医師発言がタイムラインに追加され、強調スタイルから元の通常スタイルへ戻ること
    fireEvent.click(nextQuestionBtn);

    await waitFor(() => {
      expect(screen.getByTestId('patient-doctor-transcript').textContent).toContain(
        '現在飲んでいるお薬やアレルギーはありますか？',
      );
      const refreshedDrawerToggleBtn = screen.getByTestId('toggle-suggestions-drawer-button');
      expect(refreshedDrawerToggleBtn.getAttribute('aria-expanded')).toBe('false');
      expect(refreshedDrawerToggleBtn.className).toContain('animate-action-cue');
      expect(screen.getByTestId('suggestions-drawer-title').textContent).toBe(
        'AI3択回答候補を開く（3件）',
      );
      expect(nextQuestionBtn.getAttribute('data-highlighted')).toBe('false');
      expect(nextQuestionBtn.className).toContain('bg-surface');
      expect(nextQuestionBtn.className).not.toContain('bg-emerald-600');
      expect(nextQuestionBtn.className).not.toContain('eb-guide-pulse');
      expect(nextQuestionBtn.className).not.toContain('animate-action-cue');
    });
    // これまでの医師・患者の複数往復吹き出しがすべてタイムライン内に保持されていること
    expect(timelineLog.textContent).toContain('本日はどのような症状でしょうか？いつ頃から痛みますか？');
    expect(timelineLog.textContent).toContain('現在飲んでいるお薬やアレルギーはありますか？');

    // 診察画面の即答フレーズバー：常時表示バーには即答フレーズのみが表示され、登録文は「登録文（1件）」トグルで展開されること
    const consultQuickBar = screen.getByTestId('consult-quick-phrases-bar');
    expect(consultQuickBar.textContent).not.toContain('筆談とテキスト読み上げで受診しています。');
    expect(consultQuickBar.textContent).toContain('はい');
    expect(consultQuickBar.textContent).toContain('いいえ');
    expect(consultQuickBar.textContent).toContain('少しゆっくり話してください');
    expect(consultQuickBar.textContent).toContain('薬のアレルギーがあります');
    expect(screen.queryByTestId('consult-saved-phrases-panel')).toBeNull();

    const consultSavedToggle = screen.getByTestId('consult-toggle-saved-phrases-button');
    expect(consultSavedToggle.textContent).toBe('登録文（1件）');
    fireEvent.click(consultSavedToggle);
    expect(screen.getByTestId('consult-saved-phrases-panel').textContent).toContain(
      '筆談とテキスト読み上げで受診しています。',
    );

    fireEvent.click(screen.getByRole('button', { name: '少しゆっくり話してください' }));
    expect(screen.getByTestId('doctor-patient-message').textContent).toBe(
      '少しゆっくり話してください',
    );
    // 即答フレーズ送信直後も3択ドロワーが格納状態のままで、ワンタップ進行ボタンが閃光誘導されること
    expect(drawerToggleBtn.getAttribute('aria-expanded')).toBe('false');
    expect(nextQuestionBtn.getAttribute('data-highlighted')).toBe('true');
    expect(nextQuestionBtn.className).toContain('animate-action-cue');

    // 中央バーの「✅ 診察終了・要約へ」をクリックして要約画面へ
    fireEvent.click(screen.getByTestId('end-consult-bar-button'));

    // ========== 診察後サマリー: 再診指示がある場合はカレンダー登録フォームが自動展開されること ==========
    await waitFor(() => {
      expect(screen.getByTestId('consult-step-3')).toBeTruthy();
      expect(screen.getByTestId('consult-step-indicator').textContent).toBe('診察要約・再診登録');
      expect(screen.getByTestId('consultation-summary-card')).toBeTruthy();
      expect(screen.getByText(/会話からの抽出：「2週間後に再受診」/)).toBeTruthy();
      const calendarLink = screen.getByTestId('followup-calendar-link') as HTMLAnchorElement;
      expect(calendarLink.href).toContain('calendar.google.com');
      expect(calendarLink.href).toContain('20261126T100000');

      const backHomeLink = screen.getByTestId('consult-back-to-top-link') as HTMLAnchorElement;
      expect(backHomeLink.getAttribute('href')).toBe(HOME_HUB_RESET_HREF);
      expect(backHomeLink.textContent).toContain('トップへ戻る');
    });

    expect(window.localStorage.getItem(CONSULTATION_STORAGE_KEY)).toBeTruthy();
  });

  it('海外受診モード（✈️ 患者: 日本語 ⇄ 医師: English）の双方向通訳表示と、再診指示なし時の手動カレンダー折りたたみUIが動作する', async () => {
    const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
      if (url.includes('/api/tts') || url.includes('/api/care/tts')) {
        return new Response(JSON.stringify({ available: false }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      const body = JSON.parse(String(init?.body ?? '{}')) as {
        action?: string;
        doctorLanguage?: string;
      };
      if (body.action === 'simulate_doctor') {
        expect(body.doctorLanguage).toBe('en');
        return new Response(
          JSON.stringify({
            doctorJa: '本日はどのような症状でしょうか？いつ頃から始まりましたか？',
            doctorEn: 'What brings you in today? When did your symptoms start?',
            suggestions: [
              {
                text: 'My throat has hurt since last night, and I had a 38.0°C fever this morning.',
                displayText: '昨日の夜から喉の痛みがあり、今朝は38.0度の熱がありました。',
                tag: '昨夜・発熱あり',
              },
              {
                text: 'My symptoms started 2 days ago.',
                displayText: '2日前から症状があります。',
                tag: '2日前',
              },
              {
                text: 'It started this morning.',
                displayText: '今朝から始まりました。',
                tag: '今朝',
              },
            ],
            ai: { source: 'gemini', model: 'gemini-2.5-flash' },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }
      // 再診時期の言及がない診察サマリー
      return new Response(
        JSON.stringify({
          chiefComplaint: '昨夜からの喉の痛みと発熱',
          chiefComplaintEn: 'Sore throat and fever since last night',
          diagnosticPoints: ['軽度の咽頭炎の所見'],
          diagnosticPointsEn: ['Mild pharyngitis observed'],
          prescriptionsAndInstructions: ['水分補給と安静を継続'],
          prescriptionsAndInstructionsEn: ['Continue hydration and rest'],
          followUp: {
            spokenText: null,
            recommendedDate: null,
            recommendedStartTime: '10:00',
            title: '再診予定（Overseas Clinic）',
            details: '',
          },
          ai: { source: 'gemini', model: 'gemini-2.5-flash' },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      );
    });
    vi.stubGlobal('fetch', fetchMock);

    render(<FaceToFaceConsultPage />);

    // ヘッダードロップダウンで外国語（🇺🇸 English）を選ぶと「🇺🇸 患者: English ⇄ 医師: 日本語」と「✈️ 患者: 日本語 ⇄ 医師: English」が動的に表示される
    fireEvent.click(screen.getByTestId('header-locale-dropdown-trigger'));
    fireEvent.click(screen.getByTestId('header-locale-en-US'));
    expect(screen.getByTestId('lang-pair-en_ja').textContent).toContain(
      '🇺🇸 患者: English ⇄ 医師: 日本語',
    );
    expect(screen.getByTestId('lang-pair-ja_en').textContent).toContain(
      '✈️ 患者: 日本語 ⇄ 医師: English',
    );

    // 準備 Step 1 で「✈️ 患者: 日本語 ⇄ 医師: English」を選択し、準備 Step 2 へ進んで開始
    fireEvent.click(screen.getByTestId('lang-pair-ja_en'));
    expect(screen.getByTestId('lang-pair-ja_en').getAttribute('aria-checked')).toBe('true');

    fireEvent.click(screen.getByTestId('consult-setup-next-button'));
    fireEvent.click(screen.getByTestId('start-consult-button'));

    await waitFor(() => {
      expect(screen.getByTestId('consult-step-2')).toBeTruthy();
    });

    // Gemini 応答時は「Gemini AI 接続済」バッジが表示されること
    expect(screen.getByTestId('care-ai-mode-badge').textContent).toContain('Gemini AI 接続済');

    // 下部（患者側）タイムライン吹き出しに医師の英語発言と日本語訳の両方が表示されること
    expect(screen.getByTestId('patient-doctor-english').textContent).toContain(
      'What brings you in today?',
    );
    expect(screen.getByTestId('patient-doctor-japanese').textContent).toContain(
      '本日はどのような症状でしょうか？',
    );

    // デフォルト格納の1行バー「💡 AI3択回答候補を開く（3件） ▲」を開き、日本語の3択回答をタップすると上部180度回転の医師側画面には「英語医療表現」が大きく表示されること
    fireEvent.click(screen.getByTestId('toggle-suggestions-drawer-button'));
    fireEvent.click(
      screen.getByRole('button', {
        name: /昨日の夜から喉の痛みがあり、今朝は38.0度の熱がありました/,
      }),
    );
    expect(screen.getByTestId('doctor-patient-message').textContent).toBe(
      'My throat has hurt since last night, and I had a 38.0°C fever this morning.',
    );

    // 診察終了 → 再診指示がない場合はカレンダーフォームが初期折りたたみ状態であること
    fireEvent.click(screen.getByTestId('end-consult-bar-button'));

    await waitFor(() => {
      expect(screen.getByTestId('consultation-summary-card')).toBeTruthy();
    });

    expect(screen.queryByTestId('followup-calendar-link')).toBeNull();
    const expandBtn = screen.getByTestId('expand-manual-followup-button');
    expect(expandBtn.textContent).toBe('必要に応じて次回の受診予定を手動で登録する');

    // ボタンを押すと手動登録フォームと Google Calendar ボタンが展開されること
    fireEvent.click(expandBtn);
    expect(screen.getByTestId('followup-calendar-link')).toBeTruthy();
  });

  it('React Strict Mode（開発環境800ms呼び出し演出）かつAPI通信失敗時でも「発信・接続中…」で停止せず、確実にローカルフォールバックで会話を開始する', async () => {
    vi.useFakeTimers();
    vi.stubEnv('NODE_ENV', 'development');

    // /api/sandbox-reception を意図的にネットワーク例外にしてフォールバックも同時検証
    const failingFetch = vi.fn(async (url: string) => {
      if (url.includes('/api/tts') || url.includes('/api/care/tts')) {
        return new Response(JSON.stringify({ available: false }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      throw new Error('network_down');
    });
    vi.stubGlobal('fetch', failingFetch);

    render(
      <StrictMode>
        <SandboxCallView
          intent="昨日の夜から喉の痛みと38度の熱があり、初診予約をお願いします"
          voice="female"
          onExit={() => {}}
          clinic={SANDBOX_CLINIC}
        />
      </StrictMode>,
    );

    // 開始直後は呼び出しインジケーター（約2.5秒）が表示される
    expect(screen.getByTestId('sandbox-dialing-indicator')).toBeTruthy();

    // 呼び出し演出経過後、Strict Mode のクリーンアップに握りつぶされることなくローカルフォールバック応答へ進むこと
    await act(async () => {
      await vi.advanceTimersByTimeAsync(2600);
    });

    expect(screen.queryByTestId('sandbox-dialing-indicator')).toBeNull();
    expect(
      screen.getByText(/お電話ありがとうございます。EchoBridge Care 模擬クリニックでございます/),
    ).toBeTruthy();

    // 初回受付発言の直後は「AI3択回答候補を開く（3件）」バーがリングパルス（animate-action-cue）で誘導され、インバウンド保険証・パスポート3択に展開できること
    const sandboxToggleBtn = screen.getByTestId('sandbox-toggle-suggestions-button');
    expect(sandboxToggleBtn.getAttribute('aria-expanded')).toBe('false');
    expect(sandboxToggleBtn.className).toContain('animate-action-cue');
    expect(sandboxToggleBtn.textContent).toContain('AI3択回答候補を開く（3件）');
    expect(sandboxToggleBtn.textContent).not.toContain('💡');
    expect(sandboxToggleBtn.textContent).not.toContain('▲');

    fireEvent.click(sandboxToggleBtn);
    expect(sandboxToggleBtn.getAttribute('aria-expanded')).toBe('true');
    const firstSlotBtn = screen.getByRole('button', {
      name: /明日の午前10時30分でお願いいたします/,
    });
    expect(firstSlotBtn).toBeTruthy();

    // 日時を選ぶと次のターンでインバウンド対応のシンプルかつ自然な保険証・パスポート案内と3択候補が提示されること
    await act(async () => {
      fireEvent.click(firstSlotBtn);
      await vi.advanceTimersByTimeAsync(200);
    });
    expect(
      screen.getByText(
        /健康保険証（または資格確認書）はお持ちですか？観光などで保険証がない場合は、パスポートとお支払い手段をご持参ください。/,
      ),
    ).toBeTruthy();
    fireEvent.click(screen.getByTestId('sandbox-toggle-suggestions-button'));
    expect(
      screen.getByRole('button', { name: /日本の健康保険証を持参します/ }),
    ).toBeTruthy();
    expect(
      screen.getByRole('button', { name: /観光客のためパスポートと海外旅行保険証を持参します/ }),
    ).toBeTruthy();
    expect(
      screen.getByRole('button', { name: /保険未加入のためパスポート持参で自費診療を希望します/ }),
    ).toBeTruthy();
  });

  it('英語モード時の対面診察画面（/consult）で医師発言ボックスのヘッダーが Doctor’s Question (Translated for Patient) になる', async () => {
    saveUserLanguage('en');
    const fetchMock = vi.fn(async (url: string) => {
      if (url.includes('/api/tts') || url.includes('/api/care/tts')) {
        return new Response(JSON.stringify({ available: false }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      throw new Error('offline_fallback');
    });
    vi.stubGlobal('fetch', fetchMock);

    render(<FaceToFaceConsultPage />);
    fireEvent.click(screen.getByTestId('consult-setup-next-button'));
    fireEvent.click(screen.getByTestId('start-consult-button'));

    await waitFor(() => {
      expect(screen.getByTestId('consult-step-2')).toBeTruthy();
    });

    expect(screen.getByTestId('patient-doctor-box-header').textContent).toBe(
      "🩺 Doctor's Question (Translated for Patient)",
    );
  });

  it('日本語モード Step 1 の「例を入力」で希望エリア（新宿駅周辺）と出発地（新宿駅）も同時自動入力され、診察後「トップへ戻る」で初期2択ハブ画面に確実にリセットされる', async () => {
    const fetchMock = vi.fn(async (url: string) => {
      if (url.includes('/api/tts') || url.includes('/api/care/tts')) {
        return new Response(JSON.stringify({ available: false }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      return new Response(
        JSON.stringify({
          chiefComplaint: '咽頭痛・発熱',
          chiefComplaintEn: 'Sore throat and fever',
          diagnosticPoints: ['咽頭炎の所見'],
          diagnosticPointsEn: ['Pharyngitis'],
          prescriptionsAndInstructions: ['安静と水分補給'],
          prescriptionsAndInstructionsEn: ['Rest and hydrate'],
          followUp: {
            spokenText: null,
            recommendedDate: null,
            recommendedStartTime: '10:00',
            title: '再診予定',
            details: '',
          },
          ai: { source: 'fallback', reason: 'not_configured' },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      );
    });
    vi.stubGlobal('fetch', fetchMock);

    // Next.js ルートキャッシュと同様に EchoBridgeCareHomePage が予約ウィザード途中の状態で保持されているケースを再現
    const homeView = render(<EchoBridgeCareHomePage />);
    fireEvent.click(screen.getByTestId('hub-card-triage'));
    fireEvent.click(screen.getByTestId('step0-fill-standard-button'));
    fireEvent.click(screen.getByTestId('step0-run-triage-button'));
    await waitFor(() => {
      expect(screen.getByTestId('triage-proceed-step1-button')).toBeTruthy();
    });
    fireEvent.click(screen.getByTestId('triage-proceed-step1-button'));
    expect(screen.getByTestId('wizard-step-1')).toBeTruthy();

    // 日本語モードで「例を入力」を押すと、希望エリア＝新宿駅周辺・出発地＝新宿駅まで同時入力されること
    fireEvent.click(screen.getByTestId('clinic-fill-example-button'));
    expect((screen.getByTestId('wizard-area-input') as HTMLInputElement).value).toBe('新宿駅周辺');
    expect((screen.getByTestId('wizard-origin-input') as HTMLInputElement).value).toBe('新宿駅');

    // 別ルート（/consult）で診察を完了して「トップへ戻る」をクリックした際、キャッシュされたウィザード画面ではなく初期スタート画面（home-hub）へ確実にリセットされること
    const consultView = render(<FaceToFaceConsultPage />);
    fireEvent.click(screen.getByTestId('consult-setup-next-button'));
    fireEvent.click(screen.getByTestId('start-consult-button'));
    await waitFor(() => {
      expect(screen.getByTestId('consult-step-2')).toBeTruthy();
    });
    fireEvent.click(screen.getByTestId('end-consult-bar-button'));
    await waitFor(() => {
      expect(screen.getByTestId('consult-back-to-top-link')).toBeTruthy();
    });

    fireEvent.click(screen.getByTestId('consult-back-to-top-link'));
    consultView.unmount();

    expect(screen.getByTestId('home-hub')).toBeTruthy();
    expect(screen.queryByTestId('wizard-step-1')).toBeNull();
    expect(screen.getByTestId('hub-card-triage')).toBeTruthy();

    // さらに /?reset=1 クエリパラメータ経由の直接遷移でもハブへリセットされ、URLクエリがクリーン化されること
    fireEvent.click(screen.getByTestId('hub-card-triage'));
    expect(screen.getByTestId('wizard-step-0')).toBeTruthy();
    homeView.unmount();

    window.history.replaceState(null, '', '/?reset=1');
    render(<EchoBridgeCareHomePage />);
    await waitFor(() => {
      expect(screen.getByTestId('home-hub')).toBeTruthy();
      expect(window.location.search).toBe('');
    });
  });

  it('3箇所の「✨ AIブラッシュアップ」ボタン（予約Step1・予約Step3・対面診察準備Step2）：空欄時無効化・医療表現への整形・整形後の自由編集が動作する', async () => {
    const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
      if (url.includes('/api/polish-draft')) {
        const body = JSON.parse(String(init?.body ?? '{}')) as {
          text?: string;
          field?: string;
        };
        if (body.field === 'symptoms') {
          return new Response(
            JSON.stringify({
              polishedText:
                '昨日の夜から38度の発熱と咽頭痛がございます。本日の初診受診を希望しております。',
              ai: { source: 'fallback', reason: 'not_configured' },
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          );
        }
        if (body.field === 'intent') {
          return new Response(
            JSON.stringify({
              polishedText:
                '昨日の夜から発熱と咽頭痛があるため、初診の予約をお願いしたくご連絡いたしました。',
              ai: { source: 'fallback', reason: 'not_configured' },
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          );
        }
        return new Response(
          JSON.stringify({
            polishedText: '昨夜からの咽頭痛と発熱があり受診いたしました。薬物アレルギーはございません。',
            ai: { source: 'fallback', reason: 'not_configured' },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }
      if (url.includes('/api/clinic-search')) {
        return new Response(
          JSON.stringify({
            organizedSymptoms: '発熱・咽頭痛',
            organizedSymptomsEn: 'Fever and sore throat',
            recommendedDepartments: ['内科'],
            urgencyNote: '',
            suggestedIntent: 'きのうから熱とのどが痛いので予約したいです',
            clinics: [SANDBOX_CLINIC],
            ai: { source: 'fallback', reason: 'not_configured' },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }
      return new Response(JSON.stringify({ available: false }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    });
    vi.stubGlobal('fetch', fetchMock);

    // 1. 予約ウィザード Step 1 & Step 3
    const homeView = render(<EchoBridgeCareHomePage />);
    fireEvent.click(screen.getByTestId('hub-card-triage'));
    fireEvent.click(screen.getByTestId('step0-fill-standard-button'));
    fireEvent.click(screen.getByTestId('step0-run-triage-button'));
    await waitFor(() => {
      expect(screen.getByTestId('triage-proceed-step1-button')).toBeTruthy();
    });
    fireEvent.click(screen.getByTestId('triage-proceed-step1-button'));

    const symptomsTextarea = screen.getByLabelText(/1\. 主訴・具体的な要件/) as HTMLTextAreaElement;
    fireEvent.change(symptomsTextarea, { target: { value: '' } });
    const step1PolishBtn = screen.getByTestId('step1-ai-polish-button') as HTMLButtonElement;
    expect(step1PolishBtn.disabled).toBe(true);

    fireEvent.change(symptomsTextarea, {
      target: { value: 'きのうの夜から38度の熱とのどが痛い。今日みたい' },
    });
    expect(step1PolishBtn.disabled).toBe(false);

    fireEvent.click(step1PolishBtn);
    await waitFor(() => {
      expect(symptomsTextarea.value).toBe(
        '昨日の夜から38度の発熱と咽頭痛がございます。本日の初診受診を希望しております。',
      );
    });
    // 整形後もユーザーが自由に追記・編集できること
    fireEvent.change(symptomsTextarea, {
      target: { value: `${symptomsTextarea.value}（咳も少しあります）` },
    });
    expect(symptomsTextarea.value).toContain('（咳も少しあります）');

    // 必須の希望エリア・希望タイミングを選択して Step 2 -> Step 3 へ進む
    fireEvent.click(screen.getByTestId('area-preset-chip-0'));
    fireEvent.click(screen.getByTestId('time-filter-earliest'));
    fireEvent.click(screen.getByTestId('wizard-step1-next'));
    await waitFor(() => {
      expect(screen.getByTestId('select-sandbox-clinic-button')).toBeTruthy();
    });
    fireEvent.click(screen.getByTestId('select-sandbox-clinic-button'));

    const step3PolishBtn = screen.getByTestId('step3-ai-polish-button') as HTMLButtonElement;
    const intentTextarea = screen.getByLabelText(/最初に伝える用件/) as HTMLTextAreaElement;
    fireEvent.change(intentTextarea, { target: { value: '' } });
    expect(step3PolishBtn.disabled).toBe(true);

    // 空欄で通話開始を押すとエラーメッセージが表示され通話遷移をブロックすること
    fireEvent.click(screen.getByTestId('wizard-step3-start-call'));
    expect(screen.getByTestId('step3-intent-error')).toBeTruthy();

    fireEvent.change(intentTextarea, {
      target: { value: 'きのうから熱とのどが痛いので初診予約したい' },
    });
    expect(screen.queryByTestId('step3-intent-error')).toBeNull();
    expect(step3PolishBtn.disabled).toBe(false);
    fireEvent.click(step3PolishBtn);
    await waitFor(() => {
      expect(intentTextarea.value).toBe(
        '昨日の夜から発熱と咽頭痛があるため、初診の予約をお願いしたくご連絡いたしました。',
      );
    });
    fireEvent.change(intentTextarea, {
      target: { value: `${intentTextarea.value} 午後希望です。` },
    });
    expect(intentTextarea.value).toContain('午後希望です。');
    homeView.unmount();

    // 2. 対面診察 準備 Step 2
    render(<FaceToFaceConsultPage />);
    fireEvent.click(screen.getByTestId('consult-setup-next-button'));

    const consultPolishBtn = screen.getByTestId('consult-ai-polish-button') as HTMLButtonElement;
    expect(consultPolishBtn.disabled).toBe(true);

    const consultTextarea = screen.getByLabelText(
      /最初に医師へ見せる主訴メモ/,
    ) as HTMLTextAreaElement;
    fireEvent.change(consultTextarea, {
      target: { value: 'きのうの夜からのどが痛くて熱がある。アレルギーなし' },
    });
    expect(consultPolishBtn.disabled).toBe(false);
    fireEvent.click(consultPolishBtn);
    await waitFor(() => {
      expect(consultTextarea.value).toBe(
        '昨夜からの咽頭痛と発熱があり受診いたしました。薬物アレルギーはございません。',
      );
    });
    fireEvent.change(consultTextarea, {
      target: { value: `${consultTextarea.value} 解熱剤を希望します。` },
    });
    expect(consultTextarea.value).toContain('解熱剤を希望します。');
  });

  it('Google Maps 経路案内と周辺地図の一致・即答フレーズバーの右スワイプUI・再診時刻未指定時の終日カレンダーURLが正しく動作する', async () => {
    const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
      if (url.includes('/api/tts') || url.includes('/api/care/tts')) {
        return new Response(JSON.stringify({ available: false }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      const body = JSON.parse(String(init?.body ?? '{}')) as { action?: string };
      if (url.includes('/api/sandbox-reception') && body.action === 'summary') {
        return new Response(
          JSON.stringify({
            appointment: {
              title: '初診予約（EchoBridge Care 模擬クリニック）',
              date: '2026-11-15',
              startTime: '10:30',
              endTime: '11:00',
              location: SANDBOX_CLINIC.name,
              address: SANDBOX_CLINIC.address,
              details: '保険証持参',
              aiFields: ['title', 'date', 'startTime', 'location', 'address'],
            },
            ai: { source: 'fallback', reason: 'not_configured' },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }
      if (url.includes('/api/sandbox-reception')) {
        return new Response(
          JSON.stringify({
            receptionistJa: '明日の午前10時30分でご予約を承りました。',
            receptionistEn: 'Your appointment is booked for tomorrow at 10:30 AM.',
            isReservationConfirmed: true,
            suggestions: [
              { text: 'ありがとうございます。', displayText: 'ありがとうございます。', tag: 'お礼' },
              { text: '持ち物はありますか？', displayText: '持ち物はありますか？', tag: '持ち物' },
              { text: '場所はどこですか？', displayText: '場所はどこですか？', tag: '場所' },
            ],
            ai: { source: 'fallback', reason: 'not_configured' },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }
      if (body.action === 'simulate_doctor') {
        return new Response(
          JSON.stringify({
            doctorJa: 'お薬を出しますので、2週間後に再受診してください。',
            doctorEn: 'Please return in 2 weeks.',
            suggestions: [
              { text: 'わかりました。', displayText: 'わかりました。', tag: '了解' },
              { text: '気をつけることはありますか？', displayText: '気をつけることはありますか？', tag: '注意点' },
              { text: 'ありがとうございます。', displayText: 'ありがとうございます。', tag: 'お礼' },
            ],
            ai: { source: 'fallback', reason: 'not_configured' },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }
      // 時刻言及なしの診察後サマリー（recommendedStartTime: ""）
      return new Response(
        JSON.stringify({
          chiefComplaint: '咽頭痛',
          chiefComplaintEn: 'Sore throat',
          diagnosticPoints: ['軽度の咽頭炎'],
          diagnosticPointsEn: ['Mild pharyngitis'],
          prescriptionsAndInstructions: ['解熱鎮痛薬を処方'],
          prescriptionsAndInstructionsEn: ['Analgesic prescribed'],
          followUp: {
            spokenText: '2週間後に再受診',
            recommendedDate: '2026-11-26',
            recommendedStartTime: '',
            title: '再診予定（EchoBridge Care 模擬クリニック）',
            details: '主訴: 咽頭痛',
          },
          ai: { source: 'fallback', reason: 'not_configured' },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      );
    });
    vi.stubGlobal('fetch', fetchMock);

    // 1. SandboxCallView: 即答フレーズの横スワイプUI ＆ 完了画面のGoogle Maps目的地完全一致
    const sandboxView = render(
      <SandboxCallView
        intent="初診予約をお願いします"
        voice="female"
        onExit={() => {}}
        clinic={SANDBOX_CLINIC}
        originLocation="新宿駅"
      />,
    );

    await waitFor(() => {
      expect(screen.getByTestId('sandbox-quick-phrases-scroll-container')).toBeTruthy();
      expect(
        screen.getByRole('button', { name: /通話を終了して予約・経路を確認/ }),
      ).toBeTruthy();
    });

    const sandboxHeader = screen.getByTestId('sandbox-quick-phrases-header');
    expect(sandboxHeader.textContent).toContain('即答フレーズ（ワンタップ伝達）：');
    expect(screen.getByTestId('sandbox-toggle-saved-phrases-button')).toBeTruthy();

    const sandboxScroll = screen.getByTestId('sandbox-quick-phrases-scroll-container');
    expect(sandboxScroll.className).toContain('overflow-x-auto');
    expect(sandboxScroll.className).toContain('touch-pan-x');
    expect(sandboxScroll.className).toContain('scroll-smooth');
    expect(screen.getByTestId('sandbox-quick-phrases-right-fade')).toBeTruthy();
    fireEvent.click(screen.getByTestId('sandbox-quick-phrases-scroll-right'));

    fireEvent.click(screen.getByRole('button', { name: /通話を終了して予約・経路を確認/ }));

    await waitFor(() => {
      expect(screen.getByTestId('sandbox-call-completed')).toBeTruthy();
    });

    // 画面上の表示名・住所はそのまま維持しつつ、Google Maps URL には実在ランドマーク（東京駅 丸の内北口）を渡していること
    const completedText = screen.getByTestId('sandbox-call-completed').textContent ?? '';
    expect(completedText).toContain('[審査・検証用] EchoBridge Care 模擬クリニック');
    expect(completedText).toContain('東京都千代田区丸の内1-9-1 丸の内メディカルプラザ 3階');
    const dirLink = screen.getByTestId('maps-directions-link') as HTMLAnchorElement;
    const areaLink = screen.getByTestId('maps-area-search-link') as HTMLAnchorElement;
    const dirDestination = new URL(dirLink.href).searchParams.get('destination');
    const areaQuery = new URL(areaLink.href).searchParams.get('query');
    expect(dirDestination).toBe('東京駅 丸の内北口');
    expect(areaQuery).toBe('東京駅 丸の内北口');
    expect(dirDestination).toBe(areaQuery);
    sandboxView.unmount();

    // 2. 対面診察モード: 即答フレーズの横スワイプUI ＆ 再診時刻未指定時の終日予定URL（勝手な 10:00 補完なし）
    render(<FaceToFaceConsultPage />);
    fireEvent.click(screen.getByTestId('consult-setup-next-button'));
    fireEvent.click(screen.getByTestId('start-consult-button'));

    await waitFor(() => {
      expect(screen.getByTestId('consult-quick-phrases-scroll-container')).toBeTruthy();
    });
    const consultScroll = screen.getByTestId('consult-quick-phrases-scroll-container');
    expect(consultScroll.className).toContain('overflow-x-auto');
    expect(consultScroll.className).toContain('touch-pan-x');
    expect(consultScroll.className).toContain('scroll-smooth');
    expect(screen.getByTestId('consult-quick-phrases-right-fade')).toBeTruthy();
    fireEvent.click(screen.getByTestId('consult-quick-phrases-scroll-right'));

    fireEvent.click(screen.getByTestId('end-consult-bar-button'));

    await waitFor(() => {
      expect(screen.getByTestId('consultation-summary-card')).toBeTruthy();
    });

    // 時刻言及なし時は開始時刻が空欄のままで、終日予定（All-Day Event: 20261126/20261127）として Google Calendar URL が生成されること
    const timeInput = screen.getByLabelText('開始時刻') as HTMLInputElement;
    expect(timeInput.value).toBe('');
    expect(screen.getByTestId('followup-allday-hint')).toBeTruthy();

    const calLink = screen.getByTestId('followup-calendar-link') as HTMLAnchorElement;
    expect(new URL(calLink.href).searchParams.get('dates')).toBe('20261126/20261127');
    expect(calLink.href).not.toContain('T100000');

    // ユーザーが後から時刻（例: 14:30）を入力した場合は時刻付きURLへ切り替わること
    fireEvent.change(timeInput, { target: { value: '14:30' } });
    expect(new URL(calLink.href).searchParams.get('dates')).toBe(
      '20261126T143000/20261126T153000',
    );
  });

  it('第7フェーズ検証①：通話中（SandboxCallView）の音声入力ボタン（非対応案内 ＆ Web Speech API 認識入力）と未確定登録文の自動追加が動作する', async () => {
    const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
      if (url.includes('/api/tts') || url.includes('/api/care/tts')) {
        return new Response(JSON.stringify({ available: false }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      if (url.includes('/api/clinic-search')) {
        return new Response(
          JSON.stringify({
            organizedSymptoms: '発熱・咽頭痛',
            organizedSymptomsEn: 'Fever and sore throat',
            recommendedDepartments: ['内科'],
            urgencyNote: '',
            suggestedIntent: '初診予約をお願いします',
            clinics: [SANDBOX_CLINIC],
            ai: { source: 'fallback', reason: 'not_configured' },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }
      const body = JSON.parse(String(init?.body ?? '{}')) as { action?: string };
      if (url.includes('/api/sandbox-reception') && body.action !== 'summary') {
        return new Response(
          JSON.stringify({
            receptionistJa: 'お電話ありがとうございます。ご希望の日時はございますか？',
            receptionistEn: 'Thank you for calling. When would you like to come in?',
            isReservationConfirmed: false,
            suggestions: [
              { text: '明日の午前でお願いします', displayText: '明日の午前でお願いします', tag: '明日午前' },
              { text: '今日の午後でお願いします', displayText: '今日の午後でお願いします', tag: '今日午後' },
              { text: 'いつでも大丈夫です', displayText: 'いつでも大丈夫です', tag: '随時' },
            ],
            ai: { source: 'fallback', reason: 'not_configured' },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }
      return new Response(JSON.stringify({ available: false }), { status: 200 });
    });
    vi.stubGlobal('fetch', fetchMock);

    // Step 1 -> Step 2 -> Step 3 で確定ボタンを押さずに登録文を入力したまま「通話開始」を押す
    const homeView = render(<EchoBridgeCareHomePage />);
    fireEvent.click(screen.getByTestId('hub-card-triage'));
    fireEvent.click(screen.getByTestId('step0-fill-standard-button'));
    fireEvent.click(screen.getByTestId('step0-run-triage-button'));
    await waitFor(() => {
      expect(screen.getByTestId('triage-proceed-step1-button')).toBeTruthy();
    });
    fireEvent.click(screen.getByTestId('triage-proceed-step1-button'));
    fireEvent.click(screen.getByTestId('clinic-fill-example-button'));
    fireEvent.click(screen.getByTestId('wizard-step1-next'));

    await waitFor(() => {
      expect(screen.getByTestId('select-sandbox-clinic-button')).toBeTruthy();
    });
    fireEvent.click(screen.getByTestId('select-sandbox-clinic-button'));

    // 目立つ確定ボタン（絵文字・括弧なし純テキスト）が表示されていること、かつ確定ボタンを押さずに「通話開始」しても未確定ドラフトが自動保存されること
    expect(screen.getByTestId('confirm-add-custom-phrase-button').textContent).toBe(
      '登録文を確定してリストに追加',
    );
    fireEvent.change(screen.getByLabelText('新しい文を登録'), {
      target: { value: '保険証と医療証を持参します。' },
    });
    fireEvent.click(screen.getByTestId('wizard-step3-start-call'));

    await waitFor(() => {
      expect(screen.getByTestId('sandbox-toggle-saved-phrases-button').textContent).toBe(
        '登録文（2件）',
      );
    });
    fireEvent.click(screen.getByTestId('sandbox-toggle-saved-phrases-button'));
    expect(screen.getByTestId('sandbox-saved-phrases-panel').textContent).toContain(
      DEFAULT_CARE_CUSTOM_PHRASE_TEXT.ja,
    );
    expect(screen.getByTestId('sandbox-saved-phrases-panel').textContent).toContain(
      '保険証と医療証を持参します。',
    );

    // 1. SpeechRecognition 非対応環境では音声入力ボタンを押すと案内バナーが表示されること
    const micBtn = screen.getByTestId('sandbox-voice-input-button');
    fireEvent.click(micBtn);
    expect(screen.getByTestId('sandbox-voice-unsupported-notice')).toBeTruthy();

    // 2. SpeechRecognition 対応環境（モック）では音声認識結果が自由入力欄へ反映されること
    resetCareSpeechCache();
    class FakeSpeechRecognition {
      lang = 'ja-JP';
      interimResults = true;
      continuous = false;
      onresult: ((ev: unknown) => void) | null = null;
      onerror: ((ev: unknown) => void) | null = null;
      onend: (() => void) | null = null;
      start() {
        this.onresult?.({
          resultIndex: 0,
          results: [
            {
              0: { transcript: '明日の午前11時にお願いします' },
              isFinal: true,
              length: 1,
            },
          ],
        });
        this.onend?.();
      }
      stop() {
        this.onend?.();
      }
    }
    (window as unknown as { SpeechRecognition: unknown }).SpeechRecognition =
      FakeSpeechRecognition;

    fireEvent.click(micBtn);
    const freeInput = document.getElementById('sandbox-free-input') as HTMLInputElement;
    expect(freeInput.value).toContain('明日の午前11時にお願いします');

    delete (window as unknown as { SpeechRecognition?: unknown }).SpeechRecognition;
    homeView.unmount();
  });

  it('第7フェーズ検証②：診察中の「✨ AI整形」と「📤 医師へ表示」の分離・再診カレンダーの医療機関住所反映・診察後トップ復帰時のステート完全リセットが動作する', async () => {
    const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
      if (url.includes('/api/tts') || url.includes('/api/care/tts')) {
        return new Response(JSON.stringify({ available: false }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      if (url.includes('/api/polish-draft')) {
        return new Response(
          JSON.stringify({
            polishedText: '昨夜から咽頭痛と38度の発熱がございます。',
            ai: { source: 'fallback', reason: 'not_configured' },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }
      const body = JSON.parse(String(init?.body ?? '{}')) as { action?: string };
      if (body.action === 'simulate_doctor') {
        return new Response(
          JSON.stringify({
            doctorJa: '本日はどのような症状でしょうか？',
            doctorEn: 'What brings you in today?',
            suggestions: [
              { text: '喉が痛いです。', displayText: '喉が痛いです。', tag: '喉の痛み' },
              { text: '熱があります。', displayText: '熱があります。', tag: '発熱' },
              { text: '咳が出ます。', displayText: '咳が出ます。', tag: '咳' },
            ],
            ai: { source: 'fallback', reason: 'not_configured' },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }
      return new Response(
        JSON.stringify({
          chiefComplaint: '咽頭痛および発熱',
          chiefComplaintEn: 'Sore throat and fever',
          diagnosticPoints: ['所見：軽度の咽頭発赤あり'],
          diagnosticPointsEn: ['Finding: Mild throat redness'],
          prescriptionsAndInstructions: ['処方：解熱鎮痛薬（5日分）', '次回受診：2週間後に再受診'],
          prescriptionsAndInstructionsEn: ['Rx: Analgesic (5 days)', 'Follow-up: Return in 2 weeks'],
          followUp: {
            spokenText: '2週間後の午前10時に再受診',
            recommendedDate: '2026-11-26',
            recommendedStartTime: '10:00',
            title: '再診予定（EchoBridge Care 模擬クリニック）',
            details: '主訴: 咽頭痛および発熱',
          },
          ai: { source: 'fallback', reason: 'not_configured' },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      );
    });
    vi.stubGlobal('fetch', fetchMock);

    // Next.js 16 のルートキャッシュ（<Activity>）を模して Home と Consult の両方をマウント保持
    render(
      <>
        <EchoBridgeCareHomePage />
        <FaceToFaceConsultPage />
      </>,
    );

    fireEvent.click(screen.getByTestId('consult-setup-next-button'));

    // 準備 Step 2 でも未確定の登録文を入力したまま「診察開始」を押すと自動登録されること
    fireEvent.change(screen.getByLabelText('新しい文を登録'), {
      target: { value: 'ペニシリン系で発疹が出たことがあります。' },
    });
    fireEvent.click(screen.getByTestId('start-consult-button'));

    await waitFor(() => {
      expect(screen.getByTestId('consult-step-2')).toBeTruthy();
    });
    expect(screen.getByTestId('consult-toggle-saved-phrases-button').textContent).toBe(
      '登録文（2件）',
    );

    // 診察中下部バー：「✨ AI整形」と「📤 医師へ表示」が独立した2ボタンになっていること
    const polishBtn = screen.getByTestId('consult-active-polish-button') as HTMLButtonElement;
    const sendBtn = screen.getByTestId('consult-send-to-doctor-button') as HTMLButtonElement;
    expect(polishBtn.disabled).toBe(true);
    expect(sendBtn.disabled).toBe(true);

    const activeInput = screen.getByLabelText('医師に伝える内容') as HTMLInputElement;
    fireEvent.change(activeInput, { target: { value: 'きのうからのどが痛くて38度ある' } });
    expect(polishBtn.disabled).toBe(false);
    expect(sendBtn.disabled).toBe(false);

    // [✨ AI整形] を押すと、まだ医師側には送信されず入力欄のテキストだけが丁寧な医療表現へ書き換わること
    fireEvent.click(polishBtn);
    await waitFor(() => {
      expect(activeInput.value).toBe('昨夜から咽頭痛と38度の発熱がございます。');
    });
    expect(screen.queryByTestId('doctor-patient-message')).toBeNull();

    // 整形後の文面をユーザーが微調整してから [📤 医師へ表示] を押すと、微調整後の文面がそのまま医師側180度画面に表示されること
    fireEvent.change(activeInput, {
      target: { value: '昨夜から咽頭痛と38度の発熱がございます。市販薬はまだ飲んでいません。' },
    });
    fireEvent.click(sendBtn);

    await waitFor(() => {
      expect(screen.getByTestId('doctor-patient-message').textContent).toBe(
        '昨夜から咽頭痛と38度の発熱がございます。市販薬はまだ飲んでいません。',
      );
    });
    expect(activeInput.value).toBe('');

    // 診察終了 -> サマリー画面へ
    fireEvent.click(screen.getByTestId('end-consult-bar-button'));
    await waitFor(() => {
      expect(screen.getByTestId('consult-step-3')).toBeTruthy();
    });

    // 再診 Google Calendar フォームに医療機関の住所欄があり、URL の location パラメータに病院名＋住所が含まれること
    const addressInput = screen.getByTestId('followup-clinic-address-input') as HTMLInputElement;
    expect(addressInput.value).toBe(SANDBOX_CLINIC.address);

    const calLink = screen.getByTestId('followup-calendar-link') as HTMLAnchorElement;
    expect(new URL(calLink.href).searchParams.get('location')).toContain(SANDBOX_CLINIC.address);

    fireEvent.change(addressInput, { target: { value: '東京都新宿区西新宿2-8-1' } });
    expect(new URL(calLink.href).searchParams.get('location')).toContain('東京都新宿区西新宿2-8-1');

    // ステート残留バグ検証：「トップへ戻る」を押すと、アンマウントされずキャッシュ保持されたままでも即座に準備 Step 1/2 へ完全リセットされること！
    fireEvent.click(screen.getByTestId('consult-back-to-top-link'));
    await waitFor(() => {
      expect(screen.queryByTestId('consult-step-3')).toBeNull();
      expect(screen.getByTestId('consult-setup-step-1')).toBeTruthy();
      expect(screen.getByTestId('consult-step-indicator').textContent).toBe('準備 Step 1/2');
    });

    // さらに Step 0 ヘッダーの「対面診察へ」リンク押下でも確実に初期状態（準備 Step 1/2）になること
    fireEvent.click(screen.getByTestId('consult-setup-next-button'));
    expect(screen.getByTestId('consult-setup-step-2')).toBeTruthy();
    fireEvent.click(screen.getByTestId('hub-card-triage'));
    fireEvent.click(screen.getByTestId('wizard-header-consult-link'));
    await waitFor(() => {
      expect(screen.getByTestId('consult-setup-step-1')).toBeTruthy();
    });
  });

  it('第7フェーズ検証③：HomeHistorySection コンポーネントから履歴確認・再予約コールバック・対面診察引き継ぎが動作し、トップ画面自体はクリーンに維持される', async () => {
    saveReservationRecord({
      id: 'res-hist-1',
      createdAt: '2026-11-12T09:00:00.000Z',
      clinicName: '新宿駅前クリニック',
      departmentLabel: '内科',
      address: '東京都新宿区新宿3-38-1',
      originLocation: '新宿駅',
      date: '2026-11-14',
      startTime: '10:30',
      symptomsMemo: '3日前からの咳と微熱',
      userLanguage: 'ja',
    });
    saveConsultationRecord({
      id: 'con-hist-1',
      createdAt: '2026-11-13T02:00:00.000Z',
      clinicName: '丸の内総合内科',
      clinicAddress: '東京都千代田区丸の内1-9-1',
      userLanguage: 'ja',
      turns: [],
      summary: {
        chiefComplaint: '昨夜からの咽頭痛と38度の発熱',
        chiefComplaintEn: 'Sore throat and 38C fever since last night',
        diagnosticPoints: ['所見：咽頭の発赤あり', '既往・アレルギー：特記事項なし'],
        prescriptionsAndInstructions: ['処方：解熱鎮痛薬（5日分）', '療養指示：安静と水分補給'],
        followUp: {
          spokenText: '2週間後に再受診',
          recommendedDate: '2026-11-27',
          recommendedStartTime: '10:00',
          title: '再診予定（丸の内総合内科）',
          details: '主訴: 昨夜からの咽頭痛と38度の発熱',
        },
        ai: { source: 'fallback', reason: 'not_configured' },
      },
    });

    const rebookSpy = vi.fn();
    const histView = render(<HomeHistorySection onStartRebooking={rebookSpy} />);

    const historySection = screen.getByTestId('hub-history-section');
    expect(historySection).toBeTruthy();
    expect(screen.getByTestId('hub-history-counts').textContent).toBe('予約 1件・受診 1件');
    expect(screen.getByTestId('hub-history-latest-preview').textContent).toContain(
      '丸の内総合内科',
    );
    expect(screen.queryByTestId('hub-history-list-panel')).toBeNull();

    // クリックで履歴一覧パネルを展開し、構造化要約（所見・処方）を確認
    fireEvent.click(screen.getByTestId('hub-history-toggle-button'));
    const listPanel = screen.getByTestId('hub-history-list-panel');
    expect(listPanel.textContent).toContain('所見：咽頭の発赤あり');
    expect(listPanel.textContent).toContain('処方：解熱鎮痛薬（5日分）');
    expect(listPanel.textContent).toContain('新宿駅前クリニック');

    // 1. 予約履歴から「再予約へ」を押すと、症状・出発地ペイロードが渡されること
    fireEvent.click(screen.getByTestId('history-rebook-reservation-res-hist-1'));
    expect(rebookSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        symptomsMemo: '3日前からの咳と微熱',
        originLocation: '新宿駅',
      }),
    );

    // 2. 受診履歴から「対面診察へ」を押して FaceToFaceConsultPage をマウントすると、準備 Step 2/2（病院名・主訴セット済み）へ引き継がれること
    fireEvent.click(screen.getByTestId('history-handoff-consult-con-hist-1'));
    histView.unmount();

    render(<FaceToFaceConsultPage />);
    await waitFor(() => {
      expect(screen.getByTestId('consult-setup-step-2')).toBeTruthy();
      expect(
        (screen.getByLabelText(/最初に医師へ見せる主訴メモ/) as HTMLTextAreaElement).value,
      ).toBe('昨夜からの咽頭痛と38度の発熱');
    });
  });

  it('最終ピンポイント修正検証：英語UIを含む自由入力欄の2段ワイド化（上段w-full入力＋下段3ボタン）と、初回localStorage未設定時のデフォルト登録文1件プリセット（削除時は0件尊重）が動作する', async () => {
    const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
      if (url.includes('/api/tts') || url.includes('/api/care/tts')) {
        return new Response(JSON.stringify({ available: false }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      if (url.includes('/api/polish-draft')) {
        return new Response(
          JSON.stringify({
            polishedText: 'I would like to book an appointment for tomorrow morning at 10:30 AM.',
            ai: { source: 'fallback', reason: 'not_configured' },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }
      const body = JSON.parse(String(init?.body ?? '{}')) as { action?: string };
      if (url.includes('/api/sandbox-reception') && body.action === 'polish') {
        return new Response(
          JSON.stringify({
            japaneseMedicalText: '明日の午前10時30分で予約をお願いいたします。',
            englishText: 'I would like to book an appointment for tomorrow morning at 10:30 AM.',
            ai: { source: 'fallback', reason: 'not_configured' },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }
      if (url.includes('/api/sandbox-reception')) {
        return new Response(
          JSON.stringify({
            receptionistJa: 'お電話ありがとうございます。ご希望の日時はございますか？',
            receptionistEn: 'Thank you for calling. When would you like to come in?',
            isReservationConfirmed: false,
            suggestions: [],
            ai: { source: 'fallback', reason: 'not_configured' },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }
      if (body.action === 'simulate_doctor') {
        return new Response(
          JSON.stringify({
            doctorJa: '本日はどのような症状でしょうか？',
            doctorEn: 'What brings you in today?',
            suggestions: [],
            ai: { source: 'fallback', reason: 'not_configured' },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }
      return new Response(JSON.stringify({ available: false }), { status: 200 });
    });
    vi.stubGlobal('fetch', fetchMock);

    // 1. 初回アクセス（localStorage === null）時：日本語デフォルト登録文1件がプリセットされていること
    expect(window.localStorage.getItem('echobridge.customPhrases.v1')).toBeNull();
    const consultView = render(<FaceToFaceConsultPage />);

    // 準備 Step 1 -> 準備 Step 2 で既に1件プリセットされていること
    fireEvent.click(screen.getByTestId('consult-setup-next-button'));
    expect(screen.getByText(DEFAULT_CARE_CUSTOM_PHRASE_TEXT.ja)).toBeTruthy();

    // 診察開始すると最初から「登録文（1件）」が利用できること
    fireEvent.click(screen.getByTestId('start-consult-button'));
    await waitFor(() => {
      expect(screen.getByTestId('consult-step-2')).toBeTruthy();
    });
    expect(screen.getByTestId('consult-toggle-saved-phrases-button').textContent).toBe(
      '登録文（1件）',
    );
    consultView.unmount();

    // 2. 英語UIに切り替え：英語デフォルト登録文1件がプリセットされ、診察中・通話中の両方で「上段w-full入力欄 ＋ 下段3ボタン（絵文字なし純テキスト＋SVGアイコン1つ）」の2段ワイドレイアウトになっていること
    saveUserLanguage('en');

    const enConsultView = render(<FaceToFaceConsultPage />);
    fireEvent.click(screen.getByTestId('consult-setup-next-button'));
    expect(screen.getByText(DEFAULT_CARE_CUSTOM_PHRASE_TEXT.en)).toBeTruthy();

    fireEvent.click(screen.getByTestId('start-consult-button'));
    await waitFor(() => {
      expect(screen.getByTestId('consult-step-2')).toBeTruthy();
    });
    expect(screen.getByTestId('consult-toggle-saved-phrases-button').textContent).toBe(
      'Saved Phrases (1)',
    );

    const consultInputContainer = screen.getByTestId('consult-active-input-container');
    const consultInput = screen.getByLabelText('Message for the doctor') as HTMLInputElement;
    const consultActionRow = screen.getByTestId('consult-active-action-row');
    expect(consultInput.className).toContain('w-full');
    expect(consultInputContainer.firstElementChild?.contains(consultInput)).toBe(true);
    expect(consultInputContainer.lastElementChild).toBe(consultActionRow);
    expect(consultActionRow.children).toHaveLength(3);
    expect(consultActionRow.children[0]?.textContent).toBe('Voice');
    expect(consultActionRow.children[1]?.textContent).toBe('AI Polish');
    expect(consultActionRow.children[2]?.textContent).toBe('Show to Doctor');
    expect(consultActionRow.children[0]?.querySelectorAll('svg')).toHaveLength(1);
    expect(consultActionRow.children[1]?.querySelectorAll('svg')).toHaveLength(1);
    expect(consultActionRow.children[2]?.querySelectorAll('svg')).toHaveLength(1);

    // ユーザーが準備画面に戻ってプリセット登録文を削除（個別「削除」または「すべて削除」）した場合は 0件 が維持され復活しないこと
    enConsultView.unmount();
    saveUserLanguage('ja');
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    const deleteTestView = render(<FaceToFaceConsultPage />);
    fireEvent.click(screen.getByTestId('consult-setup-next-button'));
    fireEvent.click(screen.getByRole('button', { name: 'すべて削除' }));
    expect(window.localStorage.getItem('echobridge.customPhrases.v1')).toBe('[]');

    fireEvent.click(screen.getByTestId('start-consult-button'));
    await waitFor(() => {
      expect(screen.getByTestId('consult-step-2')).toBeTruthy();
    });
    expect(screen.getByTestId('consult-toggle-saved-phrases-button').textContent).toBe(
      '登録文（0件）',
    );
    deleteTestView.unmount();

    // 3. 通話画面（SandboxCallView）でも英語UI時に2段ワイドレイアウト（上段w-full入力欄 ＋ 下段 [Voice, AI Polish, Send]）とAI整形編集→送信が動作すること
    clearCustomPhrases();
    saveUserLanguage('en');

    render(
      <SandboxCallView
        intent="First visit request"
        voice="female"
        clinic={SANDBOX_CLINIC}
        onExit={() => {}}
      />,
    );

    await waitFor(() => {
      expect(screen.getByText(/When would you like to come in/)).toBeTruthy();
    });

    expect(screen.getByTestId('sandbox-toggle-saved-phrases-button').textContent).toBe(
      'Saved Phrases (1)',
    );

    const sandboxContainer = screen.getByTestId('sandbox-active-input-container');
    const sandboxInput = document.getElementById('sandbox-free-input') as HTMLInputElement;
    const sandboxActionRow = screen.getByTestId('sandbox-active-action-row');
    expect(sandboxInput.className).toContain('w-full');
    expect(sandboxContainer.firstElementChild?.contains(sandboxInput)).toBe(true);
    expect(sandboxContainer.lastElementChild).toBe(sandboxActionRow);
    expect(sandboxActionRow.children).toHaveLength(3);
    expect(sandboxActionRow.children[0]?.textContent).toBe('Voice');
    expect(sandboxActionRow.children[1]?.textContent).toBe('AI Polish');
    expect(sandboxActionRow.children[2]?.textContent).toBe('Send');
    expect(sandboxActionRow.children[0]?.querySelectorAll('svg')).toHaveLength(1);
    expect(sandboxActionRow.children[1]?.querySelectorAll('svg')).toHaveLength(1);
    expect(sandboxActionRow.children[2]?.querySelectorAll('svg')).toHaveLength(1);

    fireEvent.change(sandboxInput, { target: { value: 'tomorrow 10:30 am please' } });
    fireEvent.click(screen.getByTestId('sandbox-active-polish-button'));
    await waitFor(() => {
      expect(sandboxInput.value).toBe(
        'I would like to book an appointment for tomorrow morning at 10:30 AM.',
      );
    });

    fireEvent.click(screen.getByTestId('sandbox-send-button'));
    await waitFor(() => {
      expect(screen.getByText('明日の午前10時30分で予約をお願いいたします。')).toBeTruthy();
    });
  });

  it('6言語統合ブラッシュアップ検証：最上部3×2言語カード・フランス語(fr-FR)通話＆当日受診多言語化・対面診察の動的6言語ペア・浮動ガイド矢印＆マイクロ触覚フィードバックが動作する', async () => {
    const vibrateSpy = vi.fn(() => true);
    Object.defineProperty(window.navigator, 'vibrate', {
      value: vibrateSpy,
      configurable: true,
      writable: true,
    });

    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) => {
        if (url.includes('/api/sandbox-reception')) {
          return new Response(
            JSON.stringify({
              receptionistJa: 'お電話ありがとうございます。明日の午前10時30分はいかがでしょうか？',
              receptionistEn: 'Bonjour, diriez-vous demain à 10h30 ?',
              isReservationConfirmed: false,
              suggestions: [
                {
                  text: 'はい、明日の午前10時30分でお願いいたします。',
                  displayText: 'Oui, demain à 10h30 me convient.',
                  tag: 'Confirmer',
                },
              ],
              ai: { source: 'fallback', reason: 'not_configured' },
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          );
        }
        return new Response(JSON.stringify({ available: false }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }),
    );

    // 1. トップページの最上部ファーストビューにアプリタイトル・「あなたの言語（6言語 3×2 グリッド）」・1つだけのガイド吹き出しが配置されていること
    const hubView = render(<EchoBridgeCareHomePage />);
    const homeContainer = screen.getByTestId('home-hub').firstElementChild as HTMLElement;
    const topLanguageHero = screen.getByTestId('hub-top-language-hero');
    expect(homeContainer.contains(topLanguageHero)).toBe(true);
    expect(screen.getByTestId('hub-language-guide')).toBeTruthy();
    expect(screen.getByTestId('lang-option-fr-FR').textContent).toContain('🇫🇷 Français');

    // フランス語を選択すると、言語選択ガイド吹き出しが自動的に消え、開始ボタンがフランス語＋リングパルスで誘導されること
    fireEvent.click(screen.getByTestId('lang-option-fr-FR'));
    expect(vibrateSpy).toHaveBeenCalled();
    expect(screen.queryByTestId('hub-language-guide')).toBeNull();
    expect(screen.getByTestId('hub-card-triage').textContent?.toLowerCase()).toContain('triage ia');
    expect(screen.getByTestId('hub-card-triage').className).toContain('animate-action-cue');

    // Step 0 へ進むと1つのガイド吹き出しが表示され、「×」で非表示化（localStorage 永続保存）＆ヘッダーの「Guide」ボタンからいつでも再表示できること
    fireEvent.click(screen.getByTestId('hub-card-triage'));
    expect(screen.getByTestId('step0-floating-guide')).toBeTruthy();
    fireEvent.click(screen.getByTestId('step0-floating-guide-dismiss'));
    expect(window.localStorage.getItem(GUIDE_DISMISSED_STORAGE_KEY)).toBe('1');
    expect(screen.queryByTestId('step0-floating-guide')).toBeNull();

    fireEvent.click(screen.getByTestId('header-guide-toggle-button'));
    expect(window.localStorage.getItem(GUIDE_DISMISSED_STORAGE_KEY)).toBeNull();
    expect(screen.getByTestId('step0-floating-guide')).toBeTruthy();
    hubView.unmount();

    // 当日受診モード（SameDayVisitPanel）がフランス語UIになりつつ、受付提示カード上段は病院日本語（ja-JP）を維持すること
    const step5View = render(<SameDayVisitPanel defaultExpanded={false} />);
    fireEvent.click(screen.getByTestId('step5-toggle-button'));
    expect(screen.getByTestId('reception-card-ja').textContent).toContain('ja-JP');
    expect(screen.getByTestId('reception-card-ja').textContent).toContain('受付をお願いします');
    expect(screen.getByTestId('reception-card-user').textContent).toContain('Français');
    step5View.unmount();

    // 2. 通話画面（SandboxCallView）がフランス語（fr-FR）で全ボタン・即答フレーズを絵文字なしで表示すること
    saveUserLocale('fr-FR');
    const callView = render(
      <SandboxCallView
        intent="Demande de premier rendez-vous"
        voice="female"
        clinic={SANDBOX_CLINIC}
        onExit={() => {}}
      />,
    );

    await waitFor(() => {
      expect(screen.getByTestId('sandbox-toggle-suggestions-button').textContent).toContain(
        'Ouvrir les 1 réponses IA suggérées',
      );
      expect(screen.getByTestId('sandbox-toggle-suggestions-button').textContent).not.toContain(
        '💡',
      );
      expect(screen.getByTestId('sandbox-toggle-suggestions-button').textContent).not.toContain(
        '▲',
      );
    });
    expect(screen.getByTestId('sandbox-quick-phrases-bar').textContent).toContain(
      'Oui, s’il vous plaît',
    );
    expect(screen.getByTestId('sandbox-send-button').textContent).toBe('Envoyer');
    expect(screen.getByTestId('sandbox-active-polish-button').textContent).toBe('Polir IA');
    callView.unmount();

    // 3. 対面診察モード（/consult）の言語ペア＆画面全体UIが 6言語（fr-FR）に動的連動すること
    render(<FaceToFaceConsultPage />);
    expect(screen.getByTestId('lang-pair-domestic').textContent).toContain(
      '🇫🇷 患者: Français ⇄ 医師: 日本語',
    );
    expect(screen.getByTestId('lang-pair-ja_en').textContent).toContain(
      '✈️ 患者: 日本語 ⇄ 医師: Français',
    );
    expect(screen.getByTestId('consult-setup-next-button').textContent).toContain(
      'Suivant : Symptômes & Phrases enregistrées',
    );
  });

  it('Step 0/Step 1 完全分離・GPS現在地取得・6言語完全同期・発信前確認の希望日時重複ゼロを検証する', async () => {
    // 1. 単体検証：buildWizardOpeningMessage に既に希望日時を含む suggestedIntent が渡されても絶対に2回重複付与されず自然な敬語になること
    const dedupJa = buildWizardOpeningMessage({
      symptoms: '38度の発熱と咽頭痛',
      department: 'internal',
      preferredSlots: ['最短（今から一番早い時間）', '', ''],
      suggestedIntent:
        '38度の発熱と咽頭痛のため、内科の初診予約をお願いしたいです。希望日時は第1希望：最短（今から一番早い時間）です。',
      lang: 'ja',
      locale: 'ja-JP',
    });
    expect(dedupJa.match(/希望日時は/g)?.length ?? 0).toBe(1);
    expect(dedupJa).toContain('希望日時は、本日これから最短で受診可能な時間帯を希望します。');

    const dedupEn = buildWizardOpeningMessage({
      symptoms: '38°C fever and sore throat',
      department: 'internal',
      preferredSlots: ['Today PM', 'Tomorrow AM', ''],
      suggestedIntent:
        'I would like to book an appointment. Preferred times: #1 Today PM.',
      lang: 'en',
      locale: 'en-US',
    });
    expect(dedupEn.match(/Preferred times:/g)?.length ?? 0).toBe(1);

    // 2. GPS モック（navigator.geolocation.getCurrentPosition）と API モック
    const getCurrentPositionMock = vi.fn((success: PositionCallback) => {
      success({
        coords: {
          latitude: 35.6812,
          longitude: 139.7671,
          accuracy: 20,
          altitude: null,
          altitudeAccuracy: null,
          heading: null,
          speed: null,
          toJSON: () => ({}),
        },
        timestamp: Date.now(),
        toJSON: () => ({}),
      });
    });
    Object.defineProperty(window.navigator, 'geolocation', {
      value: { getCurrentPosition: getCurrentPositionMock },
      configurable: true,
    });

    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) => {
        if (url.includes('/api/triage')) {
          return new Response(
            JSON.stringify({
              urgency_level: 'STANDARD',
              is_red_flag: false,
              symptom_codes: ['fever'],
              recommended_department_ja: '内科',
              recommended_department_user: '내과',
              department_choice: 'internal',
              visual_observations: [],
              visual_observations_ja: [],
              follow_up_questions: [],
              objective_symptom_memo_ja: '昨夜からの38℃発熱・咽頭痛',
              objective_symptom_memo_user: '어젯밤부터 38도 발열 및 인후통',
              grounded_protocols: [
                {
                  symptom_code: 'fever_mild',
                  protocol_source: FDMA_PROTOCOL_OFFICIAL_SOURCE_JA,
                  guide_symptom_ref: '症候13「発熱（成人）」',
                  phone_symptom_ref: '症候14「発熱（成人）」',
                  phone_category: 'non-A',
                  symptom_classification_ja: '受診ガイド 症候13 / 電話相談 症候14「発熱（成人）」',
                  symptom_classification_user: '수진가이드 증후 13 / 전화상담 증후 14 「발열(성인)」',
                  urgency_level: 'STANDARD',
                  is_red_flag: false,
                  label_ja: '発熱・咽頭痛',
                  label_user: '발열 · 인후통',
                  recommended_department_ja: '内科',
                  recommended_department_user: '내과',
                  action_guide_ja: '内科外来をご受診ください。',
                  action_guide_user: '내과 외래 진료를 받으세요.',
                },
              ],
              protocol_data_source: 'local_master',
              emergency_card: null,
              disclaimer_ja:
                '本機能は医療診断・病名の特定を行うものではなく、公的緊急度判定基準に基づく受診目安の案内です。',
              disclaimer_user:
                '본 기능은 의료 진단이 아니며 공식 긴급도 판정 기준에 따른 수진 안내입니다.',
              ai: { source: 'fallback', reason: 'not_configured' },
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          );
        }
        if (url.includes('/api/clinic-search')) {
          return new Response(
            JSON.stringify({
              organizedSymptoms: '昨夜からの38℃発熱・咽頭痛',
              organizedSymptomsEn: '증상 요약: 어젯밤부터 38도 발열 (내과 진료 권장)',
              recommendedDepartments: ['내과'],
              urgencyNote: '심한 호흡곤란 시 즉시 119번을 이용하세요.',
              suggestedIntent:
                '다음 증상으로 내과 초진 예약을 부탁드립니다: 38도 발열. 희망 진료 일시: 1순위 가장 빠른 시간.',
              clinics: [SANDBOX_CLINIC],
              ai: { source: 'fallback', reason: 'not_configured' },
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          );
        }
        if (url.includes('/api/places')) {
          return new Response(
            JSON.stringify({
              source: 'mock_fallback',
              resolvedSlotLabel: '가장 빠른 시간',
              appliedFilter: 'earliest',
              places: [SANDBOX_CLINIC],
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          );
        }
        return new Response(JSON.stringify({ available: false }), { status: 200 });
      }),
    );

    const view = render(<EchoBridgeCareHomePage />);

    // 韓国語（ko-KR）を選択 -> Step 0 へ進む
    fireEvent.click(screen.getByTestId('lang-option-ko-KR'));
    fireEvent.click(screen.getByTestId('hub-card-triage'));

    // Step 0 ガイド＆専用結果ビュー切替検証：未入力時1つの吹き出し -> 入力後は吹き出しが消え照合CTAがパルス -> 照合完了後は入力欄が隠れ専用結果ビューに切り替わること
    expect(screen.getByTestId('step0-floating-guide')).toBeTruthy();
    expect(screen.getByTestId('step0-run-triage-button').className).not.toContain(
      'animate-action-cue',
    );
    expect(screen.queryByTestId('use-gps-button')).toBeNull();
    expect(screen.queryByTestId('unified-preferred-timing-section')).toBeNull();

    fireEvent.click(screen.getByTestId('step0-fill-standard-button'));
    expect(screen.queryByTestId('step0-floating-guide')).toBeNull();
    expect(screen.getByTestId('step0-run-triage-button').className).toContain(
      'animate-action-cue',
    );

    fireEvent.click(screen.getByTestId('step0-run-triage-button'));
    await waitFor(() => {
      expect(screen.getByTestId('triage-proceed-step1-button')).toBeTruthy();
    });
    expect(screen.queryByTestId('step0-symptoms-input')).toBeNull();
    expect(screen.getByTestId('step0-edit-symptoms-button')).toBeTruthy();
    expect(screen.getByTestId('triage-proceed-step1-button').className).toContain(
      'animate-action-cue',
    );

    // Step 1（受診条件：GPS・希望エリア・希望日時）へ進む
    fireEvent.click(screen.getByTestId('triage-proceed-step1-button'));
    expect(screen.getByTestId('wizard-step-1')).toBeTruthy();

    // GPS現在地取得ボタンの動作検証（初期状態では未選択 aria-pressed="false"、取得成功後に選択状態 aria-pressed="true" になり座標が反映されること）
    const gpsBtn = screen.getByTestId('use-gps-button');
    expect(gpsBtn.getAttribute('aria-pressed')).toBe('false');
    expect(gpsBtn.textContent).toContain('현재 위치 사용 (GPS)');
    fireEvent.click(gpsBtn);
    expect(getCurrentPositionMock).toHaveBeenCalledTimes(1);
    expect(gpsBtn.getAttribute('aria-pressed')).toBe('true');
    const areaInput = document.getElementById('wizard-area') as HTMLInputElement;
    expect(areaInput.value).toContain('35.681');
    expect(areaInput.value).toContain('139.767');

    // Step 2 -> Step 3 へ進み、韓国語UIが完全同期されつつ病院向け日本語読み上げプレビューに自然な敬語で1回だけ希望日時が含まれること
    fireEvent.click(screen.getByTestId('time-filter-earliest'));
    fireEvent.click(screen.getByTestId('wizard-step1-next'));
    await waitFor(() => {
      expect(screen.getByTestId('wizard-step-2')).toBeTruthy();
    });
    expect(screen.getByTestId('sandbox-clinic-card').textContent).toContain('모의 클리닉');

    fireEvent.click(screen.getByTestId('select-sandbox-clinic-button'));
    expect(screen.getByTestId('wizard-step-3')).toBeTruthy();

    const intentTextarea = document.getElementById('wizard-intent') as HTMLTextAreaElement;
    expect(intentTextarea.value).toContain(
      '희망 진료 일시: 오늘부터 가장 빠른 진료 가능 시간대를 희망합니다.',
    );
    expect(intentTextarea.value.match(/희망 진료 일시:/g)?.length ?? 0).toBe(1);

    const jpPreview = screen.getByTestId('greeting-preview').textContent ?? '';
    expect(jpPreview).toContain('初診予約をお願いしたいです');
    expect(jpPreview).toContain('希望日時は、本日これから最短で受診可能な時間帯を希望します。');
    expect(jpPreview.match(/希望日時は/g)?.length ?? 0).toBe(1);

    view.unmount();
  });

  it('希望エリア・出発地の「✨ 例を入力」、希望日時の自然文整形（最短・今日中・複数候補）、通話画面の即答フレーズ1行集約、広東語診察後サマリーを検証する', async () => {
    // 1. 希望日時の自然な日本語整形（最短 / 今日中 / 曜日・複数希望）
    const msgEarliest = buildWizardOpeningMessage({
      symptoms: '38度の発熱',
      department: 'internal',
      preferredSlots: ['最短（今から一番早い時間）', '', ''],
      lang: 'ja',
      locale: 'ja-JP',
    });
    expect(msgEarliest).toContain('希望日時は、本日これから最短で受診可能な時間帯を希望します。');
    expect(msgEarliest).not.toContain('第1希望:最短');

    const msgToday = buildWizardOpeningMessage({
      symptoms: '38度の発熱',
      department: 'internal',
      preferredSlots: ['今日中（本日空いている枠）', '', ''],
      lang: 'ja',
      locale: 'ja-JP',
    });
    expect(msgToday).toContain('希望日時は、本日中の受診を希望します。');

    const msgMulti = buildWizardOpeningMessage({
      symptoms: '38度の発熱',
      department: 'internal',
      preferredSlots: ['今日の午後（14:00〜17:00）', '明日の午前（10:00〜12:00）', ''],
      lang: 'ja',
      locale: 'ja-JP',
    });
    expect(msgMulti).toContain(
      '希望日時は、第1希望が今日の午後（14:00〜17:00）、第2希望が明日の午前（10:00〜12:00）です。',
    );

    const msgWeekday = buildWizardOpeningMessage({
      symptoms: '38度の発熱',
      department: 'internal',
      preferredSlots: ['水曜日 希望', '', ''],
      lang: 'ja',
      locale: 'ja-JP',
    });
    expect(msgWeekday).toContain('希望日時は、第1希望が水曜日です。');

    // 2. Step 1 の「4. 希望エリア」＆「出発地・スタート地点」の「✨ 例を入力」ワンタップ自動入力
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string, init?: RequestInit) => {
        if (url.includes('/api/triage')) {
          return new Response(
            JSON.stringify({
              urgency_level: 'STANDARD',
              is_red_flag: false,
              symptom_codes: ['fever'],
              recommended_department_ja: '内科',
              recommended_department_user: '内科',
              department_choice: 'internal',
              visual_observations: [],
              visual_observations_ja: [],
              follow_up_questions: [],
              objective_symptom_memo_ja: '昨夜からの38℃発熱・咽頭痛',
              objective_symptom_memo_user: '昨夜からの38℃発熱・咽頭痛',
              grounded_protocols: [],
              protocol_data_source: 'local_master',
              emergency_card: null,
              disclaimer_ja: '受診目安の案内です。',
              disclaimer_user: '受診目安の案内です。',
              ai: { source: 'fallback', reason: 'not_configured' },
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          );
        }
        if (url.includes('/api/sandbox-reception')) {
          return new Response(
            JSON.stringify({
              receptionistJa: 'お電話ありがとうございます。',
              suggestions: [{ text: 'お願いします。', tag: '確認' }],
              isReservationConfirmed: false,
              ai: { source: 'fallback', reason: 'not_configured' },
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          );
        }
        if (url.includes('/api/consult')) {
          const parsedBody = init?.body ? JSON.parse(String(init.body)) : {};
          if (parsedBody.action === 'patient_polish') {
            return new Response(
              JSON.stringify({
                japaneseMedicalText: '昨晩から発熱と喉の痛みがあります。',
                englishText: '主要症狀：尋晚開始發燒38.2度同喉嚨痛。',
                ai: { source: 'fallback', reason: 'not_configured' },
              }),
              { status: 200, headers: { 'Content-Type': 'application/json' } },
            );
          }
          if (parsedBody.action === 'simulate_doctor') {
            return new Response(
              JSON.stringify({
                doctorJa: '本日はどのような症状でしょうか？',
                doctorEn: '請問今日邊度唔舒服？',
                suggestions: [
                  {
                    text: '昨日の夜から喉の痛みがあります。',
                    displayText: '尋晚開始喉嚨痛。',
                    tag: '尋晚起',
                  },
                ],
                ai: { source: 'fallback', reason: 'not_configured' },
              }),
              { status: 200, headers: { 'Content-Type': 'application/json' } },
            );
          }
          return new Response(
            JSON.stringify({
              chiefComplaint: '38.2度の発熱、咽頭痛（喉の痛み）の相談',
              chiefComplaintEn: '尋晚開始發燒38.2度同喉嚨痛',
              diagnosticPoints: [
                '主訴：38.2度の発熱、咽頭痛（喉の痛み）の相談',
                '所見：咽頭の発赤あり',
              ],
              diagnosticPointsEn: [
                '主要症狀：尋晚開始發燒38.2度同喉嚨痛',
                '檢查所見：喉嚨後壁有輕微紅腫發炎',
              ],
              prescriptionsAndInstructions: [
                '処方：抗炎症薬および解熱鎮痛薬（5日分）',
                '療養指示：十分な水分補給と安静',
              ],
              prescriptionsAndInstructionsEn: [
                '處方藥物：消炎藥及退燒止痛藥（5日份量）',
                '護理及休息指示：多飲水並充分休息',
              ],
              followUp: {
                spokenText: null,
                recommendedDate: null,
                recommendedStartTime: '',
                title: '覆診（EchoBridge Care 模擬診所）',
                details: '',
              },
              ai: { source: 'fallback', reason: 'not_configured' },
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          );
        }
        return new Response(JSON.stringify({ available: false }), { status: 200 });
      }),
    );

    const homeView = render(<EchoBridgeCareHomePage />);
    const heroTitle = screen.getByTestId('hub-hero-title');
    expect(heroTitle.className).toContain('text-lg');
    expect(heroTitle.className).toContain('sm:text-2xl');
    expect(heroTitle.className).toContain('leading-snug');
    expect(heroTitle.textContent).toBe('言語を選んで受診サポートを開始');

    fireEvent.click(screen.getByTestId('lang-option-en-US'));
    expect(screen.getByTestId('hub-hero-title').textContent).toBe('Choose Your Language to Begin');
    fireEvent.click(screen.getByTestId('lang-option-ja-JP'));

    fireEvent.click(screen.getByTestId('hub-card-triage'));
    fireEvent.click(screen.getByTestId('step0-fill-standard-button'));
    fireEvent.click(screen.getByTestId('step0-run-triage-button'));
    await waitFor(() => {
      expect(screen.getByTestId('triage-proceed-step1-button')).toBeTruthy();
    });
    fireEvent.click(screen.getByTestId('triage-proceed-step1-button'));

    // 駅名プリセットチップから「上野駅周辺」が削除され、「新宿駅周辺」「東京駅周辺」「渋谷駅周辺」の3つが横1行（grid-cols-3）で表示されること
    const presetContainer = screen.getByTestId('area-preset-chips');
    expect(presetContainer.className).toContain('grid-cols-3');
    expect(screen.getByTestId('area-preset-chip-0').textContent).toContain('新宿駅周辺');
    expect(screen.getByTestId('area-preset-chip-1').textContent).toContain('東京駅周辺');
    expect(screen.getByTestId('area-preset-chip-2').textContent).toContain('渋谷駅周辺');
    expect(screen.queryByTestId('area-preset-chip-3')).toBeNull();
    expect(presetContainer.textContent).not.toContain('上野駅周辺');

    // 「4. 希望エリア」セクションの「✨ 例を入力」ボタンは1個に統合され、希望エリアと出発地の両方を一括自動入力すること
    expect(screen.queryByTestId('origin-fill-example-button')).toBeNull();
    fireEvent.click(screen.getByTestId('area-fill-example-button'));
    expect((screen.getByTestId('wizard-area-input') as HTMLInputElement).value).toBe('渋谷駅周辺');
    expect((screen.getByTestId('wizard-origin-input') as HTMLInputElement).value).toBe('新宿駅');

    // フランス語（fr-FR）に切り替えた場合も1個のボタンから仏語駅名ペアが一括入力され、3チップに収まること
    fireEvent.click(screen.getByTestId('header-locale-dropdown-trigger'));
    fireEvent.click(screen.getByTestId('header-locale-fr-FR'));
    expect(screen.queryByTestId('area-preset-chip-3')).toBeNull();
    fireEvent.click(screen.getByTestId('area-fill-example-button'));
    expect((screen.getByTestId('wizard-area-input') as HTMLInputElement).value).toBe(
      'Gare de Shibuya',
    );
    expect((screen.getByTestId('wizard-origin-input') as HTMLInputElement).value).toBe(
      'Gare de Shinjuku',
    );
    fireEvent.click(screen.getByTestId('header-locale-dropdown-trigger'));
    fireEvent.click(screen.getByTestId('header-locale-ja-JP'));
    homeView.unmount();

    // 3. SandboxCallView の即答フレーズ・登録文レイアウトが /consult と同一の2段コンパクト構造（上段ヘッダー＋下段QuickPhraseRail＋右送りボタン）になっていること
    const callView = render(
      <SandboxCallView
        intent="初診予約をお願いしたいです。"
        voice="female"
        clinic={SANDBOX_CLINIC}
        onExit={() => {}}
      />,
    );
    const headerRow = screen.getByTestId('sandbox-quick-phrases-header');
    expect(headerRow.textContent).toContain('即答フレーズ（ワンタップ伝達）：');
    expect(headerRow.textContent).toContain('登録文');
    const quickScroll = screen.getByTestId('sandbox-quick-phrases-scroll-container');
    expect(quickScroll.className).toContain('overflow-x-auto');
    expect(quickScroll.className).toContain('touch-pan-x');
    expect(screen.getByTestId('sandbox-quick-phrases-scroll-right')).toBeTruthy();
    fireEvent.click(screen.getByTestId('sandbox-quick-phrases-scroll-right'));
    callView.unmount();

    // 4. /consult 完了時のサマリー画面で広東語（yue-Hant-HK）選択時に 🇭🇰 広東語 / 🇯🇵 日本語訳が正しく対表示されること
    const consultView = render(<FaceToFaceConsultPage />);
    fireEvent.click(screen.getByTestId('header-locale-dropdown-trigger'));
    fireEvent.click(screen.getByTestId('header-locale-yue-Hant-HK'));
    fireEvent.click(screen.getByTestId('consult-setup-next-button'));
    fireEvent.click(screen.getByTestId('consult-fill-example-button'));
    fireEvent.click(screen.getByTestId('start-consult-button'));
    await waitFor(() => {
      expect(screen.getByTestId('end-consult-bar-button')).toBeTruthy();
    });
    fireEvent.click(screen.getByTestId('end-consult-bar-button'));
    await waitFor(() => {
      expect(screen.getByTestId('consultation-summary-card')).toBeTruthy();
    });
    const summaryText = screen.getByTestId('consultation-summary-card').textContent ?? '';
    expect(summaryText).toContain('🇭🇰 尋晚開始發燒38.2度同喉嚨痛');
    expect(summaryText).toContain('🇯🇵 38.2度の発熱、咽頭痛（喉の痛み）の相談');
    expect(summaryText).toContain('主要症狀：');
    expect(summaryText).toContain('處方藥物：');
    expect(summaryText).not.toContain('Chief Complaint');
    consultView.unmount();
  });

  it('対面診察モード（患者: ja-JP × 医師: yue-Hant-HK）で上部医師UI・翻訳・AI医師発話・TTS言語コード（yue-HK / ja-JP）が英語へ落ちないこと', async () => {
    const audioInstances: Array<{
      onplaying: (() => void) | null;
      onended: (() => void) | null;
      onerror: (() => void) | null;
      pause: ReturnType<typeof vi.fn>;
      play: ReturnType<typeof vi.fn>;
    }> = [];
    class FakeAudio {
      onplaying: (() => void) | null = null;
      onended: (() => void) | null = null;
      onerror: (() => void) | null = null;
      pause = vi.fn();
      play = vi.fn(async () => {});
      constructor() {
        audioInstances.push(this);
      }
    }
    vi.stubGlobal('Audio', FakeAudio);

    const consultPayloads: Array<{
      action?: string;
      doctorLocale?: string;
      patientLocale?: string;
    }> = [];
    const ttsPayloads: Array<{ text: string; languageCode: string; voice: string }> = [];

    const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
      if (url.includes('/api/tts') || url.includes('/api/care/tts')) {
        const ttsBody = JSON.parse(String(init?.body ?? '{}')) as {
          text: string;
          languageCode: string;
          voice: string;
        };
        ttsPayloads.push(ttsBody);
        return new Response(
          JSON.stringify({
            available: true,
            audio: btoa('cantonese-mp3-bytes'),
            mimeType: 'audio/mpeg',
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }

      const body = JSON.parse(String(init?.body ?? '{}')) as {
        action?: string;
        doctorLocale?: string;
        patientLocale?: string;
      };
      consultPayloads.push(body);
      if (body.action === 'simulate_doctor') {
        return new Response(
          JSON.stringify({
            doctorJa: '本日はどのような症状でしょうか？いつ頃から始まりましたか？',
            doctorEn: '請問今日邊度唔舒服？幾時開始有症狀？',
            suggestions: [
              {
                text: '尋晚開始喉嚨痛，今朝探熱發燒38.0度。',
                displayText: '昨日の夜から喉の痛みがあり、今朝は38.0度の熱がありました。',
                tag: '昨夜・発熱あり',
              },
              {
                text: '兩三日前開始有啲唔舒服。',
                displayText: '2〜3日前から体調が悪いです。',
                tag: '数日前から',
              },
              {
                text: '今朝先開始痛，未探熱。',
                displayText: '今朝から痛みが出ましたが、まだ検温していません。',
                tag: '今朝・未検温',
              },
            ],
            ai: { source: 'gemini', model: 'gemini-2.5-flash' },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }
      return new Response('{}', { status: 200 });
    });
    vi.stubGlobal('fetch', fetchMock);

    const view = render(<FaceToFaceConsultPage />);

    // ヘッダーから 繁體中文・廣東話 を選択し、「✈️ 患者: 日本語 ⇄ 医師: 繁體中文（廣東話）」を選択
    fireEvent.click(screen.getByTestId('header-locale-dropdown-trigger'));
    fireEvent.click(screen.getByTestId('header-locale-yue-Hant-HK'));
    expect(screen.getByTestId('lang-pair-ja_en').textContent).toContain(
      '✈️ 患者: 日本語 ⇄ 医師: 繁體中文（廣東話）',
    );
    fireEvent.click(screen.getByTestId('lang-pair-ja_en'));

    fireEvent.click(screen.getByTestId('consult-setup-next-button'));
    fireEvent.click(screen.getByTestId('start-consult-button'));

    await waitFor(() => {
      expect(screen.getByTestId('consult-step-2')).toBeTruthy();
      expect(ttsPayloads.length).toBeGreaterThanOrEqual(1);
    });

    // API ペイロードに patientLocale: 'ja-JP', doctorLocale: 'yue-Hant-HK' が渡っていること
    expect(consultPayloads[0]).toMatchObject({
      action: 'simulate_doctor',
      patientLocale: 'ja-JP',
      doctorLocale: 'yue-Hant-HK',
    });

    // 医師発言の自動 TTS が広東語テキスト＋yue-HK で呼ばれること
    expect(ttsPayloads[0]).toEqual({
      text: '請問今日邊度唔舒服？幾時開始有症狀？',
      languageCode: 'yue-HK',
      voice: 'male',
    });
    audioInstances[0]?.onended?.();

    // 上部180度医師側パネルのラベルがすべて広東語・繁体字で表示され、英語（Doctor View / Type / Play Audio）が残らないこと
    const doctorArea = screen.getByTestId('doctor-rotated-area');
    expect(screen.getByTestId('doctor-view-badge').textContent).toBe('醫生畫面（患者傳達內容）');
    expect(screen.getByTestId('doctor-voice-input-button').textContent).toContain('醫生語音輸入');
    expect(screen.getByTestId('doctor-manual-toggle-button').textContent).toBe('手動輸入');
    expect(doctorArea.textContent).not.toMatch(/Doctor View|Doctor Voice Input|Play Audio|Type \(/);

    fireEvent.click(screen.getByTestId('doctor-manual-toggle-button'));
    expect(screen.getByTestId('doctor-manual-send-button').textContent).toBe('以醫生身份發送');

    // 即答フレーズ「はい」をタップすると、医師画面へ広東語「係呀」が表示され、「播放語音」＆ yue-HK TTS が呼ばれること
    fireEvent.click(screen.getByRole('button', { name: 'はい' }));
    expect(screen.getByTestId('doctor-patient-message').textContent).toBe('係呀');
    expect(screen.getByTestId('doctor-play-audio-button').textContent).toBe('播放語音');

    await waitFor(() => {
      expect(ttsPayloads[1]).toEqual({
        text: '係呀',
        languageCode: 'yue-HK',
        voice: 'female',
      });
    });
    audioInstances[1]?.onended?.();

    // 医師側の「播放語音」ボタン押下で広東語テキスト + yue-HK が呼ばれること
    fireEvent.click(screen.getByTestId('doctor-play-audio-button'));
    await waitFor(() => {
      expect(ttsPayloads[2]).toEqual({
        text: '係呀',
        languageCode: 'yue-HK',
        voice: 'female',
      });
    });

    // タイムラインの患者側（日本語 ja-JP）再生ボタン押下で日本語テキスト + ja-JP が呼ばれ、医師側（yue-HK）と厳密に一致すること
    const userReplayBtns = screen.getAllByTestId(/^consult-replay-user-lang-/);
    fireEvent.click(userReplayBtns[0]!);
    await waitFor(() => {
      expect(ttsPayloads[3]).toEqual({
        text: '本日はどのような症状でしょうか？いつ頃から始まりましたか？',
        languageCode: 'ja-JP',
        voice: 'male',
      });
    });

    const docReplayBtns = screen.getAllByTestId(/^consult-replay-doctor-lang-/);
    fireEvent.click(docReplayBtns[0]!);
    await waitFor(() => {
      expect(ttsPayloads[4]).toEqual({
        text: '請問今日邊度唔舒服？幾時開始有症狀？',
        languageCode: 'yue-HK',
        voice: 'male',
      });
    });

    view.unmount();
  });

  it('Step 4 模擬通話の TTS 順次再生キュー：患者側発話の再生中にAI受付応答が到着しても割り込まず、完了後に順次再生する', async () => {
    const audioInstances: Array<{
      pause: ReturnType<typeof vi.fn>;
      play: ReturnType<typeof vi.fn>;
      currentTime: number;
      duration: number;
      ontimeupdate: (() => void) | null;
      onended: (() => void) | null;
      onplaying: (() => void) | null;
      onerror: (() => void) | null;
    }> = [];
    class FakeAudio {
      currentTime = 0;
      duration = 4;
      pause = vi.fn();
      play = vi.fn(async () => {});
      ontimeupdate: (() => void) | null = null;
      onended: (() => void) | null = null;
      onplaying: (() => void) | null = null;
      onerror: (() => void) | null = null;
      constructor() {
        audioInstances.push(this);
      }
    }
    vi.stubGlobal('Audio', FakeAudio);

    const ttsTexts: string[] = [];
    let receptionTurnCalls = 0;
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string, init?: RequestInit) => {
        if (url.includes('/api/tts') || url.includes('/api/care/tts')) {
          const body = JSON.parse(String(init?.body ?? '{}')) as { text: string };
          ttsTexts.push(body.text);
          return new Response(
            JSON.stringify({
              available: true,
              audio: btoa('mp3-data'),
              mimeType: 'audio/mpeg',
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          );
        }
        if (url.includes('/api/sandbox-reception')) {
          receptionTurnCalls += 1;
          return new Response(
            JSON.stringify({
              receptionistJa:
                receptionTurnCalls === 1
                  ? 'お電話ありがとうございます。ご症状をお聞かせください。'
                  : '承知いたしました。本日のご来院をお待ちしております。',
              receptionistEn: '',
              suggestions: [
                {
                  text: '昨日から発熱と喉の痛みがあります。',
                  displayText: '昨日から発熱と喉の痛みがあります。',
                  tag: '症状',
                },
              ],
              isReservationConfirmed: false,
              ai: { source: 'fallback', reason: 'not_configured' },
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          );
        }
        return new Response('{}', { status: 200 });
      }),
    );

    const callView = render(
      <SandboxCallView
        intent="初診の予約をお願いしたいです。"
        voice="female"
        clinic={SANDBOX_CLINIC}
        onExit={() => {}}
      />,
    );

    // 患者の初回あいさつ音声が再生完了するまでクリニック側吹き出しを先回り表示せず「相手が聞いています…」を表示する
    await waitFor(() => {
      expect(audioInstances).toHaveLength(1);
      expect(screen.getByTestId('sandbox-listening-status')).toBeTruthy();
    });
    expect(ttsTexts[0]).toContain('初診の予約をお願いしたいです。');
    expect(
      screen.queryByText('お電話ありがとうございます。ご症状をお聞かせください。'),
    ).toBeNull();

    // 患者側の初回あいさつ読み上げ完了直後にクリニック側吹き出しのストリーミングが始まり、クリニック側音声が再生される
    audioInstances[0]!.onended?.();
    await waitFor(() => {
      expect(ttsTexts).toHaveLength(2);
      expect(document.querySelector('[data-streaming="true"]')).not.toBeNull();
    });
    expect(ttsTexts[1]).toBe('お電話ありがとうございます。ご症状をお聞かせください。');
    // クリニック側音声の再生中は AI 3択候補および患者向け進捗バーが表示されないこと
    expect(screen.queryByTestId('sandbox-toggle-suggestions-button')).toBeNull();
    expect(screen.queryByTestId('sandbox-speaking-status')).toBeNull();

    // クリニック側の音声読み上げ完了直後に全文確定＆ AI 3択候補が表示されること
    audioInstances[0]!.onended?.();
    await waitFor(() => {
      expect(
        screen.getByText('お電話ありがとうございます。ご症状をお聞かせください。'),
      ).toBeTruthy();
      expect(screen.getByTestId('sandbox-toggle-suggestions-button')).toBeTruthy();
    });

    // 患者が3択から送信 → 患者発話 TTS の再生中（onended 未発火）に次のクリニック吹き出しが先回り表示されないこと
    fireEvent.click(screen.getByTestId('sandbox-toggle-suggestions-button'));
    fireEvent.click(
      screen.getByRole('button', { name: /昨日から発熱と喉の痛みがあります/ }),
    );

    await waitFor(() => {
      expect(ttsTexts).toHaveLength(3);
      expect(screen.getByTestId('sandbox-listening-status')).toBeTruthy();
    });
    expect(ttsTexts[2]).toBe('昨日から発熱と喉の痛みがあります。');
    expect(audioInstances[0]!.pause).not.toHaveBeenCalled();
    expect(
      screen.queryByText('承知いたしました。本日のご来院をお待ちしております。'),
    ).toBeNull();

    // 患者側の読み上げ完了（onended）直後にクリニック側の応答再生＆ストリーミングが始まり、完了後に全文が確定表示されること
    audioInstances[0]!.onended?.();
    await waitFor(() => {
      expect(ttsTexts).toHaveLength(4);
      expect(ttsTexts[3]).toBe('承知いたしました。本日のご来院をお待ちしております。');
    });
    audioInstances[0]!.onended?.();
    await waitFor(() => {
      expect(screen.getByText('承知いたしました。本日のご来院をお待ちしております。')).toBeTruthy();
    });

    callView.unmount();
  });
});






// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import EchoBridgeCareHomePage from '@/app/page';
import { SandboxCallView } from '@/components/SandboxCallView';
import { Step4ReminderView } from '@/components/Step4ReminderView';
import { resetCareSpeechCache } from '@/lib/careSpeech';
import { clearSavedConsultations, clearSavedReservations } from '@/lib/careStorage';
import { SANDBOX_CLINIC } from '@/lib/careTypes';
import { clearCustomPhrases } from '@/lib/customPhrases';
import { resetHomeHubStoreForTests } from '@/lib/homeReset';
import { FDMA_PROTOCOL_OFFICIAL_SOURCE_JA } from '@/lib/triage/types';
import { clearUserLanguage, saveUserLocale } from '@/lib/userLanguage';
import { FakeWebSocket } from '../helpers/fakeWebSocket';

describe('Phase 2 UI統合検証：AI模擬通話1行コントロール＆インバウンド保険証/パスポート3択・一気通貫予約〜当日受診導線', () => {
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

  it('Step 4 通話画面：Twilio切替タブや実電話入力欄が排除されて1行バーに整理され、インバウンド向け保険証・パスポート3択回答と空送信防止が動作する', async () => {
    const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
      if (url.includes('/api/tts') || url.includes('/api/care/tts')) {
        return new Response(JSON.stringify({ fallback: true }), { status: 200 });
      }
      if (url.includes('/api/sandbox-reception')) {
        const body = JSON.parse(String(init?.body ?? '{}')) as {
          history?: Array<{ sender: string }>;
        };
        const patientTurns = (body.history ?? []).filter((h) => h.sender === 'patient').length;
        if (patientTurns <= 1) {
          return new Response(
            JSON.stringify({
              receptionistJa:
                'お電話ありがとうございます。明日の午前10時30分はいかがでしょうか？また、日本の健康保険証はお持ちでしょうか？観光や保険未加入の場合はパスポートをご持参いただけますでしょうか。',
              receptionistEn:
                'Thank you for calling. How about tomorrow at 10:30 AM? Also, do you have a Japanese Health Insurance Card, or will you bring your Passport (and travel insurance if visiting)?',
              isReservationConfirmed: false,
              suggestions: [
                {
                  text: 'はい、明日の午前10時30分でお願いします。日本の健康保険証を持参します。',
                  displayText:
                    'Yes, tomorrow at 10:30 AM works. I will bring my Japanese Health Insurance Card.',
                  tag: 'Health Insurance',
                },
                {
                  text: 'はい、明日の午前10時30分でお願いします。観光客のためパスポートと海外旅行保険証を持参します。',
                  displayText:
                    'Yes, tomorrow at 10:30 AM works. I am visiting Japan, so I will bring my Passport and travel insurance.',
                  tag: 'Passport + Travel Ins.',
                },
                {
                  text: 'はい、明日の午前10時30分でお願いします。保険未加入のためパスポート持参で自費診療を希望します。',
                  displayText:
                    'Yes, tomorrow at 10:30 AM works. I am uninsured and will bring my Passport for self-pay care.',
                  tag: 'Passport · Self-Pay',
                },
              ],
              ai: { source: 'fallback', reason: 'not_configured' },
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          );
        }
      }
      return new Response('{}', { status: 200 });
    });
    vi.stubGlobal('fetch', fetchMock);

    saveUserLocale('en-US');
    render(
      <SandboxCallView
        intent="I have had a 38°C fever since last night and would like a first-visit appointment."
        voice="female"
        clinic={SANDBOX_CLINIC}
        onExit={() => undefined}
      />,
    );

    // 1行コントロールバーに「AI Simulated Call (No Outbound Call)」バッジが表示され、不要なTwilio切替タブや電話番号入力は存在しないこと
    expect(screen.getByTestId('twilio-call-mode-badge').textContent).toContain(
      'AI Simulated Call (No Outbound Call)',
    );
    expect(screen.queryByTestId('twilio-mode-selector')).toBeNull();
    expect(screen.queryByTestId('twilio-whitelist-phone-input')).toBeNull();

    // 空文字ではチャット送信ボタンが disabled になっており空送信がブロックされること
    const sendBtn = screen.getByTestId('sandbox-send-button') as HTMLButtonElement;
    expect(sendBtn.disabled).toBe(true);

    // 受付AIが「日本の健康保険証 または パスポート持参」を確認し、インバウンド対応の3択候補が提示されること
    await waitFor(() => {
      expect(screen.getByText(/Japanese Health Insurance Card, or will you bring your Passport/i)).toBeTruthy();
    });

    fireEvent.click(screen.getByTestId('sandbox-toggle-suggestions-button'));
    const suggestionsContainer = screen.getByTestId('sandbox-suggestions');
    expect(suggestionsContainer.textContent).toContain('Japanese Health Insurance Card');
    expect(suggestionsContainer.textContent).toContain('Passport and travel insurance');
    expect(suggestionsContainer.textContent).toContain('Passport for self-pay care');
  });

  it('一気通貫導線（シンプル言語選択 ➔ Step 0 結果切替＆修正復帰 ➔ Step 1 ➔ Step 2 ➔ Step 3 ➔ Step 4 通話 ➔ 統合予約完了サマリー＆当日受診＆/consult）を迷わず完走できる', async () => {
    const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
      if (url.includes('/api/tts') || url.includes('/api/care/tts')) {
        return new Response(JSON.stringify({ fallback: true }), { status: 200 });
      }
      if (url.includes('/api/triage')) {
        return new Response(
          JSON.stringify({
            urgency_level: 'MEDIUM',
            is_red_flag: false,
            symptom_codes: ['fever', 'sore_throat'],
            recommended_department_ja: '内科・耳鼻咽喉科',
            recommended_department_user: 'Internal Medicine / ENT',
            department_choice: 'internal',
            visual_observations: ['Mild redness noted on skin photo'],
            visual_observations_ja: ['皮膚写真に軽度の発赤を確認（非診断メモ）'],
            follow_up_questions: [],
            objective_symptom_memo_ja: '昨夜からの38度の発熱と咽頭痛',
            objective_symptom_memo_user: '38°C fever and sore throat since last night',
            grounded_protocols: [
              {
                symptom_code: 'fever_mild',
                protocol_source: FDMA_PROTOCOL_OFFICIAL_SOURCE_JA,
                guide_symptom_ref: '症候13「発熱（成人）」',
                phone_symptom_ref: '症候14「発熱（成人）」',
                phone_category: 'non-A',
                symptom_classification_ja: '受診ガイド 症候13 / 電話相談 症候14「発熱（成人）」',
                symptom_classification_user: 'Guide #13 / Phone #14 "Fever (Adult)"',
                urgency_level: 'MEDIUM',
                is_red_flag: false,
                label_ja: '発熱',
                label_user: 'Fever',
                recommended_department_ja: '内科',
                recommended_department_user: 'Internal Medicine',
                action_guide_ja: '日中の外来受診を検討してください。',
                action_guide_user: 'Consider a daytime clinic visit.',
              },
            ],
            protocol_data_source: 'firestore',
            disclaimer_ja: '医療診断ではありません。',
            disclaimer_user: 'Not a medical diagnosis.',
            ai: { source: 'gemini', model: 'gemini-2.5-flash' },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }
      if (url.includes('/api/places')) {
        return new Response(
          JSON.stringify({
            source: 'mock_fallback',
            resolvedSlotLabel: 'Earliest available slot',
            appliedFilter: 'earliest',
            places: [SANDBOX_CLINIC],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }
      if (url.includes('/api/clinic-search')) {
        return new Response(
          JSON.stringify({
            organizedSymptoms: '昨夜からの38度の発熱と咽頭痛',
            organizedSymptomsEn: '38°C fever and sore throat since last night',
            recommendedDepartments: ['内科'],
            urgencyNote: '本日中の外来受診をご検討ください。',
            suggestedIntent:
              '昨夜から38度の発熱と喉の痛みがあり、初診予約をお願いしたいです。',
            clinics: [SANDBOX_CLINIC],
            ai: { source: 'gemini', model: 'gemini-2.5-flash' },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }
      if (url.includes('/api/sandbox-reception')) {
        const body = JSON.parse(String(init?.body ?? '{}')) as { action?: string };
        if (body.action === 'summary') {
          return new Response(
            JSON.stringify({
              appointment: {
                title: 'First Visit (EchoBridge Care Mock Clinic)',
                date: '2026-12-20',
                startTime: '10:30',
                endTime: '11:00',
                location: SANDBOX_CLINIC.name,
                address: SANDBOX_CLINIC.address,
                details: 'Japanese Health Insurance Card or Passport + payment method.',
                aiFields: ['title', 'date', 'startTime'],
              },
              ai: { source: 'gemini', model: 'gemini-2.5-flash' },
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          );
        }
        return new Response(
          JSON.stringify({
            receptionistJa:
              '12月20日の午前10時30分でご予約をお取りいたしました。健康保険証（または資格確認書）、またはパスポートをお持ちください。',
            receptionistEn:
              'Your appointment is confirmed for Dec 20 at 10:30 AM. Please bring your Japanese Health Insurance Card or Passport.',
            isReservationConfirmed: true,
            suggestions: [
              {
                text: 'ありがとうございます。当日よろしくお願いいたします。',
                displayText: 'Thank you very much. See you on the day.',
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

    render(<EchoBridgeCareHomePage />);

    // スタート画面で英語（en-US）を選択し、Step 0 マルチモーダルトリアージを開始
    fireEvent.click(screen.getByTestId('lang-option-en-US'));
    fireEvent.click(screen.getByTestId('hub-card-triage'));

    // Step 0：未入力時はエラーを出してブロックし、標準サンプル入力 -> トリアージ実行で専用結果ビューへ切り替わること
    fireEvent.click(screen.getByTestId('step0-run-triage-button'));
    expect(screen.getByTestId('step0-validation-error')).toBeTruthy();

    fireEvent.click(screen.getByTestId('step0-fill-standard-button'));
    expect(screen.queryByTestId('step0-validation-error')).toBeNull();
    fireEvent.click(screen.getByTestId('step0-run-triage-button'));

    await waitFor(() => {
      expect(screen.getByTestId('triage-proceed-step1-button')).toBeTruthy();
    });
    // 判定完了後は上部入力欄が非表示になり、「Edit Symptoms / Inputs」で入力内容を保持したまま戻れること
    expect(screen.queryByTestId('step0-symptoms-input')).toBeNull();
    fireEvent.click(screen.getByTestId('step0-edit-symptoms-button'));
    expect(
      (screen.getByTestId('step0-symptoms-input') as HTMLTextAreaElement).value.length,
    ).toBeGreaterThan(0);
    fireEvent.click(screen.getByTestId('step0-run-triage-button'));
    await waitFor(() => {
      expect(screen.getByTestId('triage-proceed-step1-button')).toBeTruthy();
    });
    fireEvent.click(screen.getByTestId('triage-proceed-step1-button'));

    // Step 1：GPSは初期状態で未選択（aria-pressed="false"）であり、駅名プリセットを選択して病院検索へ進む
    await waitFor(() => {
      expect(screen.getByTestId('wizard-step-1')).toBeTruthy();
      expect(screen.getByTestId('use-gps-button').getAttribute('aria-pressed')).toBe('false');
    });
    fireEvent.click(screen.getByTestId('area-preset-chip-0'));
    fireEvent.click(screen.getByTestId('time-filter-earliest'));
    fireEvent.click(screen.getByTestId('wizard-step1-next'));

    // Step 2：スマート病院検索画面 -> 模擬クリニックを選択して事前確認へ
    await waitFor(() => {
      expect(screen.getByTestId('wizard-step-2')).toBeTruthy();
      expect(screen.getByTestId('select-sandbox-clinic-button')).toBeTruthy();
    });
    fireEvent.click(screen.getByTestId('select-sandbox-clinic-button'));

    // Step 3：発信前最終確認 -> Step 4（予約通話画面）を開始
    await waitFor(() => {
      expect(screen.getByTestId('wizard-step3-start-call')).toBeTruthy();
    });
    fireEvent.click(screen.getByTestId('wizard-step3-start-call'));

    // Step 4：通話画面（モードバッジが表示され、通話終了で統合完了画面へ遷移）
    await waitFor(() => {
      expect(screen.getByTestId('twilio-call-mode-badge')).toBeTruthy();
      expect(
        screen.getByRole('button', { name: /End Call & Review/i }),
      ).toBeTruthy();
    });
    fireEvent.click(
      screen.getByRole('button', { name: /End Call & Review/i }),
    );

    // 通話終了後：Step 4 前日18:00リマインド画面を挟まず、①予約サマリー（経路・持ち物・カレンダー）＋②折りたたみログ＋③対面診察/当日受診が1画面に整理されていること
    await waitFor(() => {
      expect(screen.getByTestId('sandbox-call-completed')).toBeTruthy();
    });
    expect(screen.queryByTestId('open-step4-reminder-button')).toBeNull();
    expect(screen.getByTestId('maps-directions-link')).toBeTruthy();
    expect(screen.getByTestId('completed-items-to-bring').textContent).toContain('Passport');
    expect(screen.getByTestId('sandbox-call-transcript-details')).toBeTruthy();
    expect(
      (screen.getByTestId('handoff-to-consult-link') as HTMLAnchorElement).getAttribute('href'),
    ).toBe('/consult');

    // 予約完了画面内の当日受診カードを展開して2言語受付提示カードと埋め込みマップを確認できること
    expect(screen.getByTestId('completed-step5-panel')).toBeTruthy();
    fireEvent.click(screen.getByTestId('step5-toggle-button'));
    expect(screen.getByTestId('reception-card-ja')).toBeTruthy();
    expect(screen.getByTestId('reception-card-user')).toBeTruthy();
    expect(screen.getByTestId('step5-embedded-map')).toBeTruthy();
  });

  it('Step4ReminderView 単体コンポーネント：Gmail前日18:00リマインドスケジュールとプレビューモーダルが引き続き正常動作する', async () => {
    const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
      if (url.includes('/api/reminders/schedule')) {
        const reqBody = JSON.parse(String(init?.body ?? '{}')) as {
          patientEmail: string;
          ccEmail?: string;
        };
        return new Response(
          JSON.stringify({
            scheduled: {
              jobId: 'rem-e2e-1',
              taskName: 'local-queue/tasks/rem-e2e-1',
              scheduleSource: 'in_memory_fallback',
              status: 'scheduled',
              schedule: {
                scheduledAtIso: '2026-12-19T09:00:00.000Z',
                scheduledEpochSeconds: 1797670800,
                isImmediateFallback: false,
                preDayDateJst: '2026-12-19',
                displayLabelJa: '2026-12-19 18:00 JST（受診前日 18:00 に自動送信予定）',
                displayLabelEn:
                  '2026-12-19 18:00 JST (Auto-send at 6:00 PM day before visit)',
              },
              createdAt: new Date().toISOString(),
            },
            immediateDelivery: {
              deliveryMode: 'preview_fallback',
              messageId: 'preview-e2e-1',
              sentAt: new Date().toISOString(),
              preview: {
                from: 'EchoBridge Care <noreply-care@echobridge.example>',
                to: reqBody.patientEmail,
                cc: reqBody.ccEmail,
                subject: '[Pre-Visit Reminder] EchoBridge Care',
                appointmentDateTimeLabel: '2026-12-20 10:30',
                clinicName: SANDBOX_CLINIC.name,
                clinicAddress: SANDBOX_CLINIC.address,
                mapsDirectionsUrl: 'https://www.google.com/maps/dir/?api=1&destination=Tokyo+Station',
                step5DirectUrl: 'http://localhost:3000/?step5=1',
                bilingualSummary: {
                  ja: '初診予約を確認しました（12月20日 10:30）。',
                  user: 'Confirmed first-visit appointment on Dec 20 at 10:30.',
                  userLocale: 'en-US',
                },
                checklistItems: [],
                transcriptLines: [],
                plainTextBody: 'Plain text reminder',
                htmlBody: '<p>HTML reminder</p>',
              },
            },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }
      return new Response('{}', { status: 200 });
    });
    vi.stubGlobal('fetch', fetchMock);

    render(
      <Step4ReminderView
        clinicName={SANDBOX_CLINIC.name}
        clinicAddress={SANDBOX_CLINIC.address}
        appointmentDate="2026-12-20"
        appointmentTime="10:30"
        symptomsSummary="38°C fever"
        turns={[]}
        onBackToStep3={() => undefined}
        onOpenStep5Simulation={() => undefined}
      />,
    );

    expect(screen.getByTestId('step4-reminder-view')).toBeTruthy();
    fireEvent.click(screen.getByTestId('reminder-fill-sample-button'));
    fireEvent.click(screen.getByTestId('reminder-test-send-now-button'));
    await waitFor(() => {
      expect(screen.getByTestId('gmail-preview-modal')).toBeTruthy();
    });
  });
});

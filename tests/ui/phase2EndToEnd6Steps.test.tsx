// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import EchoBridgeCareHomePage from '@/app/page';
import { SandboxCallView } from '@/components/SandboxCallView';
import { resetCareSpeechCache } from '@/lib/careSpeech';
import { clearSavedConsultations, clearSavedReservations } from '@/lib/careStorage';
import { SANDBOX_CLINIC } from '@/lib/careTypes';
import { clearCustomPhrases } from '@/lib/customPhrases';
import { resetHomeHubStoreForTests } from '@/lib/homeReset';
import { clearUserLanguage } from '@/lib/userLanguage';
import { FakeWebSocket } from '../helpers/fakeWebSocket';

describe('Phase 2 UI統合検証：Twilio 3モード切替＆ホワイトリスト遮断・一気通貫6ステップ直線導線（Step 0〜Step 5）', () => {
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

  it('Step 2 通話画面：現在の通話モードバッジ表示・3モード切替・未登録番号の 403 ホワイトリストブロック表示が正しく動作する', async () => {
    const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
      if (url.includes('/api/care/tts')) {
        return new Response(JSON.stringify({ fallback: true }), { status: 200 });
      }
      if (url.includes('/api/sandbox-reception')) {
        return new Response(
          JSON.stringify({
            receptionistJa: 'お電話ありがとうございます。模擬クリニックでございます。',
            receptionistEn: 'Thank you for calling our clinic.',
            isReservationConfirmed: false,
            suggestions: [
              { text: '明日の午前10時半でお願いします。', displayText: '明日の午前10時半でお願いします。' },
              { text: '明日の午後でお願いします。', displayText: '明日の午後でお願いします。' },
              { text: '今日の夕方は空いていますか？', displayText: '今日の夕方は空いていますか？' },
            ],
            ai: { source: 'fallback', reason: 'not_configured' },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }
      if (url.includes('/api/twilio/call')) {
        const body = JSON.parse(String(init?.body ?? '{}')) as {
          mode?: string;
          targetPhone?: string;
        };
        if (body.mode === 'whitelist_pstn' && body.targetPhone !== '+819012345678') {
          return new Response(
            JSON.stringify({
              error: 'phone_not_whitelisted',
              message:
                '指定された電話番号は ALLOWED_TEST_PHONES に登録されていないため発信をブロックしました。',
            }),
            { status: 403, headers: { 'Content-Type': 'application/json' } },
          );
        }
        return new Response(
          JSON.stringify({
            session: {
              sessionId: 'tws-demo-1',
              callSid: 'CA-DEMO-1',
              mode: 'ai_clinic_pstn',
              fallbackApplied: false,
              status: 'in_progress',
              userLocale: 'ja-JP',
              userLanguage: 'ja',
              symptomsSummary: '発熱',
              preferredSlot: '最短',
              clinicName: SANDBOX_CLINIC.name,
              targetPhone: '+8150****4444',
              turns: [
                {
                  id: 'tw-1',
                  sender: 'receptionist',
                  textJa: 'PSTN実電話回線でAI模擬クリニックに接続しました。',
                },
              ],
              suggestions: [
                { text: '初診予約をお願いします。', displayText: '初診予約をお願いします。' },
                { text: '今日の午後は空いていますか？', displayText: '今日の午後は空いていますか？' },
                { text: '明日の午前でお願いします。', displayText: '明日の午前でお願いします。' },
              ],
              isReservationConfirmed: false,
              pendingPatientUtteranceJa: null,
              timeLimitSec: 240,
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }
      return new Response('{}', { status: 200 });
    });
    vi.stubGlobal('fetch', fetchMock);

    render(
      <SandboxCallView
        intent="昨日の夜から38度の熱があり初診予約をお願いします"
        voice="female"
        clinic={SANDBOX_CLINIC}
        onExit={() => undefined}
      />,
    );

    // 初期表示：ローカル模擬通話バッジ
    expect(screen.getByTestId('twilio-call-mode-badge').textContent).toContain(
      'ローカル模擬通話',
    );

    // ホワイトリスト実発信モードを選択し、未許可番号で発信 -> 403 エラーブロック表示
    fireEvent.click(screen.getByTestId('twilio-mode-option-whitelist_pstn'));
    const phoneInput = screen.getByTestId('twilio-whitelist-phone-input');
    fireEvent.change(phoneInput, { target: { value: '090-9999-0000' } });
    fireEvent.click(screen.getByTestId('twilio-whitelist-dial-button'));

    await waitFor(() => {
      expect(screen.getByTestId('twilio-whitelist-error').textContent).toContain(
        'ALLOWED_TEST_PHONES',
      );
    });

    // AI模擬クリニック PSTN モードへ切替 -> バッジが PSTN 表示へ更新される
    fireEvent.click(screen.getByTestId('twilio-mode-option-ai_clinic_pstn'));
    await waitFor(() => {
      expect(screen.getByTestId('twilio-call-mode-badge').textContent).toContain(
        'AI模擬クリニックPSTN',
      );
    });
  });

  it('一気通貫6ステップ導線（Step 0 トリアージ ➔ Step 1 病院検索 ➔ Step 2 通話 ➔ Step 3 カレンダー ➔ Step 4 Gmail前日リマインド＆家族CC＆プレビューモーダル ➔ Step 5 当日受診モード＋埋め込みマップ＋/consult）を迷わず完走できる', async () => {
    const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
      if (url.includes('/api/care/tts')) {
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
                symptom_code: 'fever',
                protocol_id: 'FDMA-7119-010',
                protocol_source: '総務省消防庁『緊急度判定プロトコル Ver.3』',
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
                details: 'Bring health insurance card and ID.',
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
              '12月20日の午前10時30分でご予約をお取りいたしました。保険証をお持ちください。',
            receptionistEn:
              'Your appointment is confirmed for Dec 20 at 10:30 AM. Please bring your insurance card.',
            isReservationConfirmed: true,
            suggestions: [
              {
                text: 'ありがとうございます。当日よろしくお願いいたします。',
                displayText: 'Thank you very much. See you on the day.',
              },
              {
                text: '持ち物を確認して伺います。',
                displayText: 'I will bring the required items.',
              },
              {
                text: '場所を確認して伺います。',
                displayText: 'I will check the directions.',
              },
            ],
            ai: { source: 'gemini', model: 'gemini-2.5-flash' },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }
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
                subject:
                  '[Pre-Visit Reminder] Clinic Appointment & Bilingual Call Record - EchoBridge Care 模擬クリニック',
                appointmentDateTimeLabel: '2026-12-20 10:30',
                clinicName: SANDBOX_CLINIC.name,
                clinicAddress: SANDBOX_CLINIC.address,
                mapsDirectionsUrl:
                  'https://www.google.com/maps/dir/?api=1&destination=Tokyo+Station',
                step5DirectUrl: 'http://localhost:3000/?step5=1',
                bilingualSummary: {
                  ja: '初診予約を確認しました（12月20日 10:30）。',
                  user: 'Confirmed first-visit appointment on Dec 20 at 10:30.',
                  userLocale: 'en-US',
                },
                checklistItems: [
                  {
                    id: 'insurance',
                    ja: 'マイナ保険証 または 健康保険資格確認書',
                    user: 'Japanese Health Insurance Card / Myna Card',
                  },
                ],
                transcriptLines: [
                  {
                    speakerJa: '病院受付 (ja-JP)',
                    speakerUser: 'Clinic Reception (ja-JP)',
                    textJa: '12月20日の午前10時30分でご予約をお取りいたしました。',
                    textUser: 'Your appointment is confirmed for Dec 20 at 10:30 AM.',
                  },
                ],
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

    render(<EchoBridgeCareHomePage />);

    // スタート画面で英語（en-US）を選択し、Step 0 マルチモーダルトリアージを開始
    fireEvent.click(screen.getByTestId('lang-option-en-US'));
    fireEvent.click(screen.getByTestId('hub-card-triage'));

    // Step 0：標準サンプル入力 -> トリアージ実行 -> Step 1（GPS・希望エリア・希望日時）へ進む
    fireEvent.click(screen.getByTestId('step0-fill-standard-button'));
    fireEvent.click(screen.getByTestId('step0-run-triage-button'));

    await waitFor(() => {
      expect(screen.getByTestId('triage-proceed-step1-button')).toBeTruthy();
    });
    fireEvent.click(screen.getByTestId('triage-proceed-step1-button'));

    // Step 1：受診条件（GPS・希望エリア・希望日時）を確認して病院検索へ進む
    await waitFor(() => {
      expect(screen.getByTestId('wizard-step-1')).toBeTruthy();
      expect(screen.getByTestId('use-gps-button')).toBeTruthy();
    });
    fireEvent.click(screen.getByTestId('wizard-step1-next'));

    // Step 2：スマート病院検索画面 -> 模擬クリニックを選択して事前確認へ
    await waitFor(() => {
      expect(screen.getByTestId('wizard-step-2')).toBeTruthy();
      expect(screen.getByTestId('select-sandbox-clinic-button')).toBeTruthy();
    });
    fireEvent.click(screen.getByTestId('select-sandbox-clinic-button'));

    // 発信前最終確認 -> Step 2（予約通話画面）を開始
    await waitFor(() => {
      expect(screen.getByTestId('wizard-step3-start-call')).toBeTruthy();
    });
    fireEvent.click(screen.getByTestId('wizard-step3-start-call'));

    // Step 2：通話画面（モードバッジが表示され、通話終了で Step 3 サマリーへ遷移）
    await waitFor(() => {
      expect(screen.getByTestId('twilio-call-mode-badge')).toBeTruthy();
      expect(
        screen.getByRole('button', { name: /End Call & View Appointment/i }),
      ).toBeTruthy();
    });
    fireEvent.click(
      screen.getByRole('button', { name: /End Call & View Appointment/i }),
    );

    // Step 3（完了 Page 1：経路案内 ➔ Page 2：Google Calendar 登録）
    await waitFor(() => {
      expect(screen.getByTestId('sandbox-completed-page-1')).toBeTruthy();
    });
    fireEvent.click(screen.getByTestId('sandbox-completed-next-button'));

    await waitFor(() => {
      expect(screen.getByTestId('sandbox-completed-page-2')).toBeTruthy();
      expect(screen.getByTestId('open-step4-reminder-button')).toBeTruthy();
    });

    // Step 4：Gmail 前日リマインド＆家族CC設定を開く
    fireEvent.click(screen.getByTestId('open-step4-reminder-button'));

    await waitFor(() => {
      expect(screen.getByTestId('step4-reminder-view')).toBeTruthy();
      expect(screen.getByTestId('reminder-schedule-badge').textContent).toContain(
        '2026-12-19 18:00 JST',
      );
    });

    // サンプルメールを入力して「デモ用：今すぐ Gmail にテスト送信」を押す
    fireEvent.click(screen.getByTestId('reminder-fill-sample-button'));
    expect(
      (screen.getByTestId('reminder-patient-email') as HTMLInputElement).value,
    ).toBe('judge-patient@example.com');
    expect(
      (screen.getByTestId('reminder-cc-email') as HTMLInputElement).value,
    ).toBe('family-support@example.com');

    fireEvent.click(screen.getByTestId('reminder-test-send-now-button'));

    // Gmail 未設定フォールバックとして「送信メールプレビューモーダル」が表示されること
    await waitFor(() => {
      expect(screen.getByTestId('gmail-preview-modal')).toBeTruthy();
    });
    expect(screen.getByTestId('preview-email-to').textContent).toContain(
      'judge-patient@example.com',
    );
    expect(screen.getByTestId('preview-email-cc').textContent).toContain(
      'family-support@example.com',
    );
    expect(screen.getByTestId('preview-email-step5-url').textContent).toContain(
      '/?step5=1',
    );

    // モーダルを閉じ、Step 4 完了パネルの「当日シミュレーション：受診モードを開く（Step 5）」を押す
    fireEvent.click(screen.getByTestId('close-gmail-preview-button'));
    expect(screen.getByTestId('open-step5-simulation-button')).toBeTruthy();
    fireEvent.click(screen.getByTestId('open-step5-simulation-button'));

    // Step 5：トップ画面の当日受診モード（2言語受付提示カード・持ち物・筆談・埋め込みマップ・/consult 導線）が自動展開されていること！
    await waitFor(() => {
      expect(screen.getByTestId('home-hub')).toBeTruthy();
      expect(screen.getByTestId('reception-card-ja')).toBeTruthy();
      expect(screen.getByTestId('reception-card-user')).toBeTruthy();
    });
    expect(screen.getByTestId('step5-embedded-map')).toBeTruthy();
    expect(
      screen.getByTestId('step5-open-consult-link').getAttribute('href'),
    ).toBe('/consult');
  });

  it('Gmail リマインドメール内の直リンク（/?step5=1）からアクセスした際、トップ画面の当日受診モード（Step 5）が自動的に展開状態で開く', () => {
    window.history.replaceState(null, '', '/?step5=1');
    render(<EchoBridgeCareHomePage />);

    expect(screen.getByTestId('reception-card-ja')).toBeTruthy();
    expect(screen.getByTestId('reception-card-user')).toBeTruthy();
    expect(screen.getByTestId('step5-embedded-map')).toBeTruthy();
  });
});

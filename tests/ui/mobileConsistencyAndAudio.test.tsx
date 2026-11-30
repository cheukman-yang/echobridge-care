// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import FaceToFaceConsultPage from '@/app/consult/page';
import EchoBridgeCareHomePage from '@/app/page';
import { AppHeader, resetAiStatusProbeCacheForTests, setAiStatusProbeEnabledForTests } from '@/components/AppHeader';
import { ConsultationSummaryCard } from '@/components/ConsultationSummaryCard';
import { SameDayVisitPanel } from '@/components/SameDayVisitPanel';
import { SandboxCallView } from '@/components/SandboxCallView';
import { UserLanguageProvider } from '@/contexts/UserLanguageContext';
import { resetCareSpeechCache } from '@/lib/careSpeech';
import { clearSavedConsultations, clearSavedReservations } from '@/lib/careStorage';
import type { ClinicCandidate, ConsultationSummary } from '@/lib/careTypes';
import { SANDBOX_CLINIC } from '@/lib/careTypes';
import { clearCustomPhrases } from '@/lib/customPhrases';
import { resetGuideStoreForTests } from '@/lib/guideStore';
import { resetHomeHubStoreForTests } from '@/lib/homeReset';
import { getSharedUiCopy } from '@/lib/multilingual6Copy';
import { clearUserLanguage } from '@/lib/userLanguage';

const KARADA_SHIBUYA: ClinicCandidate = {
  id: 'karada-shibuya',
  name: 'カラダ内科クリニック渋谷',
  departments: ['内科', '感染症内科'],
  address: '東京都渋谷区渋谷2-2-2 渋谷ビル4F',
  phone: '03-5555-1234',
  distanceNote: '渋谷駅 徒歩2分',
  hours: '月〜土 9:00〜13:00 / 14:30〜19:00',
  features: ['内科診療', '当日予約対応'],
  matchReason: '渋谷駅近くで午後も診療しています',
  isSandbox: false,
};

describe('医療機関名一貫性・Step 1日時仕様・TTS進捗/発信演出・モバイルレイアウト・即答整理（UI統合）', () => {
  const originalScrollIntoView = Element.prototype.scrollIntoView;
  const originalMediaDevices = navigator.mediaDevices;
  const originalInnerWidth = window.innerWidth;

  beforeEach(() => {
    window.history.replaceState(null, '', '/');
    window.sessionStorage.clear();
    window.localStorage.clear();
    resetHomeHubStoreForTests();
    resetGuideStoreForTests();
    resetCareSpeechCache();
    setAiStatusProbeEnabledForTests(false);
    resetAiStatusProbeCacheForTests();
    clearSavedConsultations();
    clearSavedReservations();
    clearCustomPhrases();
    clearUserLanguage();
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
    Object.defineProperty(window, 'innerWidth', {
      configurable: true,
      writable: true,
      value: originalInnerWidth,
    });
    vi.useRealTimers();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it('Req 1: カラダ内科クリニック渋谷の選択が Step 3 → Step 4 ヘッダー＆AI模擬受付 → /consult 準備・通話・要約・カレンダーURLまで一貫して引き継がれる', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = typeof input === 'string' ? input : String(input);
        const body = init?.body ? (JSON.parse(String(init.body)) as Record<string, unknown>) : {};

        if (url === '/api/triage') {
          return new Response(
            JSON.stringify({
              urgency_level: 'STANDARD',
              is_red_flag: false,
              symptom_codes: ['fever_mild'],
              recommended_department_ja: '内科',
              recommended_department_user: '内科',
              department_choice: 'internal',
              visual_observations: [],
              visual_observations_ja: [],
              follow_up_questions: [],
              objective_symptom_memo_ja: '38度台の発熱と咽頭痛',
              objective_symptom_memo_user: '38度台の発熱と咽頭痛',
              grounded_protocols: [],
              protocol_data_source: 'local_master',
              emergency_card: null,
              disclaimer_ja: '医療相談の補助ツールです。',
              disclaimer_user: '医療相談の補助ツールです。',
              ai: { source: 'fallback', reason: 'not_configured' },
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          );
        }

        if (url === '/api/clinic-search' || url === '/api/places') {
          return new Response(
            JSON.stringify({
              places: [SANDBOX_CLINIC, KARADA_SHIBUYA],
              clinics: [SANDBOX_CLINIC, KARADA_SHIBUYA],
              recommendedDepartments: ['内科'],
              organizedSymptoms: '発熱と喉の痛み',
              organizedSymptomsEn: 'Fever and sore throat',
              urgencyNote: '受診をご検討ください',
              suggestedIntent: '発熱と喉の痛みについて受診希望です。',
              source: 'mock_fallback',
              ai: { source: 'fallback', reason: 'not_configured' },
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          );
        }

        if (url === '/api/sandbox-reception') {
          if (body.action === 'extract') {
            return new Response(
              JSON.stringify({
                appointment: {
                  title: `受診予定（${String(body.clinicName || 'カラダ内科クリニック渋谷')}）`,
                  date: '2026-12-01',
                  startTime: '15:00',
                  endTime: '15:30',
                  location: String(body.clinicName || 'カラダ内科クリニック渋谷'),
                  address: KARADA_SHIBUYA.address,
                  details: '保険証をご持参ください',
                  aiFields: ['title', 'date', 'startTime', 'location', 'address', 'details'],
                },
                ai: { source: 'fallback', reason: 'not_configured' },
              }),
              { status: 200, headers: { 'Content-Type': 'application/json' } },
            );
          }
          return new Response(
            JSON.stringify({
              receptionistJa: `${String(body.clinicName || KARADA_SHIBUYA.name)}（AI模擬受付）でございます。お電話ありがとうございます。`,
              receptionistEn: '',
              suggestions: [
                { text: '水曜の午後でお願いします。', displayText: '水曜の午後でお願いします。', tag: '水曜午後' },
              ],
              isReservationConfirmed: false,
              ai: { source: 'fallback', reason: 'not_configured' },
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          );
        }

        if (url === '/api/consult') {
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
          if (body.action === 'summary') {
            return new Response(
              JSON.stringify({
                chiefComplaint: '発熱と咽頭痛',
                chiefComplaintEn: 'Fever and sore throat',
                diagnosticPoints: ['主訴：発熱と咽頭痛'],
                diagnosticPointsEn: ['Chief complaint: Fever and sore throat'],
                prescriptionsAndInstructions: ['水分補給と安静'],
                prescriptionsAndInstructionsEn: ['Rest and hydration'],
                followUp: {
                  title: '再診（カラダ内科クリニック渋谷）',
                  spokenText: '3日後に再受診',
                  recommendedDate: '2026-12-04',
                  recommendedStartTime: '10:00',
                  details: '水分補給と安静',
                },
                ai: { source: 'fallback', reason: 'not_configured' },
              } satisfies ConsultationSummary),
              { status: 200, headers: { 'Content-Type': 'application/json' } },
            );
          }
          return new Response(
            JSON.stringify({
              japaneseMedicalText: '発熱があります。',
              englishText: 'Fever.',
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

    const homeRender = render(<EchoBridgeCareHomePage />);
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
      expect(screen.getByTestId('select-clinic-karada-shibuya')).toBeTruthy();
    });
    fireEvent.click(screen.getByTestId('select-clinic-karada-shibuya'));

    const partnerInput = document.getElementById('wizard-partner-name') as HTMLInputElement;
    expect(partnerInput.value).toBe('カラダ内科クリニック渋谷');
    fireEvent.click(screen.getByTestId('wizard-step3-start-call'));

    await waitFor(() => {
      expect(screen.getByTestId('sandbox-clinic-name-badge').textContent).toBe(
        'カラダ内科クリニック渋谷',
      );
      expect(
        screen.getByText(/カラダ内科クリニック渋谷（AI模擬受付）でございます。お電話ありがとうございます。/),
      ).toBeTruthy();
    });

    // Req 6 check inside real Step 4 flow
    expect(screen.getByTestId('sandbox-quick-phrases-bar').textContent).not.toContain(
      'もう一度ゆっくりお願いします',
    );

    fireEvent.click(screen.getByRole('button', { name: /通話終了・予約確認/ }));
    await waitFor(() => {
      expect(screen.getByTestId('handoff-to-consult-link')).toBeTruthy();
    });
    fireEvent.click(screen.getByTestId('handoff-to-consult-link'));
    homeRender.unmount();

    render(<FaceToFaceConsultPage />);
    expect((screen.getByTestId('consult-clinic-name-input') as HTMLInputElement).value).toBe(
      'カラダ内科クリニック渋谷',
    );
    fireEvent.click(screen.getByTestId('start-consult-button'));

    await waitFor(() => {
      expect(screen.getByTestId('consult-clinic-name-badge').textContent).toBe(
        'カラダ内科クリニック渋谷',
      );
    });

    fireEvent.click(screen.getByTestId('end-consult-bar-button'));
    await waitFor(() => {
      expect(screen.getByTestId('summary-clinic-name').textContent).toContain(
        'カラダ内科クリニック渋谷',
      );
    });
    const calendarHref = screen.getByTestId('followup-calendar-link').getAttribute('href') ?? '';
    expect(decodeURIComponent(calendarHref)).toContain('カラダ内科クリニック渋谷');
  });

  it('Req 2: Step 1 の初期未選択・最短選択時の第2/第3希望ロック・今日中の時間帯選択・自由入力水曜午後パーサー連携が動作する', async () => {
    const placesBodies: Array<Record<string, unknown>> = [];
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = typeof input === 'string' ? input : String(input);
        const body = init?.body ? (JSON.parse(String(init.body)) as Record<string, unknown>) : {};
        if (url === '/api/triage') {
          return new Response(
            JSON.stringify({
              urgency_level: 'STANDARD',
              is_red_flag: false,
              symptom_codes: ['fever_mild'],
              recommended_department_ja: '内科',
              recommended_department_user: '内科',
              department_choice: 'internal',
              visual_observations: [],
              visual_observations_ja: [],
              follow_up_questions: ['息苦しさはありますか？'],
              objective_symptom_memo_ja: '頭痛と咳',
              objective_symptom_memo_user: '頭痛と咳',
              grounded_protocols: [],
              protocol_data_source: 'local_master',
              emergency_card: null,
              disclaimer_ja: '医療相談の補助ツールです。',
              disclaimer_user: '医療相談の補助ツールです。',
              ai: { source: 'fallback', reason: 'not_configured' },
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          );
        }
        if (url === '/api/places') {
          placesBodies.push(body);
          return new Response(
            JSON.stringify({ places: [SANDBOX_CLINIC], source: 'mock_fallback' }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          );
        }
        if (url === '/api/clinic-search') {
          return new Response(
            JSON.stringify({
              organizedSymptoms: '頭痛',
              organizedSymptomsEn: 'Headache',
              recommendedDepartments: ['内科'],
              urgencyNote: '通常受診',
              suggestedIntent: '受診相談',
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
      }),
    );

    render(<EchoBridgeCareHomePage />);
    fireEvent.click(screen.getByTestId('hub-card-triage'));
    fireEvent.click(screen.getByTestId('step0-fill-standard-button'));
    fireEvent.click(screen.getByTestId('step0-run-triage-button'));
    await waitFor(() => {
      expect(screen.getByTestId('triage-proceed-step1-button')).toBeTruthy();
    });
    expect(screen.getByTestId('triage-followup-optional-badge').textContent).toBe('任意');
    expect(getSharedUiCopy('ja-JP').optionalBadge).toBe('任意');
    expect(getSharedUiCopy('en-US').optionalBadge).toBe('Optional');
    expect(getSharedUiCopy('cmn-Hans-CN').optionalBadge).toBe('选填');
    expect(getSharedUiCopy('yue-Hant-HK').optionalBadge).toBe('選填');
    expect(getSharedUiCopy('ko-KR').optionalBadge).toBe('선택');
    expect(getSharedUiCopy('fr-FR').optionalBadge).toBe('Facultatif');
    fireEvent.click(screen.getByTestId('triage-proceed-step1-button'));

    // 初期状態はすべて未選択。不要なクリア・重複6チップは存在しない
    expect(screen.getByTestId('time-filter-earliest').getAttribute('aria-pressed')).toBe('false');
    expect(screen.getByTestId('time-filter-today').getAttribute('aria-pressed')).toBe('false');
    expect(screen.getByTestId('time-filter-weekday').getAttribute('aria-pressed')).toBe('false');
    expect(screen.queryByTestId('clear-all-slots-button')).toBeNull();
    expect(screen.queryByTestId('slot-preset-chips')).toBeNull();

    // 新規追加診療科チップ（整形外科・外科・眼科）が存在し、外傷入力で整形外科が自動選択されること
    expect(screen.getByTestId('dept-chip-orthopedics')).toBeTruthy();
    expect(screen.getByTestId('dept-chip-surgery')).toBeTruthy();
    expect(screen.getByTestId('dept-chip-ophthalmology')).toBeTruthy();
    fireEvent.change(document.getElementById('wizard-symptoms')!, {
      target: { value: '足の骨を折ったようです' },
    });
    expect(screen.getByTestId('dept-chip-orthopedics').getAttribute('aria-checked')).toBe('true');
    // 主訴クリアボタンで消去できること
    fireEvent.click(screen.getByTestId('step1-clear-symptoms-button'));
    expect((document.getElementById('wizard-symptoms') as HTMLTextAreaElement).value).toBe('');
    fireEvent.change(document.getElementById('wizard-symptoms')!, {
      target: { value: '発熱と喉の痛み' },
    });

    // 「最短」選択で第2・第3希望入力欄および日付ローリング追加がロックされる
    fireEvent.click(screen.getByTestId('time-filter-earliest'));
    expect(screen.getByTestId('time-filter-earliest').getAttribute('aria-pressed')).toBe('true');
    expect((screen.getByTestId('preferred-slot-0') as HTMLInputElement).value).toContain('最短');
    expect((screen.getByTestId('preferred-slot-1') as HTMLInputElement).disabled).toBe(true);
    expect((screen.getByTestId('preferred-slot-2') as HTMLInputElement).disabled).toBe(true);
    expect((screen.getByTestId('rolling-date-add-button') as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByTestId('earliest-slot-lock-notice')).toBeTruthy();

    // 「今日中」へ切り替えるとロック解除＋時間帯ボタンが出現。チップ押下は選択のみで、「希望枠に追加」押下で第1→第2へ順次追加されること
    fireEvent.click(screen.getByTestId('time-filter-today'));
    expect((screen.getByTestId('preferred-slot-1') as HTMLInputElement).disabled).toBe(false);
    expect((screen.getByTestId('rolling-date-add-button') as HTMLButtonElement).disabled).toBe(false);
    expect(screen.getByTestId('smart-today-timeband-chips')).toBeTruthy();
    fireEvent.click(screen.getByTestId('today-timeband-pm'));
    expect((screen.getByTestId('preferred-slot-0') as HTMLInputElement).value).toBe('');
    expect(screen.getByTestId('today-add-slot-button').textContent).toContain('希望枠に追加');
    fireEvent.click(screen.getByTestId('today-add-slot-button'));
    expect((screen.getByTestId('preferred-slot-0') as HTMLInputElement).value).toBe(
      '今日 午後(14:00〜17:00)',
    );
    fireEvent.click(screen.getByTestId('today-timeband-am'));
    expect((screen.getByTestId('preferred-slot-1') as HTMLInputElement).value).toBe('');
    fireEvent.click(screen.getByTestId('today-add-slot-button'));
    expect((screen.getByTestId('preferred-slot-0') as HTMLInputElement).value).toBe(
      '今日 午後(14:00〜17:00)',
    );
    expect((screen.getByTestId('preferred-slot-1') as HTMLInputElement).value).toBe(
      '今日 午前(9:30〜12:00)',
    );

    // 曜日指定に切り替えて曜日＋時間帯を選択しても即追加されず、「希望枠に追加」押下で第3希望へ追加されること
    fireEvent.click(screen.getByTestId('time-filter-weekday'));
    fireEvent.click(screen.getByTestId('weekday-chip-fri'));
    fireEvent.click(screen.getByTestId('weekday-timeband-pm'));
    expect((screen.getByTestId('preferred-slot-2') as HTMLInputElement).value).toBe('');
    fireEvent.click(screen.getByTestId('weekday-add-slot-button'));
    expect((screen.getByTestId('preferred-slot-2') as HTMLInputElement).value).toBe(
      '金曜 午後(14:00〜17:00)',
    );

    // 第3希望をクリアし、日付ローリング＋午前/午後選択＋追加ボタンで第3希望へ追加できること
    fireEvent.click(screen.getByTestId('clear-slot-2'));
    fireEvent.click(screen.getByTestId('rolling-date-next'));
    fireEvent.click(screen.getByTestId('rolling-band-pm'));
    fireEvent.click(screen.getByTestId('rolling-date-add-button'));
    expect((screen.getByTestId('preferred-slot-2') as HTMLInputElement).value).toContain('午後(14:00〜17:00)');

    // 第2希望を手入力「水曜の午後」へ変更して検索すると /api/places へ送信される
    fireEvent.change(screen.getByTestId('preferred-slot-1'), { target: { value: '水曜の午後' } });
    fireEvent.change(screen.getByTestId('wizard-area-input'), { target: { value: '渋谷駅周辺' } });
    fireEvent.click(screen.getByTestId('wizard-step1-next'));

    await waitFor(() => {
      expect(placesBodies.length).toBe(1);
    });
    expect(placesBodies[0]!.preferredSlots).toContain('水曜の午後');
  });

  it('Req 3 & 4: 約2.5秒の発信画面（ clinicName + 電話番号 ）→ TTS 進捗バー（Step 4 ＆ /consult ）＆ マイク非対応時の誘導', async () => {
    class FakeAudio {
      static instances: FakeAudio[] = [];
      src = '';
      muted = false;
      currentTime = 0;
      duration = 4;
      onplaying: (() => void) | null = null;
      ontimeupdate: (() => void) | null = null;
      onended: (() => void) | null = null;
      onerror: (() => void) | null = null;
      pause = vi.fn();
      play = vi.fn(async () => {});
      constructor() {
        FakeAudio.instances.push(this);
      }
    }
    vi.stubGlobal('Audio', FakeAudio);
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: undefined,
    });
    vi.stubGlobal('MediaRecorder', undefined);
    vi.stubGlobal('SpeechRecognition', undefined);
    vi.stubGlobal('webkitSpeechRecognition', undefined);

    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL) => {
        const url = typeof input === 'string' ? input : String(input);
        if (url.includes('/api/tts')) {
          return new Response(
            JSON.stringify({ available: true, audio: btoa('fake-mp3'), mimeType: 'audio/mpeg' }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          );
        }
        if (url.includes('/api/consult')) {
          return new Response(
            JSON.stringify({
              doctorJa: 'お熱はいつからですか？',
              doctorEn: 'When did your fever start?',
              suggestions: [
                { text: '昨日の夜からです。', displayText: '昨日の夜からです。', tag: '昨夜' },
              ],
              ai: { source: 'fallback', reason: 'not_configured' },
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          );
        }
        return new Response(
          JSON.stringify({
            receptionistJa: 'カラダ内科クリニック渋谷（AI模擬受付）でございます。お電話ありがとうございます。',
            receptionistEn: '',
            suggestions: [
              { text: '水曜の午後でお願いします。', displayText: '水曜の午後でお願いします。', tag: '水曜午後' },
            ],
            isReservationConfirmed: false,
            ai: { source: 'fallback', reason: 'not_configured' },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }),
    );

    vi.useFakeTimers();
    vi.stubEnv('NODE_ENV', 'development');

    const callRender = render(
      <UserLanguageProvider>
        <SandboxCallView
          intent="初診予約をお願いします。"
          voice="female"
          clinic={KARADA_SHIBUYA}
          clinicName="カラダ内科クリニック渋谷"
          onExit={() => {}}
        />
      </UserLanguageProvider>,
    );

    const dialingCard = screen.getByTestId('sandbox-dialing-indicator');
    expect(dialingCard.textContent).toContain('カラダ内科クリニック渋谷');
    expect(dialingCard.textContent).toContain('03-5555-1234');
    expect(screen.queryByTestId('sandbox-bottom-dock')).toBeNull();

    // 1.5秒時点ではまだ発信中（入力欄も非表示）
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1500);
    });
    expect(screen.getByTestId('sandbox-dialing-indicator')).toBeTruthy();
    expect(screen.queryByTestId('sandbox-bottom-dock')).toBeNull();

    // 2.6秒経過後は接続完了し、コントロールバーのバッジ崩れ防止レイアウト ＆ タイムライン内患者吹き出し直下に 0% TTS進捗バーが表示される（下部入力ドックは非表示）
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1100);
    });
    expect(screen.queryByTestId('sandbox-dialing-indicator')).toBeNull();
    expect(screen.queryByTestId('sandbox-bottom-dock')).toBeNull();
    expect(screen.getByTestId('sandbox-top-control-bar').className).toContain('sm:flex-row');
    expect(screen.getByTestId('twilio-call-mode-badge').className).toContain('whitespace-nowrap');
    expect(screen.getByTestId('sandbox-clinic-name-badge').className).toContain('flex-1');
    const sandboxSpeakingStatus = screen.getByTestId('sandbox-speaking-status');
    expect(screen.getByTestId('sandbox-timeline-log').contains(sandboxSpeakingStatus)).toBe(true);
    expect(screen.getByTestId('sandbox-speech-progress-bar').getAttribute('role')).toBe('progressbar');
    expect(screen.getByTestId('sandbox-speech-progress-bar').getAttribute('aria-valuenow')).toBe('0');

    // 患者初回音声完了 → AI模擬受付音声開始時は進捗バー＆下部入力ドック＆AI3択候補を非表示にし、ontimeupdate で最下部追従しつつ1字ずつストリーミング表示される
    const sandboxLog = screen.getByTestId('sandbox-timeline-log');
    let sandboxScrollHeight = 480;
    Object.defineProperty(sandboxLog, 'scrollHeight', {
      configurable: true,
      get: () => sandboxScrollHeight,
    });

    await act(async () => {
      FakeAudio.instances[0]?.onended?.();
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(screen.queryByTestId('sandbox-speaking-status')).toBeNull();
    expect(screen.queryByTestId('sandbox-bottom-dock')).toBeNull();
    expect(screen.queryByTestId('sandbox-suggestions-drawer')).toBeNull();
    expect(screen.queryByTestId('sandbox-toggle-suggestions-button')).toBeNull();
    expect(document.querySelector('[data-streaming="true"]')).not.toBeNull();

    sandboxScrollHeight = 640;
    await act(async () => {
      if (FakeAudio.instances[0]) {
        FakeAudio.instances[0].currentTime = 1;
        FakeAudio.instances[0].ontimeupdate?.();
      }
    });
    const streamingEl = document.querySelector('[data-streaming="true"]');
    expect(streamingEl?.textContent?.length).toBeGreaterThan(2);
    expect(streamingEl?.textContent).not.toContain('お電話ありがとうございます。');
    expect(sandboxLog.scrollTop).toBe(640);
    expect(screen.queryByTestId('sandbox-bottom-dock')).toBeNull();
    expect(screen.queryByTestId('sandbox-suggestions-drawer')).toBeNull();

    // 模擬受付音声完了後は即座に全文が表示され、下部入力ドック＆AI3択回答候補が出現する
    await act(async () => {
      FakeAudio.instances[0]?.onended?.();
      await Promise.resolve();
    });
    expect(
      screen.getByText(/カラダ内科クリニック渋谷（AI模擬受付）でございます。お電話ありがとうございます。/),
    ).toBeTruthy();
    expect(screen.getByTestId('sandbox-bottom-dock')).toBeTruthy();
    expect(screen.getByTestId('sandbox-toggle-suggestions-button')).toBeTruthy();

    // マイク非対応環境で音声入力ボタンを押してもテキスト・即答フレーズ誘導が表示される
    fireEvent.click(screen.getByTestId('sandbox-voice-input-button'));
    expect(screen.getByTestId('sandbox-voice-unsupported-notice').textContent).toMatch(
      /テキスト|即答フレーズ/,
    );

    // TTS OFF 時は送信直後から応答テキスト表示完了まで下部入力ドックを隠し、1文字約45msのタイピング完了後に下部入力ドック＆3択候補が出現する
    fireEvent.click(screen.getByTestId('sandbox-tts-toggle-button'));
    const textInput = document.getElementById('sandbox-free-input') as HTMLInputElement;
    fireEvent.change(textInput, { target: { value: '午後の予約は空いていますか？' } });
    await act(async () => {
      fireEvent.click(screen.getByTestId('sandbox-send-button'));
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(screen.queryByTestId('sandbox-bottom-dock')).toBeNull();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(150);
    });
    const streamingOffNodes = document.querySelectorAll('[data-streaming="true"]');
    expect(streamingOffNodes.length).toBeGreaterThan(0);
    expect(screen.queryByTestId('sandbox-bottom-dock')).toBeNull();
    expect(screen.queryByTestId('sandbox-suggestions-drawer')).toBeNull();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(2_500);
    });
    expect(document.querySelector('[data-streaming="true"]')).toBeNull();
    expect(screen.getByTestId('sandbox-bottom-dock')).toBeTruthy();
    expect(screen.getByTestId('sandbox-toggle-suggestions-button')).toBeTruthy();

    callRender.unmount();

    // 対面診察モード：医師の発話ストリーミング中は進捗バー＆下部入力ドック＆3択候補を隠し最下部へ追従、完了で全文＆入力ドック表示、患者送信・発話中は入力ドックを隠し吹き出し直下へ 0%→進捗バーを表示する
    vi.useRealTimers();
    resetCareSpeechCache();
    FakeAudio.instances = [];
    render(<FaceToFaceConsultPage />);
    fireEvent.click(screen.getByTestId('consult-setup-next-button'));
    fireEvent.click(screen.getByTestId('start-consult-button'));
    await waitFor(() => {
      expect(FakeAudio.instances.length).toBeGreaterThan(0);
      expect(screen.getByTestId('patient-doctor-transcript').getAttribute('data-streaming')).toBe('true');
    });
    const consultLog = screen.getByTestId('consult-timeline-log');
    let consultScrollHeight = 520;
    Object.defineProperty(consultLog, 'scrollHeight', {
      configurable: true,
      get: () => consultScrollHeight,
    });
    expect(screen.queryByTestId('consult-speaking-status')).toBeNull();
    expect(screen.queryByTestId('consult-bottom-dock')).toBeNull();
    expect(screen.queryByTestId('consult-suggestions-drawer')).toBeNull();
    expect(screen.queryByTestId('toggle-suggestions-drawer-button')).toBeNull();

    consultScrollHeight = 710;
    await act(async () => {
      FakeAudio.instances[0]!.currentTime = 1;
      FakeAudio.instances[0]!.ontimeupdate?.();
    });
    expect(screen.getByTestId('patient-doctor-transcript').textContent).toContain('お熱は');
    expect(screen.getByTestId('patient-doctor-transcript').textContent).not.toContain('いつからですか？');
    expect(consultLog.scrollTop).toBe(710);
    expect(screen.queryByTestId('consult-bottom-dock')).toBeNull();
    expect(screen.queryByTestId('consult-suggestions-drawer')).toBeNull();

    await act(async () => {
      FakeAudio.instances[0]!.onended?.();
    });
    expect(screen.getByText('お熱はいつからですか？')).toBeTruthy();
    expect(screen.getByTestId('consult-bottom-dock')).toBeTruthy();
    expect(screen.getByTestId('toggle-suggestions-drawer-button')).toBeTruthy();

    // 入力エリア表示中にマイク非対応案内を確認
    fireEvent.click(screen.getByTestId('consult-voice-input-button'));
    expect(screen.getByTestId('consult-voice-notice').textContent).toMatch(/テキスト|即答フレーズ/);

    // 患者がテキストを送信すると下部入力ドックを即非表示にし、最新患者吹き出し直下に 0%→進捗バーが表示される
    const consultInput = document.querySelector(
      '[data-testid="consult-active-input-container"] input',
    ) as HTMLInputElement;
    fireEvent.change(consultInput, { target: { value: '今朝から38度の熱があります。' } });
    fireEvent.click(screen.getByTestId('consult-send-to-doctor-button'));
    expect(screen.queryByTestId('consult-bottom-dock')).toBeNull();
    await waitFor(() => {
      expect(screen.getByTestId('consult-speaking-status')).toBeTruthy();
      expect(screen.getByTestId('consult-speech-progress-bar').getAttribute('role')).toBe('progressbar');
      expect(screen.getByTestId('consult-speech-progress-bar').getAttribute('aria-valuenow')).toBe('0');
    });
    const patientTurns = consultLog.querySelectorAll('[data-testid^="timeline-turn-patient-"]');
    const latestPatientBubbleWrap = patientTurns[patientTurns.length - 1]!;
    expect(latestPatientBubbleWrap.contains(screen.getByTestId('consult-speaking-status'))).toBe(true);

    // 再生進行に応じて単調増加し、完了後は医師応答完了まで入力ドックを非表示のまま維持し、医師読み上げ完了で再表示する
    await act(async () => {
      FakeAudio.instances[0]!.currentTime = 2;
      FakeAudio.instances[0]!.ontimeupdate?.();
    });
    expect(screen.getByTestId('consult-speech-progress-bar').getAttribute('aria-valuenow')).toBe('50');

    await act(async () => {
      FakeAudio.instances[0]!.onended?.();
    });
    expect(screen.queryByTestId('consult-speaking-status')).toBeNull();
    expect(screen.queryByTestId('consult-bottom-dock')).toBeNull();

    fireEvent.click(screen.getByTestId('simulate-doctor-button'));
    await waitFor(() => {
      expect(FakeAudio.instances[0]!.play).toHaveBeenCalled();
      expect(screen.getByTestId('patient-doctor-transcript').getAttribute('data-streaming')).toBe('true');
    });
    expect(screen.queryByTestId('consult-bottom-dock')).toBeNull();

    await act(async () => {
      FakeAudio.instances[0]!.onended?.();
    });
    await waitFor(() => {
      expect(screen.getByTestId('consult-bottom-dock')).toBeTruthy();
      expect(screen.getByTestId('toggle-suggestions-drawer-button')).toBeTruthy();
    });
  });

  it('Req 5: 幅 320px でヘッダーが flex-wrap かつ言語切替ドロップダウンが左端8px以上に収まり、開始時刻入力欄が枠内に収まる', () => {
    Object.defineProperty(window, 'innerWidth', {
      configurable: true,
      writable: true,
      value: 320,
    });

    const headerRender = render(
      <UserLanguageProvider>
        <AppHeader
          showLocaleSwitcher
          compactOnMobile
          slim
          status={<span className="text-[11px] font-bold">通話中 模擬</span>}
        />
      </UserLanguageProvider>,
    );

    const headerControlsRow = headerRender.container.querySelector(
      'header > div > div:nth-child(2)',
    ) as HTMLElement;
    expect(headerControlsRow.className).toContain('flex-wrap');
    expect(screen.getByTestId('header-reset-button')).toBeTruthy();

    const trigger = screen.getByTestId('header-locale-dropdown-trigger');
    trigger.getBoundingClientRect = () =>
      ({
        left: 10,
        right: 90,
        top: 8,
        bottom: 40,
        width: 80,
        height: 32,
        x: 10,
        y: 8,
        toJSON: () => ({}),
      }) as DOMRect;

    fireEvent.click(trigger);
    const menu = screen.getByTestId('header-locale-dropdown-menu');
    const leftPx = Number.parseFloat(menu.style.left);
    expect(leftPx).toBeGreaterThanOrEqual(8);
    expect(leftPx + Number.parseFloat(menu.style.width)).toBeLessThanOrEqual(312);

    headerRender.unmount();

    const summaryData: ConsultationSummary = {
      chiefComplaint: '発熱',
      chiefComplaintEn: 'Fever',
      diagnosticPoints: ['所見あり'],
      diagnosticPointsEn: ['Findings noted'],
      prescriptionsAndInstructions: ['安静'],
      prescriptionsAndInstructionsEn: ['Rest'],
      followUp: {
        title: '再診（カラダ内科クリニック渋谷）',
        spokenText: '3日後再診',
        recommendedDate: '2026-12-04',
        recommendedStartTime: '10:00',
        details: '安静・水分補給',
      },
      ai: { source: 'fallback', reason: 'not_configured' },
    };

    render(
      <ConsultationSummaryCard
        clinicName="カラダ内科クリニック渋谷"
        clinicAddress={KARADA_SHIBUYA.address}
        userLanguage="ja"
        userLocale="ja-JP"
        doctorLanguage="ja"
        doctorLocale="ja-JP"
        summary={summaryData}
        turns={[]}
        savedLocally
        onStartNew={() => {}}
      />,
    );

    const timeInput = screen.getByTestId('followup-time-input');
    expect(timeInput.className).toContain('min-w-0');
    expect(timeInput.className).toContain('w-full');
    expect(timeInput.className).toContain('max-w-full');
    expect(timeInput.className).toContain('box-border');
  });

  it('Req 4/5/8/10(UI): Step 0/3 クリアボタン・Step 4/consult × クリアボタン・完了画面カレンダー既定展開・医師応答中のみ表示', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL) => {
        const url = typeof input === 'string' ? input : String(input);
        if (url.includes('/api/sandbox-reception')) {
          return new Response(
            JSON.stringify({
              receptionistJa: 'お電話ありがとうございます。明日の午前10時はいかがでしょうか。',
              receptionistEn: 'Thank you for calling.',
              suggestions: [],
              isReservationConfirmed: false,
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

    // Step 0 クリアボタン＆ /api/triage 不要な確認、さらに Step 3 まで含むホームチェック
    const homeRender = render(<EchoBridgeCareHomePage />);
    fireEvent.click(screen.getByTestId('hub-card-triage'));
    const step0Input = screen.getByTestId('step0-symptoms-input') as HTMLTextAreaElement;
    expect(screen.queryByTestId('step0-clear-symptoms-button')).toBeNull();
    fireEvent.change(step0Input, { target: { value: '足の骨を折った' } });
    fireEvent.click(screen.getByTestId('step0-clear-symptoms-button'));
    expect(step0Input.value).toBe('');
    homeRender.unmount();

    // Step 4: 右端 × クリアボタン ＆ 通話終了時 Google Calendar プレビューデフォルト展開＋モバイル縦積みヘッダー
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL) => {
        const url = typeof input === 'string' ? input : String(input);
        if (url.includes('/api/sandbox-reception')) {
          return new Response(
            JSON.stringify({
              receptionistJa: '明日の午前10時30分で承りました。',
              receptionistEn: '',
              suggestions: [],
              isReservationConfirmed: false,
              appointment: {
                title: '初診予約',
                date: '2026-11-30',
                startTime: '10:30',
                endTime: null,
                location: 'EchoBridge Care 模擬クリニック',
                address: '東京都千代田区丸の内1-9-1',
                details: '保険証',
                aiFields: ['date', 'startTime'],
              },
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

    const sandboxRender = render(
      <UserLanguageProvider>
        <SandboxCallView
          intent="初診予約をお願いします。"
          voice="female"
          clinic={SANDBOX_CLINIC}
          onExit={() => {}}
        />
      </UserLanguageProvider>,
    );
    expect(screen.queryByTestId('sandbox-bottom-dock')).toBeNull();
    await waitFor(() => {
      expect(document.getElementById('sandbox-free-input')).not.toBeNull();
    });
    const sbInput = document.getElementById('sandbox-free-input') as HTMLInputElement;
    expect(screen.queryByTestId('sandbox-clear-input-button')).toBeNull();
    fireEvent.change(sbInput, { target: { value: 'ありがとう' } });
    fireEvent.click(screen.getByTestId('sandbox-clear-input-button'));
    expect(sbInput.value).toBe('');

    fireEvent.click(screen.getByRole('button', { name: /通話終了|End Call/ }));
    await waitFor(() => {
      expect(screen.getByTestId('sandbox-call-completed')).toBeTruthy();
    });
    expect(screen.getByTestId('sandbox-calendar-panel')).toBeTruthy();
    expect(screen.getByTestId('sandbox-calendar-header').className).toContain('flex-col');
    expect(screen.getByTestId('sandbox-calendar-toggle-button').className).toContain('w-full');
    sandboxRender.unmount();

    // /consult: × クリアボタン ＋「次の質問(デモ用)」ロード中は「医師が応答中...」のみ表示（「3択回答候補を生成中」非表示）
    let resolveNextDoctor!: (res: Response) => void;
    let callCount = 0;
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL) => {
        const url = typeof input === 'string' ? input : String(input);
        if (url.includes('/api/consult')) {
          callCount += 1;
          if (callCount === 1) {
            return new Response(
              JSON.stringify({
                doctorJa: '本日はどのような症状でしょうか？',
                doctorEn: 'What brings you in today?',
                suggestions: [
                  { text: '喉が痛いです。', displayText: '喉が痛いです。', tag: '喉' },
                ],
                ai: { source: 'fallback', reason: 'not_configured' },
              }),
              { status: 200, headers: { 'Content-Type': 'application/json' } },
            );
          }
          return await new Promise<Response>((resolve) => {
            resolveNextDoctor = resolve;
          });
        }
        return new Response(JSON.stringify({ available: false }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }),
    );

    render(<FaceToFaceConsultPage />);
    fireEvent.click(screen.getByTestId('consult-setup-next-button'));
    fireEvent.click(screen.getByTestId('start-consult-button'));
    await waitFor(() => {
      expect(screen.getByTestId('patient-doctor-transcript')).toBeTruthy();
      expect(screen.getByTestId('consult-active-input-container')).toBeTruthy();
    });

    const consultTextInput = document.querySelector(
      '[data-testid="consult-active-input-container"] input',
    ) as HTMLInputElement;
    expect(screen.queryByTestId('consult-clear-input-button')).toBeNull();
    fireEvent.change(consultTextInput, { target: { value: 'ありがとう' } });
    fireEvent.click(screen.getByTestId('consult-clear-input-button'));
    expect(consultTextInput.value).toBe('');

    expect(screen.getByTestId('patient-upright-area').className).toContain('overflow-hidden');

    fireEvent.click(screen.getByTestId('simulate-doctor-button'));
    expect(screen.getByTestId('consult-doctor-responding-status').textContent).toBe('医師が応答中...');
    expect(screen.queryByTestId('consult-bottom-dock')).toBeNull();
    expect(screen.queryByTestId('consult-suggestions-drawer')).toBeNull();
    expect(screen.queryByText(/3択回答候補を生成中|Preparing AI 3-Choice Replies/i)).toBeNull();

    await act(async () => {
      resolveNextDoctor(
        new Response(
          JSON.stringify({
            doctorJa: '服用中のお薬はありますか？',
            doctorEn: 'Are you taking any medications?',
            suggestions: [
              { text: '飲んでいません。', displayText: '飲んでいません。', tag: 'なし' },
            ],
            ai: { source: 'fallback', reason: 'not_configured' },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        ),
      );
    });
    await waitFor(() => {
      expect(screen.getByTestId('consult-suggestions-drawer')).toBeTruthy();
    });
  });

  it('Req 5/7/8/9(最終9点UI): 統一ヘッダー(AI接続/言語/ガイドモーダル/リセット)・Step 5縦積み・クリア×とAI整形後編集の原文送信', async () => {
    setAiStatusProbeEnabledForTests(true);
    const onResetSpy = vi.fn();
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = typeof input === 'string' ? input : String(input);
        if (url.includes('/api/ai-status')) {
          return new Response(
            JSON.stringify({ configured: true, backend: 'api_key', model: 'gemini-3.5-flash-lite' }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          );
        }
        if (url.includes('/api/polish-draft')) {
          return new Response(
            JSON.stringify({
              polishedText: '初診の予約をお願いしたくご連絡いたしました。',
              ai: { source: 'gemini', model: 'gemini-3.5-flash-lite' },
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          );
        }
        if (url.includes('/api/sandbox-reception')) {
          const body = JSON.parse(String(init?.body ?? '{}')) as { action?: string };
          return new Response(
            JSON.stringify({
              receptionistJa:
                body.action === 'turn' ? 'ありがとうございます。お待ちしております。' : '',
              receptionistEn: '',
              isReservationConfirmed: false,
              suggestions: [],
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

    const headerView = render(
      <UserLanguageProvider>
        <AppHeader onReset={onResetSpy} />
      </UserLanguageProvider>,
    );
    await waitFor(() => {
      expect(headerView.container.textContent).toContain('Gemini AI');
    });
    expect(screen.getByTestId('header-locale-switcher')).toBeTruthy();
    expect(screen.getByTestId('header-guide-toggle-button')).toBeTruthy();
    expect(screen.getByTestId('header-reset-button')).toBeTruthy();

    fireEvent.click(screen.getByTestId('header-guide-toggle-button'));
    expect(screen.getByTestId('usage-guide-modal')).toBeTruthy();
    fireEvent.click(screen.getByTestId('usage-guide-modal-close'));
    expect(screen.queryByTestId('usage-guide-modal')).toBeNull();

    fireEvent.click(screen.getByTestId('header-reset-button'));
    expect(onResetSpy).toHaveBeenCalledTimes(1);
    headerView.unmount();

    // Step 5 ドック: モバイル縦積みクラス ＋ 台北クリニック(zh-TW 台灣華語/海外持参物)
    const taipeiClinic: ClinicCandidate = {
      id: 'taipei-clinic',
      name: '台北車站內科診所',
      departments: ['內科'],
      address: '台北市中正區忠孝西路一段100號',
      phone: '+886-2-2311-0000',
      distanceNote: '300m',
      hours: '本日 09:00〜21:00',
      features: ['General Practice'],
      matchReason: 'Near Taipei Main Station',
      isSandbox: false,
    };
    const panelView = render(
      <UserLanguageProvider>
        <SameDayVisitPanel clinic={taipeiClinic} />
      </UserLanguageProvider>,
    );
    expect(screen.getByTestId('step5-dock-header').className).toContain('flex-col');
    expect(screen.getByTestId('step5-dock-header').className).toContain('sm:flex-row');
    expect(screen.getByTestId('step5-toggle-button').className).toContain('w-full');
    expect(screen.getByTestId('step5-toggle-button').className).toContain('sm:w-auto');
    fireEvent.click(screen.getByTestId('step5-toggle-button'));
    expect(screen.getByTestId('reception-card-ja').textContent).toContain('台灣華語');
    expect(screen.getByTestId('step5-checklist').textContent).toContain('パスポート');
    panelView.unmount();

    // Step 4: AI整形後にクリア→「ありがとう」再入力送信で定型文へすり替わらないこと
    const sandboxView = render(
      <UserLanguageProvider>
        <SandboxCallView
          clinic={KARADA_SHIBUYA}
          clinicName={KARADA_SHIBUYA.name}
          intent="発熱があります"
          voice="female"
          onExit={() => {}}
        />
      </UserLanguageProvider>,
    );
    await waitFor(() => {
      expect(screen.getByTestId('sandbox-timeline-log').textContent).toContain('ありがとうございます');
    });

    const inputEl = document.getElementById('sandbox-free-input') as HTMLInputElement;
    expect(inputEl.className).toContain('text-base');
    fireEvent.change(inputEl, { target: { value: '予約お願い' } });
    const clearBtn = screen.getByTestId('sandbox-clear-input-button');
    expect(clearBtn.className).toContain('bg-ink/15');

    fireEvent.click(screen.getByTestId('sandbox-active-polish-button'));
    await waitFor(() => {
      expect(inputEl.value).toBe('初診の予約をお願いしたくご連絡いたしました。');
    });

    fireEvent.click(screen.getByTestId('sandbox-clear-input-button'));
    expect(inputEl.value).toBe('');
    fireEvent.change(inputEl, { target: { value: 'ありがとう' } });
    fireEvent.click(screen.getByTestId('sandbox-send-button'));

    await waitFor(() => {
      const timelineText = screen.getByTestId('sandbox-timeline-log').textContent ?? '';
      expect(timelineText).toContain('ありがとう');
      expect(timelineText).not.toContain('初診の予約をお願いしたくご連絡いたしました');
      expect(timelineText).not.toContain('外来受診の症状についてご相談をお願いいたします');
    });
    sandboxView.unmount();
  });

  it('5項目UI検証: Step 4再生ボタン削除・/consult例を入力時お薬欄空欄(6言語)・二重句点なし改行結合とallergyMemo送信', async () => {
    // 1. Step 4 模擬通話の相手吹き出し上に Replay / EN Audio ボタンが表示されないこと（音声ON自動読み上げは継続）
    const fetchSandboxMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = typeof input === 'string' ? input : String(input);
      if (url.includes('/api/sandbox-reception')) {
        return new Response(
          JSON.stringify({
            receptionistJa: '明日の午前10時30分はいかがでしょうか？',
            receptionistEn: 'How about tomorrow at 10:30 AM?',
            suggestions: [],
            isReservationConfirmed: false,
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
    vi.stubGlobal('fetch', fetchSandboxMock);

    window.localStorage.setItem('echobridge.care.userLocale.v1', 'en-US');
    window.localStorage.setItem('echobridge.care.userLanguage.v1', 'en');
    const enSandbox = render(
      <UserLanguageProvider>
        <SandboxCallView
          intent="First visit request"
          voice="female"
          clinic={SANDBOX_CLINIC}
          onExit={() => {}}
        />
      </UserLanguageProvider>,
    );
    await waitFor(() => {
      expect(screen.getByText(/How about tomorrow at 10:30 AM/)).toBeTruthy();
    });
    expect(screen.queryByRole('button', { name: /Replay|再生|重播|다시 듣기|Réécouter/i })).toBeNull();
    expect(document.querySelector('[data-testid^="sandbox-replay-user-lang-"]')).toBeNull();
    enSandbox.unmount();

    // 2. /consult Step 2/2 の「例を入力」で主訴のみセットされ、お薬メモが全対象言語で空欄であること
    //    ＋ 句点重複せず改行結合され、simulate_doctor に allergyMemo が渡ること
    const consultBodies: Array<Record<string, unknown>> = [];
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = typeof input === 'string' ? input : String(input);
        const body = init?.body ? (JSON.parse(String(init.body)) as Record<string, unknown>) : {};
        if (url.includes('/api/consult')) {
          consultBodies.push(body);
          if (body.action === 'simulate_doctor') {
            return new Response(
              JSON.stringify({
                doctorJa: 'お薬とアレルギーについて承知しました。症状はいつ頃からですか？',
                doctorEn: 'I have noted your medications and allergies. When did symptoms start?',
                suggestions: [],
                ai: { source: 'fallback', reason: 'not_configured' },
              }),
              { status: 200, headers: { 'Content-Type': 'application/json' } },
            );
          }
          return new Response(
            JSON.stringify({
              japaneseMedicalText: String(body.text ?? ''),
              englishText: String(body.text ?? ''),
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

    window.localStorage.setItem('echobridge.care.userLocale.v1', 'ja-JP');
    window.localStorage.setItem('echobridge.care.userLanguage.v1', 'ja');
    render(<FaceToFaceConsultPage />);

    // ja-JP で例を入力 → 主訴入り、お薬メモは空欄
    fireEvent.click(screen.getByTestId('consult-setup-next-button'));
    fireEvent.click(screen.getByTestId('consult-fill-example-button'));
    const complaintBox = document.getElementById('consult-complaint') as HTMLTextAreaElement;
    const allergyBox = screen.getByTestId('consult-allergy-input') as HTMLInputElement;
    expect(complaintBox.value.length).toBeGreaterThan(5);
    expect(allergyBox.value).toBe('');

    // en-US / yue-Hant-HK へ切り替えて例を入力してもお薬メモは空欄
    fireEvent.click(screen.getByTestId('header-locale-dropdown-trigger'));
    fireEvent.click(screen.getByTestId('header-locale-en-US'));
    fireEvent.click(screen.getByTestId('consult-fill-example-button'));
    expect((document.getElementById('consult-complaint') as HTMLTextAreaElement).value.length).toBeGreaterThan(5);
    expect((screen.getByTestId('consult-allergy-input') as HTMLInputElement).value).toBe('');

    fireEvent.click(screen.getByTestId('header-locale-dropdown-trigger'));
    fireEvent.click(screen.getByTestId('header-locale-yue-Hant-HK'));
    fireEvent.click(screen.getByTestId('consult-fill-example-button'));
    expect((document.getElementById('consult-complaint') as HTMLTextAreaElement).value.length).toBeGreaterThan(5);
    expect((screen.getByTestId('consult-allergy-input') as HTMLInputElement).value).toBe('');

    // ja-JP に戻して末尾「。」付き主訴＋お薬メモを入力して開始 → 「。。」なしで改行結合＆allergyMemo送信
    fireEvent.click(screen.getByTestId('header-locale-dropdown-trigger'));
    fireEvent.click(screen.getByTestId('header-locale-ja-JP'));
    fireEvent.change(document.getElementById('consult-complaint')!, {
      target: { value: '今朝から38.0度の発熱があります。' },
    });
    fireEvent.change(screen.getByTestId('consult-allergy-input'), {
      target: { value: 'ロキソニン服用中' },
    });
    fireEvent.click(screen.getByTestId('start-consult-button'));

    await waitFor(() => {
      expect(screen.getByTestId('consult-step-2')).toBeTruthy();
    });
    const doctorPatientMsg = screen.getByTestId('doctor-patient-message').textContent ?? '';
    expect(doctorPatientMsg).toBe(
      '今朝から38.0度の発熱があります。\n服用中の薬・アレルギー：ロキソニン服用中',
    );
    expect(doctorPatientMsg).not.toContain('。。');

    const simReq = consultBodies.find((b) => b.action === 'simulate_doctor');
    expect(simReq?.allergyMemo).toBe('ロキソニン服用中');
  });
});

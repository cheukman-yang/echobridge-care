// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import EchoBridgeCareHomePage from '@/app/page';
import { CHECKLIST_STORAGE_KEY } from '@/components/SameDayVisitPanel';
import { resetCareSpeechCache } from '@/lib/careSpeech';
import { clearSavedConsultations, clearSavedReservations } from '@/lib/careStorage';
import { SANDBOX_CLINIC } from '@/lib/careTypes';
import { clearCustomPhrases } from '@/lib/customPhrases';
import { resetHomeHubStoreForTests } from '@/lib/homeReset';
import { clearUserLanguage } from '@/lib/userLanguage';
import { FakeWebSocket } from '../helpers/fakeWebSocket';

describe('Phase 1 UI統合検証：5言語ヘッダー切替・Step 0 マルチモーダルトリアージ（緊急分岐/通常分岐）・Step 1 スマート病院検索・Step 5 当日受診モード', () => {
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

  it('スタート画面の6言語カードおよびウィザード内の上部ヘッダーから6言語（ja-JP / en-US / cmn-Hans-CN / yue-Hant-HK / ko-KR / fr-FR）をワンタップで切り替えられる', () => {
    render(<EchoBridgeCareHomePage />);

    // 初期スタート画面では重複する上部ヘッダー言語バーは非表示で、中央6言語カードが機能する
    expect(screen.queryByTestId('header-locale-switcher')).toBeNull();

    // 简体中文・普通话
    fireEvent.click(screen.getByTestId('lang-option-cmn-Hans-CN'));
    expect(screen.getByTestId('hub-card-triage').textContent).toContain(
      '下一步：进入 AI 症状分诊',
    );

    // 繁體中文・廣東話（簡体字と厳密に分離された広東語表記）
    fireEvent.click(screen.getByTestId('lang-option-yue-Hant-HK'));
    expect(screen.getByTestId('hub-card-triage').textContent).toContain(
      '下一步：進入 AI 症狀分流',
    );

    // 한국어
    fireEvent.click(screen.getByTestId('lang-option-ko-KR'));
    expect(screen.getByTestId('hub-card-triage').textContent).toContain(
      '다음: AI 증상 트리아지로 진행',
    );

    // Français
    fireEvent.click(screen.getByTestId('lang-option-fr-FR'));
    expect(screen.getByTestId('hub-card-triage').textContent).toContain(
      'Suivant : Passer au triage IA',
    );

    // Step 0 へ進むと上部ヘッダーのコンパクト6言語スイッチャーが表示され、その場でも即座に言語切替できる
    fireEvent.click(screen.getByTestId('hub-card-triage'));
    expect(screen.getByTestId('header-locale-switcher')).toBeTruthy();

    fireEvent.click(screen.getByTestId('header-locale-ja-JP'));
    expect(screen.getByTestId('wizard-step-0').textContent).toContain(
      'AIマルチモーダル症状トリアージ',
    );
  });

  it('Step 0 分岐A（緊急・レッドフラッグ）：予約進行をブロックし、119 / #7119 発信リンクと2言語救急隊提示カード（日本語 + 広東語）を表示する', async () => {
    const fetchMock = vi.fn(async (url: string) => {
      if (url.includes('/api/triage')) {
        return new Response(
          JSON.stringify({
            urgency_level: 'EMERGENCY',
            is_red_flag: true,
            symptom_codes: ['chest_pain', 'dyspnea'],
            recommended_department_ja: '救急外来（循環器・救急科）',
            recommended_department_user: '急症室（心臟科／急救）',
            department_choice: 'internal',
            visual_observations: [],
            visual_observations_ja: [],
            follow_up_questions: [],
            objective_symptom_memo_ja: '10分前からの激しい胸痛と呼吸苦',
            objective_symptom_memo_user: '10分鐘前突然心口劇痛、唞唔到氣',
            grounded_protocols: [
              {
                symptom_code: 'chest_pain',
                protocol_id: 'FDMA-EM-001',
                protocol_source: '総務省消防庁『救急車利用マニュアル』',
                urgency_level: 'EMERGENCY',
                is_red_flag: true,
                label_ja: '激しい胸痛',
                label_user: '心口劇痛',
                recommended_department_ja: '救急外来',
                recommended_department_user: '急症室',
                action_guide_ja: '直ちに119番で救急車を要請してください。',
                action_guide_user: '請即刻打119叫白車（救護車）。',
              },
            ],
            protocol_data_source: 'firestore',
            emergency_card: {
              japaneseText:
                '【救急要請・周囲の方へ】急病のため 119番（救急車）の要請をお願いします。\n【申告メモ】10分前からの激しい胸痛と呼吸苦',
              patientText:
                '【緊急求助卡】請幫手打日本 119 叫白車（救護車），並將呢張卡畀救護員睇。',
              protocolIds: ['FDMA-EM-001'],
            },
            disclaimer_ja:
              '本機能は医療診断・病名の特定を行うものではなく、公的緊急度判定基準に基づく受診目安の案内です。',
            disclaimer_user:
              '本功能並非醫療診斷或斷症工具，只係根據官方緊急度判定基準提供求診參考。',
            ai: { source: 'gemini', model: 'gemini-2.5-flash' },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }
      return new Response('{}', { status: 200 });
    });
    vi.stubGlobal('fetch', fetchMock);

    render(<EchoBridgeCareHomePage />);

    // 広東語を選択して Step 0 を開く
    fireEvent.click(screen.getByTestId('lang-option-yue-Hant-HK'));
    fireEvent.click(screen.getByTestId('hub-card-triage'));

    expect(screen.getByTestId('wizard-step-0')).toBeTruthy();
    // Step 0 には希望エリア入力や日時入力が混在していないこと（完全分離）
    expect(screen.queryByTestId('step0-area-input')).toBeNull();
    expect(screen.queryByTestId('step0-origin-input')).toBeNull();

    // 画面下部の医療非診断免責事項が必ず明記されていること
    expect(screen.getByTestId('triage-disclaimer').textContent).toContain(
      '本機能は医療診断・病名の特定を行うものではなく、公的緊急度判定基準に基づく受診目安の案内です',
    );

    // 緊急例をワンタップ入力して判定実行
    fireEvent.click(screen.getByTestId('step0-fill-emergency-button'));
    fireEvent.click(screen.getByTestId('step0-run-triage-button'));

    await waitFor(() => {
      expect(screen.getByTestId('triage-emergency-alert')).toBeTruthy();
    });

    // 通常予約への進行ボタンが存在しない（ブロックされている）こと
    expect(screen.queryByTestId('triage-proceed-step1-button')).toBeNull();

    // 119番 / #7119 発信リンクが存在すること
    expect(
      (screen.getByTestId('emergency-call-119') as HTMLAnchorElement).getAttribute('href'),
    ).toBe('tel:119');
    expect(
      (screen.getByTestId('emergency-call-7119') as HTMLAnchorElement).getAttribute('href'),
    ).toBe('tel:#7119');

    // 2言語救急隊提示カード（日本語 ja-JP + 広東語 yue-Hant-HK）が表示されていること
    expect(screen.getByTestId('emergency-card-ja').textContent).toContain('119番（救急車）');
    expect(screen.getByTestId('emergency-card-user').textContent).toContain('白車');
  });

  it('Step 0 分岐B（通常受診専用画面）➔ Step 1（現在地GPS・希望エリア・希望日時）➔ スマート病院検索（電話番号表示）➔ Step 3 予約確認へシームレスに引き継ぐ', async () => {
    const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
      if (url.includes('/api/triage')) {
        return new Response(
          JSON.stringify({
            urgency_level: 'STANDARD',
            is_red_flag: false,
            symptom_codes: ['rash'],
            recommended_department_ja: '皮膚科',
            recommended_department_user: '皮肤科',
            department_choice: 'dermatology',
            visual_observations: ['左前臂可见局部发红客观记录（非诊断）'],
            visual_observations_ja: ['左前腕に発赤の客観的外観記録あり（非診断）'],
            follow_up_questions: [],
            objective_symptom_memo_ja: '昨夜からの腕の発赤・かゆみ相談',
            objective_symptom_memo_user: '昨晚起手臂发红瘙痒咨询',
            grounded_protocols: [
              {
                symptom_code: 'rash',
                protocol_id: 'MHLW-7119-104',
                protocol_source: '厚生労働省・総務省消防庁『#7119 緊急度判定プロトコル』',
                urgency_level: 'STANDARD',
                is_red_flag: false,
                label_ja: '発疹・皮膚の赤み',
                label_user: '皮疹／皮肤发红',
                recommended_department_ja: '皮膚科',
                recommended_department_user: '皮肤科',
                action_guide_ja: '皮膚科外来をご受診ください。',
                action_guide_user: '请预约皮肤科门诊就诊。',
              },
            ],
            protocol_data_source: 'local_master',
            emergency_card: null,
            disclaimer_ja:
              '本機能は医療診断・病名の特定を行うものではなく、公的緊急度判定基準に基づく受診目安の案内です。',
            disclaimer_user:
              '本功能不进行医疗诊断或确定病名，仅依据官方紧急度判定基准提供就诊参考。',
            ai: { source: 'gemini', model: 'gemini-2.5-flash' },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }

      if (url.includes('/api/places')) {
        const body = JSON.parse(String(init?.body ?? '{}')) as {
          timeFilter?: string;
          weekday?: string;
        };
        const slot =
          body.timeFilter === 'weekday'
            ? `指定星期${body.weekday ?? '日'}`
            : '最快可约时间（从现在起最早时段）';
        return new Response(
          JSON.stringify({
            source: 'mock_fallback',
            resolvedSlotLabel: slot,
            appliedFilter: body.timeFilter ?? 'earliest',
            places: [
              SANDBOX_CLINIC,
              {
                id: 'smart-derm-1',
                name: '新宿皮膚科・アレルギー科クリニック',
                nameEn: 'Shinjuku Dermatology Clinic',
                isSandbox: false,
                departments: ['皮膚科'],
                address: '東京都新宿区新宿3-5-2',
                phone: '03-5555-0199',
                openNow: true,
                earliestSlotLabel: '本日 15:00〜 案内可能',
                supportedWeekdays: ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'],
                hours: '10:00〜19:00（土日診療）',
                distanceNote: '新宿駅 徒歩3分',
                features: ['当日初診可', '多言語対応'],
                matchReason: '推奨された皮膚科に対応しています。',
              },
            ],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }

      return new Response('{}', { status: 200 });
    });
    vi.stubGlobal('fetch', fetchMock);

    render(<EchoBridgeCareHomePage />);

    // 简体中文・普通话 に切り替えて Step 0 へ
    fireEvent.click(screen.getByTestId('lang-option-cmn-Hans-CN'));
    fireEvent.click(screen.getByTestId('hub-card-triage'));

    fireEvent.click(screen.getByTestId('step0-fill-standard-button'));
    fireEvent.click(screen.getByTestId('step0-run-triage-button'));

    // Grounded in Official Triage Guidelines バッジと推奨診療科が表示されること
    await waitFor(() => {
      expect(screen.getByTestId('triage-grounding-badge').textContent).toContain(
        'Grounded in Official Triage Guidelines',
      );
      expect(screen.getByTestId('triage-grounding-badge').textContent).toContain(
        'MHLW-7119-104',
      );
      expect(screen.getByTestId('triage-recommended-department').textContent).toContain(
        '皮肤科',
      );
    });

    // Step 0 から独立した Step 1（現在地GPS・希望エリア・希望日時画面）へ進むこと
    fireEvent.click(screen.getByTestId('triage-proceed-step1-button'));

    await waitFor(() => {
      expect(screen.getByTestId('wizard-step-1')).toBeTruthy();
      expect(screen.getByTestId('step1-grounding-badge').textContent).toContain(
        'MHLW-7119-104',
      );
      expect(screen.getByTestId('use-gps-button')).toBeTruthy();
      expect(screen.getByTestId('unified-preferred-timing-section')).toBeTruthy();
    });

    // 駅名プリセットチップを選択してスマート病院検索を実行
    fireEvent.click(screen.getByTestId('area-preset-chip-0'));
    fireEvent.click(screen.getByTestId('wizard-step1-next'));

    await waitFor(() => {
      expect(screen.getByTestId('wizard-step-2')).toBeTruthy();
      expect(screen.getByTestId('step2-grounding-badge').textContent).toContain(
        'MHLW-7119-104',
      );
      expect(screen.getByTestId('step2-inherited-timing-badge')).toBeTruthy();
    });

    // Step 2 の重複フィルタは排除され、電話番号・住所・診察時間が明示表示されていること
    expect(screen.queryByTestId('smart-places-time-filter')).toBeNull();
    expect(screen.getByTestId('clinic-phone-smart-derm-1').textContent).toContain(
      '03-5555-0199',
    );
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/places',
      expect.objectContaining({ method: 'POST' }),
    );

    // 模擬クリニックを選択して既存の Step 3 予約確認へシームレスに遷移すること
    fireEvent.click(screen.getByTestId('select-sandbox-clinic-button'));
    expect(screen.getByTestId('wizard-step-3')).toBeTruthy();
  });

  it('Step 1 統合日時セクション：最短・今日中・曜日指定（月〜日）と第1〜第3希望が1箇所に統合され、Step 2・Step 3 へ自動引き継がれる', async () => {
    const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
      if (url.includes('/api/places')) {
        const body = JSON.parse(String(init?.body ?? '{}')) as {
          timeFilter?: string;
          weekday?: string;
        };
        return new Response(
          JSON.stringify({
            source: 'mock_fallback',
            resolvedSlotLabel: `指定星期${body.weekday}`,
            appliedFilter: body.timeFilter,
            places: [SANDBOX_CLINIC],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }
      return new Response(JSON.stringify({ available: false }), { status: 200 });
    });
    vi.stubGlobal('fetch', fetchMock);

    render(<EchoBridgeCareHomePage />);
    fireEvent.click(screen.getByTestId('lang-option-fr-FR'));
    fireEvent.click(screen.getByTestId('hub-card-booking'));

    expect(screen.getByTestId('unified-preferred-timing-section')).toBeTruthy();
    fireEvent.click(screen.getByTestId('time-filter-weekday'));
    expect(screen.getByTestId('smart-weekday-chips')).toBeTruthy();
    fireEvent.click(screen.getByTestId('weekday-chip-sun'));

    const slot0 = screen.getByTestId('preferred-slot-0') as HTMLInputElement;
    expect(slot0.value).toContain('Dim');

    fireEvent.click(screen.getByTestId('wizard-step1-next'));
    await waitFor(() => {
      expect(screen.getByTestId('wizard-step-2')).toBeTruthy();
      expect(screen.getByTestId('step2-inherited-timing-badge').textContent).toContain('Dim');
    });

    fireEvent.click(screen.getByTestId('select-sandbox-clinic-button'));
    expect(screen.getByTestId('wizard-step-3')).toBeTruthy();
  });

  it('Step 5 当日受診モード（トップ画面サブ導線）：2言語受付提示カード（ja-JP + 選択言語）・持ち物チェック・筆談即答・埋め込みマップ・/consult導線が動作する', () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        new Response(JSON.stringify({ available: false }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      ),
    );

    render(<EchoBridgeCareHomePage />);

    // 韓国語（ko-KR）を選択し、当日受診カードを展開
    fireEvent.click(screen.getByTestId('lang-option-ko-KR'));
    const step5Dock = screen.getByTestId('hub-step5-dock');
    expect(step5Dock).toBeTruthy();

    fireEvent.click(screen.getByTestId('step5-toggle-button'));

    // 1. 受付提示カードに必ず病院側言語（ja-JP）と患者選択言語（ko-KR）の2言語が併記されていること
    expect(screen.getByTestId('reception-card-ja').textContent).toContain(
      '受付をお願いします。予約（受診希望）で参りました。',
    );
    expect(screen.getByTestId('reception-card-user').textContent).toContain('방문 병원:');

    // 2. 窓口簡易返答ボタン（筆談希望）をタップすると日本語＋韓国語の拡大バナーが表示されること
    fireEvent.click(screen.getByTestId('step5-reply-written'));
    const replyBanner = screen.getByTestId('step5-active-reply-banner');
    expect(replyBanner.textContent).toContain('筆談または画面の文字で案内をお願いします');
    expect(replyBanner.textContent).toContain('필담이나 번역 화면으로');

    // 3. 持ち物チェックリストをタップして localStorage に保存されること
    const insuranceCheck = screen.getByTestId('step5-check-insurance');
    expect(insuranceCheck.getAttribute('aria-checked')).toBe('false');
    fireEvent.click(insuranceCheck);
    expect(insuranceCheck.getAttribute('aria-checked')).toBe('true');
    expect(window.localStorage.getItem(CHECKLIST_STORAGE_KEY)).toContain('insurance');

    // 4. 埋め込みミニマップ（iframe）が APIキー未設定時でも output=embed フォールバックURLで描画されていること
    const mapIframe = screen.getByTestId('step5-embedded-map') as HTMLIFrameElement;
    expect(mapIframe.src).toContain('https://maps.google.com/maps?');
    expect(mapIframe.src).toContain('output=embed');

    // 5. 診察室へ入ったらこちら（/consult）ボタンが機能すること
    const consultLink = screen.getByTestId('step5-open-consult-link') as HTMLAnchorElement;
    expect(consultLink.getAttribute('href')).toBe('/consult');
  });
});

// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import EchoBridgeCareHomePage from '@/app/page';
import { CHECKLIST_STORAGE_KEY, SameDayVisitPanel } from '@/components/SameDayVisitPanel';
import { resetCareSpeechCache } from '@/lib/careSpeech';
import { clearSavedConsultations, clearSavedReservations } from '@/lib/careStorage';
import { SANDBOX_CLINIC } from '@/lib/careTypes';
import { clearCustomPhrases } from '@/lib/customPhrases';
import { resetHomeHubStoreForTests } from '@/lib/homeReset';
import {
  FDMA_GUIDE_PDF_HREF,
  FDMA_OFFICIAL_PAGE_URL,
  FDMA_PHONE_PDF_HREF,
  FDMA_PROTOCOL_OFFICIAL_SOURCE_JA,
} from '@/lib/triage/types';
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

    // Step 0 へ進むと上部ヘッダーのコンパクト言語ドロップダウン（🌐）が表示され、その場でも即座に言語切替できる
    fireEvent.click(screen.getByTestId('hub-card-triage'));
    expect(screen.getByTestId('header-locale-switcher')).toBeTruthy();
    fireEvent.click(screen.getByTestId('header-locale-dropdown-trigger'));
    expect(screen.getByTestId('header-locale-dropdown-menu')).toBeTruthy();

    fireEvent.click(screen.getByTestId('header-locale-ja-JP'));
    expect(screen.queryByTestId('header-locale-dropdown-menu')).toBeNull();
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
                protocol_source: FDMA_PROTOCOL_OFFICIAL_SOURCE_JA,
                guide_symptom_ref: '症候8「胸が痛い（成人）」',
                phone_symptom_ref: '症候8「胸が痛い（成人）」',
                phone_category: 'A',
                symptom_classification_ja: '症候8「胸が痛い（成人）」（Aカテゴリ）',
                symptom_classification_user: '症候8「心口痛（成人）」（電話諮詢 A類）',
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
              symptomClassifications: ['症候8「心口痛（成人）」（電話諮詢 A類）'],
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

    // 公式出典カードに実在症候分類とPDF・消防庁公式ページリンクが表示され、架空コードや厚生労働省誤記が無いこと
    const emSourceCard = screen.getByTestId('triage-emergency-source-card');
    expect(emSourceCard.textContent).toContain('症候8');
    expect(emSourceCard.textContent).toContain('總務省消防廳');
    expect(emSourceCard.textContent).not.toMatch(/FDMA-|MHLW-|厚生労働省/);
    expect(
      (screen.getByTestId('triage-source-pdf-guide') as HTMLAnchorElement).getAttribute('href'),
    ).toBe(FDMA_GUIDE_PDF_HREF);
    expect(
      (screen.getByTestId('triage-source-pdf-phone') as HTMLAnchorElement).getAttribute('href'),
    ).toBe(FDMA_PHONE_PDF_HREF);
    expect(
      (screen.getByTestId('triage-source-official-page') as HTMLAnchorElement).getAttribute('href'),
    ).toBe(FDMA_OFFICIAL_PAGE_URL);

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
                protocol_source: FDMA_PROTOCOL_OFFICIAL_SOURCE_JA,
                guide_symptom_ref: '症候14「発疹（成人）」',
                phone_symptom_ref: '症候15「発疹（成人）」・症候36「かゆみ（成人・小児）」',
                phone_category: 'non-A',
                symptom_classification_ja:
                  '受診ガイド 症候14 / 電話相談 症候15「発疹（成人）」・症候36「かゆみ」',
                symptom_classification_user:
                  '就诊指南 症候14 / 电话咨询 症候15“皮疹”・症候36“瘙痒”',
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

    // 中国語ローカライズされた公式トリアージバッジ・出典PDFリンク・推奨診療科が表示されること
    await waitFor(() => {
      const badgeText = screen.getByTestId('triage-grounding-badge').textContent ?? '';
      expect(badgeText).toContain('依据日本官方紧急度分诊指南');
      expect(badgeText).not.toContain('Grounded in Official');
      expect(badgeText).toContain('总务省消防厅');
      expect(badgeText).toContain('症候14');
      expect(badgeText).not.toMatch(/MHLW-|FDMA-|厚生労働省/);
      expect(
        (screen.getByTestId('triage-source-pdf-guide') as HTMLAnchorElement).getAttribute('href'),
      ).toBe(FDMA_GUIDE_PDF_HREF);
      expect(
        (screen.getByTestId('triage-source-pdf-phone') as HTMLAnchorElement).getAttribute('href'),
      ).toBe(FDMA_PHONE_PDF_HREF);
      expect(
        (screen.getByTestId('triage-source-official-page') as HTMLAnchorElement).getAttribute(
          'href',
        ),
      ).toBe(FDMA_OFFICIAL_PAGE_URL);
      expect(screen.getByTestId('triage-recommended-department').textContent).toContain('皮肤科');
    });

    // Step 0 から独立した Step 1（現在地GPS・希望エリア・希望日時画面）へ進むこと
    fireEvent.click(screen.getByTestId('triage-proceed-step1-button'));

    await waitFor(() => {
      expect(screen.getByTestId('wizard-step-1')).toBeTruthy();
      expect(screen.getByTestId('step1-grounding-badge').textContent).toContain('症候14');
      expect(screen.getByTestId('use-gps-button')).toBeTruthy();
      expect(screen.getByTestId('unified-preferred-timing-section')).toBeTruthy();
    });

    // 駅名プリセットチップと希望タイミングを選択してスマート病院検索を実行
    fireEvent.click(screen.getByTestId('area-preset-chip-0'));
    fireEvent.click(screen.getByTestId('time-filter-earliest'));
    fireEvent.click(screen.getByTestId('wizard-step1-next'));

    await waitFor(() => {
      expect(screen.getByTestId('wizard-step-2')).toBeTruthy();
      const step2Badge = screen.getByTestId('step2-grounding-badge').textContent ?? '';
      expect(step2Badge).toContain('总务省消防厅');
      expect(step2Badge).toContain('症候14');
      expect(step2Badge).not.toMatch(/MHLW-|厚生労働省/);
      expect(
        (screen.getByTestId('step2-source-pdf-guide') as HTMLAnchorElement).getAttribute('href'),
      ).toBe(FDMA_GUIDE_PDF_HREF);
      expect(
        (screen.getByTestId('step2-source-pdf-phone') as HTMLAnchorElement).getAttribute('href'),
      ).toBe(FDMA_PHONE_PDF_HREF);
      expect(
        (screen.getByTestId('step2-source-official-page') as HTMLAnchorElement).getAttribute(
          'href',
        ),
      ).toBe(FDMA_OFFICIAL_PAGE_URL);
      expect(screen.getByTestId('step2-inherited-timing-badge')).toBeTruthy();
    });

    // Step 2 の重複フィルタは排除され、電話番号・住所・診察時間が明示表示されていること
    expect(screen.queryByTestId('smart-places-time-filter')).toBeNull();
    expect(screen.getByTestId('clinic-phone-smart-derm-1').textContent).toContain(
      '03-5555-0199',
    );
    // 実在クリニックカードのボタンが視認性の高い2段構成（メイン＋Step 3へ進む・実際の電話発信なし）になっていること（6言語連動）
    expect(screen.getByTestId('select-clinic-smart-derm-1').textContent).toContain(
      '用此诊所测试模拟预约通话',
    );
    expect(screen.getByTestId('select-clinic-smart-derm-1').textContent).toContain(
      '前往 Step 3 · 无真实电话拨号',
    );
    fireEvent.click(screen.getByTestId('header-locale-dropdown-trigger'));
    fireEvent.click(screen.getByTestId('header-locale-ja-JP'));
    expect(screen.getByTestId('select-clinic-smart-derm-1').textContent).toContain(
      'このクリニックで模擬予約を試す',
    );
    expect(screen.getByTestId('select-clinic-smart-derm-1').textContent).toContain(
      'Step 3 へ進む · 実際の電話発信なし',
    );
    fireEvent.click(screen.getByTestId('header-locale-dropdown-trigger'));
    fireEvent.click(screen.getByTestId('header-locale-en-US'));
    expect(screen.getByTestId('select-clinic-smart-derm-1').textContent).toContain(
      'Test Simulated Call for This Clinic',
    );
    expect(screen.getByTestId('select-clinic-smart-derm-1').textContent).toContain(
      'Proceed to Step 3 · No real phone call',
    );
    fireEvent.click(screen.getByTestId('header-locale-dropdown-trigger'));
    fireEvent.click(screen.getByTestId('header-locale-cmn-Hans-CN'));
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/places',
      expect.objectContaining({ method: 'POST' }),
    );

    // 模擬クリニックを選択して既存の Step 3 予約確認へシームレスに遷移すること
    fireEvent.click(screen.getByTestId('select-sandbox-clinic-button'));
    expect(screen.getByTestId('wizard-step-3')).toBeTruthy();
  });

  it('Step 1 統合日時セクション＆必須バリデーション：最短・今日中・曜日指定（月〜日）と必須エラー表示・即時解除が動作し、Step 2・Step 3 へ自動引き継がれる', async () => {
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
    fireEvent.click(screen.getByTestId('hub-card-triage'));
    fireEvent.click(screen.getByTestId('step0-fill-standard-button'));
    fireEvent.click(screen.getByTestId('step0-run-triage-button'));
    await waitFor(() => {
      expect(screen.getByTestId('triage-proceed-step1-button')).toBeTruthy();
    });
    fireEvent.click(screen.getByTestId('triage-proceed-step1-button'));

    expect(screen.getByTestId('unified-preferred-timing-section')).toBeTruthy();
    fireEvent.change(document.getElementById('wizard-symptoms') as HTMLTextAreaElement, {
      target: { value: '' },
    });
    fireEvent.click(screen.getByTestId('time-filter-weekday'));
    expect(screen.getByTestId('smart-weekday-chips')).toBeTruthy();

    // 未入力状態で「次へ」を押すと、無言デフォルト補完せず赤枠＋エラーを表示して遷移をブロックすること
    fireEvent.click(screen.getByTestId('wizard-step1-next'));
    expect(screen.getByTestId('step1-symptoms-error')).toBeTruthy();
    expect(screen.getByTestId('step1-area-error')).toBeTruthy();
    expect(screen.getByTestId('step1-weekday-error')).toBeTruthy();
    expect(screen.queryByTestId('wizard-step-2')).toBeNull();

    // 曜日・エリア・症状を入力した瞬間にエラーが消えること
    fireEvent.click(screen.getByTestId('weekday-chip-sun'));
    expect(screen.queryByTestId('step1-weekday-error')).toBeNull();

    fireEvent.click(screen.getByTestId('area-preset-chip-0'));
    expect(screen.queryByTestId('step1-area-error')).toBeNull();

    fireEvent.change(document.getElementById('wizard-symptoms') as HTMLTextAreaElement, {
      target: { value: 'Fièvre de 38°C et mal de gorge depuis hier soir' },
    });
    expect(screen.queryByTestId('step1-symptoms-error')).toBeNull();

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

  it('Step 5 当日受診モード（予約完了後に表示）：2言語受付提示カード（ja-JP + 選択言語）・持ち物チェック・筆談即答・埋め込みマップ・/consult導線が動作する', () => {
    render(
      <>
        <EchoBridgeCareHomePage />
        <SameDayVisitPanel defaultExpanded={false} />
      </>,
    );

    // トップ画面には当日受診ドックが無く、クリーンな1画面構成であること
    expect(screen.queryByTestId('hub-step5-dock')).toBeNull();

    // 韓国語（ko-KR）を選択し、予約完了後の当日受診カードを展開
    fireEvent.click(screen.getByTestId('lang-option-ko-KR'));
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

  it('Step 0「追加確認（最大2問）」で全6言語のクイック選択ボタン（はい/いいえ/わからない）＋自由入力のハイブリッド回答を送信できる', async () => {
    const capturedBodies: Array<{ qaHistory?: Array<{ question: string; answer: string }> }> = [];
    const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
      if (url.includes('/api/triage')) {
        const reqBody = JSON.parse(String(init?.body ?? '{}')) as {
          qaHistory?: Array<{ question: string; answer: string }>;
        };
        capturedBodies.push(reqBody);
        const hasQa = (reqBody.qaHistory?.length ?? 0) > 0;
        return new Response(
          JSON.stringify({
            urgency_level: 'STANDARD',
            is_red_flag: false,
            symptom_codes: ['sore_throat'],
            recommended_department_ja: '耳鼻咽喉科',
            recommended_department_user: '耳鼻咽喉科',
            department_choice: 'ent',
            visual_observations: [],
            visual_observations_ja: [],
            follow_up_questions: hasQa
              ? []
              : [
                  '症状はいつ頃から始まり、現在悪化していますか？',
                  '息苦しさや水分が摂れない状態はありませんか？',
                ],
            objective_symptom_memo_ja: hasQa
              ? '咽頭痛・微熱あり（呼吸苦なし、水分摂取可）'
              : '昨日からの咽頭痛・微熱',
            objective_symptom_memo_user: hasQa
              ? '喉の痛み・微熱あり（確認済み）'
              : '昨日から喉が痛い',
            grounded_protocols: [
              {
                symptom_code: 'sore_throat',
                protocol_source: FDMA_PROTOCOL_OFFICIAL_SOURCE_JA,
                guide_symptom_ref: '症候5「のどが痛い」',
                phone_symptom_ref: '症候11「のどの痛み」',
                phone_category: 'non-A',
                symptom_classification_ja: '症候5「のどが痛い」',
                symptom_classification_user: '症候5「のどが痛い」',
                urgency_level: 'STANDARD',
                is_red_flag: false,
                label_ja: 'のどの痛み',
                label_user: 'のどの痛み',
                recommended_department_ja: '耳鼻咽喉科',
                recommended_department_user: '耳鼻咽喉科',
                action_guide_ja: '耳鼻咽喉科をご受診ください。',
                action_guide_user: '耳鼻咽喉科をご受診ください。',
              },
            ],
            protocol_data_source: 'local_master',
            emergency_card: null,
            disclaimer_ja:
              '本機能は医療診断・病名の特定を行うものではなく、公的緊急度判定基準に基づく受診目安の案内です。',
            disclaimer_user:
              '本機能は医療診断・病名の特定を行うものではなく、公的緊急度判定基準に基づく受診目安の案内です。',
            ai: { source: 'fallback', reason: 'not_configured' },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }
      return new Response('{}', { status: 200 });
    });
    vi.stubGlobal('fetch', fetchMock);

    render(<EchoBridgeCareHomePage />);
    fireEvent.click(screen.getByTestId('hub-card-triage'));
    fireEvent.click(screen.getByTestId('step0-fill-standard-button'));
    fireEvent.click(screen.getByTestId('step0-run-triage-button'));

    await waitFor(() => {
      expect(screen.getByTestId('triage-followup-card')).toBeTruthy();
    });

    // Q1・Q2 の各入力欄の上にクイック選択ボタン（はい・いいえ・わからない）が表示され、未回答時は送信無効
    const submitBtn = screen.getByTestId('triage-followup-submit-button') as HTMLButtonElement;
    expect(submitBtn.disabled).toBe(true);
    expect(screen.getByTestId('triage-followup-choice-0-yes').textContent).toBe('はい');
    expect(screen.getByTestId('triage-followup-choice-0-no').textContent).toBe('いいえ');
    expect(screen.getByTestId('triage-followup-choice-0-unsure').textContent).toBe('わからない');
    expect(screen.getByTestId('triage-followup-choice-1-unsure').textContent).toBe('わからない');

    // 全6言語切替に応じてクイック選択ボタン文言も即時切り替わること
    const expectedByLocale: Array<[string, [string, string, string]]> = [
      ['en-US', ['Yes', 'No', 'Not sure']],
      ['cmn-Hans-CN', ['是', '没有', '不确定']],
      ['yue-Hant-HK', ['係', '唔係', '唔肯定']],
      ['ko-KR', ['예', '아니요', '잘 모르겠음']],
      ['fr-FR', ['Oui', 'Non', 'Je ne sais pas']],
      ['ja-JP', ['はい', 'いいえ', 'わからない']],
    ];
    for (const [locale, labels] of expectedByLocale) {
      fireEvent.click(screen.getByTestId('header-locale-dropdown-trigger'));
      fireEvent.click(screen.getByTestId(`header-locale-${locale}`));
      expect(screen.getByTestId('triage-followup-choice-0-yes').textContent).toBe(labels[0]);
      expect(screen.getByTestId('triage-followup-choice-0-no').textContent).toBe(labels[1]);
      expect(screen.getByTestId('triage-followup-choice-0-unsure').textContent).toBe(labels[2]);
    }

    // Q1 で「いいえ」ボタンを選択すると aria-pressed="true" かつ自由記述なしでも送信ボタンが有効化されること
    const q1NoBtn = screen.getByTestId('triage-followup-choice-0-no');
    const q2UnsureBtn = screen.getByTestId('triage-followup-choice-1-unsure');
    fireEvent.click(q1NoBtn);
    expect(q1NoBtn.getAttribute('aria-pressed')).toBe('true');
    expect(submitBtn.disabled).toBe(false);

    // ハイブリッドUI：さらに自由入力欄へ補足テキストを追記し、Q2 では「わからない」を選択して送信
    fireEvent.change(screen.getByTestId('triage-followup-input-0'), {
      target: { value: '昨日から横ばいです' },
    });
    fireEvent.click(q2UnsureBtn);
    expect(q2UnsureBtn.getAttribute('aria-pressed')).toBe('true');

    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(capturedBodies.length).toBe(2);
      expect(screen.queryByTestId('triage-followup-card')).toBeNull();
    });

    expect(capturedBodies[1]?.qaHistory).toEqual([
      {
        question: '症状はいつ頃から始まり、現在悪化していますか？',
        answer: 'いいえ、昨日から横ばいです',
      },
      {
        question: '息苦しさや水分が摂れない状態はありませんか？',
        answer: 'わからない',
      },
    ]);
    expect(screen.getByTestId('triage-proceed-step1-button')).toBeTruthy();
  });
});

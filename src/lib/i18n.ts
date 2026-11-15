import type { SpeechVoice } from './callProtocol';
import { MAX_PATIENT_TEXT_LENGTH } from './callProtocol';
import type { ConsultLanguagePair, DepartmentChoice } from './careTypes';
import { MAX_CUSTOM_PHRASES } from './customPhrases';
import type { SupportedLocale, UserLanguage } from './userLanguage';

// ============================================================================
// 5言語マルチリンガル基盤（厳密ロケール定義・普通話 / 広東語 分離）
// ============================================================================

export type Localized5Map = Record<SupportedLocale, string>;

export interface LocalePresetMeta {
  code: SupportedLocale;
  /** 国旗・地域絵文字 */
  flag: string;
  /** 言語セレクタに表示するフルラベル（既存テスト互換のため ja-JP='🇯🇵 日本語', en-US='🇺🇸 English'） */
  selectorLabel: string;
  /** 上部ヘッダー用のコンパクト表示ラベル */
  headerShortLabel: string;
  /** 母語表記名 */
  nativeName: string;
  /** 日本語での言語呼称（窓口提示カード見出し等） */
  japaneseName: string;
  /** Web Speech API SpeechRecognition に渡す厳密BCP-47タグ */
  sttBcp47: SupportedLocale;
  /** Web Speech API SpeechSynthesis に渡す厳密BCP-47タグ（普通話 zh-CN と広東語 zh-HK/yue-HK を厳密分離） */
  ttsBcp47: string;
  /** Cloud Text-to-Speech 用の言語コード */
  cloudTtsLanguageCode: string;
  /** 医療語彙・文字体系の説明 */
  medicalNotes: string;
}

export const LOCALE_PRESETS: readonly LocalePresetMeta[] = [
  {
    code: 'ja-JP',
    flag: '🇯🇵',
    selectorLabel: '🇯🇵 日本語',
    headerShortLabel: '🇯🇵 日本語',
    nativeName: '日本語',
    japaneseName: '日本語',
    sttBcp47: 'ja-JP',
    ttsBcp47: 'ja-JP',
    cloudTtsLanguageCode: 'ja-JP',
    medicalNotes: '発話・聴覚障がいや電話への不安がある方へ：医療表現への整形と日本語での3択回答候補・文字起こしを生成します。',
  },
  {
    code: 'en-US',
    flag: '🇺🇸',
    selectorLabel: '🇺🇸 English',
    headerShortLabel: '🇺🇸 EN',
    nativeName: 'English',
    japaneseName: '英語 (English)',
    sttBcp47: 'en-US',
    ttsBcp47: 'en-US',
    cloudTtsLanguageCode: 'en-US',
    medicalNotes:
      'For visitors & English speakers: Generates 3-choice English replies and real-time bidirectional medical translation with Japanese staff/doctors.',
  },
  {
    code: 'cmn-Hans-CN',
    flag: '🇨🇳',
    selectorLabel: '🇨🇳 简体中文・普通话',
    headerShortLabel: '🇨🇳 普通话',
    nativeName: '简体中文（普通话）',
    japaneseName: '中国語・簡体字／普通話',
    sttBcp47: 'cmn-Hans-CN',
    ttsBcp47: 'zh-CN',
    cloudTtsLanguageCode: 'cmn-CN',
    medicalNotes:
      '面向中文（普通话）使用者：采用中国大陆常用医疗表达（如发烧、咽痛、急诊、医保卡），支持普通话语音输入与中日双语就诊卡。',
  },
  {
    code: 'yue-Hant-HK',
    flag: '🇭🇰',
    selectorLabel: '🇭🇰 繁體中文・廣東話',
    headerShortLabel: '🇭🇰 廣東話',
    nativeName: '繁體中文（廣東話）',
    japaneseName: '広東語・繁体字 (廣東話)',
    sttBcp47: 'yue-Hant-HK',
    ttsBcp47: 'zh-HK',
    cloudTtsLanguageCode: 'yue-HK',
    medicalNotes:
      '面向香港／廣東話使用者：嚴格區分廣東話醫療用語（如發燒、喉嚨痛、急症、白車、食緊嘅藥），支援廣東話語音辨識及中日雙語掛號卡。',
  },
  {
    code: 'ko-KR',
    flag: '🇰🇷',
    selectorLabel: '🇰🇷 한국어',
    headerShortLabel: '🇰🇷 한국어',
    nativeName: '한국어',
    japaneseName: '韓国語 (한국어)',
    sttBcp47: 'ko-KR',
    ttsBcp47: 'ko-KR',
    cloudTtsLanguageCode: 'ko-KR',
    medicalNotes:
      '한국어 사용자용: 일본 병원 접수·진료에 맞춘 의료 통역, 음성 인식(ko-KR) 및 한·일 2개국어 접수 제시 카드를 지원합니다.',
  },
] as const;

export const LOCALE_PRESET_MAP: Record<SupportedLocale, LocalePresetMeta> = {
  'ja-JP': LOCALE_PRESETS[0],
  'en-US': LOCALE_PRESETS[1],
  'cmn-Hans-CN': LOCALE_PRESETS[2],
  'yue-Hant-HK': LOCALE_PRESETS[3],
  'ko-KR': LOCALE_PRESETS[4],
};

export function getLocalePreset(locale: SupportedLocale): LocalePresetMeta {
  return LOCALE_PRESET_MAP[locale] ?? LOCALE_PRESET_MAP['ja-JP'];
}

export const DEPARTMENT_LABELS_5: Record<DepartmentChoice, Localized5Map> = {
  internal: {
    'ja-JP': '内科',
    'en-US': 'Internal Medicine',
    'cmn-Hans-CN': '内科',
    'yue-Hant-HK': '內科',
    'ko-KR': '내과',
  },
  ent: {
    'ja-JP': '耳鼻咽喉科',
    'en-US': 'ENT (Otolaryngology)',
    'cmn-Hans-CN': '耳鼻咽喉科',
    'yue-Hant-HK': '耳鼻喉科',
    'ko-KR': '이비인후과',
  },
  dermatology: {
    'ja-JP': '皮膚科',
    'en-US': 'Dermatology',
    'cmn-Hans-CN': '皮肤科',
    'yue-Hant-HK': '皮膚科',
    'ko-KR': '피부과',
  },
  pediatrics: {
    'ja-JP': '小児科',
    'en-US': 'Pediatrics',
    'cmn-Hans-CN': '儿科',
    'yue-Hant-HK': '兒科',
    'ko-KR': '소아과',
  },
  ai_auto: {
    'ja-JP': 'AIにおまかせ',
    'en-US': 'Let AI Decide',
    'cmn-Hans-CN': '由AI推荐科室',
    'yue-Hant-HK': '由AI推薦專科',
    'ko-KR': 'AI 추천 진료과',
  },
};

export function getDepartmentLabelByLocale(
  choice: DepartmentChoice,
  locale: SupportedLocale,
): string {
  return DEPARTMENT_LABELS_5[choice]?.[locale] ?? DEPARTMENT_LABELS_5.internal[locale];
}

/** Step 0〜Step 5 共通の5言語UIテキスト辞書（普通話と広東語の医療・日常表現を厳密分離） */
export interface CarePhase1Copy {
  // Hub & Navigation
  step0CardBadge: string;
  step0CardTitle: string;
  step0CardDesc: string;
  step5DockBadge: string;
  step5DockTitle: string;
  step5DockSubtitle: string;
  step5OpenBtn: string;
  step5CloseBtn: string;

  // Step 0: Multimodal Triage
  step0Heading: string;
  step0Subheading: string;
  step0AreaLabel: string;
  step0AreaPlaceholder: string;
  step0OriginLabel: string;
  step0OriginPlaceholder: string;
  step0SymptomsLabel: string;
  step0SymptomsPlaceholder: string;
  step0QuickTagsLabel: string;
  step0ImageLabel: string;
  step0ImageHint: string;
  step0ImageUploadBtn: string;
  step0ImageRemoveBtn: string;
  step0FillStandardBtn: string;
  step0FillEmergencyBtn: string;
  step0RunTriageBtn: string;
  step0RunningBtn: string;
  step0FollowUpHeading: string;
  step0FollowUpSubmitBtn: string;
  step0Disclaimer: string;

  // Step 0 Branch A: Emergency
  emergencyBannerTitle: string;
  emergencyBannerSubtitle: string;
  emergencyCall119Btn: string;
  emergencyCall7119Btn: string;
  emergencyParamedicCardTitle: string;
  emergencyParamedicCardHint: string;
  emergencyResetBtn: string;

  // Step 0 Branch B: Normal Grounded Result -> Step 1
  groundedBadgeLabel: string;
  recommendedDeptLabel: string;
  visualFindingsLabel: string;
  proceedToSmartPlacesBtn: string;

  // Step 1: Smart Places Search
  smartPlacesHeading: string;
  smartPlacesTimeFilterLabel: string;
  filterEarliest: string;
  filterToday: string;
  filterWeekday: string;
  weekdays: readonly [string, string, string, string, string, string, string];
  phoneLabel: string;
  hoursLabel: string;
  addressLabel: string;

  // Step 5: Same-Day Visit Mode
  receptionCardTitle: string;
  receptionCardSubtitle: string;
  hospitalLangBadge: string;
  patientLangBadge: string;
  checklistTitle: string;
  checklistItems: readonly { id: string; ja: string; user: string }[];
  quickCounterTitle: string;
  quickReplyYes: { btn: string; ja: string; user: string };
  quickReplyNo: { btn: string; ja: string; user: string };
  quickReplyWritten: { btn: string; ja: string; user: string };
  embeddedMapTitle: string;
  enterExamRoomBtn: string;
}

export const PHASE1_COPY: Record<SupportedLocale, CarePhase1Copy> = {
  'ja-JP': {
    step0CardBadge: 'Step 0〜1：公的プロトコル準拠トリアージ',
    step0CardTitle: '🧭 AIマルチモーダル症状トリアージ＆スマート病院検索',
    step0CardDesc:
      '症状テキストや患部・お薬手帳の写真から、消防庁・#7119基準の緊急度判定と推奨診療科を確認し、周辺クリニックを検索します。',
    step5DockBadge: 'Step 5：当日受診モード（常駐）',
    step5DockTitle: '🏥 窓口提示カード・持ち物チェック・ミニ地図',
    step5DockSubtitle: '病院の受付窓口で見せる2言語カード・筆談ボタン・周辺ミニ地図をすぐ開けます',
    step5OpenBtn: '当日受診カードを開く',
    step5CloseBtn: '閉じる',

    step0Heading: 'Step 0：初期設定 ＆ AIマルチモーダル症状トリアージ',
    step0Subheading:
      '病名の診断は行わず、公的緊急度判定プロトコル（消防庁・#7119）に基づき受診の緊急度と推奨診療科を案内します。',
    step0AreaLabel: '希望エリア（駅名・地域名）',
    step0AreaPlaceholder: '例：新宿駅周辺、東京駅、渋谷区',
    step0OriginLabel: '出発地（経路案内用・任意）',
    step0OriginPlaceholder: '例：新宿駅（空欄時は現在地）',
    step0SymptomsLabel: '気になる症状・経過',
    step0SymptomsPlaceholder: '例：昨夜から38度の熱と喉の痛みがあります。市販の解熱剤を飲みました。',
    step0QuickTagsLabel: 'クイック症状タグ（タップで追加）：',
    step0ImageLabel: '画像1枚アップロード（任意：発疹・患部・お薬手帳・市販薬箱）',
    step0ImageHint: 'AIは病名を特定せず、客観的な見た目や薬品名メモのみを抽出します（端末メモリ処理・DB非保存）。',
    step0ImageUploadBtn: '📷 画像を選択',
    step0ImageRemoveBtn: '画像を削除',
    step0FillStandardBtn: '通常受診の例を入力',
    step0FillEmergencyBtn: '緊急判定の例を試す',
    step0RunTriageBtn: '公的プロトコルで受診目安を確認する',
    step0RunningBtn: '公的プロトコル照合中...',
    step0FollowUpHeading: 'より正確な受診案内のための追加確認（最大2問）',
    step0FollowUpSubmitBtn: '回答を反映して再判定する',
    step0Disclaimer:
      '※免責注記：本機能は医療診断・病名の特定を行うものではなく、公的緊急度判定基準に基づく受診目安の案内です。判断に迷う場合は #7119 または医療機関へご相談ください。',

    emergencyBannerTitle: '🚨 緊急受診・救急要請の目安に該当します（予約画面へは進めません）',
    emergencyBannerSubtitle:
      '直ちに 119番（救急車）または #7119（救急安心センター）へ連絡し、近くの人に助けを求めてください。',
    emergencyCall119Btn: '📞 119番（救急車）に発信',
    emergencyCall7119Btn: '☎️ #7119（救急相談）に発信',
    emergencyParamedicCardTitle: '🚑 救急隊員・周囲の方への提示カード（2言語併記）',
    emergencyParamedicCardHint: '声が出せない場合は、この画面をそのまま救急隊員や近くの人に見せてください。',
    emergencyResetBtn: '入力画面に戻って修正する',

    groundedBadgeLabel: 'Grounded in Official Triage Guidelines',
    recommendedDeptLabel: '確定した推奨診療科',
    visualFindingsLabel: '画像からの客観的所見メモ（非診断）',
    proceedToSmartPlacesBtn: 'Step 1：推奨診療科でスマート病院検索へ進む →',

    smartPlacesHeading: 'Step 1：スマート病院検索・受診枠クイック選定',
    smartPlacesTimeFilterLabel: '受診希望タイミング（ワンタップ絞り込み）：',
    filterEarliest: '⚡ 最短（今から一番早い時間）',
    filterToday: '📅 今日中',
    filterWeekday: '🗓️ 曜日指定',
    weekdays: ['月', '火', '水', '木', '金', '土', '日'],
    phoneLabel: '電話番号',
    hoursLabel: '診察時間',
    addressLabel: '住所',

    receptionCardTitle: '🪪 窓口提示用 受付カード（大文字・高コントラスト）',
    receptionCardSubtitle: '病院の受付スタッフにこの画面をご提示ください（病院言語 ja-JP ＋ 選択言語の2段併記）',
    hospitalLangBadge: '🏥 病院窓口側（日本語 / ja-JP）',
    patientLangBadge: '👤 患者確認用',
    checklistTitle: '✅ 受診前の持ち物チェックリスト（タップで確認）',
    checklistItems: [
      { id: 'insurance', ja: 'マイナ保険証 または 健康保険資格確認書', user: 'マイナ保険証 または 健康保険資格確認書' },
      { id: 'id_card', ja: '本人確認書類（在留カード・パスポート等）', user: '本人確認書類（在留カード・パスポート等）' },
      { id: 'med_book', ja: 'お薬手帳 または 現在服用中の薬・市販薬パッケージ', user: 'お薬手帳 または 現在服用中の薬・市販薬パッケージ' },
      { id: 'payment', ja: '現金（初診費用の目安）・クレジットカード', user: '現金（初診費用の目安）・クレジットカード' },
      { id: 'referral', ja: '診察券・紹介状・医療証（お持ちの方のみ）', user: '診察券・紹介状・医療証（お持ちの方のみ）' },
    ],
    quickCounterTitle: '💬 窓口質問へのワンタップ返答（タップで拡大提示＋読み上げ）',
    quickReplyYes: {
      btn: '⭕ はい',
      ja: 'はい、そうです。',
      user: 'はい、そうです。',
    },
    quickReplyNo: {
      btn: '❌ いいえ',
      ja: 'いいえ、違います（ありません）。',
      user: 'いいえ、違います（ありません）。',
    },
    quickReplyWritten: {
      btn: '✍️ 筆談希望',
      ja: '耳や発話・言語にサポートが必要なため、筆談または画面の文字で案内をお願いします。',
      user: '筆談または画面表示での案内をお願いします。',
    },
    embeddedMapTitle: '🗺️ 病院周辺のミニ地図（Embedded Map）',
    enterExamRoomBtn: '🩺 診察室へ入ったらこちら（180度反転対面診察 /consult を開く）',
  },

  'en-US': {
    step0CardBadge: 'Step 0–1: Official Protocol Grounded Triage',
    step0CardTitle: '🧭 AI Multimodal Symptom Triage & Smart Clinic Search',
    step0CardDesc:
      'Check urgency & recommended department based on official FDMA / #7119 guidelines (supports symptom & medication photos), then find nearby clinics.',
    step5DockBadge: 'Step 5: Same-Day Visit Mode (Always Ready)',
    step5DockTitle: '🏥 Reception Card, Checklist & Embedded Map',
    step5DockSubtitle: 'Bilingual Japanese + English reception card, 1-tap counter replies & mini map',
    step5OpenBtn: 'Open Visit Card',
    step5CloseBtn: 'Collapse',

    step0Heading: 'Step 0: Initial Setup & AI Multimodal Symptom Triage',
    step0Subheading:
      'Does not diagnose diseases. Evaluates urgency and recommended clinical department strictly grounded in official FDMA / #7119 triage protocols.',
    step0AreaLabel: 'Preferred Area (Station / Ward)',
    step0AreaPlaceholder: 'e.g., Around Shinjuku Station, Tokyo Station, Shibuya',
    step0OriginLabel: 'Starting Point for Directions (Optional)',
    step0OriginPlaceholder: 'e.g., Shinjuku Station (blank = Current Location)',
    step0SymptomsLabel: 'Symptoms & Timeline',
    step0SymptomsPlaceholder:
      'e.g., 38°C fever and sore throat since last night. Took over-the-counter pain reliever.',
    step0QuickTagsLabel: 'Quick Symptom Tags (Tap to add):',
    step0ImageLabel: 'Upload 1 Photo (Optional: Rash, Affected Area, Medication Notebook / OTC Box)',
    step0ImageHint: 'AI extracts only objective visual facts or medication names — never diagnoses diseases.',
    step0ImageUploadBtn: '📷 Choose Photo',
    step0ImageRemoveBtn: 'Remove Photo',
    step0FillStandardBtn: 'Fill Standard Example',
    step0FillEmergencyBtn: 'Try Red-Flag Emergency Demo',
    step0RunTriageBtn: 'Check Urgency & Department with Official Protocol',
    step0RunningBtn: 'Checking Official Triage Protocols...',
    step0FollowUpHeading: 'Follow-Up Clarifying Questions (Max 2)',
    step0FollowUpSubmitBtn: 'Update Triage with Answers',
    step0Disclaimer:
      'Disclaimer: This feature does not provide medical diagnosis or identify diseases. It offers visit guidance grounded in official Japanese triage guidelines (本機能は医療診断・病名の特定を行うものではなく、公的緊急度判定基準に基づく受診目安の案内です).',

    emergencyBannerTitle: '🚨 Emergency Red-Flag Detected — Do Not Wait for Clinic Booking',
    emergencyBannerSubtitle:
      'Call 119 (Ambulance in Japan) or #7119 (Emergency Triage Nurse Line) immediately and ask nearby people for assistance.',
    emergencyCall119Btn: '📞 Call 119 (Ambulance)',
    emergencyCall7119Btn: '☎️ Call #7119 (Nurse Triage)',
    emergencyParamedicCardTitle: '🚑 Bilingual Paramedic & Bystander Card (Japanese + English)',
    emergencyParamedicCardHint: 'Show this screen directly to paramedics or staff nearby.',
    emergencyResetBtn: 'Go Back & Edit Symptoms',

    groundedBadgeLabel: 'Grounded in Official Triage Guidelines',
    recommendedDeptLabel: 'Confirmed Recommended Department',
    visualFindingsLabel: 'Objective Visual Notes (Non-Diagnostic)',
    proceedToSmartPlacesBtn: 'Step 1: Search Smart Clinics for This Department →',

    smartPlacesHeading: 'Step 1: Smart Clinic Search & Quick Slot Filter',
    smartPlacesTimeFilterLabel: 'Preferred Visit Timing (1-Tap Filter):',
    filterEarliest: '⚡ Earliest Available Now',
    filterToday: '📅 Today',
    filterWeekday: '🗓️ By Weekday',
    weekdays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
    phoneLabel: 'Phone',
    hoursLabel: 'Hours',
    addressLabel: 'Address',

    receptionCardTitle: '🪪 High-Contrast Reception Presentation Card',
    receptionCardSubtitle: 'Show this card at the clinic front desk (Hospital Japanese ja-JP + Your Language)',
    hospitalLangBadge: '🏥 For Clinic Reception (Japanese / ja-JP)',
    patientLangBadge: '👤 Your Language (English / en-US)',
    checklistTitle: '✅ Pre-Visit Items Checklist (Tap to check)',
    checklistItems: [
      { id: 'insurance', ja: 'マイナ保険証 または 健康保険資格確認書', user: 'Japanese Health Insurance Card / MyNumber Card (or Travel Insurance)' },
      { id: 'id_card', ja: '本人確認書類（在留カード・パスポート）', user: 'Residence Card or Passport (Photo ID)' },
      { id: 'med_book', ja: 'お薬手帳・現在服用中の薬', user: 'Medication Notebook or Current Medications / OTC Packages' },
      { id: 'payment', ja: '現金・クレジットカード', user: 'Cash (JPY — some clinics are cash-only) & Credit Card' },
      { id: 'referral', ja: '診察券・紹介状（お持ちの方）', user: 'Clinic Registration Card / Referral Letter (if any)' },
    ],
    quickCounterTitle: '💬 1-Tap Counter Replies (Displays Japanese + Speaks Audio)',
    quickReplyYes: {
      btn: '⭕ Yes',
      ja: 'はい、そうです。',
      user: 'Yes, that is correct.',
    },
    quickReplyNo: {
      btn: '❌ No',
      ja: 'いいえ、違います（ありません）。',
      user: 'No, I do not / That is not applicable.',
    },
    quickReplyWritten: {
      btn: '✍️ Written Note Please',
      ja: '日本語の聞き取り・発話が難しいため、筆談または画面表示で案内をお願いします。',
      user: 'Please communicate with me via written text or translation screen.',
    },
    embeddedMapTitle: '🗺️ Clinic Area Embedded Map',
    enterExamRoomBtn: '🩺 Entering Exam Room: Open 180° Face-to-Face Consult (/consult)',
  },

  'cmn-Hans-CN': {
    step0CardBadge: 'Step 0–1：日本官方分诊指南核验',
    step0CardTitle: '🧭 AI多模态症状分诊 ＆ 智能医院检索（普通话）',
    step0CardDesc:
      '支持输入中文症状或上传皮疹／药盒照片，依据日本总务省消防厅及#7119官方标准判定紧急度与推荐科室，并检索附近诊所。',
    step5DockBadge: 'Step 5：当日就诊模式（常驻）',
    step5DockTitle: '🏥 前台双语挂号出示卡・物品清单・迷你地图',
    step5DockSubtitle: '一键展示中日双语（日语 ja-JP ＋ 简体中文）前台出示卡、笔谈按钮与路线地图',
    step5OpenBtn: '打开当日就诊卡',
    step5CloseBtn: '收起',

    step0Heading: 'Step 0：语言设置 ＆ AI多模态症状分诊（普通话）',
    step0Subheading:
      '本功能不进行疾病诊断，严格依据日本官方分诊标准（消防厅・#7119）评估就诊紧急度与推荐科室。',
    step0AreaLabel: '希望就诊区域（车站／地区）',
    step0AreaPlaceholder: '例如：新宿站周边、东京站、涩谷',
    step0OriginLabel: '出发地点（用于路线导航・选填）',
    step0OriginPlaceholder: '例如：新宿站（留空则使用当前位置）',
    step0SymptomsLabel: '具体症状与经过',
    step0SymptomsPlaceholder: '例如：昨晚开始发烧38度、嗓子疼，吃过市售退烧药。',
    step0QuickTagsLabel: '快捷症状标签（点击添加）：',
    step0ImageLabel: '上传1张图片（选填：皮疹／患处／用药手册／市售药盒）',
    step0ImageHint: 'AI仅提取客观外观记录与药品成分名称，绝不擅自判断病名。',
    step0ImageUploadBtn: '📷 选择照片',
    step0ImageRemoveBtn: '删除照片',
    step0FillStandardBtn: '填入普通门诊示例',
    step0FillEmergencyBtn: '测试紧急红旗警报示例',
    step0RunTriageBtn: '按官方分诊标准确认就诊科室',
    step0RunningBtn: '正在核对官方分诊协议...',
    step0FollowUpHeading: '补充确认问题（最多2题）',
    step0FollowUpSubmitBtn: '提交补充回答并重新核验',
    step0Disclaimer:
      '免责声明：本功能不进行医疗诊断或确定病名，仅依据官方紧急度判定基准提供就诊参考（本機能は医療診断・病名の特定を行うものではなく、公的緊急度判定基準に基づく受診目安の案内です）。',

    emergencyBannerTitle: '🚨 检测到危急症状（已拦截普通预约，请立即呼叫急救）',
    emergencyBannerSubtitle:
      '请立即拨打日本急救电话 119（救护车）或 #7119（急救咨询中心），并向周围人员出示下方双语急救卡。',
    emergencyCall119Btn: '📞 拨打 119（呼叫救护车）',
    emergencyCall7119Btn: '☎️ 拨打 #7119（急救医疗咨询）',
    emergencyParamedicCardTitle: '🚑 出示给急救队员的双语卡片（日语 ＋ 简体中文）',
    emergencyParamedicCardHint: '请直接将此屏幕展示给急救人员或身边的工作人员。',
    emergencyResetBtn: '返回修改输入内容',

    groundedBadgeLabel: 'Grounded in Official Triage Guidelines',
    recommendedDeptLabel: '已确认推荐就诊科室',
    visualFindingsLabel: '图片客观观察记录（非诊断）',
    proceedToSmartPlacesBtn: 'Step 1：按推荐科室搜索附近医院 →',

    smartPlacesHeading: 'Step 1：智能医院搜索 ＆ 就诊时间快捷筛选',
    smartPlacesTimeFilterLabel: '希望就诊时间（一键筛选）：',
    filterEarliest: '⚡ 最快（现在起最早可约时间）',
    filterToday: '📅 今天之内',
    filterWeekday: '🗓️ 指定星期',
    weekdays: ['周一', '周二', '周三', '周四', '周五', '周六', '周日'],
    phoneLabel: '电话',
    hoursLabel: '诊疗时间',
    addressLabel: '地址',

    receptionCardTitle: '🪪 医院前台出示卡（大字号・高对比度中日双语）',
    receptionCardSubtitle: '请在诊所前台直接出示此画面（上方为医院日语 ja-JP，下方为简体中文）',
    hospitalLangBadge: '🏥 医院前台用（日本語 / ja-JP）',
    patientLangBadge: '👤 患者核对用（简体中文 / cmn-Hans-CN）',
    checklistTitle: '✅ 就诊前随身物品核对清单（点击勾选）',
    checklistItems: [
      { id: 'insurance', ja: 'マイナ保険証 または 健康保険資格確認書', user: '日本健康保险证／MyNumber卡（或旅游医疗保险单）' },
      { id: 'id_card', ja: '本人確認書類（在留カード・パスポート）', user: '在留卡 或 护照原件' },
      { id: 'med_book', ja: 'お薬手帳・現在服用中の薬', user: '用药记录手册（お薬手帳）或正在服用的药盒' },
      { id: 'payment', ja: '現金・クレジットカード', user: '日元现金（部分诊所仅收现金）及信用卡' },
      { id: 'referral', ja: '診察券・紹介状（お持ちの方）', user: '诊疗卡・转诊介绍信（如有）' },
    ],
    quickCounterTitle: '💬 前台常见问题一键回复（大字展示＋日语朗读）',
    quickReplyYes: {
      btn: '⭕ 是的',
      ja: 'はい、そうです。',
      user: '是的，没错。',
    },
    quickReplyNo: {
      btn: '❌ 不是／没有',
      ja: 'いいえ、違います（ありません）。',
      user: '不是／没有。',
    },
    quickReplyWritten: {
      btn: '✍️ 希望笔谈',
      ja: '日本語での会話が難しいため、筆談または画面の文字で案内をお願いします。',
      user: '我日语沟通不便，请使用文字笔谈或翻译画面与我交流。',
    },
    embeddedMapTitle: '🗺️ 医院周边迷你地图（Embedded Map）',
    enterExamRoomBtn: '🩺 进入诊室后点此（打开180度翻转面对面诊疗 /consult）',
  },

  'yue-Hant-HK': {
    step0CardBadge: 'Step 0–1：日本官方分流指引核對',
    step0CardTitle: '🧭 AI多模態症狀分流 ＆ 智能診所搜尋（廣東話）',
    step0CardDesc:
      '支援廣東話／繁體中文輸入及上傳紅疹或藥盒相片，跟據日本消防廳及#7119官方準則評估緊急程度同推薦專科。',
    step5DockBadge: 'Step 5：即日睇醫生模式（常駐）',
    step5DockTitle: '🏥 登記處雙語出示卡・帶齊物品清單・迷你地圖',
    step5DockSubtitle: '一撳即開日文（ja-JP）＋廣東話雙語登記卡、筆談掣同診所地圖',
    step5OpenBtn: '打開即日應診卡',
    step5CloseBtn: '收埋',

    step0Heading: 'Step 0：語言設定 ＆ AI多模態症狀分流（廣東話）',
    step0Subheading:
      '此功能唔會斷症或估病名，嚴格按照日本官方緊急度判定指引（消防廳・#7119）建議應診緊急度同專科。',
    step0AreaLabel: '想睇醫生嘅地區（車站／地區名）',
    step0AreaPlaceholder: '例如：新宿站附近、東京站、澀谷',
    step0OriginLabel: '出發地點（路線導航用・可選填）',
    step0OriginPlaceholder: '例如：新宿站（留空會用而家位置）',
    step0SymptomsLabel: '唔舒服嘅症狀同幾時開始',
    step0SymptomsPlaceholder: '例如：尋晚開始發燒38度同喉嚨痛，食過成藥退燒藥。',
    step0QuickTagsLabel: '快捷症狀標籤（撳一下加入）：',
    step0ImageLabel: '上傳1張相片（可選填：紅疹／患處／藥袋／成藥盒）',
    step0ImageHint: 'AI只會記錄客觀外觀同藥名成份，絕對唔會胡亂斷症。',
    step0ImageUploadBtn: '📷 揀選相片',
    step0ImageRemoveBtn: '刪除相片',
    step0FillStandardBtn: '填入一般門診例子',
    step0FillEmergencyBtn: '測試緊急召白車例子',
    step0RunTriageBtn: '用官方指引檢查緊急度同專科',
    step0RunningBtn: '緊係核對緊官方分流指引...',
    step0FollowUpHeading: '補充確認問題（最多2題）',
    step0FollowUpSubmitBtn: '提交回答並重新評估',
    step0Disclaimer:
      '免責聲明：本功能並非醫療診斷或斷症工具，只係根據日本官方緊急度判定基準提供求診參考（本機能は医療診断・病名の特定を行うものではなく、公的緊急度判定基準に基づく受診目安の案内です）。',

    emergencyBannerTitle: '🚨 偵測到危急症狀（已暫停一般預約，請即刻叫白車）',
    emergencyBannerSubtitle:
      '請即刻打日本緊急電話 119（叫白車／救護車）或 #7119（緊急醫療諮詢），並向身邊嘅人出示下面張雙語卡。',
    emergencyCall119Btn: '📞 打 119（叫白車／救護車）',
    emergencyCall7119Btn: '☎️ 打 #7119（緊急醫療諮詢）',
    emergencyParamedicCardTitle: '🚑 畀救護員睇嘅雙語急救卡（日文 ＋ 繁體廣東話）',
    emergencyParamedicCardHint: '講唔到嘢或者唔識日文時，請直接將呢個畫面畀救護員或附近職員睇。',
    emergencyResetBtn: '返去修改症狀內容',

    groundedBadgeLabel: 'Grounded in Official Triage Guidelines',
    recommendedDeptLabel: '已確認建議求診專科',
    visualFindingsLabel: '相片客觀觀察紀錄（非診斷）',
    proceedToSmartPlacesBtn: 'Step 1：用建議專科搜尋附近診所 →',

    smartPlacesHeading: 'Step 1：智能診所搜尋 ＆ 應診時間快捷篩選',
    smartPlacesTimeFilterLabel: '想幾時睇醫生（一撳篩選）：',
    filterEarliest: '⚡ 最快（由而家起最早時間）',
    filterToday: '📅 今日之內',
    filterWeekday: '🗓️ 指定星期',
    weekdays: ['星期一', '星期二', '星期三', '星期四', '星期五', '星期六', '星期日'],
    phoneLabel: '電話',
    hoursLabel: '應診時間',
    addressLabel: '地址',

    receptionCardTitle: '🪪 診所登記處出示卡（大字・高對比度日粵雙語）',
    receptionCardSubtitle: '請喺診所登記處直接畀職員睇呢個畫面（上欄係醫院日文 ja-JP，下欄係繁體廣東話）',
    hospitalLangBadge: '🏥 診所職員睇（日本語 / ja-JP）',
    patientLangBadge: '👤 病人核對用（繁體中文・廣東話 / yue-Hant-HK）',
    checklistTitle: '✅ 出門口前帶齊物品清單（撳一下剔選）',
    checklistItems: [
      { id: 'insurance', ja: 'マイナ保険証 または 健康保険資格確認書', user: '日本健康保險證／MyNumber卡（或旅遊醫療保險單）' },
      { id: 'id_card', ja: '本人確認書類（在留カード・パスポート）', user: '在留卡 或 特區護照／護照正本' },
      { id: 'med_book', ja: 'お薬手帳・現在服用中の薬', user: '藥物紀錄冊（お薬手帳）或而家食緊嘅藥／藥盒' },
      { id: 'payment', ja: '現金・クレジットカード', user: '日圓現金（唔少診所只收現金）同信用卡' },
      { id: 'referral', ja: '診察券・紹介状（お持ちの方）', user: '診症卡・轉介信（如有）' },
    ],
    quickCounterTitle: '💬 登記處常見問題一撳回答（大字顯示＋日文發聲）',
    quickReplyYes: {
      btn: '⭕ 係／啱',
      ja: 'はい、そうです。',
      user: '係，無錯。',
    },
    quickReplyNo: {
      btn: '❌ 唔係／無',
      ja: 'いいえ、違います（ありません）。',
      user: '唔係／無呀。',
    },
    quickReplyWritten: {
      btn: '✍️ 想用筆談',
      ja: '日本語での会話が難しいため、筆談または画面の文字で案内をお願いします。',
      user: '唔該，我唔太識講日文，請用文字筆談或者翻譯畫面同我溝通。',
    },
    embeddedMapTitle: '🗺️ 診所附近迷你地圖（Embedded Map）',
    enterExamRoomBtn: '🩺 入咗診症室撳呢度（打開180度反轉面對面診症 /consult）',
  },

  'ko-KR': {
    step0CardBadge: 'Step 0–1: 일본 공식 중증도 분류 가이드라인 기반',
    step0CardTitle: '🧭 AI 멀티모달 증상 트리아지 ＆ 스마트 병원 검색',
    step0CardDesc:
      '한국어 증상 입력 및 발진·약봉투 사진 업로드를 통해 일본 소방청·#7119 기준으로 긴급도와 권장 진료과를 확인하고 주변 병원을 찾습니다.',
    step5DockBadge: 'Step 5: 당일 진료 모드 (상시 내장)',
    step5DockTitle: '🏥 접수 창구 제시 카드 · 준비물 체크 · 미니 지도',
    step5DockSubtitle: '일본어(ja-JP) + 한국어 2개국어 접수 제시 카드, 필담 버튼, 병원 미니 지도',
    step5OpenBtn: '당일 접수 카드 열기',
    step5CloseBtn: '닫기',

    step0Heading: 'Step 0: 초기 설정 ＆ AI 멀티모달 증상 트리아지',
    step0Subheading:
      '질병 진단이나 병명 특정은 하지 않으며, 일본 공식 응급도 판정 프로토콜(소방청·#7119)에 근거해 진료과와 긴급도를 안내합니다.',
    step0AreaLabel: '희망 지역 (역 이름 / 지역명)',
    step0AreaPlaceholder: '예: 신주쿠역 주변, 도쿄역, 시부야',
    step0OriginLabel: '출발지 (길찾기용 · 선택)',
    step0OriginPlaceholder: '예: 신주쿠역 (비워두면 현재 위치 사용)',
    step0SymptomsLabel: '증상 및 경과',
    step0SymptomsPlaceholder: '예: 어젯밤부터 38도 열이 나고 목이 아픕니다. 시판 해열제를 복용했습니다.',
    step0QuickTagsLabel: '빠른 증상 태그 (탭하여 추가):',
    step0ImageLabel: '사진 1장 업로드 (선택: 발진·환부·약수첩·시판약 패키지)',
    step0ImageHint: 'AI는 병명을 단정하지 않고 객관적인 외관 메모와 약품 성분명만 추출합니다.',
    step0ImageUploadBtn: '📷 사진 선택',
    step0ImageRemoveBtn: '사진 삭제',
    step0FillStandardBtn: '일반 외래 예시 입력',
    step0FillEmergencyBtn: '응급 레드플래그 예시 테스트',
    step0RunTriageBtn: '공식 프로토콜로 긴급도·진료과 확인',
    step0RunningBtn: '공식 프로토콜 대조 중...',
    step0FollowUpHeading: '정확한 안내를 위한 추가 확인 질문 (최대 2문항)',
    step0FollowUpSubmitBtn: '답변 반영하여 다시 판정하기',
    step0Disclaimer:
      '면책 고지: 본 기능은 의료 진단이나 병명 특정을 수행하지 않으며, 공적 응급도 판정 기준에 기반한 수진 안내입니다 (本機能は医療診断・病名の特定を行うものではなく、公的緊急度判定基準に基づく受診目安の案内です).',

    emergencyBannerTitle: '🚨 응급 위험 신호 감지 — 일반 예약 대신 즉시 구급 요청하세요',
    emergencyBannerSubtitle:
      '즉시 일본 구급차 119번 또는 응급상담 #7119로 연락하시고, 주변 사람에게 아래 2개국어 카드를 보여주세요.',
    emergencyCall119Btn: '📞 119번 (구급차) 전화 걸기',
    emergencyCall7119Btn: '☎️ #7119 (응급 의료상담) 전화 걸기',
    emergencyParamedicCardTitle: '🚑 구급대원·주변인 제시용 2개국어 카드 (일본어 + 한국어)',
    emergencyParamedicCardHint: '말하기 어려울 때 이 화면을 그대로 구급대원이나 주변 직원에게 보여주세요.',
    emergencyResetBtn: '돌아가서 증상 수정하기',

    groundedBadgeLabel: 'Grounded in Official Triage Guidelines',
    recommendedDeptLabel: '확정된 권장 진료과',
    visualFindingsLabel: '이미지 객관적 소견 메모 (비진단)',
    proceedToSmartPlacesBtn: 'Step 1: 권장 진료과로 스마트 병원 검색 →',

    smartPlacesHeading: 'Step 1: 스마트 병원 검색 ＆ 진료 시간 빠른 선택',
    smartPlacesTimeFilterLabel: '희망 진료 시간대 (원탭 필터):',
    filterEarliest: '⚡ 최단 시간 (지금부터 가장 빠른 시간)',
    filterToday: '📅 오늘 중',
    filterWeekday: '🗓️ 요일 지정',
    weekdays: ['월', '화', '수', '목', '금', '토', '일'],
    phoneLabel: '전화번호',
    hoursLabel: '진료시간',
    addressLabel: '주소',

    receptionCardTitle: '🪪 병원 접수 창구 제시 카드 (큰 글씨 · 고대비 2개국어)',
    receptionCardSubtitle: '접수 창구 직원에게 이 화면을 보여주세요 (상단: 병원 일본어 ja-JP / 하단: 한국어)',
    hospitalLangBadge: '🏥 병원 창구용 (日本語 / ja-JP)',
    patientLangBadge: '👤 환자 확인용 (한국어 / ko-KR)',
    checklistTitle: '✅ 내원 전 준비물 체크리스트 (탭하여 체크)',
    checklistItems: [
      { id: 'insurance', ja: 'マイナ保険証 または 健康保険資格確認書', user: '일본 건강보험증 / 마이나보험증 (또는 여행자보험 증서)' },
      { id: 'id_card', ja: '本人確認書類（在留カード・パスポート）', user: '재류카드 또는 여권 원본 (신분증)' },
      { id: 'med_book', ja: 'お薬手帳・現在服用中の薬', user: '약수첩(お薬手帳) 또는 현재 복용 중인 약·약봉투' },
      { id: 'payment', ja: '現金・クレジットカード', user: '엔화 현금(현금만 받는 의원 대비) 및 신용카드' },
      { id: 'referral', ja: '診察券・紹介状（お持ちの方）', user: '진찰권 · 진료의뢰서 (소지 시)' },
    ],
    quickCounterTitle: '💬 창구 질문 원탭 답변 (확대 표시 + 일본어 음성 재생)',
    quickReplyYes: {
      btn: '⭕ 네, 맞습니다',
      ja: 'はい、そうです。',
      user: '네, 맞습니다.',
    },
    quickReplyNo: {
      btn: '❌ 아니요 / 없습니다',
      ja: 'いいえ、違います（ありません）。',
      user: '아니요, 아닙니다 (없습니다).',
    },
    quickReplyWritten: {
      btn: '✍️ 필담 희망',
      ja: '日本語での会話が難しいため、筆談または画面の文字で案内をお願いします。',
      user: '일본어 회화가 어려우니 필담이나 번역 화면으로 안내해 주세요.',
    },
    embeddedMapTitle: '🗺️ 병원 주변 미니 지도 (Embedded Map)',
    enterExamRoomBtn: '🩺 진료실 입장 시 클릭 (180도 반전 대면 진료 /consult 열기)',
  },
};

export function getPhase1Copy(locale: SupportedLocale): CarePhase1Copy {
  return PHASE1_COPY[locale] ?? PHASE1_COPY['ja-JP'];
}

// ============================================================================
// 既存フロー（Step 1〜4・/consult）完全互換ヘルパー・プリセット
// ============================================================================

export interface CareExampleSet {
  clinicSymptoms: string;
  clinicArea: string;
  clinicOrigin: string;
  preferredSlots: [string, string, string];
  setupOpeningMessage: string;
  consultChiefComplaint: string;
  consultAllergyMemo: string;
  quickPhraseExamples: readonly string[];
}

export const DEPARTMENT_OPTIONS: readonly {
  id: DepartmentChoice;
  labelJa: string;
  labelEn: string;
}[] = [
  { id: 'internal', labelJa: '内科', labelEn: 'Internal Medicine' },
  { id: 'ent', labelJa: '耳鼻咽喉科', labelEn: 'ENT' },
  { id: 'dermatology', labelJa: '皮膚科', labelEn: 'Dermatology' },
  { id: 'pediatrics', labelJa: '小児科', labelEn: 'Pediatrics' },
  { id: 'ai_auto', labelJa: 'AIにおまかせ', labelEn: 'Let AI Decide' },
];

export const PREFERRED_SLOT_PRESETS: Record<UserLanguage, readonly string[]> = {
  ja: [
    '今日の午前（9:30〜12:00）',
    '今日の午後（14:00〜17:00）',
    '明日の午前（10:00〜12:00）',
    '明日の午後（14:00〜17:00）',
    '明後日の午前（10:00〜12:00）',
    '最短で空いている日時',
  ],
  en: [
    'Today AM (9:30–12:00)',
    'Today PM (14:00–17:00)',
    'Tomorrow AM (10:00–12:00)',
    'Tomorrow PM (14:00–17:00)',
    'Day after tomorrow AM',
    'Earliest available slot',
  ],
};

export const CARE_EXAMPLES: Record<UserLanguage, CareExampleSet> = {
  ja: {
    clinicSymptoms: '昨日の夜から38度の熱と喉の痛みがあります。今日受診できる内科を予約したいです。',
    clinicArea: '新宿駅周辺',
    clinicOrigin: '新宿駅',
    preferredSlots: [
      '今日の午後（14:00〜17:00）',
      '明日の午前（10:00〜12:00）',
      '明日の午後（14:00〜17:00）',
    ],
    setupOpeningMessage: '昨日の夜から38度の熱と喉の痛みがあり、本日受診できる内科の初診予約をお願いしたいです。',
    consultChiefComplaint: '昨日の夜から喉の痛みがあり、今朝は38.0度の熱がありました。',
    consultAllergyMemo: '服用中の薬：なし / アレルギー：特になし',
    quickPhraseExamples: [
      '発話に障害があるため、AIの音声でお話ししています。ゆっくりお話しいただけると助かります。',
      '聴覚に障害があるため、画面の文字で確認しています。一文ずつお話しいただけると助かります。',
      '初診のため、持参する持ち物と受付時間をもう一度教えていただけますでしょうか。',
    ],
  },
  en: {
    clinicSymptoms:
      'I have had a 38°C fever and sore throat since last night. I would like to book a first-time internal medicine appointment today.',
    clinicArea: 'Around Shinjuku Station',
    clinicOrigin: 'Shinjuku Station',
    preferredSlots: [
      'Today PM (14:00–17:00)',
      'Tomorrow AM (10:00–12:00)',
      'Tomorrow PM (14:00–17:00)',
    ],
    setupOpeningMessage:
      'I have had a 38°C fever and sore throat since last night, and would like to book a first-time internal medicine appointment today.',
    consultChiefComplaint: 'Sore throat and 38.0°C fever since last night.',
    consultAllergyMemo: 'Current medications: None / Allergies: None',
    quickPhraseExamples: [
      'I am using an AI voice assistant to communicate in Japanese. Thank you for speaking slowly and clearly.',
      'I am an English speaker using real-time medical translation. Please speak one short sentence at a time.',
      'Could you please confirm my appointment time and what items I should bring for my first visit?',
    ],
  },
};

export const CARE_EXAMPLES_5: Record<
  SupportedLocale,
  { symptoms: string; emergencySymptoms: string; area: string; origin: string }
> = {
  'ja-JP': {
    symptoms: '昨日の夜から38度の熱と喉の痛みがあり、腕に少し赤い発疹があります。',
    emergencySymptoms: '10分前から激しい胸の痛みと強い息苦しさがあり、冷や汗が出ています。',
    area: '新宿駅周辺',
    origin: '新宿駅',
  },
  'en-US': {
    symptoms: 'I have had a 38°C fever, sore throat, and mild redness on my arm since last night.',
    emergencySymptoms: 'Severe crushing chest pain and shortness of breath started 10 minutes ago.',
    area: 'Around Shinjuku Station',
    origin: 'Shinjuku Station',
  },
  'cmn-Hans-CN': {
    symptoms: '昨晚开始发烧38度、嗓子疼，手臂上有一点红疹。',
    emergencySymptoms: '10分钟前突然出现剧烈胸痛、呼吸困难，一直在冒冷汗。',
    area: '新宿站周边',
    origin: '新宿站',
  },
  'yue-Hant-HK': {
    symptoms: '尋晚開始發燒38度、喉嚨痛，手臂仲有少少紅疹。',
    emergencySymptoms: '10分鐘前突然心口劇痛、唞唔到氣，仲標晒冷汗。',
    area: '新宿站附近',
    origin: '新宿站',
  },
  'ko-KR': {
    symptoms: '어젯밤부터 38도 발열과 인후통이 있고 팔에 약간의 붉은 발진이 있습니다.',
    emergencySymptoms: '10분 전부터 심한 가슴 통증과 호흡곤란이 있고 식은땀이 납니다.',
    area: '신주쿠역 주변',
    origin: '신주쿠역',
  },
};

export function getDepartmentLabel(choice: DepartmentChoice, lang: UserLanguage): string {
  const found = DEPARTMENT_OPTIONS.find((item) => item.id === choice) ?? DEPARTMENT_OPTIONS[4];
  return lang === 'en' ? found.labelEn : found.labelJa;
}

export function buildWizardOpeningMessage(input: {
  symptoms: string;
  department: DepartmentChoice;
  preferredSlots: readonly string[];
  suggestedIntent?: string;
  lang: UserLanguage;
}): string {
  const filledSlots = input.preferredSlots.map((s) => s.trim()).filter(Boolean);
  const deptOption = DEPARTMENT_OPTIONS.find((d) => d.id === input.department);

  if (input.lang === 'en') {
    const base =
      input.suggestedIntent?.trim() ||
      (input.symptoms.trim()
        ? `I would like to book a first-visit appointment (${
            input.department !== 'ai_auto' && deptOption ? deptOption.labelEn : 'general consultation'
          }): ${input.symptoms.trim().replace(/[.]+$/, '')}.`
        : CARE_EXAMPLES.en.setupOpeningMessage);
    if (filledSlots.length === 0) return base;
    const slotLabels = filledSlots.map((slot, idx) => `#${idx + 1} ${slot}`).join(', ');
    return `${base} Preferred times: ${slotLabels}.`;
  }

  const deptPrefix =
    input.department !== 'ai_auto' && deptOption ? `${deptOption.labelJa}の` : '';
  const baseJa =
    input.suggestedIntent?.trim() ||
    (input.symptoms.trim()
      ? `${input.symptoms.trim().replace(/[。．.]+$/, '')}のため、${deptPrefix}初診予約をお願いしたいです。`
      : CARE_EXAMPLES.ja.setupOpeningMessage);
  if (filledSlots.length === 0) return baseJa;
  const slotLabelsJa = filledSlots
    .map((slot, idx) => `第${idx + 1}希望：${slot}`)
    .join('、');
  return `${baseJa.replace(/[。．]+$/, '')}。希望日時は${slotLabelsJa}です。`;
}

export function getCustomPhraseErrorLabel(
  problem: 'empty' | 'too_long' | 'duplicate' | 'full',
  lang: UserLanguage,
): string {
  if (lang === 'en') {
    switch (problem) {
      case 'empty':
        return 'Please enter a phrase.';
      case 'too_long':
        return `Please keep it within ${MAX_PATIENT_TEXT_LENGTH} characters.`;
      case 'duplicate':
        return 'This phrase is already saved.';
      case 'full':
        return `You can save up to ${MAX_CUSTOM_PHRASES} phrases. Please delete unused ones first.`;
    }
  }
  switch (problem) {
    case 'empty':
      return '文を入力してください。';
    case 'too_long':
      return `${MAX_PATIENT_TEXT_LENGTH}文字以内にしてください。`;
    case 'duplicate':
      return '同じ文がすでに登録されています。';
    case 'full':
      return `登録できるのは${MAX_CUSTOM_PHRASES}件までです。使わない文を削除してください。`;
  }
}

export function getVoiceLabel(voice: SpeechVoice, lang: UserLanguage): string {
  if (lang === 'en') {
    return voice === 'female' ? 'Female Voice' : 'Male Voice';
  }
  return voice === 'female' ? '女性の声' : '男性の声';
}

export interface SandboxQuickPhraseItem {
  id: string;
  label: string;
  textJa: string;
  textEn?: string;
}

export const SANDBOX_QUICK_PHRASES: Record<UserLanguage, readonly SandboxQuickPhraseItem[]> = {
  ja: [
    {
      id: 'yes-please',
      label: 'はい、お願いします',
      textJa: 'はい、お願いいたします。',
    },
    {
      id: 'wait-moment',
      label: '少しお待ちください',
      textJa: '恐れ入りますが、少しお待ちいただけますでしょうか。',
    },
    {
      id: 'speak-slowly',
      label: 'もう一度ゆっくりお願いします',
      textJa: '恐れ入りますが、もう一度ゆっくりお話しいただけますでしょうか。',
    },
    {
      id: 'using-tts',
      label: 'テキスト読み上げで通話しています',
      textJa: 'テキスト読み上げの音声で通話しています。ゆっくりお話しいただけると助かります。',
    },
  ],
  en: [
    {
      id: 'yes-please',
      label: 'Yes, please',
      textJa: 'はい、お願いいたします。',
      textEn: 'Yes, please.',
    },
    {
      id: 'wait-moment',
      label: 'One moment, please',
      textJa: '恐れ入りますが、少しお待ちいただけますでしょうか。',
      textEn: 'One moment, please.',
    },
    {
      id: 'speak-slowly',
      label: 'Could you repeat that slowly?',
      textJa: '恐れ入りますが、もう一度ゆっくりお話しいただけますでしょうか。',
      textEn: 'Could you please repeat that slowly?',
    },
    {
      id: 'using-tts',
      label: 'Using text-to-speech voice',
      textJa: 'テキスト読み上げの音声で通話しています。ゆっくりお話しいただけると助かります。',
      textEn: 'I am using text-to-speech voice to communicate.',
    },
  ],
};

export interface ConsultQuickPhraseItem {
  id: string;
  label: string;
  japaneseText: string;
  englishText: string;
}

export const CONSULT_QUICK_PHRASES: Record<
  ConsultLanguagePair,
  readonly ConsultQuickPhraseItem[]
> = {
  ja_ja: [
    {
      id: 'yes',
      label: 'はい',
      japaneseText: 'はい、その通りです。',
      englishText: 'Yes, that is correct.',
    },
    {
      id: 'no',
      label: 'いいえ',
      japaneseText: 'いいえ、ありません。',
      englishText: 'No, I do not.',
    },
    {
      id: 'slowly',
      label: '少しゆっくり話してください',
      japaneseText: '恐れ入りますが、少しゆっくりお話しいただけますでしょうか。',
      englishText: 'Could you please speak a little more slowly?',
    },
    {
      id: 'allergy',
      label: '薬のアレルギーがあります',
      japaneseText: '薬のアレルギーがあります。薬品名を入力してお伝えします。',
      englishText: 'I have a medication allergy. Let me type the medication name for you.',
    },
  ],
  en_ja: [
    {
      id: 'yes',
      label: 'Yes',
      japaneseText: 'はい、その通りです。',
      englishText: 'Yes, that is correct.',
    },
    {
      id: 'no',
      label: 'No',
      japaneseText: 'いいえ、ありません。',
      englishText: 'No, I do not.',
    },
    {
      id: 'slowly',
      label: 'Please speak a little more slowly',
      japaneseText: '恐れ入りますが、少しゆっくりお話しいただけますでしょうか。',
      englishText: 'Could you please speak a little more slowly?',
    },
    {
      id: 'allergy',
      label: 'I have a medication allergy',
      japaneseText: '薬のアレルギーがあります。薬品名を入力してお伝えします。',
      englishText: 'I have a medication allergy. Let me type the medication name for you.',
    },
  ],
  ja_en: [
    {
      id: 'yes',
      label: 'はい',
      japaneseText: 'はい、その通りです。',
      englishText: 'Yes, that is correct.',
    },
    {
      id: 'no',
      label: 'いいえ',
      japaneseText: 'いいえ、ありません。',
      englishText: 'No, I do not.',
    },
    {
      id: 'slowly',
      label: '少しゆっくり話してください',
      japaneseText: '恐れ入りますが、少しゆっくりお話しいただけますでしょうか。',
      englishText: 'Could you please speak a little more slowly?',
    },
    {
      id: 'allergy',
      label: '薬のアレルギーがあります',
      japaneseText: '薬のアレルギーがあります。薬品名を入力してお伝えします。',
      englishText: 'I have a medication allergy. Let me type the medication name for you.',
    },
  ],
};

export interface ConsultLanguagePairOption {
  id: ConsultLanguagePair;
  labelJa: string;
  labelEn: string;
  descJa: string;
  descEn: string;
}

export const CONSULT_LANGUAGE_PAIR_OPTIONS: readonly ConsultLanguagePairOption[] = [
  {
    id: 'ja_ja',
    labelJa: '🇯🇵 患者: 日本語 ⇄ 医師: 日本語',
    labelEn: '🇯🇵 Patient: Japanese ⇄ Doctor: Japanese',
    descJa: '国内・発話／聴覚／筆談サポート',
    descEn: 'Domestic Japan · Speech / hearing support in Japanese',
  },
  {
    id: 'en_ja',
    labelJa: '🇺🇸 患者: English ⇄ 医師: 日本語',
    labelEn: '🇺🇸 Patient: English ⇄ Doctor: Japanese',
    descJa: '国内の外国人患者サポート（日英双方向通訳）',
    descEn: 'International patients visiting a Japanese clinic',
  },
  {
    id: 'ja_en',
    labelJa: '✈️ 患者: 日本語 ⇄ 医師: English',
    labelEn: '✈️ Patient: Japanese ⇄ Doctor: English',
    descJa: '海外滞在中の日本人患者が英語圏の病院を受診するモード',
    descEn: 'Japanese traveler/resident visiting an English-speaking clinic abroad',
  },
];

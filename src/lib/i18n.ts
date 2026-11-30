import type { SpeechVoice } from './callProtocol';
import { MAX_PATIENT_TEXT_LENGTH } from './callProtocol';
import type { ConsultLanguagePair, DepartmentChoice } from './careTypes';
import { MAX_CUSTOM_PHRASES } from './customPhrases';
import {
  hasJapaneseKana,
  hasNonJapaneseTextForHospitalSpeech,
  normalizeSentencePunctuation,
  translateSymptomsToLocaleFallback,
} from './medicalTranslationFallback';
import { localizePreferredSlot, parsePreferredSlot } from './preferredSlotParser';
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
  /** 言語選択ボタン1行目（地域コード＋言語名・改行禁止） */
  selectorPrimaryLabel: string;
  /** 言語選択ボタン2行目（サブ表記：普通话 / 廣東話 等） */
  selectorSubLabel?: string;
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
    selectorPrimaryLabel: '🇯🇵 日本語',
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
    selectorPrimaryLabel: '🇺🇸 English',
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
    selectorLabel: '🇨🇳 简体中文 普通话',
    selectorPrimaryLabel: '🇨🇳 简体中文',
    selectorSubLabel: '普通话',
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
    selectorLabel: '🇭🇰 繁體中文 廣東話',
    selectorPrimaryLabel: '🇭🇰 繁體中文',
    selectorSubLabel: '廣東話',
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
    selectorPrimaryLabel: '🇰🇷 한국어',
    headerShortLabel: '🇰🇷 한국어',
    nativeName: '한국어',
    japaneseName: '韓国語 (한국어)',
    sttBcp47: 'ko-KR',
    ttsBcp47: 'ko-KR',
    cloudTtsLanguageCode: 'ko-KR',
    medicalNotes:
      '한국어 사용자용: 일본 병원 접수·진료에 맞춘 의료 통역, 음성 인식(ko-KR) 및 한·일 2개국어 접수 제시 카드를 지원합니다.',
  },
  {
    code: 'fr-FR',
    flag: '🇫🇷',
    selectorLabel: '🇫🇷 Français',
    selectorPrimaryLabel: '🇫🇷 Français',
    headerShortLabel: '🇫🇷 FR',
    nativeName: 'Français',
    japaneseName: 'フランス語 (Français)',
    sttBcp47: 'fr-FR',
    ttsBcp47: 'fr-FR',
    cloudTtsLanguageCode: 'fr-FR',
    medicalNotes:
      'Pour les francophones au Japon : traduction médicale bidirectionnelle (français ⇄ japonais), reconnaissance vocale (fr-FR) et carte d’accueil bilingue.',
  },
] as const;

export const LOCALE_PRESET_MAP: Record<SupportedLocale, LocalePresetMeta> = {
  'ja-JP': LOCALE_PRESETS[0],
  'en-US': LOCALE_PRESETS[1],
  'cmn-Hans-CN': LOCALE_PRESETS[2],
  'yue-Hant-HK': LOCALE_PRESETS[3],
  'ko-KR': LOCALE_PRESETS[4],
  'fr-FR': LOCALE_PRESETS[5],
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
    'fr-FR': 'Médecine interne',
  },
  orthopedics: {
    'ja-JP': '整形外科',
    'en-US': 'Orthopedics',
    'cmn-Hans-CN': '骨科（整形外科）',
    'yue-Hant-HK': '骨科（整形外科）',
    'ko-KR': '정형외과',
    'fr-FR': 'Orthopédie',
  },
  surgery: {
    'ja-JP': '外科',
    'en-US': 'Surgery',
    'cmn-Hans-CN': '外科',
    'yue-Hant-HK': '外科',
    'ko-KR': '외과',
    'fr-FR': 'Chirurgie',
  },
  ent: {
    'ja-JP': '耳鼻咽喉科',
    'en-US': 'ENT (Otolaryngology)',
    'cmn-Hans-CN': '耳鼻咽喉科',
    'yue-Hant-HK': '耳鼻喉科',
    'ko-KR': '이비인후과',
    'fr-FR': 'ORL (Oto-rhino-laryngologie)',
  },
  dermatology: {
    'ja-JP': '皮膚科',
    'en-US': 'Dermatology',
    'cmn-Hans-CN': '皮肤科',
    'yue-Hant-HK': '皮膚科',
    'ko-KR': '피부과',
    'fr-FR': 'Dermatologie',
  },
  pediatrics: {
    'ja-JP': '小児科',
    'en-US': 'Pediatrics',
    'cmn-Hans-CN': '儿科',
    'yue-Hant-HK': '兒科',
    'ko-KR': '소아과',
    'fr-FR': 'Pédiatrie',
  },
  ophthalmology: {
    'ja-JP': '眼科',
    'en-US': 'Ophthalmology',
    'cmn-Hans-CN': '眼科',
    'yue-Hant-HK': '眼科',
    'ko-KR': '안과',
    'fr-FR': 'Ophtalmologie',
  },
  ai_auto: {
    'ja-JP': 'AIにおまかせ',
    'en-US': 'Let AI Decide',
    'cmn-Hans-CN': '由AI推荐科室',
    'yue-Hant-HK': '由AI推薦專科',
    'ko-KR': 'AI 추천 진료과',
    'fr-FR': 'Recommandation IA',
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
  step0ModeBadgeSuffix: string;
  protocolMasterBadge: string;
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
  step0EditInputsBtn: string;
  step0ValidationError: string;
  step0FollowUpHeading: string;
  step0FollowUpSubmitBtn: string;
  step0FollowUpYes: string;
  step0FollowUpNo: string;
  step0FollowUpUnsure: string;
  step0FollowUpNotePlaceholder: string;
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
  officialProtocolSourceTitle: string;
  sourceReferencesHeading: string;
  sourcePdfGuideLabel: string;
  sourcePdfPhoneLabel: string;
  sourceOfficialPageLabel: string;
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
    step0CardBadge: 'Step 0〜1：総務省消防庁プロトコル Ver.3 準拠',
    step0CardTitle: '🧭 AIマルチモーダル症状トリアージ＆スマート病院検索',
    step0CardDesc:
      '症状テキストや患部・お薬手帳の写真から、総務省消防庁『緊急度判定プロトコル Ver.3（家庭自己判断／電話相談）』に基づき緊急度判定と推奨診療科を確認し、周辺クリニックを検索します。',
    step5DockBadge: 'Step 5：当日受診モード（常駐）',
    step5DockTitle: '🏥 窓口提示カード・持ち物チェック・ミニ地図',
    step5DockSubtitle: '病院の受付窓口で見せる2言語カード・筆談ボタン・周辺ミニ地図をすぐ開けます',
    step5OpenBtn: '当日受診カードを開く',
    step5CloseBtn: '閉じる',

    step0Heading: 'Step 0：AIマルチモーダル症状トリアージ',
    step0Subheading:
      '病名の診断は行わず、総務省消防庁『緊急度判定プロトコル Ver.3（家庭自己判断／電話相談）』に基づき受診の緊急度と推奨診療科を案内します。',
    step0ModeBadgeSuffix: '公式ガイドライン準拠トリアージ',
    protocolMasterBadge: '総務省消防庁プロトコル Ver.3',
    step0AreaLabel: '希望エリア（駅名・地域名）',
    step0AreaPlaceholder: '例：新宿駅周辺、東京駅、渋谷区',
    step0OriginLabel: '出発地（経路案内用・任意）',
    step0OriginPlaceholder: '例：新宿駅（空欄時は現在地）',
    step0SymptomsLabel: '気になる症状・経過',
    step0SymptomsPlaceholder: '例：昨夜から38度の熱と喉の痛みがあります。市販の解熱剤を飲みました。',
    step0QuickTagsLabel: 'クイック症状タグ（タップで追加）：',
    step0ImageLabel: '画像1枚アップロード（発疹・患部・お薬手帳・市販薬箱）',
    step0ImageHint: 'AIは病名を特定せず、客観的な見た目や薬品名メモのみを抽出します（端末内での一時処理・サーバー保存なし）。',
    step0ImageUploadBtn: '画像を選択',
    step0ImageRemoveBtn: '画像を削除',
    step0FillStandardBtn: '通常受診の例を入力',
    step0FillEmergencyBtn: '緊急判定の例を試す',
    step0RunTriageBtn: '公的プロトコルで受診目安を確認する',
    step0RunningBtn: '公的プロトコル照合中...',
    step0EditInputsBtn: '症状・入力内容を修正する',
    step0ValidationError: '症状を入力するか、クイック症状タグを1つ以上選択してください',
    step0FollowUpHeading: 'より正確な受診案内のための追加確認（最大2問）',
    step0FollowUpSubmitBtn: '回答を反映して再判定する',
    step0FollowUpYes: 'はい',
    step0FollowUpNo: 'いいえ',
    step0FollowUpUnsure: 'わからない',
    step0FollowUpNotePlaceholder: '補足や詳しい症状があれば入力（任意）',
    step0Disclaimer:
      '※免責注記：本機能は医療診断・病名の特定を行うものではなく、公的緊急度判定基準に基づく受診目安の案内です。判断に迷う場合は #7119 または医療機関へご相談ください。',

    emergencyBannerTitle: '🚨 緊急受診・救急要請の目安に該当します（予約画面へは進めません）',
    emergencyBannerSubtitle:
      '直ちに 119番（救急車）または #7119（救急安心センター）へ連絡し、近くの人に助けを求めてください。',
    emergencyCall119Btn: '119番（救急車）に発信',
    emergencyCall7119Btn: '#7119（救急相談）に発信',
    emergencyParamedicCardTitle: '🚑 救急隊員・周囲の方への提示カード（2言語併記）',
    emergencyParamedicCardHint: '声が出せない場合は、この画面をそのまま救急隊員や近くの人に見せてください。',
    emergencyResetBtn: '症状・入力内容を修正する',

    groundedBadgeLabel: '公的緊急度判定プロトコル準拠',
    officialProtocolSourceTitle: '総務省消防庁『緊急度判定プロトコル Ver.3（家庭自己判断／電話相談）』',
    sourceReferencesHeading: '公式出典・PDF資料を確認する',
    sourcePdfGuideLabel: '救急受診ガイド（家庭自己判断）PDF',
    sourcePdfPhoneLabel: '電話相談プロトコル PDF',
    sourceOfficialPageLabel: '総務省消防庁 公式ページ',
    recommendedDeptLabel: '確定した推奨診療科',
    visualFindingsLabel: '画像からの客観的所見メモ（非診断）',
    proceedToSmartPlacesBtn: '次へ：希望エリア・日時を選んで病院を探す',

    smartPlacesHeading: 'Step 1：スマート病院検索・受診枠クイック選定',
    smartPlacesTimeFilterLabel: '受診希望タイミング（ワンタップ絞り込み）：',
    filterEarliest: '最短（今から一番早い時間）',
    filterToday: '今日中',
    filterWeekday: '曜日指定',
    weekdays: ['月', '火', '水', '木', '金', '土', '日'],
    phoneLabel: '電話番号',
    hoursLabel: '診察時間',
    addressLabel: '住所',

    receptionCardTitle: '🪪 窓口提示用 受付カード（大文字・高コントラスト）',
    receptionCardSubtitle: '病院の受付スタッフにこの画面をご提示ください（病院言語 ja-JP ＋ 選択言語の2段併記）',
    hospitalLangBadge: '🏥 病院窓口側（日本語 / ja-JP）',
    patientLangBadge: '👤 患者確認用',
    checklistTitle: '受診前の持ち物チェックリスト（タップで確認）',
    checklistItems: [
      { id: 'insurance', ja: '健康保険証（または資格確認書） ※未加入の方はパスポート・海外旅行保険証', user: '健康保険証（または資格確認書） ※未加入の方はパスポート・海外旅行保険証' },
      { id: 'id_card', ja: '本人確認書類（パスポート・在留カード等）', user: '本人確認書類（パスポート・在留カード等）' },
      { id: 'med_book', ja: 'お薬手帳 または 現在服用中の薬・市販薬パッケージ', user: 'お薬手帳 または 現在服用中の薬・市販薬パッケージ' },
      { id: 'payment', ja: '現金（初診費用の目安）・クレジットカード', user: '現金（初診費用の目安）・クレジットカード' },
      { id: 'referral', ja: '診察券・紹介状・医療証（お持ちの方のみ）', user: '診察券・紹介状・医療証（お持ちの方のみ）' },
    ],
    quickCounterTitle: '窓口質問へのワンタップ返答（タップで拡大提示＋読み上げ）',
    quickReplyYes: {
      btn: 'はい',
      ja: 'はい、そうです。',
      user: 'はい、そうです。',
    },
    quickReplyNo: {
      btn: 'いいえ',
      ja: 'いいえ、違います（ありません）。',
      user: 'いいえ、違います（ありません）。',
    },
    quickReplyWritten: {
      btn: '筆談希望',
      ja: '耳や発話・言語にサポートが必要なため、筆談または画面の文字で案内をお願いします。',
      user: '筆談または画面表示での案内をお願いします。',
    },
    embeddedMapTitle: '病院周辺のミニ地図',
    enterExamRoomBtn: '診察室へ入ったらこちら（180度反転対面診察を開く）',
  },

  'en-US': {
    step0CardBadge: 'Step 0–1: FDMA Protocol Ver.3 Grounded Triage',
    step0CardTitle: 'AI Multimodal Symptom Triage & Smart Clinic Search',
    step0CardDesc:
      'Check urgency & recommended department based on the official FDMA "Urgency Determination Protocol Ver.3 (Home Self-Assessment / Phone Triage)" (supports symptom & medication photos), then find nearby clinics.',
    step5DockBadge: 'Step 5: Same-Day Visit Mode',
    step5DockTitle: 'Reception Card, Checklist & Embedded Map',
    step5DockSubtitle: 'Bilingual Japanese + English reception card, 1-tap counter replies & mini map',
    step5OpenBtn: 'Open Visit Card',
    step5CloseBtn: 'Collapse',

    step0Heading: 'Step 0: AI Multimodal Symptom Triage',
    step0Subheading:
      'Does not diagnose diseases. Evaluates urgency and recommended clinical department strictly grounded in the official FDMA "Urgency Determination Protocol Ver.3 (Home Self-Assessment / Phone Triage)".',
    step0ModeBadgeSuffix: 'Official Protocol Triage',
    protocolMasterBadge: 'FDMA Protocol Ver.3',
    step0AreaLabel: 'Preferred Area (Station / Ward)',
    step0AreaPlaceholder: 'e.g., Around Shinjuku Station, Tokyo Station, Shibuya',
    step0OriginLabel: 'Starting Point for Directions',
    step0OriginPlaceholder: 'e.g., Shinjuku Station (blank = Current Location)',
    step0SymptomsLabel: 'Symptoms & Timeline',
    step0SymptomsPlaceholder:
      'e.g., 38°C fever and sore throat since last night. Took over-the-counter pain reliever.',
    step0QuickTagsLabel: 'Quick Symptom Tags (Tap to add):',
    step0ImageLabel: 'Upload 1 Photo (Rash, Affected Area, Medication Notebook / OTC Box)',
    step0ImageHint:
      'AI extracts only objective visual facts or medication names — never diagnoses diseases (Processed locally · Not saved on server).',
    step0ImageUploadBtn: 'Choose Photo',
    step0ImageRemoveBtn: 'Remove Photo',
    step0FillStandardBtn: 'Fill Standard Example',
    step0FillEmergencyBtn: 'Try Red-Flag Emergency Demo',
    step0RunTriageBtn: 'Check Urgency & Department with Official Protocol',
    step0RunningBtn: 'Checking Official Triage Protocols...',
    step0EditInputsBtn: 'Edit Symptoms & Inputs',
    step0ValidationError: 'Please enter your symptoms or select at least one quick symptom tag.',
    step0FollowUpHeading: 'Follow-Up Clarifying Questions (Max 2)',
    step0FollowUpSubmitBtn: 'Update Triage with Answers',
    step0FollowUpYes: 'Yes',
    step0FollowUpNo: 'No',
    step0FollowUpUnsure: 'Not sure',
    step0FollowUpNotePlaceholder: 'Add optional details or notes',
    step0Disclaimer:
      'Disclaimer: This feature does not provide medical diagnosis or identify diseases. It offers visit guidance grounded in official Japanese triage guidelines (本機能は医療診断・病名の特定を行うものではなく、公的緊急度判定基準に基づく受診目安の案内です).',

    emergencyBannerTitle: '🚨 Emergency Red-Flag Detected — Do Not Wait for Clinic Booking',
    emergencyBannerSubtitle:
      'Call 119 (Ambulance in Japan) or #7119 (Emergency Triage Nurse Line) immediately and ask nearby people for assistance.',
    emergencyCall119Btn: 'Call 119 (Ambulance)',
    emergencyCall7119Btn: 'Call #7119 (Nurse Triage)',
    emergencyParamedicCardTitle: '🚑 Bilingual Paramedic & Bystander Card (Japanese + English)',
    emergencyParamedicCardHint: 'Show this screen directly to paramedics or staff nearby.',
    emergencyResetBtn: 'Edit Symptoms & Inputs',

    groundedBadgeLabel: 'Grounded in Official Triage Guidelines',
    officialProtocolSourceTitle:
      'FDMA "Urgency Determination Protocol Ver.3 (Home Self-Assessment / Phone Triage)"',
    sourceReferencesHeading: 'Official Sources & Reference PDFs',
    sourcePdfGuideLabel: 'Emergency Care Guide (Home Self-Assessment) PDF',
    sourcePdfPhoneLabel: 'Phone Consultation Protocol PDF',
    sourceOfficialPageLabel: 'FDMA Official Page (Japanese)',
    recommendedDeptLabel: 'Confirmed Recommended Department',
    visualFindingsLabel: 'Objective Visual Notes (Non-Diagnostic)',
    proceedToSmartPlacesBtn: 'Next: Choose Preferred Area & Timing to Find Clinics',

    smartPlacesHeading: 'Step 1: Smart Clinic Search & Quick Slot Filter',
    smartPlacesTimeFilterLabel: 'Preferred Visit Timing (1-Tap Filter):',
    filterEarliest: 'Earliest Available Now',
    filterToday: 'Today',
    filterWeekday: 'By Weekday',
    weekdays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
    phoneLabel: 'Phone',
    hoursLabel: 'Hours',
    addressLabel: 'Address',

    receptionCardTitle: '🪪 High-Contrast Reception Presentation Card',
    receptionCardSubtitle: 'Show this card at the clinic front desk (Hospital Japanese ja-JP + Your Language)',
    hospitalLangBadge: '🏥 For Clinic Reception (Japanese / ja-JP)',
    patientLangBadge: '👤 Your Language (English / en-US)',
    checklistTitle: 'Pre-Visit Items Checklist (Tap to check)',
    checklistItems: [
      { id: 'insurance', ja: '健康保険証（または資格確認書・海外旅行保険証）', user: 'Health insurance card (or eligibility certificate / travel insurance policy)' },
      { id: 'id_card', ja: '本人確認書類（パスポート・在留カード）', user: 'Passport or Residence Card (Required if uninsured / visiting)' },
      { id: 'med_book', ja: 'お薬手帳・現在服用中の薬', user: 'Medication Notebook or Current Medications / OTC Packages' },
      { id: 'payment', ja: '現金・クレジットカード', user: 'Cash (JPY — some clinics are cash-only) & Credit Card' },
      { id: 'referral', ja: '診察券・紹介状（お持ちの方）', user: 'Clinic Registration Card / Referral Letter (if any)' },
    ],
    quickCounterTitle: '1-Tap Counter Replies (Displays Japanese + Speaks Audio)',
    quickReplyYes: {
      btn: 'Yes',
      ja: 'はい、そうです。',
      user: 'Yes, that is correct.',
    },
    quickReplyNo: {
      btn: 'No',
      ja: 'いいえ、違います（ありません）。',
      user: 'No, I do not / That is not applicable.',
    },
    quickReplyWritten: {
      btn: 'Written Note Please',
      ja: '日本語の聞き取り・発話が難しいため、筆談または画面表示で案内をお願いします。',
      user: 'Please communicate with me via written text or translation screen.',
    },
    embeddedMapTitle: 'Clinic Area Embedded Map',
    enterExamRoomBtn: 'Entering Exam Room: Open 180° Face-to-Face Consult',
  },

  'cmn-Hans-CN': {
    step0CardBadge: 'Step 0–1：日本总务省消防厅协议 Ver.3 核验',
    step0CardTitle: 'AI多模态症状分诊 ＆ 智能医院检索（普通话）',
    step0CardDesc:
      '支持输入中文症状或上传皮疹／药盒照片，依据日本总务省消防厅《紧急度判定协议 Ver.3（家庭自我判断／电话咨询）》判定紧急度与推荐科室，并检索附近诊所。',
    step5DockBadge: 'Step 5：当日就诊模式',
    step5DockTitle: '前台双语挂号出示卡・物品清单・迷你地图',
    step5DockSubtitle: '一键展示中日双语（日语 ja-JP ＋ 简体中文）前台出示卡、笔谈按钮与路线地图',
    step5OpenBtn: '打开当日就诊卡',
    step5CloseBtn: '收起',

    step0Heading: 'Step 0：AI多模态症状分诊（普通话）',
    step0Subheading:
      '本功能不进行疾病诊断，严格依据日本总务省消防厅《紧急度判定协议 Ver.3（家庭自我判断／电话咨询）》评估就诊紧急度与推荐科室。',
    step0ModeBadgeSuffix: '官方指南分诊评估',
    protocolMasterBadge: '日本总务省消防厅协议 Ver.3',
    step0AreaLabel: '希望就诊区域（车站／地区）',
    step0AreaPlaceholder: '例如：新宿站周边、东京站、涩谷',
    step0OriginLabel: '出发地点（用于路线导航）',
    step0OriginPlaceholder: '例如：新宿站（留空则使用当前位置）',
    step0SymptomsLabel: '具体症状与经过',
    step0SymptomsPlaceholder: '例如：昨晚开始发烧38度、嗓子疼，吃过市售退烧药。',
    step0QuickTagsLabel: '快捷症状标签（点击添加）：',
    step0ImageLabel: '上传1张图片（皮疹／患处／用药手册／市售药盒）',
    step0ImageHint: 'AI仅提取客观外观记录与药品成分名称，绝不擅自判断病名（本机临时处理・不上传服务器保存）。',
    step0ImageUploadBtn: '选择照片',
    step0ImageRemoveBtn: '删除照片',
    step0FillStandardBtn: '填入普通门诊示例',
    step0FillEmergencyBtn: '测试紧急红旗警报示例',
    step0RunTriageBtn: '按官方分诊标准确认就诊科室',
    step0RunningBtn: '正在核对官方分诊协议...',
    step0EditInputsBtn: '返回修改症状与输入内容',
    step0ValidationError: '请输入症状，或至少选择 1 个快捷症状标签',
    step0FollowUpHeading: '补充确认问题（最多2题）',
    step0FollowUpSubmitBtn: '提交补充回答并重新核验',
    step0FollowUpYes: '是',
    step0FollowUpNo: '没有',
    step0FollowUpUnsure: '不确定',
    step0FollowUpNotePlaceholder: '如有补充说明或详细症状可在此输入（选填）',
    step0Disclaimer:
      '免责声明：本功能不进行医疗诊断或确定病名，仅依据官方紧急度判定基准提供就诊参考（本機能は医療診断・病名の特定を行うものではなく、公的緊急度判定基準に基づく受診目安の案内です）。',

    emergencyBannerTitle: '🚨 检测到危急症状（已拦截普通预约，请立即呼叫急救）',
    emergencyBannerSubtitle:
      '请立即拨打日本急救电话 119（救护车）或 #7119（急救咨询中心），并向周围人员出示下方双语急救卡。',
    emergencyCall119Btn: '拨打 119（呼叫救护车）',
    emergencyCall7119Btn: '拨打 #7119（急救医疗咨询）',
    emergencyParamedicCardTitle: '🚑 出示给急救队员的双语卡片（日语 ＋ 简体中文）',
    emergencyParamedicCardHint: '请直接将此屏幕展示给急救人员或身边的工作人员。',
    emergencyResetBtn: '返回修改症状与输入内容',

    groundedBadgeLabel: '依据日本官方紧急度分诊指南',
    officialProtocolSourceTitle:
      '日本总务省消防厅《紧急度判定协议 Ver.3（家庭自我判断／电话咨询）》',
    sourceReferencesHeading: '查看官方出处与PDF资料',
    sourcePdfGuideLabel: '急救就诊指南（家庭自我判断）PDF',
    sourcePdfPhoneLabel: '电话咨询协议 PDF',
    sourceOfficialPageLabel: '日本总务省消防厅 官方页面',
    recommendedDeptLabel: '已确认推荐就诊科室',
    visualFindingsLabel: '图片客观观察记录（非诊断）',
    proceedToSmartPlacesBtn: '下一步：选择希望地区与就诊时间并搜索医院',

    smartPlacesHeading: 'Step 1：智能医院搜索 ＆ 就诊时间快捷筛选',
    smartPlacesTimeFilterLabel: '希望就诊时间（一键筛选）：',
    filterEarliest: '最快（现在起最早可约时间）',
    filterToday: '今天之内',
    filterWeekday: '指定星期',
    weekdays: ['周一', '周二', '周三', '周四', '周五', '周六', '周日'],
    phoneLabel: '电话',
    hoursLabel: '诊疗时间',
    addressLabel: '地址',

    receptionCardTitle: '🪪 医院前台出示卡（大字号・高对比度中日双语）',
    receptionCardSubtitle: '请在诊所前台直接出示此画面（上方为医院日语 ja-JP，下方为简体中文）',
    hospitalLangBadge: '🏥 医院前台用（日本語 / ja-JP）',
    patientLangBadge: '👤 患者核对用（简体中文 / cmn-Hans-CN）',
    checklistTitle: '就诊前随身物品核对清单（点击勾选）',
    checklistItems: [
      { id: 'insurance', ja: '健康保険証（または資格確認書・海外旅行保険証）', user: '日本健康保险证（或资格确认书／游客可带海外旅行医疗保险单）' },
      { id: 'id_card', ja: '本人確認書類（パスポート・在留カード）', user: '护照原件 或 在留卡（游客／自费就诊必带护照）' },
      { id: 'med_book', ja: 'お薬手帳・現在服用中の薬', user: '用药记录手册（お薬手帳）或正在服用的药盒' },
      { id: 'payment', ja: '現金・クレジットカード', user: '日元现金（部分诊所仅收现金）及信用卡' },
      { id: 'referral', ja: '診察券・紹介状（お持ちの方）', user: '诊疗卡・转诊介绍信（如有）' },
    ],
    quickCounterTitle: '前台常见问题一键回复（大字展示＋日语朗读）',
    quickReplyYes: {
      btn: '是的',
      ja: 'はい、そうです。',
      user: '是的，没错。',
    },
    quickReplyNo: {
      btn: '不是／没有',
      ja: 'いいえ、違います（ありません）。',
      user: '不是／没有。',
    },
    quickReplyWritten: {
      btn: '希望笔谈',
      ja: '日本語での会話が難しいため、筆談または画面の文字で案内をお願いします。',
      user: '我日语沟通不便，请使用文字笔谈或翻译画面与我交流。',
    },
    embeddedMapTitle: '医院周边迷你地图',
    enterExamRoomBtn: '进入诊室后点此（打开180度翻转面对面诊疗）',
  },

  'yue-Hant-HK': {
    step0CardBadge: 'Step 0–1：日本總務省消防廳協議 Ver.3 核對',
    step0CardTitle: 'AI多模態症狀分流 ＆ 智能診所搜尋（廣東話）',
    step0CardDesc:
      '支援廣東話／繁體中文輸入及上傳紅疹或藥盒相片，跟據日本總務省消防廳《緊急度判定協議 Ver.3（家庭自我判斷／電話諮詢）》評估緊急程度同推薦專科。',
    step5DockBadge: 'Step 5：即日睇醫生模式',
    step5DockTitle: '登記處雙語出示卡・帶齊物品清單・迷你地圖',
    step5DockSubtitle: '一撳即開日文（ja-JP）＋廣東話雙語登記卡、筆談掣同診所地圖',
    step5OpenBtn: '打開即日應診卡',
    step5CloseBtn: '收埋',

    step0Heading: 'Step 0：AI多模態症狀分流（廣東話）',
    step0Subheading:
      '此功能唔會斷症或估病名，嚴格按照日本總務省消防廳《緊急度判定協議 Ver.3（家庭自我判斷／電話諮詢）》建議應診緊急度同專科。',
    step0ModeBadgeSuffix: '官方指引分流評估',
    protocolMasterBadge: '日本總務省消防廳協議 Ver.3',
    step0AreaLabel: '想睇醫生嘅地區（車站／地區名）',
    step0AreaPlaceholder: '例如：新宿站附近、東京站、澀谷',
    step0OriginLabel: '出發地點（路線導航用）',
    step0OriginPlaceholder: '例如：新宿站（留空會用而家位置）',
    step0SymptomsLabel: '唔舒服嘅症狀同幾時開始',
    step0SymptomsPlaceholder: '例如：尋晚開始發燒38度同喉嚨痛，食過成藥退燒藥。',
    step0QuickTagsLabel: '快捷症狀標籤（撳一下加入）：',
    step0ImageLabel: '上傳1張相片（紅疹／患處／藥袋／成藥盒）',
    step0ImageHint: 'AI只會記錄客觀外觀同藥名成份，絕對唔會胡亂斷症（本機暫存處理・唔會儲存喺伺服器）。',
    step0ImageUploadBtn: '揀選相片',
    step0ImageRemoveBtn: '刪除相片',
    step0FillStandardBtn: '填入一般門診例子',
    step0FillEmergencyBtn: '測試緊急召白車例子',
    step0RunTriageBtn: '用官方指引檢查緊急度同專科',
    step0RunningBtn: '緊係核對緊官方分流指引...',
    step0EditInputsBtn: '返回修改症狀與輸入內容',
    step0ValidationError: '請輸入症狀，或至少揀選 1 個快捷症狀標籤',
    step0FollowUpHeading: '補充確認問題（最多2題）',
    step0FollowUpSubmitBtn: '提交回答並重新評估',
    step0FollowUpYes: '係',
    step0FollowUpNo: '唔係',
    step0FollowUpUnsure: '唔肯定',
    step0FollowUpNotePlaceholder: '如有補充資料或詳細症狀可在此輸入（選填）',
    step0Disclaimer:
      '免責聲明：本功能並非醫療診斷或斷症工具，只係根據日本官方緊急度判定基準提供求診參考（本機能は医療診断・病名の特定を行うものではなく、公的緊急度判定基準に基づく受診目安の案内です）。',

    emergencyBannerTitle: '🚨 偵測到危急症狀（已暫停一般預約，請即刻叫白車）',
    emergencyBannerSubtitle:
      '請即刻打日本緊急電話 119（叫白車／救護車）或 #7119（緊急醫療諮詢），並向身邊嘅人出示下面張雙語卡。',
    emergencyCall119Btn: '打 119（叫白車／救護車）',
    emergencyCall7119Btn: '打 #7119（緊急醫療諮詢）',
    emergencyParamedicCardTitle: '🚑 畀救護員睇嘅雙語急救卡（日文 ＋ 繁體廣東話）',
    emergencyParamedicCardHint: '講唔到嘢或者唔識日文時，請直接將呢個畫面畀救護員或附近職員睇。',
    emergencyResetBtn: '返回修改症狀與輸入內容',

    groundedBadgeLabel: '依據日本官方緊急度分流指引',
    officialProtocolSourceTitle:
      '日本總務省消防廳《緊急度判定協議 Ver.3（家庭自我判斷／電話諮詢）》',
    sourceReferencesHeading: '查閱官方出處及PDF資料',
    sourcePdfGuideLabel: '急救求診指南（家庭自我判斷）PDF',
    sourcePdfPhoneLabel: '電話諮詢協議 PDF',
    sourceOfficialPageLabel: '日本總務省消防廳 官方網頁',
    recommendedDeptLabel: '已確認建議求診專科',
    visualFindingsLabel: '相片客觀觀察紀錄（非診斷）',
    proceedToSmartPlacesBtn: '下一步：揀選希望地區同時間並搜尋診所',

    smartPlacesHeading: 'Step 1：智能診所搜尋 ＆ 應診時間快捷篩選',
    smartPlacesTimeFilterLabel: '想幾時睇醫生（一撳篩選）：',
    filterEarliest: '最快（由而家起最早時間）',
    filterToday: '今日之內',
    filterWeekday: '指定星期',
    weekdays: ['星期一', '星期二', '星期三', '星期四', '星期五', '星期六', '星期日'],
    phoneLabel: '電話',
    hoursLabel: '應診時間',
    addressLabel: '地址',

    receptionCardTitle: '🪪 診所登記處出示卡（大字・高對比度日粵雙語）',
    receptionCardSubtitle: '請喺診所登記處直接畀職員睇呢個畫面（上欄係醫院日文 ja-JP，下欄係繁體廣東話）',
    hospitalLangBadge: '🏥 診所職員睇（日本語 / ja-JP）',
    patientLangBadge: '👤 病人核對用（繁體中文・廣東話 / yue-Hant-HK）',
    checklistTitle: '出門口前帶齊物品清單（撳一下剔選）',
    checklistItems: [
      { id: 'insurance', ja: '健康保険証（または資格確認書・海外旅行保険証）', user: '日本健康保險證（或資格確認書／旅客可帶旅遊醫療保險單）' },
      { id: 'id_card', ja: '本人確認書類（パスポート・在留カード）', user: '護照正本 或 在留卡（旅客／自費求診必帶護照）' },
      { id: 'med_book', ja: 'お薬手帳・現在服用中の薬', user: '藥物紀錄冊（お薬手帳）或而家食緊嘅藥／藥盒' },
      { id: 'payment', ja: '現金・クレジットカード', user: '日圓現金（唔少診所只收現金）同信用卡' },
      { id: 'referral', ja: '診察券・紹介状（お持ちの方）', user: '診症卡・轉介信（如有）' },
    ],
    quickCounterTitle: '登記處常見問題一撳回答（大字顯示＋日文發聲）',
    quickReplyYes: {
      btn: '係／啱',
      ja: 'はい、そうです。',
      user: '係，無錯。',
    },
    quickReplyNo: {
      btn: '唔係／無',
      ja: 'いいえ、違います（ありません）。',
      user: '唔係／無呀。',
    },
    quickReplyWritten: {
      btn: '想用筆談',
      ja: '日本語での会話が難しいため、筆談または画面の文字で案内をお願いします。',
      user: '唔該，我唔太識講日文，請用文字筆談或者翻譯畫面同我溝通。',
    },
    embeddedMapTitle: '診所附近迷你地圖',
    enterExamRoomBtn: '入咗診症室撳呢度（打開180度反轉面對面診症）',
  },

  'ko-KR': {
    step0CardBadge: 'Step 0–1: 일본 총무성 소방청 프로토콜 Ver.3 기반',
    step0CardTitle: 'AI 멀티모달 증상 트리아지 ＆ 스마트 병원 검색',
    step0CardDesc:
      '한국어 증상 입력 및 발진·약봉투 사진 업로드를 통해 일본 총무성 소방청 「응급도 판정 프로토콜 Ver.3(가정 자가 판단/전화 상담)」 기준으로 긴급도와 권장 진료과를 확인하고 주변 병원을 찾습니다.',
    step5DockBadge: 'Step 5: 당일 진료 모드',
    step5DockTitle: '접수 창구 제시 카드 · 준비물 체크 · 미니 지도',
    step5DockSubtitle: '일본어(ja-JP) + 한국어 2개국어 접수 제시 카드, 필담 버튼, 병원 미니 지도',
    step5OpenBtn: '당일 접수 카드 열기',
    step5CloseBtn: '닫기',

    step0Heading: 'Step 0: AI 멀티모달 증상 트리아지',
    step0Subheading:
      '질병 진단이나 병명 특정은 하지 않으며, 일본 총무성 소방청 「응급도 판정 프로토콜 Ver.3(가정 자가 판단/전화 상담)」에 근거해 진료과와 긴급도를 안내합니다.',
    step0ModeBadgeSuffix: '공식 가이드라인 기반 트리아지',
    protocolMasterBadge: '일본 총무성 소방청 프로토콜 Ver.3',
    step0AreaLabel: '희망 지역 (역 이름 / 지역명)',
    step0AreaPlaceholder: '예: 신주쿠역 주변, 도쿄역, 시부야',
    step0OriginLabel: '출발지 (길찾기용)',
    step0OriginPlaceholder: '예: 신주쿠역 (비워두면 현재 위치 사용)',
    step0SymptomsLabel: '증상 및 경과',
    step0SymptomsPlaceholder: '예: 어젯밤부터 38도 열이 나고 목이 아픕니다. 시판 해열제를 복용했습니다.',
    step0QuickTagsLabel: '빠른 증상 태그 (탭하여 추가):',
    step0ImageLabel: '사진 1장 업로드 (발진·환부·약수첩·시판약 패키지)',
    step0ImageHint: 'AI는 병명을 단정하지 않고 객관적인 외관 메모와 약품 성분명만 추출합니다(기기 내 임시 처리 · 서버 미저장).',
    step0ImageUploadBtn: '사진 선택',
    step0ImageRemoveBtn: '사진 삭제',
    step0FillStandardBtn: '일반 외래 예시 입력',
    step0FillEmergencyBtn: '응급 레드플래그 예시 테스트',
    step0RunTriageBtn: '공식 프로토콜로 긴급도·진료과 확인',
    step0RunningBtn: '공식 프로토콜 대조 중...',
    step0EditInputsBtn: '증상 · 입력 내용 수정하기',
    step0ValidationError: '증상을 입력하거나 빠른 증상 태그를 1개 이상 선택해 주세요',
    step0FollowUpHeading: '정확한 안내를 위한 추가 확인 질문 (최대 2문항)',
    step0FollowUpSubmitBtn: '답변 반영하여 다시 판정하기',
    step0FollowUpYes: '예',
    step0FollowUpNo: '아니요',
    step0FollowUpUnsure: '잘 모르겠음',
    step0FollowUpNotePlaceholder: '추가 설명이나 자세한 증상이 있으면 입력 (선택)',
    step0Disclaimer:
      '면책 고지: 본 기능은 의료 진단이나 병명 특정을 수행하지 않으며, 공적 응급도 판정 기준에 기반한 수진 안내입니다 (本機能は医療診断・病名の特定を行うものではなく、公的緊急度判定基準に基づく受診目安の案内です).',

    emergencyBannerTitle: '🚨 응급 위험 신호 감지 — 일반 예약 대신 즉시 구급 요청하세요',
    emergencyBannerSubtitle:
      '즉시 일본 구급차 119번 또는 응급상담 #7119로 연락하시고, 주변 사람에게 아래 2개국어 카드를 보여주세요.',
    emergencyCall119Btn: '119번 (구급차) 전화 걸기',
    emergencyCall7119Btn: '#7119 (응급 의료상담) 전화 걸기',
    emergencyParamedicCardTitle: '🚑 구급대원·주변인 제시용 2개국어 카드 (일본어 + 한국어)',
    emergencyParamedicCardHint: '말하기 어려울 때 이 화면을 그대로 구급대원이나 주변 직원에게 보여주세요.',
    emergencyResetBtn: '증상 · 입력 내용 수정하기',

    groundedBadgeLabel: '공식 응급도 판정 가이드라인 준거',
    officialProtocolSourceTitle:
      '일본 총무성 소방청 「응급도 판정 프로토콜 Ver.3(가정 자가 판단/전화 상담)」',
    sourceReferencesHeading: '공식 출처 및 PDF 자료 확인',
    sourcePdfGuideLabel: '응급 수진 가이드(가정 자가 판단) PDF',
    sourcePdfPhoneLabel: '전화 상담 프로토콜 PDF',
    sourceOfficialPageLabel: '일본 총무성 소방청 공식 페이지',
    recommendedDeptLabel: '확정된 권장 진료과',
    visualFindingsLabel: '이미지 객관적 소견 메모 (비진단)',
    proceedToSmartPlacesBtn: '다음: 희망 지역 · 진료 시간을 선택해 병원 찾기',

    smartPlacesHeading: 'Step 1: 스마트 병원 검색 ＆ 진료 시간 빠른 선택',
    smartPlacesTimeFilterLabel: '희망 진료 시간대 (원탭 필터):',
    filterEarliest: '최단 시간 (지금부터 가장 빠른 시간)',
    filterToday: '오늘 중',
    filterWeekday: '요일 지정',
    weekdays: ['월', '화', '수', '목', '금', '토', '일'],
    phoneLabel: '전화번호',
    hoursLabel: '진료시간',
    addressLabel: '주소',

    receptionCardTitle: '🪪 병원 접수 창구 제시 카드 (큰 글씨 · 고대비 2개국어)',
    receptionCardSubtitle: '접수 창구 직원에게 이 화면을 보여주세요 (상단: 병원 일본어 ja-JP / 하단: 한국어)',
    hospitalLangBadge: '🏥 병원 창구용 (日本語 / ja-JP)',
    patientLangBadge: '👤 환자 확인용 (한국어 / ko-KR)',
    checklistTitle: '내원 전 준비물 체크리스트 (탭하여 체크)',
    checklistItems: [
      { id: 'insurance', ja: '健康保険証（または資格確認書・海外旅行保険証）', user: '일본 건강보험증(또는 자격확인서 / 관광객은 해외여행자보험 증서)' },
      { id: 'id_card', ja: '本人確認書類（パスポート・在留カード）', user: '여권 원본 또는 재류카드 (미가입·자비 진료 시 여권 필수)' },
      { id: 'med_book', ja: 'お薬手帳・現在服用中の薬', user: '약수첩(お薬手帳) 또는 현재 복용 중인 약·약봉투' },
      { id: 'payment', ja: '現金・クレジットカード', user: '엔화 현금(현금만 받는 의원 대비) 및 신용카드' },
      { id: 'referral', ja: '診察券・紹介状（お持ちの方）', user: '진찰권 · 진료의뢰서 (소지 시)' },
    ],
    quickCounterTitle: '창구 질문 원탭 답변 (확대 표시 + 일본어 음성 재생)',
    quickReplyYes: {
      btn: '네, 맞습니다',
      ja: 'はい、そうです。',
      user: '네, 맞습니다.',
    },
    quickReplyNo: {
      btn: '아니요 / 없습니다',
      ja: 'いいえ、違います（ありません）。',
      user: '아니요, 아닙니다 (없습니다).',
    },
    quickReplyWritten: {
      btn: '필담 희망',
      ja: '日本語での会話が難しいため、筆談または画面の文字で案内をお願いします。',
      user: '일본어 회화가 어려우니 필담이나 번역 화면으로 안내해 주세요.',
    },
    embeddedMapTitle: '병원 주변 미니 지도',
    enterExamRoomBtn: '진료실 입장 시 클릭 (180도 반전 대면 진료 열기)',
  },

  'fr-FR': {
    step0CardBadge: 'Step 0–1 : Protocole officiel FDMA Ver.3',
    step0CardTitle: 'Triage IA Multimodal & Recherche intelligente de cliniques',
    step0CardDesc:
      'Évaluez le degré d’urgence et la spécialité recommandée selon le protocole officiel FDMA « Protocole d’évaluation de l’urgence Ver.3 (Auto-évaluation / Conseil téléphonique) » (avec photo d’éruption ou de médicament), puis trouvez une clinique.',
    step5DockBadge: 'Step 5 : Mode Visite le jour même',
    step5DockTitle: 'Carte d’accueil bilingue · Liste des effets · Mini-carte',
    step5DockSubtitle: 'Carte bilingue japonais (ja-JP) + français, réponses en 1 clic et carte intégrée',
    step5OpenBtn: 'Ouvrir la carte d’accueil',
    step5CloseBtn: 'Réduire',

    step0Heading: 'Step 0 : Triage IA multimodal des symptômes',
    step0Subheading:
      'Aucun diagnostic médical n’est posé. L’urgence et la spécialité recommandée s’appuient strictement sur le protocole officiel FDMA Ver.3 (Auto-évaluation / Conseil téléphonique).',
    step0ModeBadgeSuffix: 'Triage fondé sur le protocole officiel',
    protocolMasterBadge: 'Protocole FDMA Ver.3',
    step0AreaLabel: 'Quartier / Gare souhaités',
    step0AreaPlaceholder: 'ex. Gare de Shinjuku, Gare de Tokyo, Shibuya',
    step0OriginLabel: 'Point de départ pour l’itinéraire',
    step0OriginPlaceholder: 'ex. Gare de Shinjuku (vide = Position actuelle)',
    step0SymptomsLabel: 'Symptômes & évolution',
    step0SymptomsPlaceholder:
      'ex. Fièvre à 38 °C et mal de gorge depuis hier soir. Prise d’un antipyrétique en vente libre.',
    step0QuickTagsLabel: 'Étiquettes rapides de symptômes (appuyez pour ajouter) :',
    step0ImageLabel: 'Joindre 1 photo (éruption, zone touchée, boîte de médicament)',
    step0ImageHint:
      'L’IA extrait uniquement l’aspect objectif ou le nom des substances actives — aucun diagnostic (traitement local · aucune sauvegarde serveur).',
    step0ImageUploadBtn: 'Choisir une photo',
    step0ImageRemoveBtn: 'Supprimer la photo',
    step0FillStandardBtn: 'Exemple de consultation courante',
    step0FillEmergencyBtn: 'Tester l’alerte d’urgence (119)',
    step0RunTriageBtn: 'Vérifier l’urgence et la spécialité (Protocole officiel)',
    step0RunningBtn: 'Vérification des protocoles officiels...',
    step0EditInputsBtn: 'Modifier les symptômes saisis',
    step0ValidationError: 'Veuillez saisir vos symptômes ou sélectionner au moins une étiquette rapide.',
    step0FollowUpHeading: 'Questions complémentaires (max. 2)',
    step0FollowUpSubmitBtn: 'Mettre à jour l’évaluation',
    step0FollowUpYes: 'Oui',
    step0FollowUpNo: 'Non',
    step0FollowUpUnsure: 'Je ne sais pas',
    step0FollowUpNotePlaceholder: 'Précisions ou détails facultatifs',
    step0Disclaimer:
      'Avertissement : cette fonction ne constitue pas un diagnostic médical ; elle fournit une orientation basée sur les critères publics d’urgence au Japon (本機能は医療診断・病名の特定を行うものではなく、公的緊急度判定基準に基づく受診目安の案内です).',

    emergencyBannerTitle: '🚨 Signe d’urgence vitale détecté — Appelez immédiatement les secours',
    emergencyBannerSubtitle:
      'Appelez immédiatement le 119 (ambulance au Japon) ou le #7119 (conseil médical d’urgence) et montrez la carte bilingue ci-dessous.',
    emergencyCall119Btn: 'Appeler le 119 (Ambulance)',
    emergencyCall7119Btn: 'Appeler le #7119 (Orientation médicale)',
    emergencyParamedicCardTitle: '🚑 Carte bilingue pour les secours (Japonais + Français)',
    emergencyParamedicCardHint:
      'Montrez directement cet écran aux ambulanciers ou aux personnes autour de vous.',
    emergencyResetBtn: 'Modifier les symptômes saisis',

    groundedBadgeLabel: 'Basé sur le protocole officiel de triage',
    officialProtocolSourceTitle:
      'FDMA « Protocole d’évaluation de l’urgence Ver.3 (Auto-évaluation / Conseil téléphonique) »',
    sourceReferencesHeading: 'Consulter les sources officielles et PDF',
    sourcePdfGuideLabel: 'Guide des urgences (Auto-évaluation) PDF',
    sourcePdfPhoneLabel: 'Protocole de conseil téléphonique PDF',
    sourceOfficialPageLabel: 'Page officielle du FDMA (Japonais)',
    recommendedDeptLabel: 'Spécialité médicale recommandée',
    visualFindingsLabel: 'Observations visuelles objectives (sans diagnostic)',
    proceedToSmartPlacesBtn: 'Suivant : Choisir le quartier et l’horaire pour chercher une clinique',

    smartPlacesHeading: 'Step 1 : Recherche intelligente de cliniques & Créneaux rapides',
    smartPlacesTimeFilterLabel: 'Créneau souhaité (filtre en 1 clic) :',
    filterEarliest: 'Au plus tôt (dès maintenant)',
    filterToday: 'Aujourd’hui',
    filterWeekday: 'Par jour',
    weekdays: ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'],
    phoneLabel: 'Téléphone',
    hoursLabel: 'Horaires',
    addressLabel: 'Adresse',

    receptionCardTitle: '🪪 Carte de présentation à l’accueil (Grand format · Bilingue)',
    receptionCardSubtitle:
      'Montrez cet écran à l’accueil de la clinique (Haut : japonais ja-JP pour l’hôpital / Bas : français)',
    hospitalLangBadge: '🏥 Pour l’accueil de la clinique (日本語 / ja-JP)',
    patientLangBadge: '👤 Votre langue (Français / fr-FR)',
    checklistTitle: 'Liste des documents et effets à apporter (cochez)',
    checklistItems: [
      {
        id: 'insurance',
        ja: '健康保険証（または資格確認書・海外旅行保険証）',
        user: 'Carte d’assurance maladie japonaise (ou attestation d’éligibilité / contrat d’assurance voyage)',
      },
      {
        id: 'id_card',
        ja: '本人確認書類（パスポート・在留カード）',
        user: 'Passeport original ou Carte de résident (passeport requis pour les visiteurs)',
      },
      {
        id: 'med_book',
        ja: 'お薬手帳・現在服用中の薬',
        user: 'Carnet de médicaments (Okusuri Techō) ou boîtes de traitements actuels',
      },
      {
        id: 'payment',
        ja: '現金・クレジットカード',
        user: 'Espèces en yens (certaines cliniques n’acceptent pas les cartes) & Carte bancaire',
      },
      {
        id: 'referral',
        ja: '診察券・紹介状（お持ちの方）',
        user: 'Carte de patient / Lettre de recommandation médicale (si applicable)',
      },
    ],
    quickCounterTitle: 'Réponses rapides au guichet (Affichage grand format + Voix JP)',
    quickReplyYes: {
      btn: 'Oui',
      ja: 'はい、そうです。',
      user: 'Oui, c’est exact.',
    },
    quickReplyNo: {
      btn: 'Non',
      ja: 'いいえ、違います（ありません）。',
      user: 'Non, ce n’est pas le cas / Je n’en ai pas.',
    },
    quickReplyWritten: {
      btn: 'Par écrit SVP',
      ja: '日本語での会話が難しいため、筆談または画面の文字で案内をお願いします。',
      user: 'Veuillez communiquer avec moi par écrit ou via l’écran de traduction.',
    },
    embeddedMapTitle: 'Mini-carte des environs de la clinique',
    enterExamRoomBtn: 'Entrée en salle d’examen : Ouvrir le mode face-à-face 180°',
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
  { id: 'orthopedics', labelJa: '整形外科', labelEn: 'Orthopedics' },
  { id: 'surgery', labelJa: '外科', labelEn: 'Surgery' },
  { id: 'ent', labelJa: '耳鼻咽喉科', labelEn: 'ENT' },
  { id: 'dermatology', labelJa: '皮膚科', labelEn: 'Dermatology' },
  { id: 'pediatrics', labelJa: '小児科', labelEn: 'Pediatrics' },
  { id: 'ophthalmology', labelJa: '眼科', labelEn: 'Ophthalmology' },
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
    consultAllergyMemo: '',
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
    consultAllergyMemo: '',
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
  'fr-FR': {
    symptoms:
      'J’ai 38 °C de fièvre, mal à la gorge et une légère rougeur sur le bras depuis hier soir.',
    emergencySymptoms:
      'Douleur thoracique intense et essoufflement sévère apparus il y a 10 minutes avec sueurs froides.',
    area: 'Autour de la gare de Shinjuku',
    origin: 'Gare de Shinjuku',
  },
};

export function getDepartmentLabel(
  choice: DepartmentChoice,
  lang: UserLanguage,
  locale?: SupportedLocale,
): string {
  if (locale && DEPARTMENT_LABELS_5[choice]?.[locale]) {
    return DEPARTMENT_LABELS_5[choice][locale];
  }
  const found =
    DEPARTMENT_OPTIONS.find((item) => item.id === choice) ??
    DEPARTMENT_OPTIONS.find((item) => item.id === 'ai_auto') ??
    DEPARTMENT_OPTIONS[0];
  return lang === 'en' ? found.labelEn : found.labelJa;
}

/**
 * 症状・外傷・推奨診療科名テキストから Step 1 の診療科チップIDを自動推定する。
 * 「整形外科」を「外科」より先に判定し、誤って外科へ吸われないよう制御する。
 */
export function inferDepartmentChoiceFromSymptoms(
  text: string,
): Exclude<DepartmentChoice, 'ai_auto'> | null {
  const s = text.trim();
  if (!s) return null;
  if (
    /整形外科|骨|折った|折れた|骨折|ひび|ヒビ|捻挫|ねんざ|打撲|打ち身|脱臼|怪我|けが|ケガ|切り傷|やけど|火傷|歩けない|立てない|腰痛|腰が痛|関節|膝が痛|足首|突き指|外傷|fracture|broken|broke\s+my|sprain|bruise|dislocation|orthopedic|can(?:'|’)?t\s+walk|cannot\s+walk|joint\s+pain|back\s+pain|扭伤|挫伤|摔伤|关节痛|拗柴|撞親|整親|行唔到|骨裂|골절|뼈|부러|삠|접질|타박상|관절|요통|entorse|luxation|blessure/i.test(
      s,
    )
  ) {
    return 'orthopedics';
  }
  if (
    /眼科|目の痛み|目が痛|目が赤|目がかゆ|充血|目やに|ものもらい|かすみ目|視界|視力|コンタクト|eye\s+pain|red\s+eye|blurry\s+vision|ophthalmolog|stye|眼痛|眼红|眼紅|눈\s*통증|충혈|안과|ophtalmolog|œil\s+rouge/i.test(
      s,
    )
  ) {
    return 'ophthalmology';
  }
  if (/外科|縫合|抜糸|おでき|粉瘤|surgery|surgical|chirurgie|외과/i.test(s)) {
    return 'surgery';
  }
  if (
    /小児|子ども|子供|赤ちゃん|幼児|娘|息子|child|kid|baby|toddler|pediatr|pédiatr|儿科|兒科|小孩|小朋友|소아|아이|아기/i.test(
      s,
    )
  ) {
    return 'pediatrics';
  }
  if (
    /耳鼻|咽頭|喉|のど|扁桃|耳鳴|耳が痛|鼻づまり|鼻炎|めまい|\bent\b|otolaryng|\borl\b|throat|earache|sinus|tonsil|vertigo|dizziness|耳鼻喉|嗓子|喉嚨|咽喉|이비인후|인후통|목이\s*아/i.test(
      s,
    )
  ) {
    return 'ent';
  }
  if (
    /皮膚|皮疹|発疹|湿疹|かゆみ|かゆい|じんましん|蕁麻疹|水ぶくれ|虫刺され|赤い斑点|発赤|dermat|rash|eczema|hives|itch|skin|éruption|démangeaison|皮肤|皮疹|红疹|瘙痒|紅疹|痕癢|피부|발진|두드러기|가려움/i.test(
      s,
    )
  ) {
    return 'dermatology';
  }
  if (
    /内科|発熱|微熱|高熱|37度|38度|39度|熱があ|熱が出|咳|せき|痰|腹痛|胃痛|お腹が痛|吐き気|嘔吐|下痢|頭痛|だるい|倦怠感|風邪|internal\s+medicine|fever|cough|stomach|abdom|nausea|diarrhea|headache|cold|flu|发烧|咳嗽|腹痛|胃痛|發燒|肚痛|발열|기침|복통|fièvre|toux/i.test(
      s,
    )
  ) {
    return 'internal';
  }
  return null;
}

/**
 * 既存の suggestedIntent 末尾に付与済みの希望日時文（「希望日時は…です。」「受診希望日時は…です」「Preferred times: …」等）を除去し、
 * Step 3 発信前確認画面での文言二重連結バグを防止する。
 */
export function stripTrailingPreferredTimes(text: string): string {
  let cleaned = text.trim();
  if (!cleaned) return '';

  const patterns: readonly RegExp[] = [
    /[。．.]?\s*(?:受診)?希望日時は[、,\s]*[^。.]*[。．.]?\s*$/u,
    /\s*Preferred times:\s*.*$/iu,
    /[。.]?\s*(?:期望|希望)就诊时间[：:][^。.]*[。.]?\s*$/u,
    /[。.]?\s*希望應診時間[：:][^。.]*[。.]?\s*$/u,
    /[.]?\s*희망 진료 일시[：:][^.]+[.]?\s*$/u,
    /[.]?\s*Créneaux souhaités\s*:.*$/iu,
  ];

  let changed = true;
  while (changed) {
    changed = false;
    for (const pattern of patterns) {
      const next = cleaned.replace(pattern, '').trim();
      if (next !== cleaned) {
        cleaned = next;
        changed = true;
      }
    }
  }
  return cleaned;
}

const EARLIEST_SLOT_PATTERN =
  /^(?:⚡\s*)?(?:最短(?:（.*）|\(.*\)|で空いている日時)?|Earliest available(?:\s+slot(?:\s+from\s+now)?)?|最快可约时间.*|最早可约的时间|最快可約時間.*|最早有位嘅時間|최단 시간.*|가장 빠른 (?:가능 )?시간|Au plus tôt.*)$/iu;

const TODAY_SLOT_PATTERN =
  /^(?:📅\s*)?(?:今日中(?:（.*）|\(.*\))?|本日中(?:（.*）|\(.*\))?|Within Today.*|今天之内.*|今日之內.*|오늘 중.*|Aujourd[’']hui\s*\(consultation le jour même\))$/iu;

function normalizeJapaneseSlotItem(slot: string): string {
  const trimmed = slot.trim();
  if (EARLIEST_SLOT_PATTERN.test(trimmed)) {
    return '本日これから最短で受診可能な時間帯';
  }
  if (TODAY_SLOT_PATTERN.test(trimmed)) {
    return '本日中';
  }
  const stripped = trimmed.replace(/\s*希望$/u, '').trim();
  const alreadyNaturalJa =
    (/[\u3040-\u30ff]/.test(stripped) ||
      /(?:今日|本日|明日|明後日|午前|午後|終日|月曜|火曜|水曜|木曜|金曜|土曜|日曜|\d{1,2}時)/.test(
        stripped,
      )) &&
    !hasNonJapaneseTextForHospitalSpeech(stripped);
  if (alreadyNaturalJa) {
    return stripped;
  }
  const localizedJa = localizePreferredSlot(stripped, 'ja-JP');
  if (localizedJa && !hasNonJapaneseTextForHospitalSpeech(localizedJa)) {
    return localizedJa;
  }
  const parsed = parsePreferredSlot(stripped);
  if (parsed.normalizedJa && !hasNonJapaneseTextForHospitalSpeech(parsed.normalizedJa)) {
    return parsed.normalizedJa;
  }
  return '本日これから最短で受診可能な時間帯';
}

/**
 * 選択された希望タイミング（最短／今日中／曜日指定／第1〜第3希望）を自然な日本語敬語文に整形する。
 */
export function formatJapanesePreferredTimesSentence(slots: readonly string[]): string {
  const filled = slots.map((s) => s.trim()).filter(Boolean);
  if (filled.length === 0) return '';

  if (filled.length === 1) {
    if (EARLIEST_SLOT_PATTERN.test(filled[0])) {
      return '希望日時は、本日これから最短で受診可能な時間帯を希望します。';
    }
    if (TODAY_SLOT_PATTERN.test(filled[0])) {
      return '希望日時は、本日中の受診を希望します。';
    }
  }

  const slotLabelsJa = filled
    .map((slot, idx) => `第${idx + 1}希望が${normalizeJapaneseSlotItem(slot)}`)
    .join('、');
  return normalizeSentencePunctuation(`希望日時は、${slotLabelsJa}です。`, 'ja-JP');
}

const SPECIFIC_WEEKDAY_OR_FUTURE_RE =
  /(?:月|火|水|木|金|土|日)曜(?:日)?|来週|明日|明後日|\d{1,2}\s*[月/]\s*\d{1,2}|\b(?:mon(?:day)?|tue(?:sday)?|wed(?:nesday)?|thu(?:rsday)?|fri(?:day)?|sat(?:urday)?|sun(?:day)?|tomorrow|next\s+week)\b|(?:星期[一二三四五六日天]|周[一二三四五六日末]|明天|后天|下周)|(?:禮拜[一二三四五六日]|聽日|後日|下星期)|(?:월|화|수|목|금|토|일)요일|\b(?:월|화|수|목|금|토|일)\s*(?:오전|오후|종일)|내일|모레|\b(?:lun(?:di)?|mar(?:di)?|mer(?:credi)?|jeu(?:di)?|ven(?:dredi)?|sam(?:edi)?|dim(?:anche)?|demain)\b/iu;

function stripSameDayAppointmentPhrase(text: string): string {
  return text
    .replace(
      /今日(?:中)?(?:に|で)?(受診できる|受診したい|診てもらいたい|みてもらいたい|予約したい)/gu,
      '$1',
    )
    .replace(/本日(?:中)?(?:に|の)?(受診|予約)/gu, '$1')
    .replace(/\b(appointment|visit|be seen|consult)\s+(?:for\s+)?today\b/giu, '$1')
    .replace(/今天(?:之内)?(?:可以)?(?=(?:就诊|看诊|预约))/gu, '')
    .replace(/今日(?:之內)?(?:可唔可以)?(?=(?:睇醫生|求診|預約))/gu, '')
    .replace(/오늘\s*(?:중\s*)?(?=(?:진료|예약))/gu, '')
    .replace(/\b(consulter|rendez-vous)\s+aujourd[’']hui\b/giu, '$1')
    .trim();
}

function isSuggestedIntentCompatibleWithLocale(
  suggested: string,
  locale: SupportedLocale,
): boolean {
  const s = suggested.trim();
  if (!s) return false;
  switch (locale) {
    case 'ja-JP':
      return hasJapaneseKana(s) && !hasNonJapaneseTextForHospitalSpeech(s);
    case 'en-US':
      return (
        !hasJapaneseKana(s) &&
        !/[\u4e00-\u9fff\uAC00-\uD7AF]/u.test(s) &&
        !/[àâäçéèêëîïôöùûüÿœæÀÂÄÇÉÈÊËÎÏÔÖÙÛÜŸŒÆ]/.test(s) &&
        !/\b(?:souhaite|souhaiterais|rendez-vous|créneaux)\b/i.test(s)
      );
    case 'cmn-Hans-CN':
    case 'yue-Hant-HK':
      return !hasJapaneseKana(s) && !/[\uAC00-\uD7AF]/.test(s) && /[\u4e00-\u9fff]/.test(s);
    case 'ko-KR':
      return !hasJapaneseKana(s) && /[\uAC00-\uD7AF]/.test(s);
    case 'fr-FR':
      return (
        !hasJapaneseKana(s) &&
        !/[\u4e00-\u9fff\uAC00-\uD7AF]/u.test(s) &&
        !/\b(?:I would like|Preferred times?|first-visit appointment|general consultation)\b/i.test(
          s,
        )
      );
  }
}

export function buildWizardOpeningMessage(input: {
  symptoms: string;
  department: DepartmentChoice;
  preferredSlots: readonly string[];
  suggestedIntent?: string;
  lang: UserLanguage;
  locale?: SupportedLocale;
}): string {
  const effectiveLocale: SupportedLocale =
    input.locale ?? (input.lang === 'en' ? 'en-US' : 'ja-JP');

  const rawFilledSlots = input.preferredSlots.map((s) => s.trim()).filter(Boolean);
  const localizedSlots = rawFilledSlots
    .map((slot) => localizePreferredSlot(slot, effectiveLocale))
    .filter(Boolean);
  const isSpecificScheduleSlots =
    localizedSlots.length > 0 &&
    localizedSlots.some((s) => SPECIFIC_WEEKDAY_OR_FUTURE_RE.test(s)) &&
    !localizedSlots.some(
      (s) =>
        EARLIEST_SLOT_PATTERN.test(s) ||
        TODAY_SLOT_PATTERN.test(s) ||
        /今日|today|今天|오늘|aujourd/iu.test(s),
    );
  const deptOption = DEPARTMENT_OPTIONS.find((d) => d.id === input.department);
  const rawSuggested = input.suggestedIntent
    ? stripTrailingPreferredTimes(input.suggestedIntent)
    : '';
  const compatibleSuggested = isSuggestedIntentCompatibleWithLocale(
    rawSuggested,
    effectiveLocale,
  )
    ? rawSuggested
    : '';
  const cleanedSuggested = (isSpecificScheduleSlots
    ? stripSameDayAppointmentPhrase(compatibleSuggested)
    : compatibleSuggested
  )
    .replace(/[。．.！!？?]+$/gu, '')
    .trim();

  const rawSymptoms = stripTrailingPreferredTimes(input.symptoms);
  const convertedSymptoms = rawSymptoms
    ? translateSymptomsToLocaleFallback(rawSymptoms, effectiveLocale)
    : '';
  const cleanedSymptoms = (isSpecificScheduleSlots
    ? stripSameDayAppointmentPhrase(convertedSymptoms)
    : convertedSymptoms
  )
    .replace(/[。．.！!？?]+$/gu, '')
    .trim();

  if (effectiveLocale === 'cmn-Hans-CN') {
    const deptCn =
      input.department !== 'ai_auto'
        ? DEPARTMENT_LABELS_5[input.department]['cmn-Hans-CN']
        : '综合门诊';
    const baseCn = cleanedSuggested
      ? `${cleanedSuggested}。`
      : cleanedSymptoms
        ? `我想预约初诊（${deptCn}）：${cleanedSymptoms}。`
        : `我想预约${deptCn}初诊：${CARE_EXAMPLES_5['cmn-Hans-CN'].symptoms}`;
    if (localizedSlots.length === 0) {
      return normalizeSentencePunctuation(baseCn, 'cmn-Hans-CN');
    }
    const slotSentenceCn =
      localizedSlots.length === 1 && EARLIEST_SLOT_PATTERN.test(localizedSlots[0])
        ? '期望就诊时间：希望预约今天起最早可看诊的时段。'
        : localizedSlots.length === 1 && TODAY_SLOT_PATTERN.test(localizedSlots[0])
          ? '期望就诊时间：希望今天之内就诊。'
          : `期望就诊时间：${localizedSlots
              .map((slot, idx) => `第${idx + 1}志愿为${slot}`)
              .join('、')}。`;
    return normalizeSentencePunctuation(
      `${baseCn.replace(/[。．.！!？?]+$/gu, '')}。${slotSentenceCn}`,
      'cmn-Hans-CN',
    );
  }

  if (effectiveLocale === 'yue-Hant-HK') {
    const deptHk =
      input.department !== 'ai_auto'
        ? DEPARTMENT_LABELS_5[input.department]['yue-Hant-HK']
        : '普通門診';
    const baseHk = cleanedSuggested
      ? `${cleanedSuggested}。`
      : cleanedSymptoms
        ? `我想預約初診（${deptHk}）：${cleanedSymptoms}。`
        : `我想預約${deptHk}初診：${CARE_EXAMPLES_5['yue-Hant-HK'].symptoms}`;
    if (localizedSlots.length === 0) {
      return normalizeSentencePunctuation(baseHk, 'yue-Hant-HK');
    }
    const slotSentenceHk =
      localizedSlots.length === 1 && EARLIEST_SLOT_PATTERN.test(localizedSlots[0])
        ? '希望應診時間：希望預約由今日起最早有位嘅時段。'
        : localizedSlots.length === 1 && TODAY_SLOT_PATTERN.test(localizedSlots[0])
          ? '希望應診時間：希望今日之內睇醫生。'
          : `希望應診時間：${localizedSlots
              .map((slot, idx) => `第${idx + 1}選擇係${slot}`)
              .join('、')}。`;
    return normalizeSentencePunctuation(
      `${baseHk.replace(/[。．.！!？?]+$/gu, '')}。${slotSentenceHk}`,
      'yue-Hant-HK',
    );
  }

  if (effectiveLocale === 'ko-KR') {
    const deptKo =
      input.department !== 'ai_auto'
        ? DEPARTMENT_LABELS_5[input.department]['ko-KR']
        : '일반 외래';
    const baseKo = cleanedSuggested
      ? `${cleanedSuggested}.`
      : cleanedSymptoms
        ? `초진 예약을 부탁드립니다 (${deptKo}): ${cleanedSymptoms}.`
        : `초진 예약을 부탁드립니다 (${deptKo}): ${CARE_EXAMPLES_5['ko-KR'].symptoms}`;
    if (localizedSlots.length === 0) {
      return normalizeSentencePunctuation(baseKo, 'ko-KR');
    }
    const slotSentenceKo =
      localizedSlots.length === 1 && EARLIEST_SLOT_PATTERN.test(localizedSlots[0])
        ? '희망 진료 일시: 오늘부터 가장 빠른 진료 가능 시간대를 희망합니다.'
        : localizedSlots.length === 1 && TODAY_SLOT_PATTERN.test(localizedSlots[0])
          ? '희망 진료 일시: 오늘 중 진료를 희망합니다.'
          : `희망 진료 일시: ${localizedSlots
              .map((slot, idx) => `${idx + 1}순위는 ${slot}`)
              .join(', ')}입니다.`;
    return normalizeSentencePunctuation(
      `${baseKo.replace(/[。．.！!？?]+$/gu, '')}. ${slotSentenceKo}`,
      'ko-KR',
    );
  }

  if (effectiveLocale === 'fr-FR') {
    const deptFr =
      input.department !== 'ai_auto'
        ? DEPARTMENT_LABELS_5[input.department]['fr-FR']
        : 'consultation générale';
    const baseFr = cleanedSuggested
      ? `${cleanedSuggested}.`
      : cleanedSymptoms
        ? `Je souhaite prendre un premier rendez-vous (${deptFr}) : ${cleanedSymptoms}.`
        : `Je souhaite prendre un premier rendez-vous (${deptFr}) : ${CARE_EXAMPLES_5['fr-FR'].symptoms}`;
    if (localizedSlots.length === 0) {
      return normalizeSentencePunctuation(baseFr, 'fr-FR');
    }
    const slotSentenceFr =
      localizedSlots.length === 1 && EARLIEST_SLOT_PATTERN.test(localizedSlots[0])
        ? 'Créneaux souhaités : Dès que possible aujourd’hui (premier créneau disponible).'
        : localizedSlots.length === 1 && TODAY_SLOT_PATTERN.test(localizedSlots[0])
          ? 'Créneaux souhaités : Dans la journée d’aujourd’hui.'
          : `Créneaux souhaités : ${localizedSlots
              .map((slot, idx) => `${idx === 0 ? '1er' : `${idx + 1}e`} choix : ${slot}`)
              .join(', ')}.`;
    return normalizeSentencePunctuation(
      `${baseFr.replace(/[。．.！!？?]+$/gu, '')}. ${slotSentenceFr}`,
      'fr-FR',
    );
  }

  if (effectiveLocale === 'en-US' || input.lang === 'en') {
    const baseEnRaw =
      cleanedSuggested ||
      (cleanedSymptoms
        ? `I would like to book a first-visit appointment (${
            input.department !== 'ai_auto' && deptOption ? deptOption.labelEn : 'general consultation'
          }): ${cleanedSymptoms}.`
        : CARE_EXAMPLES.en.setupOpeningMessage);
    const baseEn = `${baseEnRaw.replace(/[。．.！!？?]+$/gu, '')}.`;
    if (localizedSlots.length === 0) {
      return normalizeSentencePunctuation(baseEn, 'en-US');
    }
    if (localizedSlots.length === 1 && EARLIEST_SLOT_PATTERN.test(localizedSlots[0])) {
      return normalizeSentencePunctuation(
        `${baseEn} Preferred times: As soon as possible today (earliest available slot).`,
        'en-US',
      );
    }
    if (localizedSlots.length === 1 && TODAY_SLOT_PATTERN.test(localizedSlots[0])) {
      return normalizeSentencePunctuation(
        `${baseEn} Preferred times: Any available slot within today.`,
        'en-US',
      );
    }
    const slotLabels = localizedSlots.map((slot, idx) => `#${idx + 1} ${slot}`).join(', ');
    return normalizeSentencePunctuation(`${baseEn} Preferred times: ${slotLabels}.`, 'en-US');
  }

  const deptPrefix =
    input.department !== 'ai_auto' && deptOption ? `${deptOption.labelJa}の` : '';
  const baseJa =
    cleanedSuggested ||
    (cleanedSymptoms
      ? `${cleanedSymptoms}のため、${deptPrefix}初診予約をお願いしたいです。`
      : CARE_EXAMPLES.ja.setupOpeningMessage);
  if (localizedSlots.length === 0) {
    return normalizeSentencePunctuation(
      `${baseJa.replace(/[。．.！!？?]+$/gu, '')}。`,
      'ja-JP',
    );
  }
  const naturalSlotJa = formatJapanesePreferredTimesSentence(localizedSlots);
  return normalizeSentencePunctuation(
    `${baseJa.replace(/[。．.！!？?]+$/gu, '')}。${naturalSlotJa}`,
    'ja-JP',
  );
}

export function getCustomPhraseErrorLabel(
  problem: 'empty' | 'too_long' | 'duplicate' | 'full',
  lang: UserLanguage,
  locale?: SupportedLocale,
): string {
  const effectiveLocale = locale ?? (lang === 'en' ? 'en-US' : 'ja-JP');
  switch (effectiveLocale) {
    case 'cmn-Hans-CN':
      switch (problem) {
        case 'empty':
          return '请输入常用语句。';
        case 'too_long':
          return `请控制在 ${MAX_PATIENT_TEXT_LENGTH} 字以内。`;
        case 'duplicate':
          return '该语句已经保存过了。';
        case 'full':
          return `最多可保存 ${MAX_CUSTOM_PHRASES} 条，请先删除不常用的语句。`;
      }
      break;
    case 'yue-Hant-HK':
      switch (problem) {
        case 'empty':
          return '請輸入常用句子。';
        case 'too_long':
          return `請保持喺 ${MAX_PATIENT_TEXT_LENGTH} 字以內。`;
        case 'duplicate':
          return '呢句已經儲存咗。';
        case 'full':
          return `最多只可以儲存 ${MAX_CUSTOM_PHRASES} 句，請先刪除唔用嘅句子。`;
      }
      break;
    case 'ko-KR':
      switch (problem) {
        case 'empty':
          return '문구를 입력해 주세요.';
        case 'too_long':
          return `${MAX_PATIENT_TEXT_LENGTH}자 이내로 입력해 주세요.`;
        case 'duplicate':
          return '이미 저장된 문구입니다.';
        case 'full':
          return `최대 ${MAX_CUSTOM_PHRASES}개까지 등록할 수 있습니다. 사용하지 않는 문구를 먼저 삭제해 주세요.`;
      }
      break;
    case 'fr-FR':
      switch (problem) {
        case 'empty':
          return 'Veuillez saisir une phrase.';
        case 'too_long':
          return `Veuillez limiter le texte à ${MAX_PATIENT_TEXT_LENGTH} caractères.`;
        case 'duplicate':
          return 'Cette phrase est déjà enregistrée.';
        case 'full':
          return `Vous pouvez enregistrer jusqu’à ${MAX_CUSTOM_PHRASES} phrases. Supprimez d’abord celles inutilisées.`;
      }
      break;
    case 'en-US':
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
      break;
    case 'ja-JP':
    default:
      break;
  }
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

export function getVoiceLabel(
  voice: SpeechVoice,
  lang: UserLanguage,
  locale?: SupportedLocale,
): string {
  const effectiveLocale = locale ?? (lang === 'en' ? 'en-US' : 'ja-JP');
  switch (effectiveLocale) {
    case 'cmn-Hans-CN':
      return voice === 'female' ? '女声（温和清晰）' : '男声（沉稳清晰）';
    case 'yue-Hant-HK':
      return voice === 'female' ? '女聲' : '男聲';
    case 'ko-KR':
      return voice === 'female' ? '여성 음성' : '남성 음성';
    case 'fr-FR':
      return voice === 'female' ? 'Voix féminine' : 'Voix masculine';
    case 'en-US':
      return voice === 'female' ? 'Female Voice' : 'Male Voice';
    case 'ja-JP':
    default:
      return lang === 'en'
        ? voice === 'female'
          ? 'Female Voice'
          : 'Male Voice'
        : voice === 'female'
        ? '女性の声'
        : '男性の声';
  }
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
      textJa: 'はい、お願いします',
    },
    {
      id: 'wait-moment',
      label: '少しお待ちください',
      textJa: '少しお待ちください',
    },
    {
      id: 'using-tts',
      label: 'テキスト読み上げで通話しています',
      textJa: 'テキスト読み上げで通話しています',
    },
  ],
  en: [
    {
      id: 'yes-please',
      label: 'Yes, please',
      textJa: 'はい、お願いします',
      textEn: 'Yes, please',
    },
    {
      id: 'wait-moment',
      label: 'One moment, please',
      textJa: '少しお待ちください',
      textEn: 'One moment, please',
    },
    {
      id: 'using-tts',
      label: 'Using text-to-speech voice',
      textJa: 'テキスト読み上げで通話しています',
      textEn: 'Using text-to-speech voice',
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
      japaneseText: 'はい',
      englishText: 'Yes',
    },
    {
      id: 'no',
      label: 'いいえ',
      japaneseText: 'いいえ',
      englishText: 'No',
    },
    {
      id: 'understood',
      label: 'わかりました',
      japaneseText: 'わかりました',
      englishText: 'Understood',
    },
    {
      id: 'slowly',
      label: '少しゆっくり話してください',
      japaneseText: '少しゆっくり話してください',
      englishText: 'Please speak a little more slowly',
    },
    {
      id: 'allergy',
      label: '薬のアレルギーがあります',
      japaneseText: '薬のアレルギーがあります',
      englishText: 'I have a medication allergy',
    },
  ],
  en_ja: [
    {
      id: 'yes',
      label: 'Yes',
      japaneseText: 'はい',
      englishText: 'Yes',
    },
    {
      id: 'no',
      label: 'No',
      japaneseText: 'いいえ',
      englishText: 'No',
    },
    {
      id: 'understood',
      label: 'Understood',
      japaneseText: 'わかりました',
      englishText: 'Understood',
    },
    {
      id: 'slowly',
      label: 'Please speak a little more slowly',
      japaneseText: '少しゆっくり話してください',
      englishText: 'Please speak a little more slowly',
    },
    {
      id: 'allergy',
      label: 'I have a medication allergy',
      japaneseText: '薬のアレルギーがあります',
      englishText: 'I have a medication allergy',
    },
  ],
  ja_en: [
    {
      id: 'yes',
      label: 'はい',
      japaneseText: 'はい',
      englishText: 'Yes',
    },
    {
      id: 'no',
      label: 'いいえ',
      japaneseText: 'いいえ',
      englishText: 'No',
    },
    {
      id: 'understood',
      label: 'わかりました',
      japaneseText: 'わかりました',
      englishText: 'Understood',
    },
    {
      id: 'slowly',
      label: '少しゆっくり話してください',
      japaneseText: '少しゆっくり話してください',
      englishText: 'Please speak a little more slowly',
    },
    {
      id: 'allergy',
      label: '薬のアレルギーがあります',
      japaneseText: '薬のアレルギーがあります',
      englishText: 'I have a medication allergy',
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

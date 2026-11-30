import type { AiMeta } from '../aiMeta';
import type { DepartmentChoice } from '../careTypes';
import type { Localized5Map } from '../i18n';
import type { SupportedLocale } from '../userLanguage';

export type UrgencyLevel = 'EMERGENCY' | 'URGENT' | 'STANDARD';
export type ProtocolDataSource = 'firestore' | 'local_master';
export type PhoneTriageCategory = 'A' | 'non-A';

export const FDMA_OFFICIAL_PAGE_URL =
  'https://www.fdma.go.jp/mission/enrichment/appropriate/appropriate002.html';
export const FDMA_GUIDE_PDF_FILENAME = 'fdma-triage-protocol-v3-guide.pdf';
export const FDMA_PHONE_PDF_FILENAME = 'fdma-triage-protocol-v3-phone.pdf';
export const FDMA_GUIDE_PDF_HREF = `/protocols/${FDMA_GUIDE_PDF_FILENAME}`;
export const FDMA_PHONE_PDF_HREF = `/protocols/${FDMA_PHONE_PDF_FILENAME}`;
export const FDMA_PROTOCOL_OFFICIAL_SOURCE_JA =
  '総務省消防庁『緊急度判定プロトコル Ver.3（家庭自己判断／電話相談）』';

export const SYMPTOM_CODES = [
  'chest_pain',
  'dyspnea',
  'consciousness_disorder',
  'paralysis',
  'severe_bleeding',
  'anaphylaxis_signs',
  'severe_headache_sudden',
  'high_fever',
  'abdominal_pain',
  'child_acute_fever',
  'dizziness',
  'orthopedic_trauma',
  'minor_burn_injury',
  'fever_mild',
  'sore_throat',
  'cough_phlegm',
  'rash',
  'headache',
  'nausea',
  'eye_symptom',
] as const;

export type SymptomCode = (typeof SYMPTOM_CODES)[number];

export interface TriageQaItem {
  question: string;
  answer: string;
}

export interface GroundedProtocolSummary {
  symptom_code: SymptomCode;
  protocol_source: string;
  guide_symptom_ref: string;
  phone_symptom_ref: string;
  phone_category: PhoneTriageCategory;
  symptom_classification_ja: string;
  symptom_classification_user: string;
  urgency_level: UrgencyLevel;
  is_red_flag: boolean;
  label_ja: string;
  label_user: string;
  recommended_department_ja: string;
  recommended_department_user: string;
  action_guide_ja: string;
  action_guide_user: string;
}

export interface EmergencyParamedicCard {
  japaneseText: string;
  patientText: string;
  symptomClassifications: string[];
}

export interface TriageEvaluationResult {
  urgency_level: UrgencyLevel;
  is_red_flag: boolean;
  symptom_codes: SymptomCode[];
  recommended_department_ja: string;
  recommended_department_user: string;
  department_choice: DepartmentChoice;
  visual_observations: string[];
  visual_observations_ja: string[];
  follow_up_questions: string[];
  objective_symptom_memo_ja: string;
  objective_symptom_memo_user: string;
  grounded_protocols: GroundedProtocolSummary[];
  protocol_data_source: ProtocolDataSource;
  emergency_card: EmergencyParamedicCard | null;
  disclaimer_ja: string;
  disclaimer_user: string;
  ai: AiMeta;
}

export interface QuickSymptomTagItem {
  code: SymptomCode;
  isRedFlag: boolean;
  label: Localized5Map;
}

/**
 * クライアントUI（Step 0）で安全に描画できる5言語クイック症状タグ定義（Node/Firestore依存ゼロ）。
 */
export const CLIENT_QUICK_SYMPTOM_TAGS: readonly QuickSymptomTagItem[] = [
  {
    code: 'fever_mild',
    isRedFlag: false,
    label: {
      'ja-JP': '発熱・悪寒',
      'en-US': 'Fever / Chills',
      'cmn-Hans-CN': '发烧／畏寒',
      'yue-Hant-HK': '發燒／發冷',
      'ko-KR': '발열 · 오한',
      'fr-FR': 'Fièvre / Frissons',
    },
  },
  {
    code: 'sore_throat',
    isRedFlag: false,
    label: {
      'ja-JP': '喉の痛み',
      'en-US': 'Sore Throat',
      'cmn-Hans-CN': '嗓子疼／咽喉痛',
      'yue-Hant-HK': '喉嚨痛',
      'ko-KR': '인후통 · 목 아픔',
      'fr-FR': 'Mal de gorge',
    },
  },
  {
    code: 'cough_phlegm',
    isRedFlag: false,
    label: {
      'ja-JP': '咳・たん・鼻水',
      'en-US': 'Cough / Phlegm',
      'cmn-Hans-CN': '咳嗽／有痰',
      'yue-Hant-HK': '咳嗽／有痰',
      'ko-KR': '기침 · 가래',
      'fr-FR': 'Toux / Rhume',
    },
  },
  {
    code: 'rash',
    isRedFlag: false,
    label: {
      'ja-JP': '発疹・皮膚の赤み',
      'en-US': 'Skin Rash / Redness',
      'cmn-Hans-CN': '皮疹／皮肤发红',
      'yue-Hant-HK': '紅疹／皮膚紅痕',
      'ko-KR': '발진 · 피부 붉어짐',
      'fr-FR': 'Éruption / Rougeur cutanée',
    },
  },
  {
    code: 'abdominal_pain',
    isRedFlag: false,
    label: {
      'ja-JP': '腹痛・胃痛',
      'en-US': 'Abdominal Pain',
      'cmn-Hans-CN': '腹痛／胃痛',
      'yue-Hant-HK': '肚痛／胃痛',
      'ko-KR': '복통 · 위통',
      'fr-FR': 'Douleur abdominale',
    },
  },
  {
    code: 'headache',
    isRedFlag: false,
    label: {
      'ja-JP': '頭痛',
      'en-US': 'Headache',
      'cmn-Hans-CN': '头痛',
      'yue-Hant-HK': '頭痛',
      'ko-KR': '두통',
      'fr-FR': 'Maux de tête',
    },
  },
  {
    code: 'nausea',
    isRedFlag: false,
    label: {
      'ja-JP': '吐き気・下痢',
      'en-US': 'Nausea / Diarrhea',
      'cmn-Hans-CN': '恶心／腹泻',
      'yue-Hant-HK': '作嘔／肚痾',
      'ko-KR': '구역질 · 설사',
      'fr-FR': 'Nausées / Diarrhée',
    },
  },
  {
    code: 'dizziness',
    isRedFlag: false,
    label: {
      'ja-JP': 'めまい',
      'en-US': 'Dizziness',
      'cmn-Hans-CN': '头晕／眩晕',
      'yue-Hant-HK': '頭暈',
      'ko-KR': '어지럼증',
      'fr-FR': 'Vertiges',
    },
  },
  {
    code: 'chest_pain',
    isRedFlag: true,
    label: {
      'ja-JP': '⚠️ 激しい胸痛',
      'en-US': '⚠️ Severe Chest Pain',
      'cmn-Hans-CN': '⚠️ 剧烈胸痛',
      'yue-Hant-HK': '⚠️ 心口劇痛',
      'ko-KR': '⚠️ 심한 가슴 통증',
      'fr-FR': '⚠️ Douleur thoracique intense',
    },
  },
  {
    code: 'dyspnea',
    isRedFlag: true,
    label: {
      'ja-JP': '⚠️ 呼吸困難・息苦しさ',
      'en-US': '⚠️ Difficulty Breathing',
      'cmn-Hans-CN': '⚠️ 呼吸困难',
      'yue-Hant-HK': '⚠️ 唞唔到氣／呼吸困難',
      'ko-KR': '⚠️ 호흡곤란',
      'fr-FR': '⚠️ Difficulté respiratoire',
    },
  },
] as const;

export function getClientQuickTagLabel(code: SymptomCode, locale: SupportedLocale): string {
  const found = CLIENT_QUICK_SYMPTOM_TAGS.find((item) => item.code === code);
  return found ? found.label[locale] : code;
}

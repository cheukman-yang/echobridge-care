import type { SuggestionItem } from '../callProtocol';
import type { SandboxTurn } from '../careTypes';
import type { SupportedLocale, UserLanguage } from '../userLanguage';

export const TWILIO_CALL_MODES = [
  'ai_clinic_pstn',
  'whitelist_pstn',
  'local_simulated',
] as const;

export type TwilioCallMode = (typeof TWILIO_CALL_MODES)[number];

/** 課金暴走防止のための最大通話時間（秒）：4分 */
export const TWILIO_MAX_CALL_DURATION_SEC = 240;

export interface TwilioModeAvailability {
  configured: boolean;
  defaultMode: TwilioCallMode;
  hasMockClinicNumber: boolean;
  whitelistCount: number;
  maskedWhitelistPreview: string[];
}

export interface TwilioCallSessionState {
  sessionId: string;
  callSid: string | null;
  mode: TwilioCallMode;
  fallbackApplied: boolean;
  fallbackReason?: string;
  status: 'initializing' | 'ringing' | 'in_progress' | 'completed' | 'failed';
  userLocale: SupportedLocale;
  userLanguage: UserLanguage;
  symptomsSummary: string;
  preferredSlot: string;
  clinicName: string;
  targetPhone: string;
  turns: SandboxTurn[];
  suggestions: SuggestionItem[];
  isReservationConfirmed: boolean;
  pendingPatientUtteranceJa: string | null;
  pendingPatientUtteranceUser?: string;
  timeLimitSec: number;
  createdAt: string;
  updatedAt: string;
}

export interface TwilioModeUiLabels {
  badgeLabel: string;
  shortOptionLabel: string;
  description: string;
}

export const TWILIO_MODE_LABELS: Record<
  TwilioCallMode,
  Record<SupportedLocale, TwilioModeUiLabels>
> = {
  ai_clinic_pstn: {
    'ja-JP': {
      badgeLabel: '📞 AI模擬クリニックPSTN（実回線デモ）',
      shortOptionLabel: '📞 AI模擬PSTN',
      description:
        'Twilio発信番号から模擬クリニック番号へ公衆電話網（PSTN）経由で実発信し、AI受付ボットと対話します（最大4分自動切断）。',
    },
    'en-US': {
      badgeLabel: '📞 AI Mock Clinic PSTN (Real Line)',
      shortOptionLabel: '📞 AI Clinic PSTN',
      description:
        'Places a real PSTN call from Twilio to our Twilio AI Mock Clinic number without exposing personal phones (4-min cap).',
    },
    'cmn-Hans-CN': {
      badgeLabel: '📞 AI模拟诊所PSTN（真实电话线路）',
      shortOptionLabel: '📞 AI诊所PSTN',
      description: '通过Twilio公共电话网（PSTN）拨打AI模拟诊所号码进行实测（最长4分钟自动挂断）。',
    },
    'yue-Hant-HK': {
      badgeLabel: '📞 AI模擬診所PSTN（真實電話線）',
      shortOptionLabel: '📞 AI診所PSTN',
      description: '透過Twilio電話網絡（PSTN）致電AI模擬診所號碼進行實測（最長4分鐘自動收線）。',
    },
    'ko-KR': {
      badgeLabel: '📞 AI 모의 병원 PSTN (실제 전화망)',
      shortOptionLabel: '📞 AI 병원 PSTN',
      description: 'Twilio 공중전화망(PSTN)을 통해 AI 모의 병원 번호로 실제 발신하여 대화합니다 (최대 4분 제한).',
    },
    'fr-FR': {
      badgeLabel: '📞 Clinique IA PSTN (Ligne réelle)',
      shortOptionLabel: '📞 Clinique PSTN',
      description: 'Appel PSTN réel vers la clinique IA simulée via Twilio (limité à 4 min).',
    },
  },
  whitelist_pstn: {
    'ja-JP': {
      badgeLabel: '📱 許可済み番号へ実発信（ホワイトリスト）',
      shortOptionLabel: '📱 許可番号PSTN',
      description:
        'ALLOWED_TEST_PHONES に事前登録された検証用電話番号へのみ実発信します。未登録番号はサーバー側で厳格にブロックされます。',
    },
    'en-US': {
      badgeLabel: '📱 Whitelisted Test Phone PSTN',
      shortOptionLabel: '📱 Whitelist PSTN',
      description:
        'Places a real PSTN call only to numbers listed in ALLOWED_TEST_PHONES. Unregistered numbers are strictly blocked.',
    },
    'cmn-Hans-CN': {
      badgeLabel: '📱 白名单测试号码实拨（PSTN）',
      shortOptionLabel: '📱 白名单实拨',
      description: '仅向 ALLOWED_TEST_PHONES 中登记的测试号码发起真实呼叫，未登记号码将被服务器严格拦截。',
    },
    'yue-Hant-HK': {
      badgeLabel: '📱 白名單測試號碼實撥（PSTN）',
      shortOptionLabel: '📱 白名單實撥',
      description: '只向 ALLOWED_TEST_PHONES 已登記嘅測試號碼打出真實電話，未登記號碼會被伺服器嚴格攔截。',
    },
    'ko-KR': {
      badgeLabel: '📱 허용된 테스트 번호 실제 발신',
      shortOptionLabel: '📱 허용번호 발신',
      description: 'ALLOWED_TEST_PHONES에 등록된 번호로만 발신하며 미등록 번호는 서버에서 엄격히 차단됩니다.',
    },
    'fr-FR': {
      badgeLabel: '📱 Numéro autorisé PSTN (Liste blanche)',
      shortOptionLabel: '📱 Liste blanche',
      description: 'Appel PSTN uniquement vers les numéros enregistrés dans ALLOWED_TEST_PHONES.',
    },
  },
  local_simulated: {
    'ja-JP': {
      badgeLabel: '💻 ローカル模擬通話（外部発信なし）',
      shortOptionLabel: '💻 ローカル模擬',
      description:
        'Twilio未設定環境でもエラーを出さず、ブラウザ内の日本語TTS＋Gemini受付ボットで安全に予約通話を完結できます。',
    },
    'en-US': {
      badgeLabel: '💻 Local Simulated Call (No PSTN)',
      shortOptionLabel: '💻 Local Sim',
      description:
        'Runs entirely in-browser with synthesized Japanese audio & AI reception when Twilio credentials are not configured.',
    },
    'cmn-Hans-CN': {
      badgeLabel: '💻 本地模拟通话（无外部拨号）',
      shortOptionLabel: '💻 本地模拟',
      description: '未配置Twilio密钥时自动回退至浏览器内日语语音合成与AI前台模拟通话。',
    },
    'yue-Hant-HK': {
      badgeLabel: '💻 本地模擬通話（無外部打出）',
      shortOptionLabel: '💻 本地模擬',
      description: '未設定Twilio密鑰時自動切換至瀏覽器內日語語音合成同AI接待員模擬通話。',
    },
    'ko-KR': {
      badgeLabel: '💻 로컬 모의 통화 (외부 발신 없음)',
      shortOptionLabel: '💻 로컬 모의',
      description: 'Twilio 미설정 환경에서도 오류 없이 브라우저 내 일본어 음성합성과 AI 접수로 안전하게 통화합니다.',
    },
    'fr-FR': {
      badgeLabel: '💻 Appel simulé local (Sans appel externe)',
      shortOptionLabel: '💻 Simulé local',
      description: 'Exécution sécurisée dans le navigateur avec voix japonaise synthétique.',
    },
  },
};

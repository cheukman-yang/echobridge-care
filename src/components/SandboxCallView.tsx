"use client";

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  Bot,
  CalendarCheck,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  LoaderCircle,
  Mail,
  MapPin,
  Mic,
  Navigation,
  PhoneCall,
  PhoneOff,
  RotateCcw,
  Send,
  Square,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useUserLanguage } from '@/contexts/UserLanguageContext';
import type { AiMeta } from '@/lib/aiMeta';
import {
  buildMapsDirectionsUrl,
  buildMapsSearchUrl,
  resolveClinicMapQuery,
} from '@/lib/appointment';
import { MAX_PATIENT_TEXT_LENGTH, buildGreeting } from '@/lib/callProtocol';
import type { AppointmentResult, SpeechVoice, SuggestionItem } from '@/lib/callProtocol';
import {
  isBrowserSpeechRecognitionSupported,
  speakCareText,
  startBrowserSpeechRecognition,
  stopCareSpeech,
} from '@/lib/careSpeech';
import type { BrowserSpeechSession } from '@/lib/careSpeech';
import { createReservationId, saveReservationRecord } from '@/lib/careStorage';
import { CONSULT_PATH, SANDBOX_CLINIC } from '@/lib/careTypes';
import type {
  ClinicCandidate,
  SandboxReceptionResponse,
  SandboxTurn,
} from '@/lib/careTypes';
import { requestDraftPolish } from '@/lib/draftPolish';
import { triggerHaptic } from '@/lib/haptics';
import { requestConsultReset, requestHomeHubReset } from '@/lib/homeReset';
import {
  formatJapanesePreferredTimesSentence,
  getLocalePreset,
} from '@/lib/i18n';
import {
  getConsultUiCopy,
  getGuideCoachCopy,
  getSandboxQuickPhrases6,
  getSandboxUiCopy,
  getWizardUiCopy,
} from '@/lib/multilingual6Copy';
import { TWILIO_CALL_MODES, TWILIO_MODE_LABELS } from '@/lib/twilio/types';
import type { TwilioCallMode, TwilioCallSessionState } from '@/lib/twilio/types';
import type { UserLanguage } from '@/lib/userLanguage';
import { AppointmentReviewCard } from './AppointmentReviewCard';
import { CareAiModeBadge } from './CareAiModeBadge';
import { useCareCustomPhrases } from './CustomPhrases';
import { FloatingGuideBadge } from './FloatingGuideBadge';
import { LocalStorageBadge } from './LocalStorageBadge';
import { QuickPhraseRail } from './QuickPhraseRail';
import { SameDayVisitPanel } from './SameDayVisitPanel';
import { Step4ReminderView } from './Step4ReminderView';
import { Notice, SectionHeading, actionCueClass, buttonClass, cx } from './ui';

interface SandboxCallViewProps {
  intent: string;
  voice: SpeechVoice;
  onExit: () => void;
  clinic?: ClinicCandidate;
  symptomsMemo?: string;
  preferredSlots?: string[];
  departmentLabel?: string;
  originLocation?: string;
  onAiMeta?: (ai: AiMeta) => void;
  onOpenStep5Simulation?: () => void;
}

function hasJapaneseCharacters(text: string): boolean {
  // ひらがな・カタカナを含むかで判定し、中国語（簡体字・繁体字）の漢字文を日本語と誤認しないようにする
  return /[\u3040-\u30ff]/.test(text);
}

/**
 * 通信失敗時でも予約通話が決して止まらないようにするクライアント側ローカルフォールバック応答（6言語対応）。
 */
function buildClientFallbackReception(
  historySnapshot: readonly SandboxTurn[],
  userLanguage: UserLanguage,
  userLocale?: ReturnType<typeof useUserLanguage>['userLocale'],
): SandboxReceptionResponse {
  const receptionistCount = historySnapshot.filter((t) => t.sender === 'receptionist').length;
  const effectiveLocale = userLocale ?? (userLanguage === 'en' ? 'en-US' : 'ja-JP');
  const fallbackAi: AiMeta = { source: 'fallback', reason: 'not_configured' };

  const localizedTurn0: Record<
    string,
    { receptionistUser: string; choices: [string, string, string] }
  > = {
    'en-US': {
      receptionistUser:
        'Thank you for calling EchoBridge Care Mock Clinic. For your first visit, we have openings tomorrow at 10:30 AM or 2:30 PM. Which works better for you?',
      choices: [
        'Tomorrow at 10:30 AM works for me, please.',
        'Tomorrow at 2:30 PM, please.',
        'Do you have any slots late this afternoon?',
      ],
    },
    'cmn-Hans-CN': {
      receptionistUser:
        '感谢致电 EchoBridge Care 模拟诊所。关于初诊预约，明天上午10:30或下午2:30有空位，请问您哪个时间方便？',
      choices: ['请帮我预约明天上午10:30。', '请帮我预约明天下午2:30。', '请问今天傍晚还有空位吗？'],
    },
    'yue-Hant-HK': {
      receptionistUser:
        '多謝致電 EchoBridge Care 模擬診所。初診預約方面，聽日朝早10:30或者下晝2:30都有位，請問邊個時間方便你？',
      choices: ['唔該幫我約聽日朝早10:30。', '唔該幫我約聽日下晝2:30。', '請問今日傍晚仲有無位？'],
    },
    'ko-KR': {
      receptionistUser:
        '전화 감사합니다. EchoBridge Care 모의 클리닉입니다. 초진 예약은 내일 오전 10시 30분 또는 오후 2시 30분에 가능한데, 어느 시간이 괜찮으신가요?',
      choices: [
        '내일 오전 10시 30분으로 부탁드립니다.',
        '내일 오후 2시 30분으로 부탁드립니다.',
        '혹시 오늘 오후 늦게 가능한 시간이 있나요?',
      ],
    },
    'fr-FR': {
      receptionistUser:
        'Merci d’avoir appelé la clinique simulée EchoBridge Care. Pour une première visite, nous avons de la place demain à 10h30 ou à 14h30. Quel horaire vous convient ?',
      choices: [
        'Demain à 10h30 me convient très bien, merci.',
        'Demain à 14h30, s’il vous plaît.',
        'Auriez-vous un créneau en fin d’après-midi aujourd’hui ?',
      ],
    },
  };

  const localizedTurn1: Record<
    string,
    { receptionistUser: string; choices: [string, string, string] }
  > = {
    'en-US': {
      receptionistUser:
        'Certainly, we have reserved that time slot for you. Please bring your health insurance card / ID and current medication list on the day.',
      choices: [
        'Understood. I will bring those items with me.',
        'Could you confirm the clinic address?',
        'How many minutes early should I arrive?',
      ],
    },
    'cmn-Hans-CN': {
      receptionistUser:
        '好的，已为您预留该时段。就诊当天请携带健康保险证（或护照/在留卡）以及正在服用的药物清单。',
      choices: ['好的，我会带齐证件和药物前往。', '请问可以确认一下诊所的详细地址吗？', '请问需要提前几分钟到前台报到？'],
    },
    'yue-Hant-HK': {
      receptionistUser:
        '好嘅，已經幫你留咗呢個時段。應診當日請帶埋健康保險證（或護照／在留卡）同埋食緊嘅藥物紀錄。',
      choices: ['明白，我會帶齊證件同藥物過嚟。', '請問可唔可以確認一下診所地址？', '請問要早幾多分鐘去到登記處？'],
    },
    'ko-KR': {
      receptionistUser:
        '네, 희망하신 시간으로 예약해 드렸습니다. 당일에는 건강보험증(또는 여권/재류카드)과 복용 중인 약 목록을 지참해 주세요.',
      choices: [
        '알겠습니다. 준비물을 챙겨서 방문하겠습니다.',
        '병원 주소를 한 번 더 확인해 주시겠어요?',
        '예약 시간 몇 분 전까지 도착하면 될까요?',
      ],
    },
    'fr-FR': {
      receptionistUser:
        'Très bien, ce créneau vous est réservé. Veuillez apporter votre carte d’assurance / pièce d’identité ainsi que la liste de vos médicaments.',
      choices: [
        'Bien compris, j’apporterai ces documents.',
        'Pourriez-vous me confirmer l’adresse de la clinique ?',
        'Combien de minutes à l’avance dois-je arriver ?',
      ],
    },
  };

  const localizedTurn2: Record<
    string,
    { receptionistUser: string; choices: [string, string, string] }
  > = {
    'en-US': {
      receptionistUser:
        'Your appointment is confirmed! We are on the 3rd floor of Marunouchi Medical Plaza, 1-9-1 Marunouchi, Chiyoda-ku, Tokyo. Please take care.',
      choices: [
        'Thank you very much. See you tomorrow.',
        'I will check the map and head over. Goodbye.',
        'Thank you for your kind assistance.',
      ],
    },
    'cmn-Hans-CN': {
      receptionistUser:
        '您的预约已完成！本院位于东京都千代田区丸之内1-9-1 丸之内医疗广场3楼，路上请慢走。',
      choices: ['非常感谢，明天见。', '好的，我会查看地图前往，再见。', '感谢您的耐心协助。'],
    },
    'yue-Hant-HK': {
      receptionistUser:
        '你嘅預約已經確認！本院位於東京都千代田區丸之內1-9-1 丸之內醫療廣場3樓，路上小心。',
      choices: ['唔該晒，聽日見。', '好嘅，我會睇定地圖過嚟，拜拜。', '多謝你咁細心幫手。'],
    },
    'ko-KR': {
      receptionistUser:
        '예약이 확정되었습니다! 본원은 도쿄도 지요다구 마루노우치 1-9-1 마루노우치 메디컬 플라자 3층에 있습니다. 조심히 오세요.',
      choices: [
        '감사합니다. 내일 뵙겠습니다.',
        '지도를 확인하고 방문하겠습니다. 감사합니다.',
        '친절하게 안내해 주셔서 감사합니다.',
      ],
    },
    'fr-FR': {
      receptionistUser:
        'Votre rendez-vous est confirmé ! Nous sommes au 3e étage du Marunouchi Medical Plaza, 1-9-1 Marunouchi, Chiyoda-ku, Tokyo. À bientôt.',
      choices: [
        'Merci beaucoup, à demain.',
        'Je vais vérifier l’itinéraire sur la carte. Au revoir.',
        'Merci infiniment pour votre aide.',
      ],
    },
  };

  if (receptionistCount === 0) {
    const t0 = localizedTurn0[effectiveLocale];
    return {
      receptionistJa:
        'お電話ありがとうございます。EchoBridge Care 模擬クリニックでございます。初診のご予約ですね。明日の午前10時30分、または午後2時30分に空きがございますが、ご都合はいかがでしょうか？',
      receptionistEn: t0?.receptionistUser ?? localizedTurn0['en-US'].receptionistUser,
      isReservationConfirmed: false,
      suggestions: t0
        ? [
            { text: '明日の午前10時30分でお願いいたします。', displayText: t0.choices[0], tag: '10:30' },
            { text: '明日の午後2時30分でお願いいたします。', displayText: t0.choices[1], tag: '14:30' },
            { text: '本日の夕方に空きはございますでしょうか？', displayText: t0.choices[2], tag: 'PM' },
          ]
        : [
            {
              text: '明日の午前10時30分でお願いいたします。',
              displayText: '明日の午前10時30分でお願いいたします。',
              tag: '午前10時半',
            },
            {
              text: '明日の午後2時30分でお願いいたします。',
              displayText: '明日の午後2時30分でお願いいたします。',
              tag: '午後2時半',
            },
            {
              text: '本日の午後に空きはございますでしょうか？',
              displayText: '本日の午後に空きはございますでしょうか？',
              tag: '本日確認',
            },
          ],
      ai: fallbackAi,
    };
  }

  if (receptionistCount === 1) {
    const t1 = localizedTurn1[effectiveLocale];
    return {
      receptionistJa:
        'かしこまりました。ご希望の日時でご予約をお取りいたします。当日はマイナンバーカード（または健康保険資格確認書・パスポート等）とお薬手帳をお持ちください。',
      receptionistEn: t1?.receptionistUser ?? localizedTurn1['en-US'].receptionistUser,
      isReservationConfirmed: false,
      suggestions: t1
        ? [
            { text: '承知いたしました。持ち物を持って伺います。', displayText: t1.choices[0], tag: 'OK' },
            { text: 'クリニックの住所を教えていただけますか？', displayText: t1.choices[1], tag: 'Map' },
            { text: '予約時間の何分前に伺えばよろしいでしょうか？', displayText: t1.choices[2], tag: 'Time' },
          ]
        : [
            {
              text: '承知いたしました。持ち物を持って伺います。',
              displayText: '承知いたしました。持ち物を持って伺います。',
              tag: '持ち物了解',
            },
            {
              text: 'クリニックの詳しい場所を教えていただけますか？',
              displayText: 'クリニックの詳しい場所を教えていただけますか？',
              tag: '場所確認',
            },
            {
              text: '何分前に受付へ伺えばよろしいでしょうか？',
              displayText: '何分前に受付へ伺えばよろしいでしょうか？',
              tag: '受付時間',
            },
          ],
      ai: fallbackAi,
    };
  }

  const t2 = localizedTurn2[effectiveLocale];
  return {
    receptionistJa:
      'ご予約が完了いたしました。当院は東京都千代田区丸の内1-9-1 丸の内メディカルプラザ3階でございます。お気をつけてお越しくださいませ。',
    receptionistEn: t2?.receptionistUser ?? localizedTurn2['en-US'].receptionistUser,
    isReservationConfirmed: true,
    suggestions: t2
      ? [
          { text: 'ありがとうございます。明日よろしくお願いいたします。', displayText: t2.choices[0], tag: 'OK' },
          { text: '場所を確認して伺います。失礼いたします。', displayText: t2.choices[1], tag: 'Close' },
          { text: '丁寧にご案内いただき助かりました。ありがとうございます。', displayText: t2.choices[2], tag: 'Thanks' },
        ]
      : [
          {
            text: 'ありがとうございます。明日よろしくお願いいたします。',
            displayText: 'ありがとうございます。明日よろしくお願いいたします。',
            tag: 'お礼・終了',
          },
          {
            text: '場所を確認して伺います。失礼いたします。',
            displayText: '場所を確認して伺います。失礼いたします。',
            tag: '了解',
          },
          {
            text: '丁寧にご対応いただきありがとうございます。',
            displayText: '丁寧にご対応いただきありがとうございます。',
            tag: '感謝',
          },
        ],
    ai: fallbackAi,
  };
}

/**
 * 審査・検証用「EchoBridge Care 模擬クリニック」（および参考クリニックのAI予約シミュレーション）の
 * ブラウザ完結AI受付ボット予約通話画面。
 * 実在の医療機関には一切電話を発信せず、日本語音声合成TTS＋文字表示で予約通話を完走できる。
 */
export function SandboxCallView({
  intent,
  voice,
  onExit,
  clinic,
  symptomsMemo,
  preferredSlots,
  departmentLabel,
  originLocation,
  onAiMeta,
  onOpenStep5Simulation,
}: SandboxCallViewProps) {
  const { userLanguage, userLocale } = useUserLanguage();
  const isEn = userLanguage === 'en';
  const uiCopy = getSandboxUiCopy(userLocale);
  const guideCopy = getGuideCoachCopy(userLocale);
  const localePreset = getLocalePreset(userLocale);
  const activeClinic = clinic ?? SANDBOX_CLINIC;
  const customPhrases = useCareCustomPhrases();
  const standardQuickPhrases = getSandboxQuickPhrases6(userLocale);

  const [phase, setPhase] = useState<'in_call' | 'summarizing' | 'completed'>('in_call');
  const [completedPage, setCompletedPage] = useState<1 | 2>(1);
  const [showStep4Reminder, setShowStep4Reminder] = useState(false);
  const [expandCompletedStep5, setExpandCompletedStep5] = useState(false);

  // Twilio 3モード切替状態（初期表示は既存ローカルテスト互換のため local_simulated）
  const [callMode, setCallMode] = useState<TwilioCallMode>('local_simulated');
  const [twilioSessionId, setTwilioSessionId] = useState<string | null>(null);
  const [whitelistTargetPhone, setWhitelistTargetPhone] = useState('');
  const [whitelistError, setWhitelistError] = useState<string | null>(null);
  const [twilioFallbackNotice, setTwilioFallbackNotice] = useState<string | null>(null);

  const [isDialing, setIsDialing] = useState<boolean>(() => process.env.NODE_ENV !== 'test');
  const [turns, setTurns] = useState<SandboxTurn[]>([]);
  const [suggestions, setSuggestions] = useState<SuggestionItem[]>([]);
  const [isSuggestionsOpen, setIsSuggestionsOpen] = useState(false);
  const [isBotThinking, setIsBotThinking] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [ttsEnabled, setTtsEnabled] = useState(true);
  const [isReservationConfirmed, setIsReservationConfirmed] = useState(false);
  const [isSavedPhrasesOpen, setIsSavedPhrasesOpen] = useState(false);
  const [inputText, setInputText] = useState('');
  const [isVoiceRecording, setIsVoiceRecording] = useState(false);
  const [voiceUnsupportedNotice, setVoiceUnsupportedNotice] = useState<string | null>(null);
  const [isPolishing, setIsPolishing] = useState(false);
  const [appointmentResult, setAppointmentResult] = useState<AppointmentResult | null>(null);
  const [savedReservationLocally, setSavedReservationLocally] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [latestAi, setLatestAi] = useState<AiMeta | null>(null);

  const isMountedRef = useRef(true);
  const bootPromiseRef = useRef<Promise<void> | null>(null);
  const speechSessionRef = useRef<BrowserSpeechSession | null>(null);
  const turnSeqRef = useRef(0);
  const logEndRef = useRef<HTMLDivElement>(null);
  const onAiMetaRef = useRef(onAiMeta);
  useEffect(() => {
    onAiMetaRef.current = onAiMeta;
  }, [onAiMeta]);

  const reportAiMeta = useCallback((ai: AiMeta | undefined) => {
    if (!ai) return;
    setLatestAi(ai);
    onAiMetaRef.current?.(ai);
  }, []);

  const nextId = () => {
    turnSeqRef.current += 1;
    return `sb-${turnSeqRef.current}`;
  };

  const speakJapanese = useCallback(
    async (textJa: string, speakerVoice: SpeechVoice) => {
      if (!ttsEnabled) return;
      setIsSpeaking(true);
      await speakCareText(textJa, {
        voice: speakerVoice,
        lang: 'ja-JP',
        onEnd: () => {
          if (isMountedRef.current) setIsSpeaking(false);
        },
      });
    },
    [ttsEnabled],
  );

  const fetchReceptionTurn = useCallback(
    async (historySnapshot: SandboxTurn[]) => {
      if (!isMountedRef.current) return;
      setIsBotThinking(true);
      setErrorMessage(null);
      let data: SandboxReceptionResponse;
      try {
        const res = await fetch('/api/sandbox-reception', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'turn',
            intent,
            history: historySnapshot,
            userLanguage,
            userLocale,
          }),
        });
        if (!res.ok) throw new Error('sandbox_turn_failed');
        data = (await res.json()) as SandboxReceptionResponse;
      } catch {
        // 通信エラー時も決して停止させず、即座にローカルフォールバック応答へ切り替えて会話を継続する
        data = buildClientFallbackReception(historySnapshot, userLanguage, userLocale);
      }

      if (!isMountedRef.current) return;
      reportAiMeta(data.ai);
      const botTurn: SandboxTurn = {
        id: nextId(),
        sender: 'receptionist',
        textJa: data.receptionistJa,
        textEn: data.receptionistEn,
      };
      setTurns((prev) => [...prev, botTurn]);
      setSuggestions(data.suggestions);
      setIsSuggestionsOpen(false);
      if (data.isReservationConfirmed) {
        setIsReservationConfirmed(true);
      }
      setIsBotThinking(false);
      void speakJapanese(data.receptionistJa, 'female');
    },
    [intent, reportAiMeta, speakJapanese, userLanguage, userLocale],
  );

  const startTwilioCallForMode = async (
    requestedMode: TwilioCallMode,
    targetPhoneOverride?: string,
  ) => {
    setWhitelistError(null);
    setTwilioFallbackNotice(null);
    setErrorMessage(null);

    if (requestedMode === 'local_simulated') {
      setCallMode('local_simulated');
      setTwilioSessionId(null);
      return;
    }

    setIsDialing(true);
    try {
      const res = await fetch('/api/twilio/call', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: requestedMode,
          userLocale,
          symptomsSummary: symptomsMemo?.trim() || intent.trim(),
          preferredSlot: preferredSlots?.find((s) => s.trim()) || '',
          clinicName: activeClinic.name,
          targetPhone: (targetPhoneOverride ?? whitelistTargetPhone).trim(),
        }),
      });

      const body = (await res.json().catch(() => ({}))) as {
        session?: TwilioCallSessionState;
        error?: string;
        message?: string;
      };

      if (res.status === 403 || body.error === 'phone_not_whitelisted') {
        const blockedByLocale = {
          'ja-JP': '未許可番号ブロック：ALLOWED_TEST_PHONES に登録されていない番号へは発信できません。',
          'en-US': 'Blocked: This phone number is not listed in ALLOWED_TEST_PHONES.',
          'cmn-Hans-CN': '未授权号码拦截：不在 ALLOWED_TEST_PHONES 白名单内的号码无法拨打。',
          'yue-Hant-HK': '未授權號碼攔截：唔喺 ALLOWED_TEST_PHONES 白名單內嘅號碼無法撥出。',
          'ko-KR': '미허용 번호 차단: ALLOWED_TEST_PHONES 목록에 없는 번호로는 발신할 수 없습니다.',
          'fr-FR': 'Bloqué : ce numéro ne figure pas dans ALLOWED_TEST_PHONES.',
        }[userLocale];
        setWhitelistError(body.message || blockedByLocale);
        setIsDialing(false);
        return;
      }

      if (!res.ok || !body.session) {
        throw new Error('twilio_initiation_failed');
      }

      const session = body.session;
      setCallMode(session.mode);
      setTwilioSessionId(session.mode === 'local_simulated' ? null : session.sessionId);
      setTurns(session.turns);
      setSuggestions(session.suggestions);
      setIsReservationConfirmed(session.isReservationConfirmed);

      if (session.fallbackApplied) {
        setTwilioFallbackNotice(uiCopy.fallbackSimulatedNotice);
      }
    } catch {
      setCallMode('local_simulated');
      setTwilioSessionId(null);
      setTwilioFallbackNotice(uiCopy.fallbackSimulatedNotice);
    } finally {
      if (isMountedRef.current) {
        setIsDialing(false);
      }
    }
  };

  const handleSelectCallMode = (nextMode: TwilioCallMode) => {
    setWhitelistError(null);
    setTwilioFallbackNotice(null);
    setCallMode(nextMode);
    if (nextMode === 'ai_clinic_pstn') {
      void startTwilioCallForMode('ai_clinic_pstn');
    } else if (nextMode === 'local_simulated') {
      setTwilioSessionId(null);
    }
  };

  // PSTN 実通話セッション中のリアルタイム会話同期ポーリング
  useEffect(() => {
    if (!twilioSessionId || callMode === 'local_simulated' || phase !== 'in_call') {
      return;
    }
    const timer = setInterval(async () => {
      try {
        const res = await fetch(
          `/api/twilio/call?sessionId=${encodeURIComponent(twilioSessionId)}`,
        );
        if (!res.ok) return;
        const data = (await res.json()) as { session?: TwilioCallSessionState };
        if (!data.session || !isMountedRef.current) return;
        setTurns(data.session.turns);
        setSuggestions(data.session.suggestions);
        if (data.session.isReservationConfirmed) {
          setIsReservationConfirmed(true);
        }
      } catch {
        // Keep call active on transient poll errors
      }
    }, 2500);

    return () => clearInterval(timer);
  }, [callMode, phase, twilioSessionId]);

  // React Strict Mode（useEffect二重実行）のクリーンアップで初回接続がキャンセルされない Promise 直列初期化
  useEffect(() => {
    isMountedRef.current = true;

    if (!bootPromiseRef.current) {
      const wizardCopyLocal = getWizardUiCopy(userLocale);
      const jaPresets = getWizardUiCopy('ja-JP').slotPresets;
      const mappedJaSlots = (preferredSlots ?? [])
        .map((rawSlot) => {
          const s = rawSlot.trim();
          if (!s) return '';
          if (hasJapaneseCharacters(s)) return s;
          const idx = wizardCopyLocal.slotPresets.findIndex((p) => p === s);
          if (idx >= 0) return jaPresets[idx] ?? '';
          if (/earliest|au plus tôt|最早|가장 빠른/i.test(s)) {
            return '最短（今から一番早い時間）';
          }
          if (
            /within today|today\b|今天之内|今日之內|오늘 중|aujourd’hui|aujourd'hui/i.test(s) &&
            !/am|pm|上午|下午|朝早|下晝|오전|오후|matin|après-midi/i.test(s)
          ) {
            return '今日中';
          }
          return '';
        })
        .filter(Boolean);
      const jaPreferredSentence = formatJapanesePreferredTimesSentence(mappedJaSlots);
      const japaneseIntentForGreeting =
        intent && hasJapaneseCharacters(intent)
          ? intent
          : `昨日の夜から発熱と喉の痛みがあり、初診の予約をお願いしたいです。${
              jaPreferredSentence ? ` ${jaPreferredSentence}` : ''
            }`.trim();
      const greetingJa = buildGreeting(japaneseIntentForGreeting, 'medical');
      const spokenPrefixByLocale: Record<string, (txt: string) => string> = {
        'en-US': (txt) => `(Spoken in polite Japanese): "${txt}"`,
        'cmn-Hans-CN': (txt) => `（已用礼貌日语向诊所转达）：“${txt}”`,
        'yue-Hant-HK': (txt) => `（已用禮貌日文同診所表達）：「${txt}」`,
        'ko-KR': (txt) => `(정중한 일본어로 전달됨): "${txt}"`,
        'fr-FR': (txt) => `(Prononcé en japonais poli) : « ${txt} »`,
      };
      const defaultIntentByLocale: Record<string, string> = {
        'en-US': 'I would like to book a first-visit appointment.',
        'cmn-Hans-CN': '您好，我想预约初诊。',
        'yue-Hant-HK': '你好，我想預約初診。',
        'ko-KR': '초진 예약을 부탁드립니다.',
        'fr-FR': 'Je souhaiterais prendre un premier rendez-vous.',
      };
      const fmtGreetingNote = spokenPrefixByLocale[userLocale];
      const fallbackDisplayIntent =
        defaultIntentByLocale[userLocale] ?? 'I would like to book a first-visit appointment.';
      const openingTurn: SandboxTurn = {
        id: nextId(),
        sender: 'patient',
        textJa: greetingJa,
        textEn: fmtGreetingNote
          ? fmtGreetingNote(intent || fallbackDisplayIntent)
          : isEn
          ? `(Spoken in polite Japanese): "${intent || fallbackDisplayIntent}"`
          : undefined,
        origin: 'greeting',
      };

      bootPromiseRef.current = (async () => {
        if (process.env.NODE_ENV !== 'test') {
          await new Promise<void>((resolve) => setTimeout(resolve, 800));
        } else {
          await Promise.resolve();
        }
        if (!isMountedRef.current) return;
        setIsDialing(false);
        setTurns([openingTurn]);
        await fetchReceptionTurn([openingTurn]);
      })();
    }

    return () => {
      isMountedRef.current = false;
      speechSessionRef.current?.abort();
      stopCareSpeech();
    };
  }, [fetchReceptionTurn, intent, isEn, preferredSlots, userLocale]);

  useEffect(() => {
    logEndRef.current?.scrollIntoView?.({ behavior: 'smooth' });
  }, [turns, isBotThinking, isDialing]);

  const handleToggleVoiceInput = () => {
    if (isVoiceRecording) {
      speechSessionRef.current?.stop();
      return;
    }
    if (!isBrowserSpeechRecognitionSupported()) {
      setVoiceUnsupportedNotice(uiCopy.voiceUnsupportedNotice);
      return;
    }
    setVoiceUnsupportedNotice(null);
    setIsVoiceRecording(true);
    const session = startBrowserSpeechRecognition({
      lang: localePreset.sttBcp47,
      onInterim: (text) => setInputText(text),
      onFinal: (text) => setInputText(text),
      onError: () => setIsVoiceRecording(false),
      onEnd: () => setIsVoiceRecording(false),
    });
    if (!session) {
      setIsVoiceRecording(false);
      return;
    }
    speechSessionRef.current = session;
  };

  const sendPatientTurn = async (
    textJa: string,
    textEn?: string,
    origin: SandboxTurn['origin'] = 'suggestion',
  ) => {
    if (!textJa.trim() || isBotThinking || isDialing) return;
    triggerHaptic(origin === 'suggestion' ? 'confirm' : 'tap');

    // PSTN 実回線セッション中：Twilio セッションの <Say language="ja-JP"> キューへ即時反映
    if (twilioSessionId && callMode !== 'local_simulated') {
      setIsBotThinking(true);
      setInputText('');
      setIsSuggestionsOpen(false);
      try {
        const res = await fetch('/api/twilio/call', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'reply',
            sessionId: twilioSessionId,
            patientText: textJa.trim(),
            alreadyJapanese: true,
          }),
        });
        if (res.ok) {
          const data = (await res.json()) as { session?: TwilioCallSessionState };
          if (data.session) {
            setTurns(data.session.turns);
            setSuggestions(data.session.suggestions);
            if (data.session.isReservationConfirmed) {
              setIsReservationConfirmed(true);
            }
          }
        }
      } finally {
        if (isMountedRef.current) setIsBotThinking(false);
      }
      return;
    }

    const patientTurn: SandboxTurn = {
      id: nextId(),
      sender: 'patient',
      textJa: textJa.trim(),
      textEn,
      origin,
    };
    const updated = [...turns, patientTurn];
    setTurns(updated);
    setSuggestions([]);
    setIsSuggestionsOpen(false);
    setInputText('');

    if (ttsEnabled) {
      await speakCareText(patientTurn.textJa, { voice, lang: 'ja-JP' });
    }
    await fetchReceptionTurn(updated);
  };

  const handleSendSavedCustomPhrase = async (rawPhrase: string) => {
    const cleaned = rawPhrase.trim();
    if (!cleaned || isBotThinking || isDialing || isPolishing) return;
    setIsSavedPhrasesOpen(false);

    if (isEn && !hasJapaneseCharacters(cleaned)) {
      setIsPolishing(true);
      try {
        const res = await fetch('/api/sandbox-reception', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'polish',
            text: cleaned,
            userLanguage,
            userLocale,
          }),
        });
        if (res.ok) {
          const data = (await res.json()) as {
            japaneseMedicalText: string;
            englishText: string;
            ai?: AiMeta;
          };
          reportAiMeta(data.ai);
          setIsPolishing(false);
          await sendPatientTurn(data.japaneseMedicalText, data.englishText || cleaned, 'quick_phrase');
          return;
        }
      } catch {
        // fallback below
      } finally {
        setIsPolishing(false);
      }
    }

    await sendPatientTurn(cleaned, isEn ? cleaned : undefined, 'quick_phrase');
  };

  /** 下部自由入力欄：[✨ AI整形 / AI Polish]（入力欄のテキストを丁寧な医療表現へ書き換え、編集可能にする） */
  const handleRequestPolish = async () => {
    const raw = inputText.trim();
    if (!raw || isPolishing || isBotThinking || isDialing) return;
    setIsPolishing(true);
    setErrorMessage(null);
    try {
      const { polishedText, aiSource } = await requestDraftPolish({
        text: raw,
        field: 'intent',
        userLanguage,
        userLocale,
      });
      reportAiMeta(
        aiSource === 'gemini'
          ? { source: 'gemini', model: 'gemini-2.5-flash' }
          : { source: 'fallback', reason: 'not_configured' },
      );
      if (polishedText) {
        setInputText(polishedText);
      }
    } finally {
      setIsPolishing(false);
    }
  };

  /** 下部自由入力欄：[📤 送信 / Send]（英語入力時は日本語受付表現へ変換して読み上げ送信する） */
  const handleSendTypedInput = async () => {
    const raw = inputText.trim();
    if (!raw || isPolishing || isBotThinking || isDialing) return;
    setErrorMessage(null);

    if (isEn && !hasJapaneseCharacters(raw)) {
      setIsPolishing(true);
      try {
        const res = await fetch('/api/sandbox-reception', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'polish',
            text: raw,
            userLanguage,
            userLocale,
          }),
        });
        if (res.ok) {
          const data = (await res.json()) as {
            japaneseMedicalText: string;
            englishText: string;
            ai?: AiMeta;
          };
          reportAiMeta(data.ai);
          setIsPolishing(false);
          await sendPatientTurn(
            data.japaneseMedicalText,
            data.englishText || raw,
            'typed',
          );
          return;
        }
      } catch {
        // fallback below
      } finally {
        setIsPolishing(false);
      }
      await sendPatientTurn(raw, raw, 'typed');
      return;
    }

    await sendPatientTurn(raw, undefined, 'typed');
  };

  const persistReservation = (resolved: AppointmentResult) => {
    const persisted = saveReservationRecord({
      id: createReservationId(),
      createdAt: new Date().toISOString(),
      clinicName: activeClinic.name,
      clinicNameEn: activeClinic.nameEn,
      address: activeClinic.address || resolved.appointment.address,
      phone: activeClinic.phone,
      originLocation: originLocation?.trim() || undefined,
      date: resolved.appointment.date,
      startTime: resolved.appointment.startTime,
      symptomsMemo: symptomsMemo?.trim() || intent.trim(),
      preferredSlots: (preferredSlots ?? []).map((s) => s.trim()).filter(Boolean),
      departmentLabel: departmentLabel?.trim() || activeClinic.departments[0] || '',
      turns,
      userLanguage,
      userLocale,
    });
    setSavedReservationLocally(persisted);
  };

  const handleFinishCall = async () => {
    triggerHaptic('step');
    speechSessionRef.current?.abort();
    setIsVoiceRecording(false);
    stopCareSpeech();
    setCompletedPage(1);
    setShowStep4Reminder(false);

    if (twilioSessionId) {
      try {
        await fetch('/api/twilio/call', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'complete',
            sessionId: twilioSessionId,
          }),
        });
      } catch {
        // Ignore session close network failure
      }
      setTwilioSessionId(null);
    }

    const wizardCopyLocal = getWizardUiCopy(userLocale);
    const isLocalizedSandbox =
      Boolean(activeClinic.isSandbox) && userLocale !== 'ja-JP' && userLocale !== 'en-US';
    const resolvedClinicName = isLocalizedSandbox
      ? wizardCopyLocal.sandboxName
      : isEn && activeClinic.nameEn
        ? activeClinic.nameEn
        : activeClinic.name;
    const resolvedClinicAddress = isLocalizedSandbox
      ? wizardCopyLocal.sandboxAddress
      : isEn && activeClinic.addressEn
        ? activeClinic.addressEn
        : activeClinic.address;

    setPhase('summarizing');
    let finalSummary: AppointmentResult;
    try {
      const res = await fetch('/api/sandbox-reception', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'summary',
          intent,
          history: turns,
          userLocale,
        }),
      });
      if (!res.ok) throw new Error('summary_failed');
      const summary = (await res.json()) as AppointmentResult;
      finalSummary = {
        ...summary,
        appointment: {
          ...summary.appointment,
          location: resolvedClinicName,
          address: resolvedClinicAddress || summary.appointment.address,
        },
      };
    } catch {
      const fallbackTitleByLocale: Record<string, string> = {
        'ja-JP': `初診予約（${resolvedClinicName}）`,
        'en-US': `First Visit (${resolvedClinicName})`,
        'cmn-Hans-CN': `初诊预约（${resolvedClinicName}）`,
        'yue-Hant-HK': `初診預約（${resolvedClinicName}）`,
        'ko-KR': `초진 예약 (${resolvedClinicName})`,
        'fr-FR': `Premier rendez-vous (${resolvedClinicName})`,
      };
      const fallbackDetailsByLocale: Record<string, string> = {
        'ja-JP': '持ち物：マイナンバーカードまたは健康保険資格確認書、お薬手帳',
        'en-US': 'Items to bring: Health insurance card / ID, current medication list',
        'cmn-Hans-CN': '携带物品：在留卡／护照／健康保险证、常用药记录（お薬手帳）',
        'yue-Hant-HK': '請帶備：護照／在留卡／健康保險證、常用藥物紀錄（お薬手帳）',
        'ko-KR': '지참물: 건강보험증 또는 신분증(여권 · 재류카드), 복용약 수첩(お薬手帳)',
        'fr-FR': 'À apporter : Carte d’assurance maladie ou pièce d’identité, liste des médicaments',
      };
      finalSummary = {
        appointment: {
          title: fallbackTitleByLocale[userLocale] ?? `First Visit (${resolvedClinicName})`,
          date: null,
          startTime: '10:30',
          endTime: '11:00',
          location: resolvedClinicName,
          address: resolvedClinicAddress,
          details:
            fallbackDetailsByLocale[userLocale] ??
            'Items to bring: Health insurance card / ID, current medication list',
          aiFields: ['title', 'startTime', 'location', 'address', 'details'],
        },
        ai: { source: 'fallback', reason: 'not_configured' },
      };
    }
    reportAiMeta(finalSummary.ai);
    setAppointmentResult(finalSummary);
    persistReservation(finalSummary);
    setPhase('completed');
  };

  if (phase === 'summarizing') {
    return (
      <div className="mx-auto w-full max-w-md space-y-4 px-4 py-10" aria-live="polite">
        <h1 className="text-[22px] font-bold text-ink">{uiCopy.summarizingTitle}</h1>
        <p className="flex items-center gap-2 text-[14px] text-ink-2">
          <LoaderCircle className="size-4 shrink-0 animate-spin text-voice" aria-hidden />
          {uiCopy.summarizingDesc}
        </p>
      </div>
    );
  }

  if (phase === 'completed' && appointmentResult) {
    const wizardCopyLocal = getWizardUiCopy(userLocale);
    const isLocalizedSandbox =
      Boolean(activeClinic.isSandbox) && userLocale !== 'ja-JP' && userLocale !== 'en-US';
    const displayClinicName = isLocalizedSandbox
      ? wizardCopyLocal.sandboxName
      : isEn && activeClinic.nameEn
        ? activeClinic.nameEn
        : activeClinic.name;
    const displayAddress = isLocalizedSandbox
      ? wizardCopyLocal.sandboxAddress
      : isEn && activeClinic.addressEn
        ? activeClinic.addressEn
        : activeClinic.address;
    // 架空の模擬クリニック名・ビル名・階数を除去した同一の実在住所・駅ランドマークを両リンクに共通指定
    const mapQuery = resolveClinicMapQuery(
      activeClinic,
      appointmentResult.appointment.address,
    );
    const trimmedOrigin = originLocation?.trim() || '';
    const directionsUrl = buildMapsDirectionsUrl(
      mapQuery,
      trimmedOrigin || undefined,
    );
    const searchUrl = buildMapsSearchUrl(mapQuery);

    return (
      <div className="h-full overflow-y-auto" data-testid="sandbox-call-completed">
        <div className="mx-auto w-full max-w-md space-y-4 px-4 py-5">
          {/* 完了画面2ステップインジケーター */}
          <div className="space-y-2 rounded-xl border border-line bg-surface px-3.5 py-2.5">
            <div className="flex items-center justify-between gap-2">
              {completedPage === 2 ? (
                <button
                  type="button"
                  data-testid="sandbox-completed-back-button"
                  onClick={() => {
                    triggerHaptic('tap');
                    if (showStep4Reminder) {
                      setShowStep4Reminder(false);
                    } else {
                      setCompletedPage(1);
                    }
                  }}
                  className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-line-strong bg-canvas px-2.5 py-1 text-[12px] font-bold text-ink hover:border-voice"
                >
                  <ArrowLeft className="size-3.5 shrink-0" aria-hidden />
                  <span>
                    {showStep4Reminder ? uiCopy.backToCalendarBtn : uiCopy.backToDirectionsBtn}
                  </span>
                </button>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-full bg-voice-soft px-2.5 py-0.5 text-[11px] font-bold text-voice-strong">
                  <Bot className="size-3.5" aria-hidden />
                  {uiCopy.completedBadge}
                </span>
              )}
              <div className="flex items-center gap-1.5">
                <span
                  data-testid="sandbox-completed-page-indicator"
                  className="rounded-full bg-voice-soft px-2.5 py-0.5 text-[11px] font-bold text-voice-strong"
                >
                  {uiCopy.pageIndicator(completedPage)}
                </span>
                <CareAiModeBadge ai={latestAi ?? appointmentResult.ai} compact />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-1.5" aria-hidden>
              {[1, 2].map((stepNum) => (
                <span
                  key={stepNum}
                  className={cx(
                    'h-1.5 rounded-full transition-colors',
                    stepNum <= completedPage ? 'bg-voice' : 'bg-line-strong/50',
                  )}
                />
              ))}
            </div>
          </div>

          {completedPage === 1 ? (
            <div className="space-y-4" data-testid="sandbox-completed-page-1">
              <div className="space-y-1">
                <h1 className="text-[21px] font-bold leading-snug text-ink">
                  {uiCopy.page1Title}
                </h1>
                <p className="text-[13px] leading-relaxed text-ink-2">{uiCopy.page1Desc}</p>
              </div>

              <LocalStorageBadge />

              {savedReservationLocally && (
                <div
                  data-testid="reservation-saved-banner"
                  className="flex items-start gap-2 rounded-xl border border-voice/40 bg-voice-soft px-3.5 py-2.5 text-[13px] font-bold text-voice-strong"
                >
                  <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden />
                  <span>{uiCopy.savedBannerText}</span>
                </div>
              )}

              {/* Google Maps 経路案内リンク（Directions URL + 任意出発地反映） */}
              <section
                aria-labelledby="sandbox-directions-heading"
                className="space-y-3 rounded-xl border border-voice/40 bg-voice-soft p-4"
              >
                <SectionHeading id="sandbox-directions-heading">
                  {uiCopy.directionsHeading}
                </SectionHeading>
                <div className="space-y-1">
                  <p className="text-[14px] font-bold text-ink">{displayClinicName}</p>
                  <p className="text-[13px] text-ink-2">{displayAddress}</p>
                  <p
                    className="text-[12px] font-bold text-voice-strong"
                    data-testid="directions-origin-label"
                  >
                    {uiCopy.originLabel(trimmedOrigin || uiCopy.currentLocationWord)}
                  </p>
                </div>
                <div className="flex flex-col gap-2">
                  {directionsUrl && (
                    <a
                      href={directionsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      data-testid="maps-directions-link"
                      className={buttonClass('primary', 'md', 'w-full')}
                    >
                      <Navigation className="size-4 shrink-0" aria-hidden />
                      <span>{uiCopy.openMapsDirectionsBtn}</span>
                    </a>
                  )}
                  {searchUrl && (
                    <a
                      href={searchUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      data-testid="maps-area-search-link"
                      className={buttonClass('secondary', 'md', 'w-full text-[13px]')}
                    >
                      <MapPin className="size-4 shrink-0" aria-hidden />
                      <span>{uiCopy.viewAreaMapBtn}</span>
                    </a>
                  )}
                </div>
              </section>

              <button
                type="button"
                data-testid="sandbox-completed-next-button"
                onClick={() => {
                  triggerHaptic('step');
                  setCompletedPage(2);
                }}
                className={buttonClass(
                  'primary',
                  'lg',
                  cx('w-full ring-4 ring-teal-300/60', actionCueClass(true)),
                )}
              >
                <span>{uiCopy.nextToCalendarBtn}</span>
                <ArrowRight className="size-5 shrink-0" aria-hidden />
              </button>
            </div>
          ) : showStep4Reminder ? (
            <Step4ReminderView
              clinicName={activeClinic.name}
              clinicNameEn={activeClinic.nameEn}
              clinicAddress={appointmentResult.appointment.address || activeClinic.address}
              clinicPhone={activeClinic.phone}
              appointmentDate={appointmentResult.appointment.date}
              appointmentTime={appointmentResult.appointment.startTime}
              departmentLabel={departmentLabel?.trim() || activeClinic.departments[0] || ''}
              symptomsSummary={symptomsMemo?.trim() || intent.trim()}
              originLocation={trimmedOrigin || undefined}
              turns={turns}
              onBackToStep3={() => setShowStep4Reminder(false)}
              onOpenStep5Simulation={() => {
                triggerHaptic('step');
                if (onOpenStep5Simulation) {
                  onOpenStep5Simulation();
                } else {
                  setShowStep4Reminder(false);
                  setExpandCompletedStep5(true);
                }
              }}
            />
          ) : (
            <div className="space-y-5" data-testid="sandbox-completed-page-2">
              <div className="space-y-1">
                <h1 className="text-[21px] font-bold leading-snug text-ink">
                  {uiCopy.page2Title}
                </h1>
                <p className="text-[13px] leading-relaxed text-ink-2">{uiCopy.page2Desc}</p>
              </div>

              {/* Google Calendar 予約登録プレビュー（Step 3） */}
              <section aria-labelledby="sandbox-calendar-heading" className="space-y-3">
                <SectionHeading id="sandbox-calendar-heading">
                  {uiCopy.calendarHeading}
                </SectionHeading>
                <AppointmentReviewCard
                  appointment={appointmentResult.appointment}
                  source={{
                    kind: 'ai',
                    model:
                      appointmentResult.ai.source === 'gemini'
                        ? appointmentResult.ai.model
                        : 'sandbox-fallback',
                  }}
                />
              </section>

              {/* Step 4 への直線導線：前日リマインド（Gmail × Cloud Tasks）・家族CC共有 */}
              <section className="space-y-2.5 rounded-2xl border-2 border-voice/70 bg-surface p-4 shadow-xs">
                <div className="space-y-0.5">
                  <p className="text-[12px] font-bold text-voice-strong">
                    {uiCopy.step4BoxBadge}
                  </p>
                  <p className="text-[12px] text-ink-2">{uiCopy.step4BoxDesc}</p>
                </div>
                <button
                  type="button"
                  data-testid="open-step4-reminder-button"
                  onClick={() => {
                    triggerHaptic('step');
                    setShowStep4Reminder(true);
                  }}
                  className={buttonClass(
                    'primary',
                    'lg',
                    cx('w-full text-[14px]', actionCueClass(true)),
                  )}
                >
                  <Mail className="size-4 shrink-0" aria-hidden />
                  <span>{uiCopy.openStep4Btn}</span>
                </button>
              </section>

              {/* 予約通話の対話ログを見る（端末ローカル保存）折りたたみアコーディオン */}
              <details
                data-testid="sandbox-call-transcript-details"
                className="rounded-xl border border-line bg-surface"
              >
                <summary className="flex min-h-11 cursor-pointer items-center justify-between px-4 py-3 text-[14px] font-bold text-ink">
                  <span>{uiCopy.transcriptAccordionTitle}</span>
                  <span className="shrink-0 font-normal text-ink-2">
                    {uiCopy.transcriptCountLabel(turns.length)}
                  </span>
                </summary>
                <ol className="space-y-2.5 border-t border-line px-4 py-3 text-[14px]">
                  {turns.map((turn) => {
                    const isReceptionist = turn.sender === 'receptionist';
                    return (
                      <li key={turn.id} className="space-y-0.5">
                        <p className="text-[12px] font-bold text-ink-2">
                          {isReceptionist ? uiCopy.speakerReceptionist : uiCopy.speakerPatient}
                        </p>
                        <p className="text-ink">{turn.textJa}</p>
                        {turn.textEn && (
                          <p className="text-[12px] text-ink-2">
                            {localePreset.flag} {turn.textEn}
                          </p>
                        )}
                      </li>
                    );
                  })}
                </ol>
              </details>

              {/* 最下部：病院到着後の「対面診察モード」シームレス引き継ぎボタン */}
              <section className="space-y-3 rounded-2xl border-2 border-voice bg-voice-soft p-4 shadow-sm">
                <p className="text-[13px] font-bold text-voice-strong">
                  {uiCopy.handoffSectionLabel}
                </p>
                <Link
                  href={CONSULT_PATH}
                  onClick={() => {
                    triggerHaptic('step');
                    requestConsultReset();
                    requestHomeHubReset();
                  }}
                  data-testid="handoff-to-consult-link"
                  className={buttonClass(
                    'primary',
                    'lg',
                    cx(
                      'w-full py-3.5 text-center leading-snug ring-4 ring-teal-300/60',
                      actionCueClass(true),
                    ),
                  )}
                >
                  <span>{uiCopy.handoffConsultLinkLabel}</span>
                </Link>
              </section>

              <button
                type="button"
                onClick={() => {
                  requestHomeHubReset();
                  onExit();
                }}
                className={buttonClass('secondary', 'md', 'w-full')}
              >
                {uiCopy.backToHubBtn}
              </button>
            </div>
          )}

          {/* Step 5：予約完了後すぐに使える「当日受診モード（受付提示カード・持ち物・筆談・埋め込みマップ）」 */}
          <SameDayVisitPanel
            clinic={activeClinic}
            symptomsMemo={symptomsMemo?.trim() || intent.trim()}
            departmentLabel={departmentLabel?.trim() || activeClinic.departments[0] || ''}
            appointmentDateTimeLabel={
              [appointmentResult.appointment.date, appointmentResult.appointment.startTime]
                .filter(Boolean)
                .join(' ') || undefined
            }
            defaultExpanded={expandCompletedStep5}
            testId="completed-step5-panel"
          />
        </div>
      </div>
    );
  }

  const activeModeLabels =
    TWILIO_MODE_LABELS[callMode][userLocale] ??
    TWILIO_MODE_LABELS[callMode]['ja-JP'];

  const showSuggestionsGuide =
    !isReservationConfirmed &&
    suggestions.length > 0 &&
    !isSuggestionsOpen &&
    !isBotThinking &&
    !isDialing;

  return (
    <div className="flex h-full flex-col bg-canvas" data-testid="sandbox-call-view">
      {/* スリム化した通話ステータス帯（重複バッジ・長文説明を排除し、会話タイムライン縦幅を広く確保） */}
      <div className="shrink-0 space-y-1 border-b border-line bg-surface px-3 py-1.5">
        <div className="flex items-center justify-between gap-1.5">
          <p
            data-testid="twilio-call-mode-badge"
            className="flex min-w-0 items-center gap-1 text-[11px] font-medium text-ink-2"
          >
            <span aria-hidden className="eb-live-dot size-2 shrink-0 rounded-full bg-voice" />
            <span className="truncate">{activeModeLabels.badgeLabel}</span>
          </p>
          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={() => {
                if (ttsEnabled) stopCareSpeech();
                setTtsEnabled((prev) => !prev);
              }}
              aria-pressed={ttsEnabled}
              className={buttonClass(
                'secondary',
                'md',
                'min-h-8 px-2 py-0.5 text-[11px] whitespace-nowrap',
              )}
            >
              {ttsEnabled ? (
                <Volume2 className="size-3.5 shrink-0" aria-hidden />
              ) : (
                <VolumeX className="size-3.5 shrink-0" aria-hidden />
              )}
              <span>{ttsEnabled ? uiCopy.ttsOn : uiCopy.ttsOff}</span>
            </button>
            <button
              type="button"
              onClick={() => void handleFinishCall()}
              className={buttonClass(
                'danger',
                'md',
                'min-h-8 px-2.5 py-0.5 text-[11px] whitespace-nowrap',
              )}
            >
              <PhoneOff className="size-3.5 shrink-0" aria-hidden />
              <span>{uiCopy.endCallBtn}</span>
            </button>
          </div>
        </div>

        {/* コンパクト1行セグメントタブ（AI模擬PSTN / 許可番号PSTN / ローカル模擬） */}
        <div
          data-testid="twilio-mode-selector"
          role="group"
          aria-label="Call Connection Mode"
          className="grid grid-cols-3 gap-0.5 rounded-lg border border-line bg-subtle p-0.5"
        >
          {TWILIO_CALL_MODES.map((modeOption) => {
            const optionLabel =
              TWILIO_MODE_LABELS[modeOption][userLocale]?.shortOptionLabel ??
              TWILIO_MODE_LABELS[modeOption]['ja-JP'].shortOptionLabel;
            const selected = callMode === modeOption;
            return (
              <button
                key={modeOption}
                type="button"
                data-testid={`twilio-mode-option-${modeOption}`}
                aria-pressed={selected}
                onClick={() => {
                  triggerHaptic('tap');
                  handleSelectCallMode(modeOption);
                }}
                className={cx(
                  'min-h-7 rounded-md px-1.5 py-0.5 text-[11px] font-bold transition-colors',
                  selected
                    ? 'bg-voice text-on-voice shadow-2xs'
                    : 'text-ink-2 hover:bg-surface hover:text-ink',
                )}
              >
                {optionLabel}
              </button>
            );
          })}
        </div>

        {/* 許可済み番号（whitelist_pstn）選択時の電話番号入力バー */}
        {callMode === 'whitelist_pstn' && (
          <div
            data-testid="twilio-whitelist-panel"
            className="flex flex-wrap items-center gap-1.5 rounded-lg border border-line-strong bg-canvas p-1.5"
          >
            <input
              type="tel"
              data-testid="twilio-whitelist-phone-input"
              value={whitelistTargetPhone}
              onChange={(e) => setWhitelistTargetPhone(e.target.value)}
              placeholder={uiCopy.whitelistPlaceholder}
              aria-label={uiCopy.whitelistPlaceholder}
              className="min-h-8 min-w-[170px] flex-1 rounded-md border border-line-strong bg-surface px-2.5 text-[12px] text-ink"
            />
            <button
              type="button"
              data-testid="twilio-whitelist-dial-button"
              disabled={!whitelistTargetPhone.trim() || isDialing}
              onClick={() => void startTwilioCallForMode('whitelist_pstn', whitelistTargetPhone)}
              className={buttonClass('primary', 'md', 'min-h-8 px-2.5 text-[11px] whitespace-nowrap')}
            >
              <PhoneCall className="size-3.5 shrink-0" aria-hidden />
              <span>{uiCopy.whitelistDialBtn}</span>
            </button>
          </div>
        )}

        {whitelistError && (
          <div
            data-testid="twilio-whitelist-error"
            role="alert"
            className="rounded-lg border border-danger bg-danger-soft px-2.5 py-1 text-[11px] font-bold text-danger"
          >
            {whitelistError}
          </div>
        )}

        {twilioFallbackNotice && (
          <p
            data-testid="twilio-fallback-notice"
            className="rounded-md bg-subtle px-2 py-0.5 text-[11px] text-ink-2"
          >
            ℹ️ {twilioFallbackNotice}
          </p>
        )}
      </div>

      {/* 対話タイムライン（吹き出しエリア縦幅を最大限確保） */}
      <div
        className="min-h-0 flex-1 space-y-3 overflow-y-auto px-3.5 py-3.5"
        role="log"
        aria-label={uiCopy.transcriptAccordionTitle}
      >
        {isDialing && (
          <div
            data-testid="sandbox-dialing-indicator"
            className="flex items-center gap-2 rounded-xl border border-voice/40 bg-voice-soft px-3.5 py-2.5 text-[13px] font-bold text-voice-strong"
          >
            <PhoneCall className="size-4 shrink-0 animate-pulse" aria-hidden />
            <span>{uiCopy.dialingStatus}</span>
          </div>
        )}

        {turns.map((turn) => {
          const isReceptionist = turn.sender === 'receptionist';
          return (
            <div
              key={turn.id}
              className={cx('flex flex-col gap-1', isReceptionist ? 'items-start' : 'items-end')}
            >
              <div className="flex items-center gap-2 px-1 text-[11px] text-ink-2">
                <span className="font-bold text-ink">
                  {isReceptionist ? uiCopy.speakerReceptionist : uiCopy.speakerPatient}
                </span>
                {isReceptionist && (
                  <button
                    type="button"
                    onClick={() => void speakCareText(turn.textJa, { voice: 'female', lang: 'ja-JP' })}
                    className="inline-flex items-center gap-1 font-bold text-voice-strong hover:underline"
                  >
                    <RotateCcw className="size-3" aria-hidden />
                    {uiCopy.replayBtn}
                  </button>
                )}
              </div>
              <div
                className={cx(
                  'max-w-[92%] space-y-1.5 rounded-2xl px-3.5 py-2.5 text-[15px] leading-relaxed',
                  isReceptionist
                    ? 'border border-line-strong bg-surface text-ink'
                    : 'bg-voice text-on-voice',
                )}
              >
                <p className="text-pretty break-words">{turn.textJa}</p>
                {userLocale !== 'ja-JP' && turn.textEn && (
                  <p
                    className={cx(
                      'border-t pt-1.5 text-[13px] leading-snug',
                      isReceptionist ? 'border-line text-ink-2' : 'border-white/25 text-white/90',
                    )}
                  >
                    {localePreset.flag} {turn.textEn}
                  </p>
                )}
              </div>
            </div>
          );
        })}

        {isBotThinking && (
          <p className="flex items-center gap-2 rounded-xl bg-subtle px-3 py-2 text-[12px] text-ink-2">
            <LoaderCircle className="size-3.5 shrink-0 animate-spin text-voice" aria-hidden />
            {uiCopy.botThinkingStatus}
          </p>
        )}

        {isReservationConfirmed && (
          <div className="space-y-1.5">
            <FloatingGuideBadge
              text={guideCopy.callFinishBooking}
              testId="call-confirmed-floating-guide"
            />
            <div className="rounded-xl border border-voice bg-voice-soft p-3 eb-spotlight-active">
              <p className="flex items-center gap-1.5 text-[14px] font-bold text-voice-strong">
                <CalendarCheck className="size-4 shrink-0" aria-hidden />
                {uiCopy.confirmedTitle}
              </p>
              <p className="mt-1 text-[12px] text-ink-2">{uiCopy.confirmedHint}</p>
              <button
                type="button"
                onClick={() => void handleFinishCall()}
                className={buttonClass('guidePulse', 'md', 'mt-2.5 w-full text-[14px]')}
              >
                <CalendarCheck className="size-4 shrink-0" aria-hidden />
                <span>{uiCopy.confirmedEndBtn}</span>
              </button>
            </div>
          </div>
        )}

        {errorMessage && (
          <Notice tone="danger" role="alert">
            {errorMessage}
          </Notice>
        )}
        <div ref={logEndRef} />
      </div>

      {/* 下部入力エリア：AI 3択候補 ＋ 折り返し即答フレーズ＆登録文トグル ＋ 2段自由入力 */}
      <div className="shrink-0 space-y-2 border-t border-line bg-surface px-3 pt-2 pb-[max(0.65rem,env(safe-area-inset-bottom))]">
        {isSpeaking && (
          <p className="flex items-center gap-1.5 text-[11px] font-bold text-voice-strong">
            <span aria-hidden className="eb-live-dot size-2 rounded-full bg-voice" />
            {uiCopy.speakingTtsStatus}
          </p>
        )}

        {showSuggestionsGuide && (
          <FloatingGuideBadge
            text={guideCopy.callTap3Choice}
            testId="call-suggestions-floating-guide"
          />
        )}

        {suggestions.length > 0 && (
          <div
            data-testid="sandbox-suggestions-drawer"
            className="rounded-xl border border-voice/40 bg-voice-soft/45 p-1"
          >
            <button
              type="button"
              data-testid="sandbox-toggle-suggestions-button"
              aria-expanded={isSuggestionsOpen}
              disabled={isBotThinking || isDialing}
              onClick={() => {
                triggerHaptic('tap');
                setIsSuggestionsOpen((prev) => !prev);
              }}
              className={cx(
                'flex min-h-9 w-full items-center justify-between gap-2 rounded-lg border px-3 py-1.5 text-left text-[13px] font-bold transition-all disabled:opacity-50',
                isSuggestionsOpen
                  ? 'border-line-strong bg-surface text-ink hover:border-voice'
                  : 'border-voice bg-voice text-on-voice shadow-2xs ring-2 ring-teal-300/60 hover:bg-voice-strong',
                actionCueClass(showSuggestionsGuide),
              )}
            >
              <span>
                {isSuggestionsOpen
                  ? uiCopy.closeSuggestionsBtn(suggestions.length)
                  : uiCopy.openSuggestionsBtn(suggestions.length)}
              </span>
              <span className="shrink-0 text-[11px] font-normal opacity-90">
                {uiCopy.jpTtsBadge}
              </span>
            </button>

            {isSuggestionsOpen && (
              <div className="grid gap-1.5 pt-1.5" data-testid="sandbox-suggestions">
                {suggestions.map((item, idx) => {
                  const primary = item.displayText ?? item.text;
                  const showSubJa = Boolean(item.displayText && item.displayText !== item.text);
                  return (
                    <button
                      key={`${idx}-${item.text}`}
                      type="button"
                      disabled={isBotThinking || isDialing}
                      onClick={() =>
                        void sendPatientTurn(
                          item.text,
                          userLocale !== 'ja-JP' ? primary : undefined,
                          'suggestion',
                        )
                      }
                      className="flex w-full flex-col items-start gap-0.5 rounded-xl border border-line-strong bg-surface px-3 py-2 text-left transition-colors hover:border-voice hover:bg-voice-soft disabled:opacity-50"
                    >
                      <span className="text-[13px] font-bold leading-snug text-ink">{primary}</span>
                      {showSubJa && (
                        <span className="text-[11px] text-ink-2">
                          🇯🇵 {uiCopy.spokenPrefix} {item.text}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* 対面診察モード（/consult）と統一した2段コンパクト構造：上段ヘッダー（即答ラベル＋登録文トグル）／下段横送りチップレール */}
        <div className="space-y-1" data-testid="sandbox-quick-phrases-bar">
          <div
            data-testid="sandbox-quick-phrases-header"
            className="flex items-center justify-between gap-2"
          >
            <p className="text-[11px] font-bold text-ink-2">
              {getConsultUiCopy(userLocale).quickPhrasesLabel}
            </p>
            <button
              type="button"
              data-testid="sandbox-toggle-saved-phrases-button"
              aria-expanded={isSavedPhrasesOpen}
              onClick={() => setIsSavedPhrasesOpen((prev) => !prev)}
              className={cx(
                'inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[11px] font-bold transition-colors',
                isSavedPhrasesOpen
                  ? 'border-voice bg-voice text-on-voice'
                  : 'border-voice/50 bg-voice-soft text-voice-strong hover:bg-voice hover:text-on-voice',
              )}
            >
              <span>{uiCopy.savedPhrasesBtn(customPhrases.length)}</span>
              {isSavedPhrasesOpen ? (
                <ChevronUp className="size-3 shrink-0" aria-hidden />
              ) : (
                <ChevronDown className="size-3 shrink-0" aria-hidden />
              )}
            </button>
          </div>

          <QuickPhraseRail
            itemCount={standardQuickPhrases.length}
            isEn={isEn}
            testIdPrefix="sandbox-quick-phrases"
          >
            {standardQuickPhrases.map((item) => (
              <button
                key={item.id}
                type="button"
                disabled={isBotThinking || isDialing}
                onClick={() =>
                  void sendPatientTurn(
                    item.textJa,
                    userLocale !== 'ja-JP' ? item.textEn ?? item.label : undefined,
                    'quick_phrase',
                  )
                }
                className="shrink-0 whitespace-nowrap rounded-full border border-line-strong bg-canvas px-2.5 py-0.5 text-[12px] font-bold text-ink transition-colors hover:border-voice hover:bg-voice-soft disabled:opacity-50"
              >
                {item.label}
              </button>
            ))}
          </QuickPhraseRail>

          {isSavedPhrasesOpen && (
            <div
              data-testid="sandbox-saved-phrases-panel"
              className="max-h-28 space-y-1 overflow-y-auto rounded-xl border border-voice/40 bg-voice-soft/60 p-2"
            >
              {customPhrases.length > 0 ? (
                customPhrases.map((phrase) => (
                  <button
                    key={`saved-${phrase.id}`}
                    type="button"
                    disabled={isBotThinking || isDialing || isPolishing}
                    onClick={() => void handleSendSavedCustomPhrase(phrase.text)}
                    className="flex w-full items-center justify-between gap-2 rounded-lg border border-line-strong bg-surface px-2.5 py-1.5 text-left text-[12px] font-bold text-ink transition-colors hover:border-voice hover:bg-voice-soft disabled:opacity-50"
                  >
                    <span className="line-clamp-2 break-words">{phrase.text}</span>
                    <Send className="size-3.5 shrink-0 text-voice-strong" aria-hidden />
                  </button>
                ))
              ) : (
                <p className="px-1 py-0.5 text-[12px] text-ink-2">{uiCopy.noSavedPhrasesHint}</p>
              )}
            </div>
          )}
        </div>

        {voiceUnsupportedNotice && (
          <div data-testid="sandbox-voice-unsupported-notice">
            <Notice tone="caution" role="status">
              {voiceUnsupportedNotice}
            </Notice>
          </div>
        )}

        <div data-testid="sandbox-active-input-container" className="space-y-1.5">
          {/* 1段目（上段）：テキスト入力欄を横幅いっぱい（w-full）に広く確保 */}
          <input
            id="sandbox-free-input"
            type="text"
            aria-label={uiCopy.freeInputAriaLabel}
            value={inputText}
            maxLength={MAX_PATIENT_TEXT_LENGTH}
            onChange={(event) => setInputText(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
                event.preventDefault();
                void handleSendTypedInput();
              }
            }}
            placeholder={uiCopy.freeInputPlaceholder}
            className="min-h-10 w-full rounded-lg border border-line-strong bg-canvas px-3 text-[14px] text-ink placeholder:text-ink-2/70 focus:border-voice"
          />

          {/* 2段目（下段）：左から [🎤 音声入力]・[✨ AI整形]・[📤 送信] を横並び配置 */}
          <div
            data-testid="sandbox-active-action-row"
            className="grid grid-cols-3 gap-1.5"
          >
            <button
              type="button"
              data-testid="sandbox-voice-input-button"
              disabled={isBotThinking || isDialing}
              onClick={handleToggleVoiceInput}
              aria-pressed={isVoiceRecording}
              aria-label={isVoiceRecording ? uiCopy.voiceAriaStop : uiCopy.voiceAriaStart}
              className={buttonClass(
                isVoiceRecording ? 'danger' : 'secondary',
                'md',
                'min-h-9 w-full px-2 text-[12px] whitespace-nowrap',
              )}
            >
              {isVoiceRecording ? (
                <Square className="size-3.5 shrink-0" aria-hidden />
              ) : (
                <Mic className="size-3.5 shrink-0" aria-hidden />
              )}
              <span>{isVoiceRecording ? uiCopy.voiceBtnStop : uiCopy.voiceBtnStart}</span>
            </button>

            <button
              type="button"
              data-testid="sandbox-active-polish-button"
              disabled={!inputText.trim() || isPolishing || isBotThinking || isDialing}
              onClick={() => void handleRequestPolish()}
              className={buttonClass(
                'secondary',
                'md',
                'min-h-9 w-full px-2 text-[12px] whitespace-nowrap',
              )}
            >
              {isPolishing && (
                <LoaderCircle className="size-3.5 shrink-0 animate-spin text-voice" aria-hidden />
              )}
              <span>{uiCopy.polishBtn}</span>
            </button>

            <button
              type="button"
              data-testid="sandbox-send-button"
              disabled={!inputText.trim() || isPolishing || isBotThinking || isDialing}
              onClick={() => void handleSendTypedInput()}
              className={buttonClass(
                'primary',
                'md',
                'min-h-9 w-full px-2 text-[12px] whitespace-nowrap',
              )}
            >
              <span>{uiCopy.sendBtn}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

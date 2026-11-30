"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  Bot,
  CalendarCheck,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardPaste,
  Globe,
  Home,
  LoaderCircle,
  Mic,
  Send,
  Sparkles,
  Stethoscope,
  Trash2,
  Volume2,
  Wand2,
  X,
} from 'lucide-react';
import { AppHeader, CallStatus } from '@/components/AppHeader';
import { ConsultationSummaryCard } from '@/components/ConsultationSummaryCard';
import { CustomPhrasesSection, useCareCustomPhrases } from '@/components/CustomPhrases';
import { DemoDataNotice } from '@/components/DemoDataNotice';
import { FloatingGuideBadge } from '@/components/FloatingGuideBadge';
import { LocalStorageBadge } from '@/components/LocalStorageBadge';
import { QuickPhraseRail } from '@/components/QuickPhraseRail';
import { SpeechProgressBar } from '@/components/SpeechProgressBar';
import { VoiceInputButton } from '@/components/VoiceInputButton';
import { FieldBadge, Notice, actionCueClass, buttonClass, cx, spotlightCardClass } from '@/components/ui';
import { useUserLanguage } from '@/contexts/UserLanguageContext';
import { useCareVoiceInput } from '@/hooks/useCareVoiceInput';
import { useVisualViewportHeight } from '@/hooks/useVisualViewportHeight';
import type { AiMeta } from '@/lib/aiMeta';
import { MAX_PATIENT_TEXT_LENGTH } from '@/lib/callProtocol';
import type { SuggestionItem } from '@/lib/callProtocol';
import {
  appendVoiceTranscript,
  getCareSpeechProgressSnapshot,
  getServerCareSpeechProgressSnapshot,
  speakCareText,
  speakCareTextUntilEnd,
  stopCareSpeech,
  subscribeCareSpeechProgress,
  unlockCareAudio,
} from '@/lib/careSpeech';
import {
  createConsultationId,
  deleteConsultationRecord,
  deleteReservationRecord,
  formatSavedRecordTimestamp,
  getSavedConsultationsSnapshot,
  getSavedReservationsSnapshot,
  getServerSavedConsultationsSnapshot,
  getServerSavedReservationsSnapshot,
  saveConsultationRecord,
  subscribeSavedConsultations,
  subscribeSavedReservations,
} from '@/lib/careStorage';
import { SANDBOX_CLINIC } from '@/lib/careTypes';
import type {
  ConsultationSummary,
  ConsultationTurn,
  DoctorLanguage,
  SavedConsultationRecord,
  SavedReservationRecord,
} from '@/lib/careTypes';
import {
  detectClinicLanguageFromLocation,
  getClinicLanguageMeta,
  localizeJapaneseDomesticAddressForLocale,
} from '@/lib/clinicRegion';
import type { ClinicSpokenLocale } from '@/lib/clinicRegion';
import {
  commitPendingCustomPhrase,
  getDefaultCarePhraseForClinicLocale,
  isDefaultCareCustomPhraseText,
} from '@/lib/customPhrases';
import { requestDraftPolish } from '@/lib/draftPolish';
import { triggerHaptic } from '@/lib/haptics';
import {
  HOME_HUB_RESET_HREF,
  consumePendingConsultHandoff,
  getConsultResetSnapshot,
  getServerConsultResetSnapshot,
  requestConsultReset,
  requestHomeHubReset,
  subscribeConsultReset,
} from '@/lib/homeReset';
import {
  CARE_EXAMPLES,
  CARE_EXAMPLES_5,
  getLocalePreset,
} from '@/lib/i18n';
import type { ConsultQuickPhraseItem } from '@/lib/i18n';
import { sliceTextByProgress } from '@/lib/textStreaming';
import {
  buildAllergyAckByLocale,
  isUntranslatedJapaneseForLocale,
  sanitizePureJapaneseHospitalText,
  translateJapaneseMedicalFallback,
  translateSymptomsToLocaleFallback,
} from '@/lib/medicalTranslationFallback';
import {
  buildConsultInitialNote,
  getConsultQuickPhrases6,
  getConsultUiCopy,
  getDoctorPanelCopyForClinic,
  getGuideCoachCopy,
  getSharedUiCopy,
  getVoiceInputUiCopy,
  getWizardUiCopy,
} from '@/lib/multilingual6Copy';
import type { SupportedLocale } from '@/lib/userLanguage';

type ConsultPhase = 'setup' | 'active' | 'summarizing' | 'summary';

function prependAckSentence(
  ack: string,
  body: string,
  locale: ClinicSpokenLocale,
): string {
  if (!ack) return body;
  const noSpace =
    locale === 'ja-JP' ||
    locale === 'cmn-Hans-CN' ||
    locale === 'yue-Hant-HK' ||
    locale === 'zh-TW';
  return noSpace ? `${ack}${body}` : `${ack} ${body}`;
}

function buildLocalInitialDoctorTurn(
  patientLocale: SupportedLocale,
  doctorLocale: ClinicSpokenLocale,
  preEnteredAllergyMemo?: string,
  chiefComplaint?: string,
): { doctorJa: string; doctorEn: string; suggestions: SuggestionItem[]; ai: AiMeta } {
  const isOverseasDoctor = doctorLocale !== 'ja-JP';
  const isSameLangBothSides = (patientLocale as string) === (doctorLocale as string);
  const foreignLocale = isOverseasDoctor ? doctorLocale : patientLocale;
  const trimmedAllergy = preEnteredAllergyMemo?.trim() ?? '';
  const ackJa = trimmedAllergy ? buildAllergyAckByLocale(trimmedAllergy, 'ja-JP') : '';
  const doctorEnLocale: ClinicSpokenLocale = foreignLocale === 'ja-JP' ? 'en-US' : foreignLocale;
  const ackDoctorEn = trimmedAllergy
    ? buildAllergyAckByLocale(trimmedAllergy, doctorEnLocale)
    : '';
  const cleanComplaintRaw = (chiefComplaint ?? '').split('\n')[0]?.trim() ?? '';
  const symptomJa = cleanComplaintRaw
    ? sanitizePureJapaneseHospitalText(cleanComplaintRaw, '').replace(/[。．.\s]+$/u, '').slice(0, 60)
    : '';
  const symptomForeign =
    cleanComplaintRaw && foreignLocale !== 'ja-JP'
      ? translateSymptomsToLocaleFallback(
          cleanComplaintRaw,
          foreignLocale === 'zh-TW' ? 'yue-Hant-HK' : foreignLocale,
        )
          .replace(/[。．.\s]+$/u, '')
          .slice(0, 80)
      : '';
  const hasInitialComplaint = Boolean(cleanComplaintRaw);
  const doctorJa = hasInitialComplaint
    ? `「${symptomJa || 'お伝えいただいたお身体の不調'}」の症状ですね、承知しました。${ackJa}もう少し詳しく確認させてください。現在の熱の推移や、ほかに咳・鼻水などの随伴症状はありますか？`
    : prependAckSentence(
        ackJa,
        '本日はどのような症状でしょうか？いつ頃から始まり、熱は測りましたか？',
        'ja-JP',
      );

  if (isOverseasDoctor) {
    const buildOverseasEntry = (
      target: Exclude<ClinicSpokenLocale, 'ja-JP'>,
      complaintSnippet: string,
    ): { doctorText: string; replies: [string, string, string]; sameTags: [string, string, string] } => {
      const hasComp = Boolean(complaintSnippet);
      switch (target) {
        case 'en-US':
          return {
            doctorText: hasComp
              ? `I understand you are experiencing "${complaintSnippet}". Could you tell me how your symptoms have changed and whether you have any cough or runny nose?`
              : 'What brings you in today? When did your symptoms start, and have you checked your temperature?',
            replies: [
              'My throat has hurt since last night, and I had a 38.0°C fever this morning.',
              'My symptoms started 2 to 3 days ago with mild fatigue.',
              'The pain started this morning, and I have not measured my temperature yet.',
            ],
            sameTags: ['Since last night', '2-3 days ago', 'No temp yet'],
          };
        case 'cmn-Hans-CN':
          return {
            doctorText: hasComp
              ? `我已了解您「${complaintSnippet}」的症状。请问目前体温变化如何，还有咳嗽或流鼻涕等其他不适吗？`
              : '请问今天哪里不舒服？症状从什么时候开始的，量过体温了吗？',
            replies: [
              '昨晚开始嗓子疼，今早发烧38.0度。',
              '症状从2〜3天前开始，伴有轻微乏力。',
              '今早开始疼痛，但还没有量体温。',
            ],
            sameTags: ['昨晚发烧', '2〜3天前', '尚未测温'],
          };
        case 'zh-TW':
          return {
            doctorText: hasComp
              ? `我已了解您「${complaintSnippet}」的症狀。請問目前體溫變化如何，還有咳嗽或流鼻水等其他不適嗎？`
              : '請問您今天主要是哪裡不舒服？大約從什麼時候開始的，量過體溫了嗎？',
            replies: [
              '從昨天晚上開始喉嚨痛，今天早上有38.0度發燒。',
              '大概兩三天前開始不舒服，還有一點疲倦感。',
              '今天早上才開始痛，還沒來得及量體溫。',
            ],
            sameTags: ['昨晚發燒', '兩三天前', '尚未量體溫'],
          };
        case 'yue-Hant-HK':
          return {
            doctorText: hasComp
              ? `我明白你有「${complaintSnippet}」嘅症狀。請問而家體溫同痛楚程度點樣，仲有冇咳或流鼻水等其他唔舒服？`
              : '請問今日邊度唔舒服？幾時開始有症狀，有無探過熱？',
            replies: [
              '尋晚開始喉嚨痛，今朝探熱有38.0度發燒。',
              '2至3日前開始有症狀，有少少攰。',
              '今朝開始痛，不過仲未探熱。',
            ],
            sameTags: ['尋晚發燒', '2至3日前', '未探熱'],
          };
        case 'ko-KR':
          return {
            doctorText: hasComp
              ? `'${complaintSnippet}' 증상이시군요, 알겠습니다. 현재 체온 변화나 기침·콧물 같은 동반 증상은 있으신가요?`
              : '오늘은 어떤 증상으로 오셨나요? 언제부터 시작되었고 열은 재보셨나요?',
            replies: [
              '어젯밤부터 목이 아프고 오늘 아침 38.0도 열이 있었습니다.',
              '2~3일 전부터 증상이 시작되었고 약간 몸살 기운이 있습니다.',
              '오늘 아침부터 아프기 시작했고 아직 체온은 재지 못했습니다.',
            ],
            sameTags: ['어젯밤·발열', '2~3일 전', '체온 미측정'],
          };
        case 'fr-FR':
          return {
            doctorText: hasComp
              ? `J’ai bien noté vos symptômes (« ${complaintSnippet} »). Comment évoluent-ils et avez-vous d’autres signes comme de la toux ?`
              : 'Quels sont vos symptômes aujourd’hui ? Quand ont-ils commencé et avez-vous pris votre température ?',
            replies: [
              'J’ai mal à la gorge depuis hier soir et j’avais 38,0 °C de fièvre ce matin.',
              'Les symptômes ont commencé il y a 2 ou 3 jours avec une légère fatigue.',
              'La douleur a commencé ce matin, mais je n’ai pas encore pris ma température.',
            ],
            sameTags: ['Hier soir', '2-3 jours', 'Pas de temp.'],
          };
      }
    };

    const docEntry = buildOverseasEntry(
      doctorLocale as Exclude<ClinicSpokenLocale, 'ja-JP'>,
      symptomForeign || cleanComplaintRaw,
    );
    const fullDocEn = prependAckSentence(ackDoctorEn, docEntry.doctorText, doctorEnLocale);

    if (isSameLangBothSides) {
      return {
        doctorJa: fullDocEn,
        doctorEn: fullDocEn,
        suggestions: [0, 1, 2].map((i) => ({
          text: docEntry.replies[i]!,
          displayText: docEntry.replies[i]!,
          tag: docEntry.sameTags[i]!,
        })),
        ai: { source: 'fallback', reason: 'not_configured' },
      };
    }

    const patientEntry =
      patientLocale === 'ja-JP'
        ? {
            doctorText: doctorJa,
            replies: [
              '昨日の夜から喉の痛みがあり、今朝は38.0度の熱がありました。',
              '2〜3日前から痛みがあり、少しだるさもあります。',
              '今朝から痛みが出ましたが、熱はまだ測れていません。',
            ] as [string, string, string],
            sameTags: ['昨夜・発熱あり', '数日前から', '今朝・未検温'] as [string, string, string],
          }
        : (() => {
            const ackPat = trimmedAllergy ? buildAllergyAckByLocale(trimmedAllergy, patientLocale) : '';
            const symPat = cleanComplaintRaw
              ? translateSymptomsToLocaleFallback(cleanComplaintRaw, patientLocale)
                  .replace(/[。．.\s]+$/u, '')
                  .slice(0, 80)
              : '';
            const rawPat = buildOverseasEntry(patientLocale, symPat || cleanComplaintRaw);
            return {
              ...rawPat,
              doctorText: prependAckSentence(ackPat, rawPat.doctorText, patientLocale),
            };
          })();

    return {
      doctorJa: patientEntry.doctorText,
      doctorEn: fullDocEn,
      suggestions: [0, 1, 2].map((i) => ({
        text: docEntry.replies[i]!,
        displayText: patientEntry.replies[i]!,
        tag: patientEntry.sameTags[i]!,
      })),
      ai: { source: 'fallback', reason: 'not_configured' },
    };
  }

  if (foreignLocale === 'cmn-Hans-CN') {
    return {
      doctorJa,
      doctorEn: prependAckSentence(
        ackDoctorEn,
        hasInitialComplaint
          ? `我已了解您「${symptomForeign || cleanComplaintRaw}」的症状。请问目前体温变化如何，还有咳嗽或流鼻涕等其他不适吗？`
          : '请问今天哪里不舒服？症状从什么时候开始的，量过体温了吗？',
        doctorEnLocale,
      ),
      suggestions: [
        {
          text: '昨日の夜から喉の痛みがあり、今朝は38.0度の熱がありました。',
          displayText: '昨晚开始嗓子疼，今早量体温发烧38.0度。',
          tag: '昨晚起发烧',
        },
        {
          text: '3日前から症状が続いており、微熱とだるさがあります。',
          displayText: '症状从3天前开始，有低烧和乏力感。',
          tag: '3天前开始',
        },
        {
          text: '痛みは今朝からですが、まだ体温は測れていません。',
          displayText: '今早开始疼痛，但还没有量体温。',
          tag: '尚未量体温',
        },
      ],
      ai: { source: 'fallback', reason: 'not_configured' },
    };
  }

  if (foreignLocale === 'yue-Hant-HK') {
    return {
      doctorJa,
      doctorEn: prependAckSentence(
        ackDoctorEn,
        hasInitialComplaint
          ? `我明白你有「${symptomForeign || cleanComplaintRaw}」嘅症狀。請問而家體溫同痛楚程度點樣，仲有冇咳或流鼻水等其他唔舒服？`
          : '請問今日邊度唔舒服？幾時開始有症狀，有無探過熱？',
        doctorEnLocale,
      ),
      suggestions: [
        {
          text: '昨日の夜から喉の痛みがあり、今朝は38.0度の熱がありました。',
          displayText: '尋晚開始喉嚨痛，今朝探熱有38.0度發燒。',
          tag: '尋晚起發燒',
        },
        {
          text: '3日前から症状が続いており、微熱とだるさがあります。',
          displayText: '3日前開始唔舒服，有少少低燒同周身攰。',
          tag: '3日前開始',
        },
        {
          text: '痛みは今朝からですが、まだ体温は測れていません。',
          displayText: '今朝開始痛，不過仲未探熱。',
          tag: '未探熱',
        },
      ],
      ai: { source: 'fallback', reason: 'not_configured' },
    };
  }

  if (foreignLocale === 'ko-KR') {
    return {
      doctorJa,
      doctorEn: prependAckSentence(
        ackDoctorEn,
        hasInitialComplaint
          ? `'${symptomForeign || cleanComplaintRaw}' 증상이시군요, 알겠습니다. 현재 체온 변화나 기침·콧물 같은 동반 증상은 있으신가요?`
          : '오늘은 어떤 증상으로 오셨나요? 언제부터 시작되었고 열은 재보셨나요?',
        doctorEnLocale,
      ),
      suggestions: [
        {
          text: '昨日の夜から喉の痛みがあり、今朝は38.0度の熱がありました。',
          displayText: '어젯밤부터 목이 아프고 오늘 아침 38.0도 열이 있었습니다.',
          tag: '어젯밤 발열',
        },
        {
          text: '3日前から症状が続いており、微熱とだるさがあります。',
          displayText: '3일 전부터 증상이 시작되었고 미열과 몸살 기운이 있습니다.',
          tag: '3일 전부터',
        },
        {
          text: '痛みは今朝からですが、まだ体温は測れていません。',
          displayText: '오늘 아침부터 아프기 시작했고 아직 체온은 재지 못했습니다.',
          tag: '체온 미측정',
        },
      ],
      ai: { source: 'fallback', reason: 'not_configured' },
    };
  }

  if (foreignLocale === 'fr-FR') {
    return {
      doctorJa,
      doctorEn: prependAckSentence(
        ackDoctorEn,
        hasInitialComplaint
          ? `J’ai bien noté vos symptômes (« ${symptomForeign || cleanComplaintRaw} »). Comment évoluent-ils et avez-vous d’autres signes comme de la toux ?`
          : 'Quels sont vos symptômes aujourd’hui ? Quand ont-ils commencé et avez-vous pris votre température ?',
        doctorEnLocale,
      ),
      suggestions: [
        {
          text: '昨日の夜から喉の痛みがあり、今朝は38.0度の熱がありました。',
          displayText: 'J’ai mal à la gorge depuis hier soir et 38,0 °C de fièvre ce matin.',
          tag: 'Hier soir · Fièvre',
        },
        {
          text: '3日前から症状が続いており、微熱とだるさがあります。',
          displayText: 'Les symptômes ont commencé il y a 3 jours avec fatigue et légère fièvre.',
          tag: 'Depuis 3 jours',
        },
        {
          text: '痛みは今朝からですが、まだ体温は測れていません。',
          displayText:
            'La douleur a commencé ce matin, mais je n’ai pas encore pris ma température.',
          tag: 'Sans thermomètre',
        },
      ],
      ai: { source: 'fallback', reason: 'not_configured' },
    };
  }

  return {
    doctorJa,
    doctorEn: prependAckSentence(
      ackDoctorEn,
      hasInitialComplaint
        ? `I understand you are experiencing "${symptomForeign || cleanComplaintRaw}". Could you tell me how your symptoms have progressed and whether you have any cough or runny nose?`
        : 'What brings you in today? When did your symptoms start, and have you checked your temperature?',
      doctorEnLocale,
    ),
    suggestions:
      foreignLocale === 'en-US'
        ? [
            {
              text: '昨日の夜から喉の痛みがあり、今朝は38.0度の熱がありました。',
              displayText:
                'My throat has hurt since last night, and I had a 38.0°C fever this morning.',
              tag: 'Since last night',
            },
            {
              text: '3日前から症状が続いており、微熱とだるさがあります。',
              displayText: 'Symptoms started 3 days ago with a mild fever and fatigue.',
              tag: '3 days ago',
            },
            {
              text: '痛みは今朝からですが、まだ体温は測れていません。',
              displayText:
                'The pain started this morning, and I have not measured my temperature yet.',
              tag: 'No temp yet',
            },
          ]
        : [
            {
              text: '昨日の夜から喉の痛みがあり、今朝は38.0度の熱がありました。',
              displayText: '昨日の夜から喉の痛みがあり、今朝は38.0度の熱がありました。',
              tag: '昨夜・発熱あり',
            },
            {
              text: '2〜3日前から痛みがあり、少しだるさもあります。',
              displayText: '2〜3日前から痛みがあり、少しだるさもあります。',
              tag: '数日前から',
            },
            {
              text: '今朝から痛みが出ましたが、熱はまだ測れていません。',
              displayText: '今朝から痛みが出ましたが、熱はまだ測れていません。',
              tag: '今朝・未検温',
            },
          ],
    ai: { source: 'fallback', reason: 'not_configured' },
  };
}

export default function FaceToFaceConsultPage() {
  const consultResetGeneration = useSyncExternalStore(
    subscribeConsultReset,
    getConsultResetSnapshot,
    getServerConsultResetSnapshot,
  );

  useEffect(() => {
    const consumeResetParam = () => {
      if (typeof window === 'undefined') return;
      const params = new URLSearchParams(window.location.search);
      if (params.get('reset') === '1') {
        requestConsultReset();
        params.delete('reset');
        const nextQuery = params.toString();
        const cleanUrl = `${window.location.pathname}${nextQuery ? `?${nextQuery}` : ''}${window.location.hash}`;
        window.history.replaceState(window.history.state, '', cleanUrl);
      }
    };

    consumeResetParam();
    window.addEventListener('popstate', consumeResetParam);
    return () => {
      window.removeEventListener('popstate', consumeResetParam);
    };
  }, [consultResetGeneration]);

  return <FaceToFaceConsultContent key={consultResetGeneration} />;
}

function FaceToFaceConsultContent() {
  const { userLanguage: contextUserLanguage, userLocale } = useUserLanguage();
  const localePreset = getLocalePreset(userLocale);
  const [overseasDoctorMode, setOverseasDoctorMode] = useState(false);

  // トップ画面の履歴セクションから引き継ぎ指定で遷移してきた場合は初期レンダーで反映して準備 Step 2 へ進める
  const [initialHandoff] = useState(() => consumePendingConsultHandoff());

  const [phase, setPhase] = useState<ConsultPhase>('setup');
  const [setupStep, setSetupStep] = useState<1 | 2>(() => (initialHandoff ? 2 : 1));
  const [clinicNameOverride, setClinicNameOverride] = useState<string | null>(
    () => initialHandoff?.clinicName ?? null,
  );
  const [clinicAddressOverride, setClinicAddressOverride] = useState<string | null>(() => {
    if (!initialHandoff) return null;
    return (
      initialHandoff.clinicAddress ??
      (initialHandoff.clinicName.includes('EchoBridge Care') ? SANDBOX_CLINIC.address : '')
    );
  });
  const [chiefComplaint, setChiefComplaint] = useState(
    () => initialHandoff?.chiefComplaint ?? '',
  );
  const [isPolishingComplaint, setIsPolishingComplaint] = useState(false);
  const [allergyMemo, setAllergyMemo] = useState('');
  const [handoffAppliedId, setHandoffAppliedId] = useState<string | null>(() =>
    initialHandoff ? (initialHandoff.reservationId ?? 'history-handoff') : null,
  );
  const [isStartingConsult, setIsStartingConsult] = useState(false);
  const [isInitialPatientSpeaking, setIsInitialPatientSpeaking] = useState(false);
  const [lastAiMeta, setLastAiMeta] = useState<AiMeta | null>(null);
  const updateAiMetaSafe = (nextAi?: AiMeta | null) => {
    if (!nextAi) return;
    setLastAiMeta((prev) =>
      prev?.source === 'gemini' && nextAi.source !== 'gemini' ? prev : nextAi,
    );
  };

  const [turns, setTurns] = useState<ConsultationTurn[]>([]);
  const [streamingDoctorTurn, setStreamingDoctorTurn] = useState<{
    turnId: string;
    ratio: number;
  } | null>(null);
  const [suggestions, setSuggestions] = useState<SuggestionItem[]>([]);
  const [isSuggestionsOpen, setIsSuggestionsOpen] = useState(false);
  const [hasUsedConsultSuggestions, setHasUsedConsultSuggestions] = useState(false);
  const [patientInput, setPatientInput] = useState('');

  const [isDoctorSimulating, setIsDoctorSimulating] = useState(false);
  const [isPatientPolishing, setIsPatientPolishing] = useState(false);
  const [isSendingToDoctor, setIsSendingToDoctor] = useState(false);
  const [isAwaitingDoctorTurn, setIsAwaitingDoctorTurn] = useState(false);
  const [doctorLiveText, setDoctorLiveText] = useState('');
  const [doctorManualOpen, setDoctorManualOpen] = useState(false);
  const [doctorManualText, setDoctorManualText] = useState('');
  const [isSavedPhrasesOpen, setIsSavedPhrasesOpen] = useState(false);
  const [isConsultationComplete, setIsConsultationComplete] = useState(false);
  const [errorNotice, setErrorNotice] = useState<string | null>(null);

  const [summary, setSummary] = useState<ConsultationSummary | null>(null);
  const [summaryCreatedAt, setSummaryCreatedAt] = useState<string | null>(null);
  const [savedLocally, setSavedLocally] = useState(true);
  const [viewingSavedRecord, setViewingSavedRecord] = useState<SavedConsultationRecord | null>(null);

  const savedRecords = useSyncExternalStore(
    subscribeSavedConsultations,
    getSavedConsultationsSnapshot,
    getServerSavedConsultationsSnapshot,
  );

  const savedReservations = useSyncExternalStore(
    subscribeSavedReservations,
    getSavedReservationsSnapshot,
    getServerSavedReservationsSnapshot,
  );

  const wizardUiCopy = getWizardUiCopy(userLocale);
  const localizedSandboxName =
    userLocale !== 'ja-JP' ? wizardUiCopy.sandboxName : SANDBOX_CLINIC.name;
  const localizedSandboxAddress =
    userLocale !== 'ja-JP' ? wizardUiCopy.sandboxAddress : SANDBOX_CLINIC.address;
  const latestSavedReservation = savedReservations[0];
  const isForeignUi = userLocale !== 'ja-JP';
  const rawClinicName =
    clinicNameOverride !== null
      ? clinicNameOverride
      : latestSavedReservation?.clinicName
        ? isForeignUi && latestSavedReservation.clinicNameEn
          ? latestSavedReservation.clinicNameEn
          : latestSavedReservation.clinicName
        : localizedSandboxName;
  const clinicName =
    rawClinicName.trim() === SANDBOX_CLINIC.name ||
    (rawClinicName.includes('EchoBridge Care') &&
      rawClinicName.trim() !== wizardUiCopy.sandboxName &&
      isForeignUi)
      ? localizedSandboxName
      : rawClinicName;
  const rawClinicAddress =
    clinicAddressOverride !== null
      ? clinicAddressOverride
      : latestSavedReservation?.clinicName
        ? latestSavedReservation.address?.trim() ||
          (latestSavedReservation.clinicName.includes('EchoBridge Care')
            ? localizedSandboxAddress
            : '')
        : localizedSandboxAddress;
  const clinicAddress =
    rawClinicAddress.includes('1-2-3 Shinjuku') || rawClinicAddress === SANDBOX_CLINIC.address
      ? localizedSandboxAddress
      : localizeJapaneseDomesticAddressForLocale(rawClinicAddress, userLocale);

  const detectedClinicLang = detectClinicLanguageFromLocation({
    clinicName,
    clinicAddress,
    isSandbox: clinicName.includes('EchoBridge Care'),
  });
  const isManualOverseas =
    !detectedClinicLang.isOverseas && userLocale !== 'ja-JP' && overseasDoctorMode;
  const isOverseasEnDoctor = detectedClinicLang.isOverseas || isManualOverseas;
  const patientLocale: SupportedLocale = detectedClinicLang.isOverseas
    ? userLocale
    : isManualOverseas
    ? 'ja-JP'
    : userLocale;
  const doctorLocale: ClinicSpokenLocale = detectedClinicLang.isOverseas
    ? detectedClinicLang.clinicLocale
    : isManualOverseas
    ? userLocale
    : 'ja-JP';
  const isSamePatientAndDoctorLang = (patientLocale as string) === (doctorLocale as string);
  const doctorClinicMeta = getClinicLanguageMeta(doctorLocale);
  const doctorShortLangLabel = doctorClinicMeta.shortBadge
    .replace(doctorClinicMeta.flag, '')
    .trim();

  const effectiveUiLocale: SupportedLocale = patientLocale;
  const patientPreset = getLocalePreset(patientLocale);
  const consultCopy = getConsultUiCopy(effectiveUiLocale);
  const uiConsultCopy = getConsultUiCopy(userLocale);
  const doctorPanelCopy = getDoctorPanelCopyForClinic(doctorLocale);
  const voiceCopy = getVoiceInputUiCopy(effectiveUiLocale);
  const guideCopy = getGuideCoachCopy(effectiveUiLocale);
  const sharedCopy = getSharedUiCopy(effectiveUiLocale);
  const userLanguage: 'ja' | 'en' = patientLocale === 'ja-JP' ? 'ja' : 'en';
  const isEn = patientLocale !== 'ja-JP';
  const doctorLanguage: DoctorLanguage = isOverseasEnDoctor ? 'en' : 'ja';

  const { isKeyboardOpen, resetViewportScroll } = useVisualViewportHeight(
    phase === 'active',
  );
  const hasMountedViewportRef = useRef(false);
  useEffect(() => {
    if (!hasMountedViewportRef.current) {
      hasMountedViewportRef.current = true;
      return;
    }
    resetViewportScroll();
  }, [phase, setupStep, resetViewportScroll]);
  const patientInputRef = useRef<HTMLInputElement>(null);
  const polishRequestSeqRef = useRef(0);

  const setupVoiceInput = useCareVoiceInput({
    lang: patientPreset.sttBcp47,
    uiLocale: patientLocale,
    disabled: isStartingConsult || isPolishingComplaint,
    onTranscript: (text) => {
      setChiefComplaint((prev) =>
        appendVoiceTranscript(prev, text, MAX_PATIENT_TEXT_LENGTH),
      );
    },
  });

  const patientVoiceInput = useCareVoiceInput({
    lang: patientPreset.sttBcp47,
    uiLocale: patientLocale,
    disabled: isPatientPolishing || isSendingToDoctor,
    onTranscript: (text) => {
      polishRequestSeqRef.current += 1;
      setPatientInput((prev) =>
        appendVoiceTranscript(prev, text, MAX_PATIENT_TEXT_LENGTH),
      );
    },
  });

  const doctorVoiceInput = useCareVoiceInput({
    lang: doctorClinicMeta.sttLanguageCode,
    uiLocale: doctorLocale === 'zh-TW' ? 'cmn-Hans-CN' : doctorLocale,
    disabled: isDoctorSimulating,
    onInterim: (interim) => setDoctorLiveText(interim),
    onTranscript: (text) => {
      setDoctorLiveText('');
      setDoctorManualText((prev) =>
        appendVoiceTranscript(prev, text, MAX_PATIENT_TEXT_LENGTH),
      );
      setDoctorManualOpen(true);
    },
  });

  const customPhrases = useCareCustomPhrases();
  const standardQuickPhrases = getConsultQuickPhrases6(
    patientLocale,
    isOverseasEnDoctor,
    doctorLocale,
  );
  const speechProgress = useSyncExternalStore(
    subscribeCareSpeechProgress,
    getCareSpeechProgressSnapshot,
    getServerCareSpeechProgressSnapshot,
  );
  const showPatientSpeechProgress =
    isInitialPatientSpeaking ||
    (speechProgress.speaking && speechProgress.speaker === 'patient');

  const resolveSafeDoctorEn = (doctorJa: string, rawDoctorEn?: string): string => {
    if (isSamePatientAndDoctorLang) {
      return rawDoctorEn || doctorJa;
    }
    if (
      !isOverseasEnDoctor &&
      patientLocale !== 'ja-JP' &&
      isUntranslatedJapaneseForLocale(rawDoctorEn, doctorJa, patientLocale)
    ) {
      return translateJapaneseMedicalFallback(doctorJa, patientLocale, 'doctor');
    }
    return rawDoctorEn ?? doctorJa;
  };

  const normalizeConsultSuggestions = (items: SuggestionItem[]): SuggestionItem[] =>
    isSamePatientAndDoctorLang
      ? items.map((s) => ({ ...s, displayText: s.text || s.displayText || '' }))
      : items;

  const timelineContainerRef = useRef<HTMLDivElement>(null);
  const timelineEndRef = useRef<HTMLDivElement>(null);
  const turnSeqRef = useRef(0);
  const consultSessionSeqRef = useRef(0);

  useEffect(() => {
    return () => {
      consultSessionSeqRef.current += 1;
      stopCareSpeech();
    };
  }, []);

  const isDoctorSpeakingOrStreaming =
    streamingDoctorTurn !== null ||
    (speechProgress.speaking && speechProgress.speaker === 'provider');

  const isConsultInputDockHidden =
    isConsultationComplete ||
    isAwaitingDoctorTurn ||
    isSendingToDoctor ||
    isDoctorSimulating ||
    isDoctorSpeakingOrStreaming ||
    showPatientSpeechProgress;

  useEffect(() => {
    if (phase !== 'active') return;
    const container = timelineContainerRef.current;
    if (container) {
      container.scrollTop = container.scrollHeight;
    }
    if (!streamingDoctorTurn) {
      timelineEndRef.current?.scrollIntoView?.({ behavior: 'smooth', block: 'end' });
    }
  }, [
    phase,
    turns.length,
    isDoctorSimulating,
    streamingDoctorTurn,
    suggestions.length,
    isSuggestionsOpen,
    showPatientSpeechProgress,
    isConsultInputDockHidden,
    isKeyboardOpen,
    isConsultationComplete,
  ]);

  const hasConsultationClosingSignal = (
    doctorJa: string,
    doctorEn: string | undefined,
    prevTurns: readonly ConsultationTurn[],
  ): boolean => {
    const prevDoctorTurns = prevTurns.filter((t) => t.speaker === 'doctor').length;
    const prevPatientTurns = prevTurns.filter((t) => t.speaker === 'patient').length;
    if (prevPatientTurns < 2 || prevDoctorTurns < 2) {
      return false;
    }

    const combinedDoc = `${doctorJa} ${doctorEn ?? ''}`.trim();
    if (!combinedDoc) {
      return false;
    }

    const hasDoctorQuestionCue =
      /[?？]/.test(combinedDoc) ||
      /(?:ますか|ですか|でしょうか|ませんか|ないですか|でしたか|ございますか|いかがですか|どうですか|ありますか|お持ちですか|いらっしゃいますか)(?!ら)/u.test(
        combinedDoc,
      ) ||
      /\b(?:do you have|are you taking|have you taken|did you take|are you experiencing|do you experience|any allergies|any medications|any other symptoms|any questions|could you tell me|can you tell me|when did|how long have you|what brings you|have you checked|have you had|would you like to|is there any|are there any)\b/i.test(
        combinedDoc,
      ) ||
      /请问|請問|有没有|有沒有|有冇|有無|是否有|係咪|是不是|哪里不舒服|哪裡不舒服|邊度唔舒服|什么时候开始|什麼時候開始|幾時開始|还有什么|還有什麼|仲有冇|仲有無|(?:吗|嗎|呢|咩)(?=[。，,、.\s]|$)/u.test(
        combinedDoc,
      ) ||
      /(?:있으신가요|있으세요|계신가요|계세요|하시나요|하신가요|오셨나요|보셨나요|괜찮으신가요|어떠신가요|인가요|습니까|십니까|까요)(?=[.。,\s]|$)|드시고\s*계신|복용\s*중이신|어디가\s*아프|언제부터/u.test(
        combinedDoc,
      ) ||
      /\b(?:avez-vous|prenez-vous|ressentez-vous|souffrez-vous|êtes-vous|est-ce que|qu['’]est-ce qui|depuis quand|quels sont vos|quelle est|pouvez-vous|avez vous|prenez vous)\b/i.test(
        combinedDoc,
      );

    if (hasDoctorQuestionCue) {
      return false;
    }

    return (
      /お大事に|お会計|会計をお待ち|会計をお願い|会計のご案内|会計と処方箋|お支払いをお待ち|処方箋をお渡し|処方箋のお渡し|処方箋をお受け取り|処方箋をお出しします|処方箋を受け取って|受付でお待ち|受付へお越し|受付の方でお待ち|受付でお会計|待合室でお待ち|診察は以上|本日の診察は以上|以上で終了|診察を終了|診察は終わり|薬局でお受け取り/u.test(
        combinedDoc,
      ) ||
      /\b(?:take care|get well soon|wish you a speedy recovery|feel better soon|that concludes|concludes today['’]s consultation|consultation is (?:now )?(?:complete|finished|over)|we are all done|all done for today|wait for your payment|complete your payment|settle your bill|(?:proceed to|go to|head to|wait at|stop by|check out at)\s+(?:the\s+)?(?:front desk|reception|billing|checkout|cashier)|(?:front desk|reception)\s+for\s+(?:your\s+)?(?:checkout|payment|billing|prescription)|(?:hand you|give you|pick up|collect|receive)\s+(?:your\s+)?prescription(?:\s+slip)?)\b/i.test(
        combinedDoc,
      ) ||
      /请多保重|保重身体|祝您早日康复|早日康复|问诊就到这里|就诊就到这里|看诊就到这里|本次(?:问诊|就诊|诊疗|看诊)(?:结束|已完成|到此结束)|今天的(?:问诊|就诊|诊疗|看诊)(?:就到这里|到此结束|结束)|办理缴费|前台缴费|前台结账|去前台结账|到前台(?:办理)?缴费|到前台(?:办理)?结账|去收银台|到收银台|收银台结账|收银台缴费|等待缴费|等候缴费|领取处方单|领取处方笺|领取处方|前往药房取药|去药房取药/u.test(
        combinedDoc,
      ) ||
      /早日康復|保重身體|請多保重|多多保重|診症到呢度結束|看診到此結束|診症到此結束|今日(?:嘅)?(?:診症|睇醫生|看診)(?:到呢度|到此)?結束|本次(?:診症|看診|就診)(?:結束|已完成|到此結束)|去登記處繳費|到登記處繳費|登記處繳費|櫃檯繳費|到櫃檯結帳|去櫃檯結帳|櫃檯結帳|辦理繳費|等叫名繳費|攞處方箋|領取處方箋|領取處方|去藥房攞藥|前往藥局領藥|去藥局領藥/u.test(
        combinedDoc,
      ) ||
      /쾌유를 빕니다|쾌유하시길|몸조리 잘하세요|건강 잘 챙기세요|조심히 들어가세요|빠른 쾌유|오늘 진료는 여기까지|진료는 여기까지|진료가 끝났습니다|진료를 마치겠습니다|진료는 이상입니다|진료가 완료되었습니다|접수처에서 수납|수납하시고|수납해 주세요|수납을 진행|결제해 주세요|결제하시고|수납 창구로|접수처로 이동|접수처에서 기다려|처방전을 받으신|처방전을 받아|처방전을 수령|처방전을 드릴게요|처방전을 발급해 드리겠습니다|약국에서 약을 수령/u.test(
        combinedDoc,
      ) ||
      /\b(?:bon rétablissement|prenez (?:bien )?soin de vous|portez-vous bien|prompt rétablissement|consultation est terminée|notre consultation s['’]achève|nous avons terminé(?: la consultation)?|c['’]est tout pour aujourd['’]hui|(?:passer|vous rendre|veuillez passer|veuillez vous présenter|patientez|attendez)\s+à\s+l['’](?:accueil|caisse|réception)|pour le règlement|pour régler|pour le paiement|pour votre paiement|à la caisse|récupérer votre ordonnance|remettre votre ordonnance|règlement et votre ordonnance|retirer vos médicaments à la pharmacie)\b/iu.test(
        combinedDoc,
      )
    );
  };

  const nextTurnId = () => {
    turnSeqRef.current += 1;
    return `ct-${turnSeqRef.current}`;
  };

  const latestPatientTurn = [...turns].reverse().find((t) => t.speaker === 'patient') ?? null;
  const latestDoctorTurn = [...turns].reverse().find((t) => t.speaker === 'doctor') ?? null;

  // 患者が返答を送信した直後（3択候補が空になり、医師の次の発言待ち状態）のときだけワンタップ進行ボタンをハイライト誘導
  const shouldHighlightAdvanceDoctorButton =
    phase === 'active' &&
    !isConsultationComplete &&
    !isDoctorSimulating &&
    !isDoctorSpeakingOrStreaming &&
    !showPatientSpeechProgress &&
    suggestions.length === 0 &&
    turns.length > 0 &&
    turns[turns.length - 1]?.speaker === 'patient';

  const handleApplyReservationHandoff = (record: SavedReservationRecord) => {
    triggerHaptic('tap');
    const resolvedClinic =
      isForeignUi && record.clinicNameEn ? record.clinicNameEn : record.clinicName;
    setClinicNameOverride(
      resolvedClinic.includes('EchoBridge Care') ? localizedSandboxName : resolvedClinic,
    );
    const nextAddress = record.address?.trim()
      ? localizeJapaneseDomesticAddressForLocale(record.address.trim(), userLocale)
      : record.clinicName.includes('EchoBridge Care')
        ? localizedSandboxAddress
        : '';
    setClinicAddressOverride(nextAddress);
    setChiefComplaint(record.symptomsMemo);
    setHandoffAppliedId(record.id);
  };

  const handleFillSample = () => {
    triggerHaptic('tap');
    setAllergyMemo('');
    if (effectiveUiLocale === 'ja-JP') {
      setChiefComplaint(CARE_EXAMPLES.ja.consultChiefComplaint);
      return;
    }
    if (effectiveUiLocale === 'en-US') {
      setChiefComplaint(CARE_EXAMPLES.en.consultChiefComplaint);
      return;
    }
    setChiefComplaint(CARE_EXAMPLES_5[effectiveUiLocale].symptoms);
  };

  const handlePolishChiefComplaint = async () => {
    if (!chiefComplaint.trim() || isPolishingComplaint) return;
    setIsPolishingComplaint(true);
    try {
      const { polishedText } = await requestDraftPolish({
        text: chiefComplaint,
        field: 'consult_memo',
        userLanguage,
        userLocale: effectiveUiLocale,
      });
      if (polishedText) setChiefComplaint(polishedText);
    } finally {
      setIsPolishingComplaint(false);
    }
  };

  const buildCombinedInitialNote = (): string =>
    buildConsultInitialNote({
      chiefComplaint,
      allergyMemo,
      locale: effectiveUiLocale,
    });

  const speakDoctorTurn = (
    doctorJa: string,
    doctorForeign?: string,
    options: { interrupt?: boolean; turnId?: string } = {},
  ) => {
    const trimmedForeign = doctorForeign?.trim();
    const useForeign = doctorLocale !== 'ja-JP' && Boolean(trimmedForeign);
    const targetTurnId = options.turnId;
    if (targetTurnId) {
      setStreamingDoctorTurn({ turnId: targetTurnId, ratio: 0 });
    }
    void speakCareText(useForeign ? trimmedForeign! : doctorJa, {
      voice: 'male',
      lang: useForeign ? doctorClinicMeta.ttsLanguageCode : 'ja-JP',
      speaker: 'provider',
      interrupt: options.interrupt,
      onProgress: targetTurnId
        ? (ratio) => {
            setStreamingDoctorTurn((prev) =>
              prev && prev.turnId === targetTurnId
                ? { turnId: targetTurnId, ratio: Math.max(prev.ratio, ratio) }
                : prev,
            );
          }
        : undefined,
      onEnd: targetTurnId
        ? () => {
            setStreamingDoctorTurn((prev) => (prev?.turnId === targetTurnId ? null : prev));
          }
        : undefined,
    });
  };

  /**
   * 医師の手入力・音声入力が確定した際、患者側の言語（patientLocale）テキストで自動 TTS 再生する（FIFOキュー）。
   */
  const speakDoctorTurnForPatient = (
    doctorJa: string,
    doctorForeign?: string,
    options: { interrupt?: boolean; turnId?: string } = {},
  ) => {
    const trimmedForeign = doctorForeign?.trim();
    const usePatientForeign = patientLocale !== 'ja-JP' && Boolean(trimmedForeign);
    const targetTurnId = options.turnId;
    if (targetTurnId) {
      setStreamingDoctorTurn({ turnId: targetTurnId, ratio: 0 });
    }
    void speakCareText(usePatientForeign ? trimmedForeign! : doctorJa, {
      voice: 'male',
      lang: usePatientForeign ? patientLocale : 'ja-JP',
      speaker: 'provider',
      interrupt: options.interrupt,
      onProgress: targetTurnId
        ? (ratio) => {
            setStreamingDoctorTurn((prev) =>
              prev && prev.turnId === targetTurnId
                ? { turnId: targetTurnId, ratio: Math.max(prev.ratio, ratio) }
                : prev,
            );
          }
        : undefined,
      onEnd: targetTurnId
        ? () => {
            setStreamingDoctorTurn((prev) => (prev?.turnId === targetTurnId ? null : prev));
          }
        : undefined,
    });
  };

  const speakPatientToDoctor = (
    japaneseText: string,
    foreignText?: string,
    options: { interrupt?: boolean } = {},
  ) => {
    const trimmedForeign = foreignText?.trim();
    const useForeign = doctorLocale !== 'ja-JP' && Boolean(trimmedForeign);
    void speakCareText(useForeign ? trimmedForeign! : japaneseText, {
      voice: 'female',
      lang: useForeign ? doctorClinicMeta.ttsLanguageCode : 'ja-JP',
      speaker: 'patient',
      interrupt: options.interrupt,
    });
  };

  const handleStartConsultation = async () => {
    if (isStartingConsult) return;
    unlockCareAudio();
    triggerHaptic('step');
    // テキストエリアに入力途中で未確定のまま残っているよく使う文があれば自動的にリストへ保存する
    commitPendingCustomPhrase(userLanguage, effectiveUiLocale);
    const sessionSeq = ++consultSessionSeqRef.current;
    setIsStartingConsult(true);
    setViewingSavedRecord(null);
    setSummary(null);
    setIsSavedPhrasesOpen(false);
    setIsConsultationComplete(false);
    setErrorNotice(null);
    const combinedNote = buildCombinedInitialNote();
    const trimmedAllergy = allergyMemo.trim();

    try {
      let patientTurn: ConsultationTurn | null = null;
      let doctorFacingPatientText = '';
      let doctorFacingTtsLang =
        doctorLocale === 'ja-JP' ? 'ja-JP' : doctorClinicMeta.ttsLanguageCode;

      if (combinedNote) {
        let jaText = combinedNote;
        let enText = combinedNote;
        const shouldTranslateInitial =
          !isSamePatientAndDoctorLang && (isEn || isOverseasEnDoctor);

        if (shouldTranslateInitial) {
          let translatedOk = false;
          try {
            const res = await fetch('/api/consult', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                action: 'patient_polish',
                text: combinedNote,
                clinicName,
                clinicAddress,
                history: [],
                userLanguage,
                userLocale,
                patientLocale,
                doctorLanguage,
                doctorLocale,
              }),
            });
            if (res.ok) {
              const data = (await res.json()) as {
                japaneseMedicalText: string;
                englishText: string;
                ai?: AiMeta;
              };
              jaText =
                isOverseasEnDoctor && patientLocale === 'ja-JP'
                  ? combinedNote
                  : data.japaneseMedicalText;
              enText = isOverseasEnDoctor ? data.englishText : combinedNote;
              updateAiMetaSafe(data.ai);
              translatedOk = true;
            }
          } catch {
            // オフライン・失敗時はローカルフォールバックを適用
          }
          if (!translatedOk) {
            if (!isOverseasEnDoctor && patientLocale !== 'ja-JP') {
              jaText =
                sanitizePureJapaneseHospitalText(combinedNote) ||
                translateSymptomsToLocaleFallback(combinedNote, 'ja-JP') ||
                combinedNote;
              enText = combinedNote;
            } else if (isOverseasEnDoctor && doctorLocale !== 'ja-JP') {
              const localizedDoc = translateSymptomsToLocaleFallback(
                combinedNote,
                doctorLocale === 'zh-TW' ? 'yue-Hant-HK' : doctorLocale,
              );
              enText = localizedDoc || combinedNote;
            }
          }
        }

        if (sessionSeq !== consultSessionSeqRef.current) return;

        patientTurn = {
          id: nextTurnId(),
          speaker: 'patient',
          japaneseText: jaText,
          englishText: enText,
          rawInput: combinedNote,
          timestamp: new Date().toISOString(),
        };

        const useForeignForDoctor = doctorLocale !== 'ja-JP' && Boolean(enText.trim());
        doctorFacingPatientText = (useForeignForDoctor ? enText : jaText).trim();
        doctorFacingTtsLang = useForeignForDoctor
          ? doctorClinicMeta.ttsLanguageCode
          : 'ja-JP';

        // 初回メッセージ確定時点で Step 2（active）へ入り、読み上げ中は進捗バー(0%スタート)を表示して下部入力ドックを隠す
        setTurns([patientTurn]);
        setSuggestions([]);
        setIsSuggestionsOpen(false);
        setHasUsedConsultSuggestions(false);
        setIsAwaitingDoctorTurn(true);
        setIsInitialPatientSpeaking(Boolean(doctorFacingPatientText));
        setPhase('active');
      }

      // 初回メッセージの相手言語TTS再生と並行して、患者初回内容を医師AIへ渡して最初の問診を生成する
      const initialHistory = patientTurn ? [patientTurn] : [];
      let simSettled = false;
      const simPromise = (async () => {
        const localFallback = buildLocalInitialDoctorTurn(
          patientLocale,
          doctorLocale,
          trimmedAllergy,
          combinedNote,
        );
        let receivedApiAi: AiMeta | undefined;
        try {
          const simRes = await fetch('/api/consult', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              action: 'simulate_doctor',
              chiefComplaint: combinedNote,
              initialPatientMessage: doctorFacingPatientText || combinedNote,
              allergyMemo: trimmedAllergy,
              clinicName,
              clinicAddress,
              history: initialHistory,
              userLanguage,
              userLocale,
              patientLocale,
              doctorLanguage,
              doctorLocale,
            }),
          });
          if (simRes.ok) {
            const simData = (await simRes.json()) as {
              doctorJa?: string;
              doctorEn?: string;
              suggestions?: SuggestionItem[];
              ai?: AiMeta;
            };
            receivedApiAi = simData.ai;
            if (simData.doctorJa && Array.isArray(simData.suggestions)) {
              return {
                doctorJa: simData.doctorJa,
                doctorEn: resolveSafeDoctorEn(simData.doctorJa, simData.doctorEn),
                suggestions: simData.suggestions,
                receivedApiAi,
              };
            }
          }
        } catch {
          // ローカル初期問診をそのまま使用
        } finally {
          simSettled = true;
        }
        return {
          doctorJa: localFallback.doctorJa,
          doctorEn: localFallback.doctorEn,
          suggestions: localFallback.suggestions,
          receivedApiAi,
        };
      })();

      if (patientTurn && doctorFacingPatientText) {
        await speakCareTextUntilEnd(doctorFacingPatientText, {
          voice: 'female',
          lang: doctorFacingTtsLang,
          speaker: 'patient',
          interrupt: true,
        });
        if (sessionSeq !== consultSessionSeqRef.current) return;
        setIsInitialPatientSpeaking(false);
        if (!simSettled) {
          setIsDoctorSimulating(true);
        }
      }

      const initialDoctor = await simPromise;
      if (sessionSeq !== consultSessionSeqRef.current) return;
      setIsDoctorSimulating(false);

      if (initialDoctor.receivedApiAi) {
        updateAiMetaSafe(initialDoctor.receivedApiAi);
      }

      const initialDoctorTurnId = nextTurnId();
      const resolvedInitJa =
        isSamePatientAndDoctorLang && isOverseasEnDoctor
          ? initialDoctor.doctorEn || initialDoctor.doctorJa
          : initialDoctor.doctorJa;
      const initialDoctorTurn: ConsultationTurn = {
        id: initialDoctorTurnId,
        speaker: 'doctor',
        japaneseText: resolvedInitJa,
        englishText: initialDoctor.doctorEn,
        timestamp: new Date().toISOString(),
      };

      setTurns([...initialHistory, initialDoctorTurn]);
      setSuggestions(normalizeConsultSuggestions(initialDoctor.suggestions));
      setIsSuggestionsOpen(false);
      setHasUsedConsultSuggestions(false);
      setIsAwaitingDoctorTurn(false);
      setPhase('active');
      speakDoctorTurn(resolvedInitJa, initialDoctor.doctorEn, {
        turnId: initialDoctorTurnId,
      });
    } finally {
      if (sessionSeq === consultSessionSeqRef.current) {
        setIsStartingConsult(false);
        setIsInitialPatientSpeaking(false);
        setIsDoctorSimulating(false);
      }
    }
  };

  /** 審査員の一人検証用：[ワンタップで医師の次の質問を進める（審査・デモ用）] */
  const handleSimulateDoctor = async () => {
    if (isDoctorSimulating) return;
    unlockCareAudio();
    setIsDoctorSimulating(true);
    setIsSuggestionsOpen(false);
    setErrorNotice(null);
    const combinedNote = buildCombinedInitialNote();
    try {
      const res = await fetch('/api/consult', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'simulate_doctor',
          chiefComplaint: combinedNote,
          allergyMemo: allergyMemo.trim(),
          history: turns,
          userLanguage,
          userLocale,
          patientLocale,
          doctorLanguage,
          doctorLocale,
        }),
      });
      if (!res.ok) throw new Error('simulate_failed');
      const data = (await res.json()) as {
        doctorJa?: string;
        doctorEn?: string;
        suggestions?: SuggestionItem[];
        isConsultationComplete?: boolean;
        ai?: AiMeta;
      };
      if (!data.doctorJa) throw new Error('invalid_simulate_payload');
      updateAiMetaSafe(data.ai);
      const safeDocEn = resolveSafeDoctorEn(data.doctorJa, data.doctorEn);
      const safeDocJa =
        isSamePatientAndDoctorLang && isOverseasEnDoctor ? safeDocEn : data.doctorJa;
      const doctorTurnId = nextTurnId();
      const doctorTurn: ConsultationTurn = {
        id: doctorTurnId,
        speaker: 'doctor',
        japaneseText: safeDocJa,
        englishText: safeDocEn,
        timestamp: new Date().toISOString(),
      };
      setTurns((prev) => [...prev, doctorTurn]);
      setSuggestions(
        normalizeConsultSuggestions(Array.isArray(data.suggestions) ? data.suggestions : []),
      );
      if (hasConsultationClosingSignal(safeDocJa, safeDocEn, turns)) {
        setIsConsultationComplete(true);
      }
      setIsSuggestionsOpen(false);
      setIsAwaitingDoctorTurn(false);
      speakDoctorTurn(safeDocJa, safeDocEn, { turnId: doctorTurnId });
    } catch {
      setErrorNotice(consultCopy.advanceError);
    } finally {
      setIsDoctorSimulating(false);
    }
  };

  /** 医師の音声認識または手入力が確定したとき */
  const submitDoctorSpeech = async (spokenText: string) => {
    const trimmed = spokenText.trim();
    if (!trimmed) return;
    setIsDoctorSimulating(true);
    setIsSuggestionsOpen(false);
    setErrorNotice(null);
    const combinedNote = buildCombinedInitialNote();
    try {
      const res = await fetch('/api/consult', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'doctor_speech',
          doctorJapaneseText: trimmed,
          chiefComplaint: combinedNote,
          allergyMemo: allergyMemo.trim(),
          history: turns,
          userLanguage,
          userLocale,
          patientLocale,
          doctorLanguage,
          doctorLocale,
        }),
      });
      if (!res.ok) throw new Error('doctor_speech_failed');
      const data = (await res.json()) as {
        doctorJa?: string;
        doctorEn?: string;
        suggestions?: SuggestionItem[];
        isConsultationComplete?: boolean;
        ai?: AiMeta;
      };
      if (!data.doctorJa) throw new Error('invalid_doctor_speech_payload');
      updateAiMetaSafe(data.ai);
      const safeDocEn = resolveSafeDoctorEn(data.doctorJa, data.doctorEn);
      const safeDocJa =
        isSamePatientAndDoctorLang && isOverseasEnDoctor ? safeDocEn : data.doctorJa;
      const doctorTurnId = nextTurnId();
      const doctorTurn: ConsultationTurn = {
        id: doctorTurnId,
        speaker: 'doctor',
        japaneseText: safeDocJa,
        englishText: safeDocEn,
        timestamp: new Date().toISOString(),
      };
      setTurns((prev) => [...prev, doctorTurn]);
      setSuggestions(
        normalizeConsultSuggestions(Array.isArray(data.suggestions) ? data.suggestions : []),
      );
      if (hasConsultationClosingSignal(safeDocJa, safeDocEn, turns)) {
        setIsConsultationComplete(true);
      }
      setIsSuggestionsOpen(false);
      setIsAwaitingDoctorTurn(false);
      speakDoctorTurnForPatient(safeDocJa, safeDocEn, {
        interrupt: false,
        turnId: doctorTurnId,
      });
    } catch {
      const safeFallbackEn = resolveSafeDoctorEn(trimmed, undefined);
      const fallbackTurnId = nextTurnId();
      setTurns((prev) => [
        ...prev,
        {
          id: fallbackTurnId,
          speaker: 'doctor',
          japaneseText: trimmed,
          englishText: safeFallbackEn,
          timestamp: new Date().toISOString(),
        },
      ]);
      if (hasConsultationClosingSignal(trimmed, safeFallbackEn, turns)) {
        setIsConsultationComplete(true);
      }
      setIsAwaitingDoctorTurn(false);
      speakDoctorTurnForPatient(trimmed, safeFallbackEn, {
        interrupt: false,
        turnId: fallbackTurnId,
      });
    } finally {
      setIsDoctorSimulating(false);
    }
  };

  /** 患者が3択回答ボタンをタップしたとき */
  const handleSelectSuggestion = (item: SuggestionItem) => {
    unlockCareAudio();
    triggerHaptic('confirm');
    setHasUsedConsultSuggestions(true);
    setIsSuggestionsOpen(false);
    setIsAwaitingDoctorTurn(true);
    if (isSamePatientAndDoctorLang) {
      const chosen = item.text || item.displayText || '';
      const patientTurn: ConsultationTurn = {
        id: nextTurnId(),
        speaker: 'patient',
        japaneseText: chosen,
        englishText: chosen,
        rawInput: chosen,
        timestamp: new Date().toISOString(),
      };
      setTurns((prev) => [...prev, patientTurn]);
      setSuggestions([]);
      speakPatientToDoctor(chosen, chosen);
      return;
    }

    if (isOverseasEnDoctor) {
      const patientSide = item.displayText ?? item.text;
      const doctorSide = item.text;
      const patientTurn: ConsultationTurn = {
        id: nextTurnId(),
        speaker: 'patient',
        japaneseText: patientSide,
        englishText: doctorSide,
        rawInput: patientSide,
        timestamp: new Date().toISOString(),
      };
      setTurns((prev) => [...prev, patientTurn]);
      setSuggestions([]);
      speakPatientToDoctor(patientSide, doctorSide);
      return;
    }

    const patientTurn: ConsultationTurn = {
      id: nextTurnId(),
      speaker: 'patient',
      japaneseText: item.text,
      englishText: item.displayText && item.displayText !== item.text ? item.displayText : undefined,
      timestamp: new Date().toISOString(),
    };
    setTurns((prev) => [...prev, patientTurn]);
    setSuggestions([]);
    speakPatientToDoctor(item.text, patientTurn.englishText);
  };

  /** 患者が標準即答フレーズチップをタップしたとき（ボタン文字通りに出力） */
  const handleSelectStandardQuickPhrase = (item: ConsultQuickPhraseItem) => {
    unlockCareAudio();
    setIsAwaitingDoctorTurn(true);
    const jaText =
      isSamePatientAndDoctorLang || isOverseasEnDoctor ? item.label : item.japaneseText;
    const foreignText = isSamePatientAndDoctorLang
      ? item.label
      : isOverseasEnDoctor
        ? item.englishText
        : patientLocale !== 'ja-JP'
          ? item.label
          : undefined;
    const turn: ConsultationTurn = {
      id: nextTurnId(),
      speaker: 'patient',
      japaneseText: jaText,
      englishText: foreignText,
      rawInput: item.label,
      timestamp: new Date().toISOString(),
    };
    setTurns((prev) => [...prev, turn]);
    setSuggestions([]);
    setIsSuggestionsOpen(false);
    speakPatientToDoctor(jaText, foreignText);
  };

  /** 患者が登録済みの「よく使う文」をタップしたとき */
  const handleSendCustomPhraseInConsult = async (phraseText: string) => {
    const trimmed = phraseText.trim();
    if (!trimmed || isPatientPolishing || isSendingToDoctor) return;
    polishRequestSeqRef.current += 1;
    unlockCareAudio();
    setIsSavedPhrasesOpen(false);
    setIsAwaitingDoctorTurn(true);
    if (isDefaultCareCustomPhraseText(trimmed)) {
      const jaText = getDefaultCarePhraseForClinicLocale('ja-JP');
      const foreignText = isOverseasEnDoctor
        ? getDefaultCarePhraseForClinicLocale(doctorLocale)
        : patientLocale !== 'ja-JP'
          ? getDefaultCarePhraseForClinicLocale(patientLocale)
          : undefined;
      const turn: ConsultationTurn = {
        id: nextTurnId(),
        speaker: 'patient',
        japaneseText: isSamePatientAndDoctorLang ? (foreignText ?? jaText) : jaText,
        englishText: foreignText,
        rawInput: trimmed,
        timestamp: new Date().toISOString(),
      };
      setTurns((prev) => [...prev, turn]);
      setSuggestions([]);
      setIsSuggestionsOpen(false);
      speakPatientToDoctor(turn.japaneseText, turn.englishText);
      return;
    }
    if (!isSamePatientAndDoctorLang && (isEn || isOverseasEnDoctor)) {
      setIsSendingToDoctor(true);
      try {
        const res = await fetch('/api/consult', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'patient_polish',
            text: trimmed,
            history: turns,
            userLanguage,
            userLocale,
            patientLocale,
            doctorLanguage,
            doctorLocale,
          }),
        });
        if (res.ok) {
          const data = (await res.json()) as {
            japaneseMedicalText: string;
            englishText: string;
            ai?: AiMeta;
          };
          if (data.ai) updateAiMetaSafe(data.ai);
          const turn: ConsultationTurn = {
            id: nextTurnId(),
            speaker: 'patient',
            japaneseText:
              isOverseasEnDoctor && patientLocale === 'ja-JP'
                ? trimmed
                : data.japaneseMedicalText,
            englishText: isOverseasEnDoctor ? data.englishText : trimmed,
            rawInput: trimmed,
            timestamp: new Date().toISOString(),
          };
          setTurns((prev) => [...prev, turn]);
          setSuggestions([]);
          setIsSuggestionsOpen(false);
          speakPatientToDoctor(turn.japaneseText, turn.englishText);
          return;
        }
      } catch {
        // fallback below
      } finally {
        setIsSendingToDoctor(false);
      }
    }
    const directTurn: ConsultationTurn = {
      id: nextTurnId(),
      speaker: 'patient',
      japaneseText: trimmed,
      englishText: trimmed,
      rawInput: trimmed,
      timestamp: new Date().toISOString(),
    };
    setTurns((prev) => [...prev, directTurn]);
    setSuggestions([]);
    setIsSuggestionsOpen(false);
    speakPatientToDoctor(trimmed, trimmed);
  };

  /** 診察中の下部自由入力欄：[✨ AI整形]（入力欄のテキストを医療表現へ書き換え、編集可能にする） */
  const handlePolishActivePatientInput = async () => {
    const raw = patientInput.trim();
    if (!raw || isPatientPolishing || isSendingToDoctor) return;
    const mySeq = ++polishRequestSeqRef.current;
    setIsPatientPolishing(true);
    setErrorNotice(null);
    try {
      const { polishedText, aiSource } = await requestDraftPolish({
        text: raw,
        field: 'chat_reply',
        userLanguage,
        userLocale: effectiveUiLocale,
      });
      if (mySeq !== polishRequestSeqRef.current) return;
      if (aiSource === 'gemini') {
        updateAiMetaSafe({ source: 'gemini', model: 'gemini-2.5-flash' });
      }
      if (polishedText) setPatientInput(polishedText);
    } finally {
      if (mySeq === polishRequestSeqRef.current) {
        setIsPatientPolishing(false);
      }
    }
  };

  /** 診察中の下部自由入力欄：[📤 医師へ表示]（入力欄に現在書かれている文字列そのものを尊重して確定・送信） */
  const handleSendPatientInput = async () => {
    const exactRaw = patientInput.trim();
    if (!exactRaw || isSendingToDoctor || isPatientPolishing) return;
    polishRequestSeqRef.current += 1;
    unlockCareAudio();
    setIsAwaitingDoctorTurn(true);
    setErrorNotice(null);
    setPatientInput('');
    patientInputRef.current?.blur();
    resetViewportScroll();

    // 同一言語（日本語⇄日本語、現地語⇄同言語）では、入力欄の文字列をそのまま確定・送信する
    if (isSamePatientAndDoctorLang || (!isEn && !isOverseasEnDoctor)) {
      const directTurn: ConsultationTurn = {
        id: nextTurnId(),
        speaker: 'patient',
        japaneseText: exactRaw,
        englishText: exactRaw,
        rawInput: exactRaw,
        timestamp: new Date().toISOString(),
      };
      setTurns((prev) => [...prev, directTurn]);
      setSuggestions([]);
      setIsSuggestionsOpen(false);
      speakPatientToDoctor(exactRaw, exactRaw);
      return;
    }

    // 異言語ペア（6言語 + 海外病院現地言語対応）では医師側の言語へ翻訳しつつ、患者側の原文をそのまま保持する
    setIsSendingToDoctor(true);
    try {
      const res = await fetch('/api/consult', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'patient_polish',
          text: exactRaw,
          history: turns,
          userLanguage,
          userLocale,
          patientLocale,
          doctorLanguage,
          doctorLocale,
        }),
      });
      if (!res.ok) throw new Error('patient_polish_failed');
      const data = (await res.json()) as {
        japaneseMedicalText: string;
        englishText: string;
        ai?: AiMeta;
      };
      if (data.ai) updateAiMetaSafe(data.ai);
      const patientTurn: ConsultationTurn = {
        id: nextTurnId(),
        speaker: 'patient',
        japaneseText:
          isOverseasEnDoctor && patientLocale === 'ja-JP'
            ? exactRaw
            : data.japaneseMedicalText,
        englishText: isOverseasEnDoctor ? data.englishText : exactRaw,
        rawInput: exactRaw,
        timestamp: new Date().toISOString(),
      };
      setTurns((prev) => [...prev, patientTurn]);
      setSuggestions([]);
      setIsSuggestionsOpen(false);
      speakPatientToDoctor(patientTurn.japaneseText, patientTurn.englishText);
    } catch {
      const fallbackTurn: ConsultationTurn = {
        id: nextTurnId(),
        speaker: 'patient',
        japaneseText: exactRaw,
        englishText: exactRaw,
        rawInput: exactRaw,
        timestamp: new Date().toISOString(),
      };
      setTurns((prev) => [...prev, fallbackTurn]);
      setSuggestions([]);
      setIsSuggestionsOpen(false);
      speakPatientToDoctor(exactRaw, exactRaw);
    } finally {
      setIsSendingToDoctor(false);
    }
  };

  /** 診察終了：Gemini構造化要約＋再診日抽出＋localStorageのみ保存 */
  const handleEndConsultation = async () => {
    triggerHaptic('step');
    consultSessionSeqRef.current += 1;
    setIsInitialPatientSpeaking(false);
    setStreamingDoctorTurn(null);
    setIsAwaitingDoctorTurn(false);
    stopCareSpeech();
    doctorVoiceInput.abort();
    patientVoiceInput.abort();
    setupVoiceInput.abort();
    setPhase('summarizing');
    const combinedNote = buildCombinedInitialNote();
    const resolvedClinicName = clinicName.trim() || localizedSandboxName;
    const resolvedClinicAddress = clinicAddress.trim() || undefined;
    try {
      const res = await fetch('/api/consult', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'summary',
          turns,
          chiefComplaint: combinedNote,
          allergyMemo: allergyMemo.trim(),
          clinicName: resolvedClinicName,
          clinicAddress: resolvedClinicAddress,
          userLanguage,
          userLocale,
          patientLocale,
          doctorLanguage,
          doctorLocale,
        }),
      });
      if (!res.ok) throw new Error('summary_failed');
      const generatedSummary = (await res.json()) as ConsultationSummary;
      updateAiMetaSafe(generatedSummary.ai);
      setSummary(generatedSummary);

      const createdAtIso = new Date().toISOString();
      setSummaryCreatedAt(createdAtIso);
      const record: SavedConsultationRecord = {
        id: createConsultationId(),
        createdAt: createdAtIso,
        clinicName: resolvedClinicName,
        clinicAddress: resolvedClinicAddress,
        userLanguage,
        userLocale: patientLocale,
        doctorLanguage,
        doctorLocale,
        clinicLocale: doctorLocale,
        isOverseasClinic: detectedClinicLang.isOverseas || isOverseasEnDoctor,
        turns,
        summary: generatedSummary,
      };
      const persisted = saveConsultationRecord(record);
      setSavedLocally(persisted);
    } catch {
      const fallbackAi: AiMeta = { source: 'fallback', reason: 'unavailable' };
      const hasKana = (s: string) => /[\u3040-\u30ff]/.test(s);
      const complaintJa =
        (combinedNote && hasKana(combinedNote) ? combinedNote : '') ||
        (latestPatientTurn?.japaneseText && hasKana(latestPatientTurn.japaneseText)
          ? latestPatientTurn.japaneseText
          : '') ||
        '発熱・咽頭痛などの外来受診相談';

      const defaultComplaintByLocale: Record<string, string> = {
        'ja-JP': '外来受診相談',
        'en-US': 'Outpatient consultation',
        'cmn-Hans-CN': '门诊就诊咨询',
        'zh-TW': '門診就診諮詢',
        'yue-Hant-HK': '門診求診諮詢',
        'ko-KR': '외래 진료 상담',
        'fr-FR': 'Consultation externe',
      };
      const careInstByLocale: Record<string, string> = {
        'ja-JP': '療養指示：安静と十分な水分補給を心がけ、症状悪化時は再受診',
        'en-US': 'Care instructions: Rest well, stay hydrated, and return if symptoms worsen',
        'cmn-Hans-CN': '护理指示：请注意充分休息与补充水分，如症状加重请及时复诊',
        'zh-TW': '居家照護指示：請充分休息並補充水分，如症狀加重請提前回診',
        'yue-Hant-HK': '護理及休息指示：請充分休息同飲水，如果症狀惡化請再返嚟覆診',
        'ko-KR': '요양 지침: 충분한 안정과 수분 섭취를 유지하고 증상 악화 시 재수진',
        'fr-FR':
          'Consignes de soins : Reposez-vous bien, hydratez-vous et reconsultez si les symptômes s’aggravent',
      };
      const targetForeignLocale: ClinicSpokenLocale =
        isOverseasEnDoctor ? doctorLocale : userLocale === 'ja-JP' ? 'en-US' : userLocale;
      const targetCopy = getConsultUiCopy(
        targetForeignLocale === 'zh-TW' ? 'yue-Hant-HK' : targetForeignLocale,
      );
      const complaintEn =
        (!isOverseasEnDoctor && combinedNote ? combinedNote : '') ||
        latestPatientTurn?.englishText ||
        defaultComplaintByLocale[targetForeignLocale] ||
        'Outpatient consultation';

      const allergyJa =
        allergyMemo.trim() && hasKana(allergyMemo.trim())
          ? `既往・アレルギー：${allergyMemo.trim()}`
          : allergyMemo.trim()
          ? '既往・アレルギー：患者申告メモあり（薬物・食物アレルギー確認済み）'
          : '所見：診察時の伝達内容を構造化して記録';

      const fallbackSummary: ConsultationSummary = {
        chiefComplaint: complaintJa,
        chiefComplaintEn: complaintEn,
        diagnosticPoints: [`主訴：${complaintJa}`, allergyJa],
        diagnosticPointsEn: [
          `${targetCopy.chiefComplaintHeading}: ${complaintEn}`,
          allergyMemo.trim()
            ? `${targetCopy.allergyNotePrefix}${allergyMemo.trim()}`
            : `${targetCopy.diagnosticPointsHeading}: ${complaintEn}`,
        ],
        prescriptionsAndInstructions: [
          '療養指示：安静と十分な水分補給を心がけ、症状悪化時は再受診',
        ],
        prescriptionsAndInstructionsEn: [
          careInstByLocale[targetForeignLocale] ??
            'Care instructions: Rest well, stay hydrated, and return if symptoms worsen',
        ],
        followUp: {
          spokenText: null,
          recommendedDate: null,
          recommendedStartTime: '',
          title: consultCopy.followUpDefaultTitle(resolvedClinicName),
          details: '',
        },
        ai: fallbackAi,
      };
      updateAiMetaSafe(fallbackAi);
      setSummary(fallbackSummary);
      const createdAtIso = new Date().toISOString();
      setSummaryCreatedAt(createdAtIso);
      const persisted = saveConsultationRecord({
        id: createConsultationId(),
        createdAt: createdAtIso,
        clinicName: resolvedClinicName,
        clinicAddress: resolvedClinicAddress,
        userLanguage,
        userLocale: patientLocale,
        doctorLanguage,
        doctorLocale,
        clinicLocale: doctorLocale,
        isOverseasClinic: detectedClinicLang.isOverseas || isOverseasEnDoctor,
        turns,
        summary: fallbackSummary,
      });
      setSavedLocally(persisted);
    } finally {
      setPhase('summary');
    }
  };

  const doctorDisplayMessage = latestPatientTurn
    ? isOverseasEnDoctor
      ? latestPatientTurn.englishText || latestPatientTurn.japaneseText
      : latestPatientTurn.japaneseText
    : null;

  return (
    <div
      className={cx(
        'flex flex-col bg-canvas',
        phase === 'active'
          ? 'eb-viewport-dock-screen overflow-hidden'
          : 'min-h-screen min-h-[100svh]',
      )}
    >
      <AppHeader
        aiMeta={lastAiMeta}
        aiLocaleOverride={phase === 'setup' ? userLocale : effectiveUiLocale}
        showLocaleSwitcher
        showGuideToggle
        compactOnMobile={phase === 'active'}
        slim={phase === 'active'}
        resetHref={HOME_HUB_RESET_HREF}
        onReset={() => {
          consultSessionSeqRef.current += 1;
          setIsInitialPatientSpeaking(false);
          stopCareSpeech();
          requestConsultReset();
          requestHomeHubReset();
        }}
        status={
          <div className="flex flex-wrap items-center gap-2">
            {phase === 'active' ? (
              <>
                <CallStatus
                  tone="live"
                  label={consultCopy.statusActive}
                  detail={
                    isSamePatientAndDoctorLang
                      ? doctorClinicMeta.shortBadge
                      : isOverseasEnDoctor
                        ? `✈️ ${patientPreset.headerShortLabel} ⇄ ${doctorClinicMeta.shortBadge}`
                        : consultCopy.statusActiveDetail
                  }
                />
                <span
                  data-testid="consult-clinic-name-badge"
                  className="max-w-[160px] truncate rounded-full border border-line-strong bg-surface px-2 py-0.5 text-[11px] font-bold text-ink"
                >
                  {clinicName.trim() || localizedSandboxName}
                </span>
              </>
            ) : phase === 'summarizing' ? (
              <CallStatus tone="waiting" label={consultCopy.statusSummarizing} />
            ) : phase === 'summary' ? (
              <CallStatus tone="ended" label={consultCopy.statusSummaryReady} />
            ) : (
              <CallStatus
                tone="idle"
                label={consultCopy.statusPrepStep(setupStep)}
              />
            )}
          </div>
        }
        actions={
          phase === 'active' ? undefined : (
            <Link
              href={HOME_HUB_RESET_HREF}
              onClick={() => {
                consultSessionSeqRef.current += 1;
                setIsInitialPatientSpeaking(false);
                stopCareSpeech();
                requestConsultReset();
                requestHomeHubReset();
              }}
              data-testid="consult-header-home-link"
              className={buttonClass('secondary', 'md', 'px-3 text-[13px] whitespace-nowrap')}
            >
              <Home className="size-4 shrink-0" aria-hidden />
              <span>{consultCopy.headerHomeBtn}</span>
            </Link>
          )
        }
      />

      {/* 準備2ステップ／診察後要約インジケーター（診察中の集中画面では非表示） */}
      {!viewingSavedRecord && phase !== 'active' && (
        <div className="shrink-0 border-b border-line bg-surface px-4 py-2.5">
          <div className="mx-auto w-full max-w-md space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                {phase === 'setup' && setupStep === 2 && (
                  <button
                    type="button"
                    data-testid="consult-setup-back-button"
                    onClick={() => setSetupStep(1)}
                    className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-line-strong bg-canvas px-2.5 py-1 text-[12px] font-bold text-ink hover:border-voice"
                  >
                    <ArrowLeft className="size-3.5" aria-hidden />
                    <span>{consultCopy.backBtn}</span>
                  </button>
                )}
                <span
                  data-testid="consult-step-indicator"
                  className="inline-flex items-center rounded-full bg-voice-soft px-2.5 py-0.5 text-[12px] font-bold text-voice-strong"
                >
                  {phase === 'setup'
                    ? consultCopy.statusPrepStep(setupStep)
                    : consultCopy.summaryBadge}
                </span>
              </div>
              <span className="truncate text-[12px] font-bold text-ink-2">
                {phase === 'setup'
                  ? setupStep === 1
                    ? consultCopy.step1Subtitle
                    : consultCopy.step2Subtitle
                  : consultCopy.summarySubtitle}
              </span>
            </div>
            {phase === 'setup' && (
              <div className="grid grid-cols-2 gap-1.5" aria-hidden>
                {[1, 2].map((n) => (
                  <span
                    key={n}
                    className={cx(
                      'h-1.5 rounded-full transition-colors',
                      n <= setupStep ? 'bg-voice' : 'bg-line-strong/50',
                    )}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      <main className="flex min-h-0 flex-1 flex-col">
        {/* ==================== 準備 Step 1/2: 対話言語ペア ＆ 予約記録の選択 ==================== */}
        {phase === 'setup' && setupStep === 1 && !viewingSavedRecord && (
          <div className="flex-1" data-testid="consult-setup-step-1">
            <div className="mx-auto w-full max-w-md space-y-4 px-4 py-4">
              <div className="space-y-1">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-voice-soft px-2.5 py-0.5 text-[12px] font-bold text-voice-strong">
                  <Stethoscope className="size-3.5" aria-hidden />
                  {consultCopy.heroBadge}
                </span>
                <h1 className="text-[22px] font-bold leading-snug text-ink">
                  {consultCopy.heroTitle}
                </h1>
                <p className="text-[13px] leading-relaxed text-ink-2">
                  {isOverseasEnDoctor
                    ? uiConsultCopy.overseasHeroDesc(doctorClinicMeta.nativeName)
                    : uiConsultCopy.heroDesc}
                </p>
              </div>

              {/* 6言語連動：対話言語ペア動的セレクター（海外病院選択時は現地語に自動切替） */}
              <section
                data-testid="consult-language-pair-selector"
                className={cx(
                  'space-y-2.5 rounded-2xl border border-line bg-surface p-3.5',
                  spotlightCardClass('active'),
                )}
              >
                <div className="space-y-0.5">
                  <p className="flex items-center gap-1.5 text-[14px] font-bold text-ink">
                    <Globe className="size-4 shrink-0 text-voice-strong" aria-hidden />
                    <span>{uiConsultCopy.langPairHeading}</span>
                  </p>
                  <p className="text-[12px] text-ink-2">
                    {detectedClinicLang.isOverseas
                      ? uiConsultCopy.overseasAutoDetectedDesc(
                          doctorClinicMeta.flag,
                          clinicName,
                          doctorClinicMeta.nativeName,
                        )
                      : uiConsultCopy.langPairDesc(localePreset.flag, localePreset.nativeName)}
                  </p>
                </div>

                {detectedClinicLang.isOverseas ? (
                  <div className="rounded-xl border-2 border-voice bg-voice-soft px-3.5 py-2.5 text-left">
                    <span className="block text-[13px] sm:text-[14px] font-bold text-ink">
                      {isSamePatientAndDoctorLang
                        ? uiConsultCopy.overseasSameLangTitle(
                            doctorClinicMeta.flag,
                            patientPreset.nativeName,
                          )
                        : uiConsultCopy.overseasForeignTitle(
                            patientPreset.nativeName,
                            doctorClinicMeta.nativeName,
                          )}
                    </span>
                    <span className="block text-[11px] sm:text-[12px] text-ink-2">
                      {isSamePatientAndDoctorLang
                        ? uiConsultCopy.overseasSameLangDesc
                        : uiConsultCopy.overseasForeignDesc(doctorClinicMeta.nativeName)}
                    </span>
                  </div>
                ) : (
                <div
                  role="radiogroup"
                  aria-label={uiConsultCopy.langPairHeading}
                  className="grid gap-2"
                >
                  {/* 国内受診モード：患者: [選択言語] ⇄ 医師: 日本語 */}
                  <button
                    type="button"
                    role="radio"
                    aria-checked={!isOverseasEnDoctor}
                    data-testid={
                      userLocale === 'ja-JP'
                        ? 'lang-pair-ja_ja'
                        : userLocale === 'en-US'
                        ? 'lang-pair-en_ja'
                        : 'lang-pair-domestic'
                    }
                    onClick={() => {
                      triggerHaptic('tap');
                      setOverseasDoctorMode(false);
                    }}
                    className={cx(
                      'flex w-full flex-col items-start gap-0.5 rounded-xl border-2 px-3.5 py-2.5 text-left transition-colors',
                      !isOverseasEnDoctor
                        ? 'border-voice bg-voice-soft'
                        : 'border-line-strong bg-canvas hover:border-voice/60',
                    )}
                  >
                    <span className="text-[13px] sm:text-[14px] font-bold text-ink">
                      {uiConsultCopy.domesticPairTitle(
                        localePreset.flag,
                        localePreset.nativeName,
                      )}
                    </span>
                    <span className="text-[11px] sm:text-[12px] text-ink-2">
                      {uiConsultCopy.domesticPairDesc(localePreset.nativeName)}
                    </span>
                  </button>

                  {/* 海外受診モード（選択言語が日本語以外のとき表示）：患者: 日本語 ⇄ 医師: [選択言語] */}
                  {userLocale !== 'ja-JP' && (
                    <button
                      type="button"
                      role="radio"
                      aria-checked={isOverseasEnDoctor}
                      data-testid="lang-pair-ja_en"
                      onClick={() => {
                        triggerHaptic('tap');
                        setOverseasDoctorMode(true);
                      }}
                      className={cx(
                        'flex w-full flex-col items-start gap-0.5 rounded-xl border-2 px-3.5 py-2.5 text-left transition-colors',
                        isOverseasEnDoctor
                          ? 'border-voice bg-voice-soft'
                          : 'border-line-strong bg-canvas hover:border-voice/60',
                      )}
                    >
                      <span className="text-[13px] sm:text-[14px] font-bold text-ink">
                        {uiConsultCopy.overseasPairTitle(localePreset.nativeName)}
                      </span>
                      <span className="text-[11px] sm:text-[12px] text-ink-2">
                        {uiConsultCopy.overseasPairDesc(localePreset.nativeName)}
                      </span>
                    </button>
                  )}
                </div>
                )}
              </section>

              {/* 📋 保存済み予約記録からの引き継ぎ（または予約なしで新規開始） */}
              {savedReservations.length > 0 ? (
                <section
                  data-testid="reservation-handoff-card"
                  className="space-y-2.5 rounded-2xl border-2 border-voice bg-voice-soft p-3.5 shadow-sm"
                >
                  <h2 className="text-[14px] font-bold leading-snug text-voice-strong">
                    {consultCopy.carryOverHeading}
                  </h2>

                  <div className="space-y-2">
                    {savedReservations.slice(0, 3).map((rec, index) => {
                      const displayClinic =
                        isEn && rec.clinicNameEn ? rec.clinicNameEn : rec.clinicName;
                      const isApplied = handoffAppliedId === rec.id;
                      return (
                        <div
                          key={rec.id}
                          className="space-y-2 rounded-xl border border-voice/40 bg-surface p-3"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0 flex-1 space-y-0.5">
                              <p className="truncate text-[14px] font-bold text-ink">
                                {displayClinic}
                              </p>
                              {(rec.date || rec.startTime) && (
                                <p className="text-[12px] font-medium text-voice-strong">
                                  {consultCopy.bookedPrefix} {rec.date ?? ''}{' '}
                                  {rec.startTime ?? ''}
                                </p>
                              )}
                              <p className="line-clamp-2 text-[12px] leading-relaxed text-ink-2">
                                {rec.symptomsMemo}
                              </p>
                            </div>
                            <button
                              type="button"
                              aria-label={consultCopy.deleteSavedBookingAria}
                              onClick={() => deleteReservationRecord(rec.id)}
                              className="rounded-md p-1.5 text-ink-2 hover:bg-danger-soft hover:text-danger-strong"
                            >
                              <Trash2 className="size-4" aria-hidden />
                            </button>
                          </div>

                          <button
                            type="button"
                            data-testid={
                              index === 0
                                ? 'apply-reservation-handoff-button'
                                : `apply-reservation-handoff-${index}`
                            }
                            onClick={() => handleApplyReservationHandoff(rec)}
                            className={buttonClass(
                              isApplied ? 'secondary' : 'accent',
                              'md',
                              'w-full text-[13px]',
                            )}
                          >
                            <ClipboardPaste className="size-4 shrink-0" aria-hidden />
                            <span>
                              {isApplied
                                ? consultCopy.loadedBookingBtn
                                : consultCopy.loadBookingBtn}
                            </span>
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </section>
              ) : (
                <section className="rounded-2xl border border-line bg-surface p-3.5">
                  <p className="text-[13px] font-bold text-ink">
                    {consultCopy.walkInTitle}
                  </p>
                  <p className="mt-0.5 text-[12px] text-ink-2">
                    {consultCopy.walkInDesc}
                  </p>
                </section>
              )}

              <LocalStorageBadge localeOverride={effectiveUiLocale} />

              <div className="space-y-2">
                <FloatingGuideBadge
                  text={guideCopy.consultPrep1Guide}
                  testId="consult-prep1-guide"
                />
                <button
                  type="button"
                  data-testid="consult-setup-next-button"
                  onClick={() => setSetupStep(2)}
                  className={buttonClass(
                    handoffAppliedId ? 'guidePulse' : 'primary',
                    'lg',
                    cx('w-full', actionCueClass(true)),
                  )}
                >
                  <span>{consultCopy.setupNextBtn}</span>
                  <ArrowRight className="size-5 shrink-0" aria-hidden />
                </button>
              </div>

              {/* 端末ローカル保存済みの診察要約履歴（折りたたみで縦長防止） */}
              {savedRecords.length > 0 && (
                <details className="rounded-xl border border-line bg-surface">
                  <summary className="flex min-h-11 cursor-pointer items-center justify-between px-4 py-2.5 text-[13px] font-bold text-ink">
                    <span>{consultCopy.savedSummariesHeading(savedRecords.length)}</span>
                    <span className="text-[11px] font-normal text-ink-2">
                      {sharedCopy.localCompactLabel}
                    </span>
                  </summary>
                  <ul className="space-y-2 border-t border-line p-3">
                    {savedRecords.map((rec) => (
                      <li
                        key={rec.id}
                        className="flex items-center justify-between gap-2 rounded-lg border border-line bg-canvas px-3 py-2"
                      >
                        <button
                          type="button"
                          onClick={() => setViewingSavedRecord(rec)}
                          className="min-w-0 flex-1 text-left"
                        >
                          <p className="truncate text-[13px] font-bold text-ink">
                            {isEn && rec.summary.chiefComplaintEn
                              ? rec.summary.chiefComplaintEn
                              : rec.summary.chiefComplaint}
                          </p>
                          <p className="truncate text-[11px] text-ink-2">
                            <span data-testid="saved-consultation-timestamp">
                              {formatSavedRecordTimestamp(rec.createdAt)}
                            </span>{' '}
                            ・ {rec.clinicName}
                          </p>
                        </button>
                        <button
                          type="button"
                          aria-label={consultCopy.deleteSavedConsultAria}
                          onClick={() => deleteConsultationRecord(rec.id)}
                          className="rounded-md p-2 text-ink-2 hover:bg-danger-soft hover:text-danger-strong"
                        >
                          <Trash2 className="size-4" aria-hidden />
                        </button>
                      </li>
                    ))}
                  </ul>
                </details>
              )}
            </div>
          </div>
        )}

        {/* ==================== 準備 Step 2/2: 症状・アレルギーメモ ＆ 登録文確認 ==================== */}
        {phase === 'setup' && setupStep === 2 && !viewingSavedRecord && (
          <div className="flex-1" data-testid="consult-setup-step-2">
            <div className="mx-auto w-full max-w-md space-y-4 px-4 py-4">
              <DemoDataNotice side="user" />

              {handoffAppliedId && (
                <p
                  data-testid="consult-handoff-applied-banner"
                  className="flex items-center gap-1.5 rounded-xl border border-voice bg-voice-soft px-3.5 py-2 text-[13px] font-bold text-voice-strong"
                >
                  <CheckCircle2 className="size-4 shrink-0" aria-hidden />
                  <span>{consultCopy.handoffAppliedBanner}</span>
                </p>
              )}

              {/* 症状・アレルギーメモ入力カード */}
              <section
                data-testid="consult-without-reservation-section"
                className="space-y-3.5 rounded-2xl border border-line bg-surface p-4"
              >
                <div className="space-y-0.5">
                  <h1 className="text-[17px] font-bold text-ink">
                    {consultCopy.memoCardHeading}
                  </h1>
                  <p className="text-[12px] text-ink-2">{consultCopy.memoCardDesc}</p>
                </div>

                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label htmlFor="consult-complaint" className="inline-flex min-w-0 items-center gap-1.5 text-[14px] font-bold text-ink">
                      <span>{consultCopy.symptomsLabel}</span>
                      <FieldBadge required={false} label={sharedCopy.optionalBadge} />
                    </label>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <VoiceInputButton
                        testId="consult-setup-voice-input-button"
                        status={setupVoiceInput.status}
                        uiLocale={effectiveUiLocale}
                        disabled={isStartingConsult || isPolishingComplaint}
                        compact
                        {...setupVoiceInput.buttonHandlers}
                      />
                      <button
                        type="button"
                        data-testid="consult-ai-polish-button"
                        disabled={!chiefComplaint.trim() || isPolishingComplaint}
                        title={!chiefComplaint.trim() ? consultCopy.polishEmptyTitle : undefined}
                        onClick={() => void handlePolishChiefComplaint()}
                        className={buttonClass(
                          'secondary',
                          'md',
                          'min-h-9 shrink-0 px-2.5 text-[12px] whitespace-nowrap',
                        )}
                      >
                        {isPolishingComplaint ? (
                          <LoaderCircle className="size-3.5 shrink-0 animate-spin text-voice" aria-hidden />
                        ) : (
                          <Sparkles className="size-3.5 shrink-0 text-voice-strong" aria-hidden />
                        )}
                        <span>
                          {isPolishingComplaint ? consultCopy.polishingLabel : consultCopy.polishBtn}
                        </span>
                      </button>
                      <button
                        type="button"
                        data-testid="consult-fill-example-button"
                        onClick={handleFillSample}
                        className={buttonClass(
                          'accent',
                          'md',
                          'min-h-9 shrink-0 px-3 text-[12px] whitespace-nowrap',
                        )}
                      >
                        <Wand2 className="size-3.5 shrink-0 text-voice-strong" aria-hidden />
                        <span>{consultCopy.fillExampleBtn}</span>
                      </button>
                    </div>
                  </div>
                  <textarea
                    id="consult-complaint"
                    rows={2}
                    value={chiefComplaint}
                    maxLength={MAX_PATIENT_TEXT_LENGTH}
                    onChange={(event) => setChiefComplaint(event.target.value)}
                    placeholder={consultCopy.symptomsPlaceholder}
                    className="w-full resize-none rounded-lg border border-line-strong bg-canvas px-3 py-2 text-base leading-relaxed text-ink select-text placeholder:text-ink-2/70 focus:border-voice"
                  />
                  {(setupVoiceInput.isRecording || setupVoiceInput.isTranscribing) ? (
                    <p
                      role="status"
                      aria-live="polite"
                      data-testid="consult-setup-voice-notice"
                      className={cx(
                        'flex items-center gap-1.5 text-[12px] font-medium',
                        setupVoiceInput.isRecording ? 'text-danger' : 'text-ink-2',
                      )}
                    >
                      {setupVoiceInput.isRecording && (
                        <span
                          className="size-2 shrink-0 rounded-full bg-danger animate-pulse"
                          aria-hidden
                        />
                      )}
                      <span>
                        {setupVoiceInput.isRecording
                          ? voiceCopy.recordingHint
                          : voiceCopy.transcribingLabel}
                      </span>
                    </p>
                  ) : setupVoiceInput.notice ? (
                    <Notice tone="caution" role="status">
                      <span data-testid="consult-setup-voice-notice">{setupVoiceInput.notice}</span>
                    </Notice>
                  ) : null}
                </div>

                {/* アレルギー・服薬メモ */}
                <label className="block space-y-1">
                  <span className="inline-flex items-center gap-1.5 text-[13px] font-bold text-ink">
                    <span>{consultCopy.allergyLabel}</span>
                    <FieldBadge required={false} label={sharedCopy.optionalBadge} />
                  </span>
                  <input
                    type="text"
                    data-testid="consult-allergy-input"
                    value={allergyMemo}
                    maxLength={160}
                    onChange={(event) => setAllergyMemo(event.target.value)}
                    placeholder={consultCopy.allergyPlaceholder}
                    className="min-h-10 w-full rounded-lg border border-line-strong bg-canvas px-3 text-base text-ink select-text placeholder:text-ink-2/70 focus:border-voice"
                  />
                </label>

                {/* 受診先の医療機関名 */}
                <label className="block space-y-1">
                  <span className="inline-flex items-center gap-1.5 text-[12px] font-bold text-ink-2">
                    <span>{consultCopy.clinicNameLabel}</span>
                    <FieldBadge required={false} label={sharedCopy.optionalBadge} />
                  </span>
                  <input
                    type="text"
                    data-testid="consult-clinic-name-input"
                    value={clinicName}
                    onChange={(event) => {
                      const nextName = event.target.value;
                      setClinicNameOverride(nextName);
                      const isSandboxAddress =
                        clinicAddress === SANDBOX_CLINIC.address ||
                        clinicAddress === localizedSandboxAddress;
                      if (!nextName.includes('EchoBridge Care') && isSandboxAddress) {
                        setClinicAddressOverride('');
                      } else if (nextName.includes('EchoBridge Care') && !clinicAddress.trim()) {
                        setClinicAddressOverride(localizedSandboxAddress);
                      }
                    }}
                    className="min-h-10 w-full rounded-lg border border-line-strong bg-canvas px-3 text-base text-ink select-text"
                  />
                </label>
              </section>

              {/* 折りたたみ式の「よく使う文の登録・確認（任意）」 */}
              <CustomPhrasesSection mode="setup" prominentConfirm />

              <div className="space-y-2">
                {!chiefComplaint.trim() && !handoffAppliedId && (
                  <FloatingGuideBadge
                    text={guideCopy.consultPrep2Guide}
                    testId="consult-prep2-guide"
                  />
                )}
                <button
                  type="button"
                  data-testid="start-consult-button"
                  disabled={isStartingConsult}
                  onClick={() => void handleStartConsultation()}
                  className={buttonClass(
                    'primary',
                    'lg',
                    cx(
                      'w-full',
                      actionCueClass(!isStartingConsult),
                    ),
                  )}
                >
                  {isStartingConsult ? (
                    <LoaderCircle className="size-5 shrink-0 animate-spin" aria-hidden />
                  ) : (
                    <Stethoscope className="size-5 shrink-0" aria-hidden />
                  )}
                  <span>{consultCopy.startConsultBtn}</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 保存済み履歴の閲覧 */}
        {phase === 'setup' && viewingSavedRecord && (
          <div className="flex-1">
            <ConsultationSummaryCard
              clinicName={viewingSavedRecord.clinicName}
              clinicAddress={viewingSavedRecord.clinicAddress}
              recordedAt={viewingSavedRecord.createdAt}
              userLanguage={userLanguage}
              userLocale={effectiveUiLocale}
              doctorLanguage={viewingSavedRecord.doctorLanguage}
              doctorLocale={viewingSavedRecord.clinicLocale ?? viewingSavedRecord.doctorLocale}
              summary={viewingSavedRecord.summary}
              turns={viewingSavedRecord.turns}
              savedLocally={true}
              onStartNew={() => setViewingSavedRecord(null)}
            />
          </div>
        )}

        {/* ==================== Step 2: 診察中（机上平置き・上下反転集中UI） ==================== */}
        {phase === 'active' && (
          <div className="flex min-h-0 flex-1 flex-col overflow-hidden" data-testid="consult-step-2">
            {/* 上部：医師側エリア（選択された医師言語に6言語完全連動） */}
            <section
              aria-label={doctorPanelCopy.areaAria}
              data-testid="doctor-rotated-area"
              style={{ transform: 'rotate(180deg)' }}
              className="flex h-[20%] min-h-[96px] max-h-[132px] shrink-0 flex-col justify-between overflow-y-auto border-t-2 border-voice bg-voice-soft px-2.5 py-1"
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  data-testid="doctor-view-badge"
                  className="rounded-full bg-voice px-2 py-0.5 text-[10px] font-bold text-on-voice"
                >
                  {doctorPanelCopy.viewBadge}
                </span>
                {doctorDisplayMessage && (
                  <button
                    type="button"
                    data-testid="doctor-play-audio-button"
                    onClick={() => {
                      unlockCareAudio();
                      speakPatientToDoctor(
                        latestPatientTurn?.japaneseText ?? '',
                        latestPatientTurn?.englishText,
                        { interrupt: true },
                      );
                    }}
                    className="inline-flex items-center gap-1 rounded-md border border-voice/40 bg-surface px-2 py-0.5 text-[10px] font-bold text-voice-strong"
                  >
                    <Volume2 className="size-3" aria-hidden />
                    <span>{doctorPanelCopy.playAudioBtn}</span>
                  </button>
                )}
              </div>

              <div className="my-0.5 min-h-0 flex-1 overflow-y-auto rounded-lg border border-voice/30 bg-surface px-2.5 py-1">
                {doctorDisplayMessage ? (
                  <p
                    data-testid="doctor-patient-message"
                    className="text-[15px] sm:text-[16px] font-bold leading-snug text-ink whitespace-pre-line text-pretty break-words select-text"
                  >
                    {doctorDisplayMessage}
                  </p>
                ) : (
                  <p className="text-[12px] leading-snug text-ink-2">
                    {doctorPanelCopy.emptyPlaceholder}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  data-testid="doctor-voice-input-button"
                  disabled={isDoctorSimulating || doctorVoiceInput.isTranscribing}
                  onPointerDown={doctorVoiceInput.buttonHandlers.onPointerDown}
                  onPointerUp={doctorVoiceInput.buttonHandlers.onPointerUp}
                  onPointerCancel={doctorVoiceInput.buttonHandlers.onPointerCancel}
                  onClick={doctorVoiceInput.buttonHandlers.onClick}
                  aria-pressed={doctorVoiceInput.isRecording}
                  aria-busy={doctorVoiceInput.isTranscribing}
                  className={cx(
                    'flex min-h-8 flex-1 touch-none select-none items-center justify-center gap-1.5 rounded-lg px-2 py-0.5 text-[12px] font-bold transition-colors disabled:opacity-50',
                    doctorVoiceInput.isRecording
                      ? 'bg-danger text-white'
                      : 'bg-voice text-on-voice hover:bg-voice-strong',
                  )}
                >
                  {doctorVoiceInput.isTranscribing ? (
                    <LoaderCircle className="size-3.5 shrink-0 animate-spin" aria-hidden />
                  ) : (
                    <Mic className="size-3.5 shrink-0" aria-hidden />
                  )}
                  <span className="truncate">
                    {doctorVoiceInput.isTranscribing
                      ? doctorPanelCopy.transcribingLabel
                      : doctorVoiceInput.isRecording
                      ? `${doctorPanelCopy.listeningPrefix} ${doctorLiveText || doctorPanelCopy.listeningHint}`
                      : doctorPanelCopy.voiceInputBtn}
                  </span>
                </button>
                <button
                  type="button"
                  data-testid="doctor-manual-toggle-button"
                  onClick={() => setDoctorManualOpen((prev) => !prev)}
                  className="min-h-8 shrink-0 rounded-lg border border-line-strong bg-surface px-2 py-0.5 text-[11px] font-bold text-ink"
                >
                  {doctorPanelCopy.manualTypeBtn}
                </button>
              </div>
              {doctorVoiceInput.notice &&
                !doctorVoiceInput.isRecording &&
                !doctorVoiceInput.isTranscribing && (
                  <Notice tone="caution" role="status">
                    <span data-testid="doctor-voice-notice">{doctorVoiceInput.notice}</span>
                  </Notice>
                )}
            </section>

            {/* 中央アクションバー：1行横並び（grid-cols-2 gap-2） ＆ 回答送信直後は穏やかな呼吸パルス光彩で誘導 */}
            <div
              data-testid="consult-central-action-bar"
              className="grid shrink-0 grid-cols-2 gap-2 border-y border-line bg-subtle px-2.5 py-1.5"
            >
              <button
                type="button"
                data-testid="simulate-doctor-button"
                data-highlighted={shouldHighlightAdvanceDoctorButton ? 'true' : 'false'}
                disabled={isDoctorSimulating}
                onClick={() => void handleSimulateDoctor()}
                className={buttonClass(
                  shouldHighlightAdvanceDoctorButton ? 'guidePulse' : 'secondary',
                  'sm',
                  'w-full px-2 py-1.5 text-center text-xs whitespace-normal leading-tight',
                )}
              >
                {isDoctorSimulating ? (
                  <LoaderCircle
                    className={cx(
                      'size-3.5 shrink-0 animate-spin',
                      shouldHighlightAdvanceDoctorButton ? 'text-white' : 'text-voice',
                    )}
                    aria-hidden
                  />
                ) : (
                  <Bot
                    className={cx(
                      'size-3.5 shrink-0',
                      shouldHighlightAdvanceDoctorButton ? 'text-white' : 'text-voice-strong',
                    )}
                    aria-hidden
                  />
                )}
                <span className="min-w-0 whitespace-normal leading-tight">
                  {consultCopy.nextQuestionDemoBtn}
                </span>
              </button>

              <button
                type="button"
                data-testid="end-consult-bar-button"
                onClick={() => void handleEndConsultation()}
                className={buttonClass(
                  'danger',
                  'sm',
                  'w-full px-2 py-1.5 text-center text-xs whitespace-normal leading-tight',
                )}
              >
                <CheckCircle2 className="size-3.5 shrink-0" aria-hidden />
                <span className="min-w-0 whitespace-normal leading-tight">
                  {consultCopy.endAndSummarizeBtn}
                </span>
              </button>
            </div>

            {doctorManualOpen && (
              <div className="flex shrink-0 gap-1.5 border-b border-line bg-surface px-3 py-1.5">
                <input
                  type="text"
                  data-testid="doctor-manual-input"
                  value={doctorManualText}
                  onChange={(event) => setDoctorManualText(event.target.value)}
                  onKeyDown={(event) => {
                    if (
                      event.key === 'Enter' &&
                      !event.nativeEvent.isComposing &&
                      doctorManualText.trim() &&
                      !isDoctorSimulating
                    ) {
                      event.preventDefault();
                      unlockCareAudio();
                      const text = doctorManualText;
                      setDoctorManualText('');
                      (document.activeElement as HTMLElement | null)?.blur?.();
                      resetViewportScroll();
                      setDoctorManualOpen(false);
                      void submitDoctorSpeech(text);
                    }
                  }}
                  placeholder={doctorPanelCopy.manualInputPlaceholder}
                  className="min-h-8 flex-1 rounded-lg border border-line-strong bg-canvas px-2.5 text-base text-ink select-text"
                />
                <button
                  type="button"
                  data-testid="doctor-manual-send-button"
                  disabled={!doctorManualText.trim() || isDoctorSimulating}
                  onClick={() => {
                    unlockCareAudio();
                    const text = doctorManualText;
                    setDoctorManualText('');
                    (document.activeElement as HTMLElement | null)?.blur?.();
                    resetViewportScroll();
                    setDoctorManualOpen(false);
                    void submitDoctorSpeech(text);
                  }}
                  className={buttonClass('primary', 'md', 'min-h-8 px-3 text-[12px] whitespace-nowrap')}
                >
                  {doctorPanelCopy.manualSendBtn}
                </button>
              </div>
            )}

            {/* 下部：患者側エリア（正立表示：選択した6言語に完全同期） */}
            <section
              aria-label={consultCopy.patientAreaAria}
              data-testid="patient-upright-area"
              className="flex min-h-0 flex-1 flex-col justify-between overflow-hidden bg-canvas"
            >
              {/* 吹き出し会話タイムライン */}
              <div
                ref={timelineContainerRef}
                data-testid="consult-timeline-log"
                role="log"
                aria-label={consultCopy.patientTimelineAria}
                className="min-h-0 flex-1 space-y-3 overflow-y-auto px-3 py-2.5"
              >
                {errorNotice && (
                  <Notice tone="caution" role="alert">
                    {errorNotice}
                  </Notice>
                )}

                {turns.length === 0 && (
                  <p className="rounded-xl border border-line bg-surface px-3.5 py-3 text-[13px] leading-relaxed text-ink-2">
                    {consultCopy.timelineEmptyHint}
                  </p>
                )}

                {turns.map((turn) => {
                  const isDoctor = turn.speaker === 'doctor';
                  const isLatestDoctor = isDoctor && turn.id === latestDoctorTurn?.id;

                  if (isDoctor) {
                    const isStreamingThisDoctor = streamingDoctorTurn?.turnId === turn.id;
                    const visibleDoctorJa = isStreamingThisDoctor
                      ? sliceTextByProgress(turn.japaneseText, streamingDoctorTurn.ratio)
                      : turn.japaneseText;
                    const visibleDoctorEn =
                      turn.englishText && isStreamingThisDoctor
                        ? sliceTextByProgress(turn.englishText, streamingDoctorTurn.ratio)
                        : turn.englishText;
                    return (
                      <div
                        key={turn.id}
                        data-testid={`timeline-turn-doctor-${turn.id}`}
                        className="flex flex-col items-start gap-1"
                      >
                        <div className="flex items-center gap-2 px-1">
                          <span
                            data-testid={isLatestDoctor ? 'patient-doctor-box-header' : undefined}
                            className="text-[11px] font-bold text-voice-strong"
                          >
                            {consultCopy.doctorBoxHeader}
                          </span>
                        </div>

                        <div
                          data-testid={isLatestDoctor ? 'patient-doctor-transcript' : undefined}
                          data-streaming={isStreamingThisDoctor ? 'true' : undefined}
                          className={cx(
                            'max-w-[92%] space-y-1.5 rounded-2xl rounded-tl-xs border bg-surface px-3.5 py-2.5 shadow-xs',
                            isLatestDoctor ? 'border-2 border-voice/50' : 'border-line-strong',
                          )}
                        >
                          {isOverseasEnDoctor ? (
                            isSamePatientAndDoctorLang ? (
                              <p
                                data-testid={isLatestDoctor ? 'patient-doctor-english' : undefined}
                                className="text-[15px] font-bold leading-relaxed text-ink text-pretty break-words select-text"
                              >
                                {visibleDoctorEn || visibleDoctorJa}
                                {isStreamingThisDoctor && (
                                  <span
                                    aria-hidden
                                    className="ml-0.5 inline-block h-[1em] w-[2px] align-text-bottom bg-voice animate-pulse"
                                  />
                                )}
                              </p>
                            ) : (
                              <>
                                {turn.englishText && (
                                  <p
                                    data-testid={isLatestDoctor ? 'patient-doctor-english' : undefined}
                                    className="text-[13px] font-medium leading-relaxed text-ink-2 text-pretty break-words select-text"
                                  >
                                    {doctorClinicMeta.flag} {visibleDoctorEn}
                                  </p>
                                )}
                                <p
                                  data-testid={isLatestDoctor ? 'patient-doctor-japanese' : undefined}
                                  className="rounded-xl bg-voice-soft px-3 py-1.5 text-[15px] font-bold leading-relaxed text-voice-strong text-pretty break-words select-text"
                                >
                                  {patientPreset.flag} {visibleDoctorJa}
                                  {isStreamingThisDoctor && (
                                    <span
                                      aria-hidden
                                      className="ml-0.5 inline-block h-[1em] w-[2px] align-text-bottom bg-voice animate-pulse"
                                    />
                                  )}
                                </p>
                              </>
                            )
                          ) : (
                            <>
                              <p className="text-[15px] font-bold leading-relaxed text-ink text-pretty break-words select-text">
                                {visibleDoctorJa}
                                {isStreamingThisDoctor && !(isEn && turn.englishText) && (
                                  <span
                                    aria-hidden
                                    className="ml-0.5 inline-block h-[1em] w-[2px] align-text-bottom bg-voice animate-pulse"
                                  />
                                )}
                              </p>
                              {isEn && turn.englishText && (
                                <p
                                  data-testid={isLatestDoctor ? 'patient-doctor-english' : undefined}
                                  className="rounded-xl bg-voice-soft px-3 py-1.5 text-[14px] font-bold leading-relaxed text-voice-strong text-pretty break-words select-text"
                                >
                                  {localePreset.flag} {visibleDoctorEn}
                                  {isStreamingThisDoctor && (
                                    <span
                                      aria-hidden
                                      className="ml-0.5 inline-block h-[1em] w-[2px] align-text-bottom bg-voice animate-pulse"
                                    />
                                  )}
                                </p>
                              )}
                            </>
                          )}
                        </div>
                      </div>
                    );
                  }

                  const patientPrimary = isSamePatientAndDoctorLang
                    ? turn.englishText || turn.japaneseText
                    : isOverseasEnDoctor
                      ? turn.rawInput || turn.japaneseText
                      : isEn && turn.englishText
                        ? turn.englishText
                        : turn.japaneseText;
                  const showDoctorSub =
                    !isSamePatientAndDoctorLang &&
                    (isOverseasEnDoctor
                      ? Boolean(turn.englishText && turn.englishText !== patientPrimary)
                      : Boolean(isEn && turn.japaneseText && turn.japaneseText !== patientPrimary));
                  const isLatestPatient = turn.id === latestPatientTurn?.id;

                  return (
                    <div
                      key={turn.id}
                      data-testid={`timeline-turn-patient-${turn.id}`}
                      className="flex flex-col items-end gap-0.5"
                    >
                      <span className="px-1 text-[11px] font-bold text-ink-2">
                        {consultCopy.youPatientLabel}
                      </span>
                      <div className="max-w-[88%] space-y-1 rounded-2xl rounded-tr-xs bg-voice px-3.5 py-2 text-on-voice shadow-xs">
                        <p className="text-[14px] font-bold leading-relaxed whitespace-pre-line text-pretty break-words select-text">
                          {patientPrimary}
                        </p>
                        {showDoctorSub && (
                          <p className="border-t border-white/25 pt-1 text-[11px] leading-snug text-white/90 whitespace-pre-line text-pretty break-words select-text">
                            {isOverseasEnDoctor
                              ? `${doctorClinicMeta.flag} ${consultCopy.overseasDoctorShownPrefix(doctorShortLangLabel)} ${turn.englishText}`
                              : `${doctorClinicMeta.flag} ${consultCopy.shownToDoctorPrefix} ${turn.japaneseText}`}
                          </p>
                        )}
                      </div>
                      {isLatestPatient && showPatientSpeechProgress && (
                        <SpeechProgressBar
                          label={consultCopy.speakingTtsStatus}
                          progress={
                            speechProgress.speaking && speechProgress.speaker === 'patient'
                              ? speechProgress.progress
                              : 0
                          }
                          testId="consult-speaking-status"
                          barTestId="consult-speech-progress-bar"
                          className="mt-1 w-full max-w-[88%]"
                        />
                      )}
                    </div>
                  );
                })}

                {isDoctorSimulating && (
                  <div
                    data-testid="consult-doctor-responding-status"
                    className="flex items-center gap-2 rounded-2xl rounded-tl-xs border border-line bg-surface px-3.5 py-2 text-[12px] text-ink-2"
                  >
                    <LoaderCircle className="size-3.5 shrink-0 animate-spin text-voice" aria-hidden />
                    <span>{consultCopy.doctorRespondingStatus}</span>
                  </div>
                )}

                {isConsultationComplete && !isDoctorSpeakingOrStreaming && !isDoctorSimulating && (
                  <div className="space-y-1.5">
                    <FloatingGuideBadge
                      text={guideCopy.consultFinishSummary}
                      testId="consult-complete-floating-guide"
                    />
                    <div
                      data-testid="consult-complete-card"
                      className="rounded-xl border border-voice bg-voice-soft p-3 eb-spotlight-active"
                    >
                      <p className="flex items-center gap-1.5 text-[14px] font-bold text-voice-strong">
                        <CalendarCheck className="size-4 shrink-0" aria-hidden />
                        <span>{consultCopy.consultCompleteTitle}</span>
                      </p>
                      <p className="mt-1 text-[12px] text-ink-2">
                        {consultCopy.consultCompleteHint}
                      </p>
                      <button
                        type="button"
                        data-testid="consult-complete-proceed-button"
                        onClick={() => void handleEndConsultation()}
                        className={buttonClass('guidePulse', 'md', 'mt-2.5 w-full text-[14px]')}
                      >
                        <CalendarCheck className="size-4 shrink-0" aria-hidden />
                        <span>{consultCopy.consultCompleteProceedBtn}</span>
                      </button>
                    </div>
                  </div>
                )}

                <div ref={timelineEndRef} />
              </div>

              {/* 下部固定ドック：デフォルト格納の1行AI3択回答候補バー（医師の応答・発話・ストリーミング完了後に表示）＋ 即答フレーズ＆登録文トグル ＋ 自由入力欄（ターン中は非表示にして会話スレッド領域を最大化） */}
              {!isConsultInputDockHidden && (
                <div
                  data-testid="consult-bottom-dock"
                  className="relative z-10 shrink-0 border-t border-line bg-surface"
                >
                {!isDoctorSpeakingOrStreaming && !isDoctorSimulating && (
                  <div
                    data-testid="consult-suggestions-drawer"
                    className="space-y-1 border-b border-line bg-voice-soft/40 px-3 py-1.5"
                  >
                    {suggestions.length > 0 &&
                      !isSuggestionsOpen &&
                      !hasUsedConsultSuggestions &&
                      !isDoctorSimulating && (
                        <FloatingGuideBadge
                          text={guideCopy.consultActiveGuide}
                          testId="consult-active-guide"
                        />
                      )}
                    <button
                      type="button"
                      data-testid="toggle-suggestions-drawer-button"
                      aria-expanded={isSuggestionsOpen}
                      disabled={isDoctorSimulating && !isSuggestionsOpen}
                      onClick={() => {
                        setHasUsedConsultSuggestions(true);
                        setIsSuggestionsOpen((prev) => !prev);
                      }}
                      className={cx(
                        'flex min-h-9 w-full items-center justify-between gap-2 rounded-lg border px-3 py-1 text-left text-[12px] sm:text-[13px] font-bold transition-all disabled:opacity-60',
                        isSuggestionsOpen
                          ? 'border-line-strong bg-surface text-ink hover:border-voice'
                          : suggestions.length > 0
                          ? 'border-voice bg-voice text-on-voice shadow-xs hover:bg-voice-strong'
                          : 'border-voice/40 bg-surface text-voice-strong hover:border-voice',
                        actionCueClass(
                          !isSuggestionsOpen && suggestions.length > 0 && !isDoctorSimulating,
                        ),
                      )}
                    >
                      <span data-testid="suggestions-drawer-title" className="truncate">
                        {isDoctorSimulating
                          ? consultCopy.preparingSuggestionsBtn
                          : isSuggestionsOpen
                          ? consultCopy.closeSuggestionsBtn(suggestions.length)
                          : suggestions.length > 0
                          ? consultCopy.openSuggestionsBtn(suggestions.length)
                          : consultCopy.sentNextHintBtn}
                      </span>
                      {isDoctorSimulating ? (
                        <LoaderCircle className="size-3.5 shrink-0 animate-spin" aria-hidden />
                      ) : isSuggestionsOpen ? (
                        <ChevronDown className="size-4 shrink-0" aria-hidden />
                      ) : suggestions.length > 0 ? (
                        <ChevronUp className="size-4 shrink-0" aria-hidden />
                      ) : (
                        <CheckCircle2 className="size-4 shrink-0" aria-hidden />
                      )}
                    </button>

                    {isSuggestionsOpen && (
                      <div className="max-h-44 overflow-y-auto pt-1.5">
                        {isDoctorSimulating ? (
                          <p className="flex items-center gap-2 rounded-xl border border-line bg-surface px-3 py-2 text-[12px] text-ink-2">
                            <LoaderCircle className="size-4 shrink-0 animate-spin text-voice" aria-hidden />
                            {consultCopy.preparingSuggestionsBody}
                          </p>
                        ) : suggestions.length > 0 ? (
                          <div className="grid gap-1" data-testid="consult-suggestions">
                            {suggestions.map((item, idx) => {
                              const primary = isSamePatientAndDoctorLang
                                ? item.text || item.displayText || ''
                                : item.displayText ?? item.text;
                              const showDoctorSub =
                                !isSamePatientAndDoctorLang &&
                                Boolean(item.displayText && item.displayText !== item.text);
                              return (
                                <button
                                  key={`${idx}-${item.text}`}
                                  type="button"
                                  onClick={() => handleSelectSuggestion(item)}
                                  className="flex w-full flex-col items-start gap-0.5 rounded-xl border border-line-strong bg-surface px-3 py-1.5 text-left transition-colors hover:border-voice hover:bg-voice-soft"
                                >
                                  <span className="text-[13px] sm:text-[14px] font-bold leading-snug text-ink">
                                    {primary}
                                  </span>
                                  {showDoctorSub && (
                                    <span className="text-[11px] leading-tight text-ink-2">
                                      {isOverseasEnDoctor
                                        ? `${doctorClinicMeta.flag} ${consultCopy.overseasDoctorShownPrefix(doctorShortLangLabel)} ${item.text}`
                                        : `${doctorClinicMeta.flag} ${consultCopy.shownToDoctorPrefix} ${item.text}`}
                                    </span>
                                  )}
                                </button>
                              );
                            })}
                          </div>
                        ) : (
                          <p className="rounded-xl border border-dashed border-voice/60 bg-surface px-3 py-1.5 text-[12px] font-medium text-voice-strong">
                            {consultCopy.sentNextBody}
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* 常時表示バー（即答フレーズ専用）＆「📌 登録文（○件）」トグル ＋ 患者用自由入力欄 */}
                <div className="space-y-1.5 px-3 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
                  <div className="space-y-1" data-testid="consult-quick-phrases-bar">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[11px] font-bold text-ink-2">
                        {consultCopy.quickPhrasesLabel}
                      </p>
                      <button
                        type="button"
                        data-testid="consult-toggle-saved-phrases-button"
                        aria-expanded={isSavedPhrasesOpen}
                        onClick={() => setIsSavedPhrasesOpen((prev) => !prev)}
                        className={cx(
                          'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold transition-colors',
                          isSavedPhrasesOpen
                            ? 'border-voice bg-voice text-on-voice'
                            : 'border-voice/50 bg-voice-soft text-voice-strong hover:bg-voice hover:text-on-voice',
                        )}
                      >
                        <span>{consultCopy.savedPhrasesBtn(customPhrases.length)}</span>
                        {isSavedPhrasesOpen ? (
                          <ChevronUp className="size-3 shrink-0" aria-hidden />
                        ) : (
                          <ChevronDown className="size-3 shrink-0" aria-hidden />
                        )}
                      </button>
                    </div>

                    {/* 常時表示バー：標準即答フレーズのみを優先表示 */}
                    <QuickPhraseRail
                      itemCount={standardQuickPhrases.length}
                      isEn={isEn}
                      testIdPrefix="consult-quick-phrases"
                    >
                      {standardQuickPhrases.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => handleSelectStandardQuickPhrase(item)}
                          className="shrink-0 rounded-full border border-line-strong bg-canvas px-2.5 py-0.5 text-[12px] font-bold text-ink transition-colors hover:border-voice hover:bg-voice-soft"
                        >
                          {item.label}
                        </button>
                      ))}
                    </QuickPhraseRail>

                    {/* トグル展開時のみ：登録済みのよく使う文一覧 */}
                    {isSavedPhrasesOpen && (
                      <div
                        data-testid="consult-saved-phrases-panel"
                        className="max-h-28 space-y-1 overflow-y-auto rounded-xl border border-voice/40 bg-voice-soft/60 p-2"
                      >
                        {customPhrases.length > 0 ? (
                          customPhrases.map((phrase) => (
                            <button
                              key={`saved-${phrase.id}`}
                              type="button"
                              disabled={isPatientPolishing || isSendingToDoctor}
                              onClick={() => void handleSendCustomPhraseInConsult(phrase.text)}
                              className="flex w-full items-center justify-between gap-2 rounded-lg border border-line-strong bg-surface px-2.5 py-1.5 text-left text-[12px] font-bold text-ink transition-colors hover:border-voice hover:bg-voice-soft disabled:opacity-50"
                            >
                              <span className="line-clamp-2 break-words">{phrase.text}</span>
                              <Send className="size-3.5 shrink-0 text-voice-strong" aria-hidden />
                            </button>
                          ))
                        ) : (
                          <p className="px-1 py-0.5 text-[12px] text-ink-2">
                            {consultCopy.noSavedPhrasesHint}
                          </p>
                        )}
                      </div>
                    )}
                  </div>

                  {(patientVoiceInput.isRecording || patientVoiceInput.isTranscribing) ? (
                    <p
                      role="status"
                      aria-live="polite"
                      data-testid="consult-voice-notice"
                      className={cx(
                        'flex items-center gap-1.5 text-[11px] font-medium',
                        patientVoiceInput.isRecording ? 'text-danger' : 'text-ink-2',
                      )}
                    >
                      {patientVoiceInput.isRecording && (
                        <span
                          className="size-2 shrink-0 rounded-full bg-danger animate-pulse"
                          aria-hidden
                        />
                      )}
                      <span>
                        {patientVoiceInput.isRecording
                          ? voiceCopy.recordingHint
                          : voiceCopy.transcribingLabel}
                      </span>
                    </p>
                  ) : patientVoiceInput.notice ? (
                    <Notice tone="caution" role="status">
                      <span data-testid="consult-voice-notice">{patientVoiceInput.notice}</span>
                    </Notice>
                  ) : null}

                  <div
                    data-testid="consult-active-input-container"
                    className="space-y-1.5"
                  >
                    {/* 1段目（上段）：テキスト入力欄（1文字以上で右端 × クリアボタン表示） */}
                    <div className="relative w-full">
                      <input
                        ref={patientInputRef}
                        type="text"
                        aria-label={consultCopy.freeInputAria}
                        value={patientInput}
                        maxLength={MAX_PATIENT_TEXT_LENGTH}
                        onChange={(event) => {
                          polishRequestSeqRef.current += 1;
                          setPatientInput(event.target.value);
                        }}
                        onFocus={() => {
                          const c = timelineContainerRef.current;
                          if (c) c.scrollTop = c.scrollHeight;
                        }}
                        onBlur={() => resetViewportScroll()}
                        onKeyDown={(event) => {
                          if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
                            event.preventDefault();
                            void handleSendPatientInput();
                          }
                        }}
                        placeholder={
                          isOverseasEnDoctor && !isSamePatientAndDoctorLang
                            ? consultCopy.overseasFreeInputPlaceholder(
                                patientPreset.nativeName,
                                doctorClinicMeta.shortBadge,
                              )
                            : consultCopy.freeInputPlaceholder
                        }
                        className={cx(
                          'min-h-10 w-full rounded-lg border border-line-strong bg-canvas pl-3 text-base text-ink select-text placeholder:text-ink-2/70 focus:border-voice',
                          patientInput.length > 0 ? 'pr-10' : 'pr-3',
                        )}
                      />
                      {patientInput.length > 0 && (
                        <button
                          type="button"
                          data-testid="consult-clear-input-button"
                          aria-label={sharedCopy.clearInputBtn}
                          onMouseDown={(event) => event.preventDefault()}
                          onClick={() => {
                            triggerHaptic('tap');
                            polishRequestSeqRef.current += 1;
                            setPatientInput('');
                            patientInputRef.current?.focus();
                          }}
                          className="absolute right-1.5 top-1/2 flex size-7 -translate-y-1/2 items-center justify-center rounded-full bg-ink/15 text-ink transition-all hover:bg-ink/25 active:scale-95"
                        >
                          <X className="size-4 stroke-[2.5]" aria-hidden />
                        </button>
                      )}
                    </div>

                    {/* 2段目（下段）：左から 音声入力・AI整形・医師へ伝える を横並び配置 */}
                    <div
                      data-testid="consult-active-action-row"
                      className="grid grid-cols-[0.82fr_0.93fr_1.5fr] gap-1.5 sm:grid-cols-3"
                    >
                      <VoiceInputButton
                        testId="consult-voice-input-button"
                        status={patientVoiceInput.status}
                        uiLocale={effectiveUiLocale}
                        disabled={isPatientPolishing || isSendingToDoctor}
                        compact
                        className="min-h-10 w-full"
                        {...patientVoiceInput.buttonHandlers}
                      />

                      <button
                        type="button"
                        data-testid="consult-active-polish-button"
                        disabled={!patientInput.trim() || isPatientPolishing || isSendingToDoctor}
                        onClick={() => void handlePolishActivePatientInput()}
                        className={buttonClass(
                          'secondary',
                          'md',
                          'min-h-10 w-full px-1.5 text-[11px] sm:px-2 sm:text-[12px] whitespace-nowrap',
                        )}
                      >
                        {isPatientPolishing ? (
                          <LoaderCircle className="size-3.5 shrink-0 animate-spin text-voice" aria-hidden />
                        ) : (
                          <Sparkles className="size-3.5 shrink-0 text-voice-strong" aria-hidden />
                        )}
                        <span>{consultCopy.activePolishBtn}</span>
                      </button>

                      <button
                        type="button"
                        data-testid="consult-send-to-doctor-button"
                        disabled={!patientInput.trim() || isSendingToDoctor || isPatientPolishing}
                        onClick={() => void handleSendPatientInput()}
                        className={buttonClass(
                          'primary',
                          'md',
                          'min-h-10 w-full px-1.5 text-[11px] sm:px-2 sm:text-[12px] whitespace-nowrap',
                        )}
                      >
                        {isSendingToDoctor ? (
                          <LoaderCircle className="size-3.5 shrink-0 animate-spin" aria-hidden />
                        ) : (
                          <Send className="size-3.5 shrink-0" aria-hidden />
                        )}
                        <span>
                          {isOverseasEnDoctor && !isSamePatientAndDoctorLang
                            ? consultCopy.overseasShowToDoctorBtn(doctorClinicMeta.shortBadge)
                            : consultCopy.showToDoctorBtn}
                        </span>
                      </button>
                    </div>
                  </div>
                </div>
                </div>
              )}
            </section>
          </div>
        )}

        {/* 診察終了後の要約作成中 */}
        {phase === 'summarizing' && (
          <div className="mx-auto w-full max-w-md space-y-3 px-4 py-12" aria-live="polite">
            <h1 className="text-[22px] font-bold text-ink">
              {consultCopy.summarizingTitle}
            </h1>
            <p className="flex items-center gap-2 text-[14px] text-ink-2">
              <LoaderCircle className="size-4 shrink-0 animate-spin text-voice" aria-hidden />
              {consultCopy.summarizingDesc}
            </p>
            <LocalStorageBadge localeOverride={effectiveUiLocale} />
          </div>
        )}

        {/* ==================== 診察後（構造化要約＆再診カレンダー登録） ==================== */}
        {phase === 'summary' && summary && (
          <div className="flex-1" data-testid="consult-step-3">
            <ConsultationSummaryCard
              clinicName={clinicName.trim() || localizedSandboxName}
              clinicAddress={clinicAddress}
              recordedAt={summaryCreatedAt ?? undefined}
              userLanguage={userLanguage}
              userLocale={effectiveUiLocale}
              doctorLanguage={doctorLanguage}
              doctorLocale={doctorLocale}
              summary={summary}
              turns={turns}
              savedLocally={savedLocally}
              onStartNew={() => {
                consultSessionSeqRef.current += 1;
                setIsInitialPatientSpeaking(false);
                stopCareSpeech();
                setSummary(null);
                setTurns([]);
                setStreamingDoctorTurn(null);
                setIsAwaitingDoctorTurn(false);
                setSuggestions([]);
                setIsSuggestionsOpen(false);
                setHasUsedConsultSuggestions(false);
                setIsSavedPhrasesOpen(false);
                setIsConsultationComplete(false);
                setSetupStep(1);
                setPhase('setup');
              }}
            />
          </div>
        )}
      </main>
    </div>
  );
}

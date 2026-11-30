"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import {
  Bot,
  CalendarCheck,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardList,
  LoaderCircle,
  MapPin,
  Navigation,
  PhoneCall,
  PhoneOff,
  Send,
  ShieldCheck,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useUserLanguage } from '@/contexts/UserLanguageContext';
import { useCareVoiceInput } from '@/hooks/useCareVoiceInput';
import { useVisualViewportHeight } from '@/hooks/useVisualViewportHeight';
import type { AiMeta } from '@/lib/aiMeta';
import {
  buildLocalizedAppointmentTitle,
  buildMapsDirectionsUrl,
  buildMapsSearchUrl,
  resolveClinicMapQuery,
} from '@/lib/appointment';
import {
  MAX_PATIENT_TEXT_LENGTH,
  buildGreeting,
  stripRedundantCallOpeningApology,
} from '@/lib/callProtocol';
import type { AppointmentResult, SpeechVoice, SuggestionItem } from '@/lib/callProtocol';
import {
  appendVoiceTranscript,
  getCareSpeechProgressSnapshot,
  getServerCareSpeechProgressSnapshot,
  hasPendingCareSpeech,
  isCareTtsMuted,
  isOutgoingRingtoneActive,
  setCareTtsMuted,
  speakCareTextUntilEnd,
  startOutgoingRingtone,
  stopCareSpeech,
  stopOutgoingRingtone,
  subscribeCareSpeechProgress,
  unlockCareAudio,
  type CareSpeechSpeaker,
} from '@/lib/careSpeech';
import {
  detectClinicLanguageFromLocation,
  getItemsToBringSummary,
  localizeJapaneseDomesticAddressForLocale,
  normalizeJapaneseDomesticAddress,
  normalizeJapaneseDomesticClinicName,
  normalizeRomanizedAddressMacrons,
} from '@/lib/clinicRegion';
import type { ClinicSpokenLocale, ResolvedClinicLanguage } from '@/lib/clinicRegion';
import { TTS_OFF_CHAR_INTERVAL_MS, sliceTextByProgress } from '@/lib/textStreaming';
import { createReservationId, saveReservationRecord } from '@/lib/careStorage';
import { SANDBOX_CLINIC } from '@/lib/careTypes';
import type {
  ClinicCandidate,
  SandboxReceptionResponse,
  SandboxTurn,
} from '@/lib/careTypes';
import {
  getDefaultCarePhraseForClinicLocale,
  isDefaultCareCustomPhraseText,
} from '@/lib/customPhrases';
import { requestDraftPolish } from '@/lib/draftPolish';
import { triggerHaptic } from '@/lib/haptics';
import { requestHomeHubReset } from '@/lib/homeReset';
import {
  buildWizardOpeningMessage,
  getLocalePreset,
} from '@/lib/i18n';
import {
  hasNonJapaneseTextForHospitalSpeech,
  isUntranslatedJapaneseForLocale,
  normalizeSentencePunctuation,
  sanitizeClinicNameForLocale,
  sanitizePureJapaneseHospitalText,
  translateJapaneseMedicalFallback,
} from '@/lib/medicalTranslationFallback';
import {
  getConsultUiCopy,
  getGuideCoachCopy,
  getSandboxQuickPhraseClinicText,
  getSandboxQuickPhrases6,
  getSandboxUiCopy,
  getSharedUiCopy,
  getVoiceInputUiCopy,
  getWizardUiCopy,
} from '@/lib/multilingual6Copy';
import {
  formatAddressFloorForLocale,
  localizePreferredSlot,
  translateWeekdaySlotToJapanese,
} from '@/lib/placesService';
import type { SupportedLocale, UserLanguage } from '@/lib/userLanguage';
import { AppointmentReviewCard } from './AppointmentReviewCard';
import { CareAiModeBadge } from './CareAiModeBadge';
import { useCareCustomPhrases } from './CustomPhrases';
import { FloatingGuideBadge } from './FloatingGuideBadge';
import { LocalStorageBadge } from './LocalStorageBadge';
import { QuickPhraseRail } from './QuickPhraseRail';
import { SameDayVisitPanel } from './SameDayVisitPanel';
import { SpeechProgressBar } from './SpeechProgressBar';
import { VoiceInputButton } from './VoiceInputButton';
import { Notice, SectionHeading, actionCueClass, buttonClass, cx } from './ui';

export const DIALING_DURATION_TTS_ON_MS = 2_500;
export const DIALING_DURATION_TTS_OFF_MS = 2_000;

interface SandboxCallViewProps {
  intent: string;
  japaneseGreeting?: string;
  voice: SpeechVoice;
  onExit: () => void;
  clinic?: ClinicCandidate;
  clinicName?: string;
  symptomsMemo?: string;
  preferredSlots?: string[];
  departmentLabel?: string;
  originLocation?: string;
  onAiMeta?: (ai: AiMeta) => void;
  onPhaseChange?: (phase: 'in_call' | 'summarizing' | 'completed') => void;
  onOpenStep5Simulation?: () => void;
}

function hasJapaneseCharacters(text: string): boolean {
  // ひらがな・カタカナを含むかで判定し、中国語（簡体字・繁体字）の漢字文を日本語と誤認しないようにする
  return /[\u3040-\u30ff]/.test(text);
}

function resolveSandboxDisplayClinicName(clinicName?: string): {
  displayName: string;
  isDefaultSandbox: boolean;
} {
  const cleaned = (clinicName ?? '')
    .replace(/^\s*\[[^\]]+\]\s*/u, '')
    .replace(/\s*[（(](?:参考候補|Reference)[)）]\s*$/u, '')
    .trim();
  if (!cleaned || /EchoBridge Care/i.test(cleaned)) {
    return { displayName: 'EchoBridge Care 模擬クリニック', isDefaultSandbox: true };
  }
  return { displayName: cleaned, isDefaultSandbox: false };
}

/**
 * 通信失敗時でも予約通話が決して止まらないようにするクライアント側ローカルフォールバック応答（6言語対応）。
 */
function buildClientFallbackReception(
  historySnapshot: readonly SandboxTurn[],
  userLanguage: UserLanguage,
  userLocale?: ReturnType<typeof useUserLanguage>['userLocale'],
  clinicName?: string,
  clinicAddress?: string,
  clinicLang?: ResolvedClinicLanguage,
  clinicNameEn?: string,
  clinicAddressEn?: string,
): SandboxReceptionResponse {
  const receptionistCount = historySnapshot.filter((t) => t.sender === 'receptionist').length;
  const effectiveLocale = userLocale ?? (userLanguage === 'en' ? 'en-US' : 'ja-JP');
  const fallbackAi: AiMeta = { source: 'fallback', reason: 'not_configured' };
  const { displayName, isDefaultSandbox } = resolveSandboxDisplayClinicName(clinicName);
  const resolvedClinicLang =
    clinicLang ??
    detectClinicLanguageFromLocation({
      clinicName: displayName,
      clinicAddress,
      isSandbox: isDefaultSandbox,
    });
  const targetClinicLocale: ClinicSpokenLocale = resolvedClinicLang.clinicLocale;
  const isSameClinicAndUser = targetClinicLocale === effectiveLocale;
  const displayNameJa = isDefaultSandbox
    ? 'EchoBridge Care 模擬クリニック'
    : !resolvedClinicLang.isOverseas
      ? normalizeJapaneseDomesticClinicName(displayName)
      : displayName;
  const displayNameUser = clinicNameEn?.trim()
    ? resolveSandboxDisplayClinicName(clinicNameEn).displayName
    : displayName;
  const safeForeignClinicName =
    effectiveLocale !== 'ja-JP'
      ? sanitizeClinicNameForLocale(displayNameUser, effectiveLocale) || 'the clinic'
      : displayNameUser;
  const resolvedAddress =
    clinicAddressEn?.trim() ||
    clinicAddress?.trim() ||
    'Marunouchi Medical Plaza 3F, 1-9-1 Marunouchi, Chiyoda-ku, Tokyo';
  const safeForeignAddress =
    effectiveLocale !== 'ja-JP'
      ? sanitizeClinicNameForLocale(resolvedAddress, effectiveLocale) || resolvedAddress
      : resolvedAddress;
  const resolvedAddressJa = !resolvedClinicLang.isOverseas
    ? normalizeJapaneseDomesticAddress(
        clinicAddress?.trim() || '東京都千代田区丸の内1-9-1 丸の内メディカルプラザ3階',
      )
    : clinicAddress?.trim() || '東京都千代田区丸の内1-9-1 丸の内メディカルプラザ3階';

  if (resolvedClinicLang.isOverseas) {
    const clinicByLocale: Record<
      Exclude<ClinicSpokenLocale, 'ja-JP'>,
      {
        t0: string;
        t1: string;
        t2: string;
        c: [[string, string, string], [string, string, string], [string, string, string]];
        tags: [string, string, string];
      }
    > = {
      'zh-TW': {
        t0: `您好，這裡是${displayName}（AI模擬掛號櫃檯），感謝您的來電。初診預約的話，明天上午10:30或下午2:30方便嗎？`,
        t1: '好的，已為您預約明天上午10:30。請問您有本地健康保險卡嗎？若為旅客或未加入本地保險，請攜帶護照等身分證件、海外旅遊保險單，以及正在服用的藥物備忘前來。',
        t2: `您的預約已完成！本院位於${clinicAddress?.trim() || '台北市信義區'}，前來時請多加留意安全。`,
        c: [
          ['請幫我預約明天上午10:30。', '請幫我預約明天下午2:30。', '請問後天下午還有空檔嗎？'],
          [
            '我會攜帶海外旅遊保險單與護照，以及用藥備忘前往。',
            '我有本地健康保險卡與身分證件，會一併攜帶前往。',
            '我未加入保險，希望能攜帶護照以自費方式看診。',
          ],
          ['非常感謝您，明天見。', '如果找不到路我再與您聯繫，謝謝。', '感謝您的耐心引導。'],
        ],
        tags: ['10:30', '14:30', '後天'],
      },
      'yue-Hant-HK': {
        t0: `呢度係${displayName}（AI模擬接待處），多謝致電。初診預約方面，聽日朝早10:30或者下晝2:30有位，請問邊個時間方便你？`,
        t1: '好嘅，已幫你約好聽日朝早10:30。請帶備護照等官方身分證明文件、旅遊保險單（或當地醫療保險證）及正在服用嘅藥物備忘。',
        t2: `你嘅預約已經完成！本院位於${clinicAddress?.trim() || displayName}，路上小心。`,
        c: [
          ['唔該幫我約聽日朝早10:30。', '唔該幫我約聽日下晝2:30。', '請問後日下晝有無位？'],
          [
            '我會帶護照、旅遊保險單同正在服用嘅藥物備忘過嚟。',
            '我有當地醫療保險證同身分證明文件。',
            '我未有保險，希望帶護照以自費方式求診。',
          ],
          ['唔該晒，聽日見。', '如果搵唔到路我再聯絡你，拜拜。', '多謝你咁細心幫手。'],
        ],
        tags: ['10:30', '14:30', '下晝'],
      },
      'cmn-Hans-CN': {
        t0: `这里是${displayName}（AI模拟前台），感谢致电。初诊预约方面，明天上午10:30或下午2:30有空位，请问哪个时间方便？`,
        t1: '好的，已为您预留明天上午10:30。请携带护照等官方身份证件、海外旅行保险单（或当地医保卡）以及正在服用的药物清单。',
        t2: `您的预约已完成！本院位于${clinicAddress?.trim() || displayName}，路上请慢走。`,
        c: [
          ['请帮我预约明天上午10:30。', '请帮我预约明天下午2:30。', '请问后天下午还有空位吗？'],
          [
            '我会携带护照、海外旅行保险单和正在服用的药物清单前往。',
            '我有当地医保卡和身份证件。',
            '我未加入保险，希望携带护照按自费诊疗就诊。',
          ],
          ['非常感谢，明天见。', '如果迷路我会再联系您，再见。', '感谢您的耐心指引。'],
        ],
        tags: ['10:30', '14:30', '下午'],
      },
      'ko-KR': {
        t0: `전화 감사합니다. ${displayName} (AI 모의 접수처)입니다. 초진 예약으로 내일 오전 10시 30분 또는 오후 2시 30분 중 어느 시간이 괜찮으신가요?`,
        t1: '네, 내일 오전 10시 30분으로 예약해 드렸습니다. 여권 등 공적 신분증, 해외여행자보험 증서(또는 현지 보험증), 복용 중인 약 메모를 지참해 주세요.',
        t2: `예약이 완료되었습니다! 위치는 ${clinicAddress?.trim() || displayName}입니다. 조심히 오세요.`,
        c: [
          ['내일 오전 10시 30분으로 부탁드립니다.', '내일 오후 2시 30분으로 부탁드립니다.', '모레 오후에 가능한 시간이 있나요?'],
          [
            '여권과 해외여행자보험 증서, 복용 중인 약 메모를 지참하겠습니다.',
            '현지 보험증과 신분증을 함께 지참하겠습니다.',
            '보험 미가입이므로 여권을 지참해 자비 진료를 희망합니다.',
          ],
          ['감사합니다. 내일 뵙겠습니다.', '길을 못 찾으면 다시 연락드리겠습니다.', '친절하게 안내해 주셔서 감사합니다.'],
        ],
        tags: ['10:30', '14:30', '오후'],
      },
      'fr-FR': {
        t0: `Bonjour, ici ${displayName} (réception IA simulée). Pour une première visite, demain à 10h30 ou 14h30 vous conviendrait-il ?`,
        t1: 'Très bien, nous réservons demain à 10h30. Veuillez apporter votre passeport, votre attestation d’assurance voyage (ou assurance locale) et la liste de vos médicaments en cours.',
        t2: `Votre rendez-vous est confirmé ! Nous sommes situés à : ${clinicAddress?.trim() || displayName}. À bientôt.`,
        c: [
          ['Demain à 10h30 serait parfait, s’il vous plaît.', 'Demain à 14h30 me convient, merci.', 'Avez-vous un créneau après-demain après-midi ?'],
          [
            'J’apporterai mon passeport, mon assurance voyage et la liste de mes médicaments.',
            'J’ai une assurance locale et une pièce d’identité officielle.',
            'Sans assurance, je souhaite une consultation à mes frais avec mon passeport.',
          ],
          ['Merci beaucoup, à demain.', 'Je vous recontacterai si je me perds.', 'Merci infiniment pour votre accueil.'],
        ],
        tags: ['10h30', '14h30', 'Après-midi'],
      },
      'en-US': {
        t0: `Thank you for calling ${displayName} (AI Mock Reception). For your first visit, would tomorrow at 10:30 AM or 2:30 PM work for you?`,
        t1: 'Certainly, we have reserved tomorrow at 10:30 AM. Please bring an official photo ID such as your passport, your travel insurance policy (or local insurance card), and a list of current medications.',
        t2: `Your appointment is confirmed! We are located at ${clinicAddress?.trim() || displayName}. Please take care.`,
        c: [
          ['Tomorrow at 10:30 AM works for me, please.', 'Tomorrow at 2:30 PM works for me, please.', 'Do you have any availability the day after tomorrow?'],
          [
            'I will bring my passport, travel insurance policy, and a list of my medications.',
            'I will bring my local insurance card, photo ID, and medication list.',
            'I am uninsured and would like self-pay care with my passport.',
          ],
          ['Thank you very much. See you tomorrow.', 'I will contact you if I get lost. Goodbye.', 'Thank you for your kind assistance.'],
        ],
        tags: ['10:30 AM', '2:30 PM', 'Other day'],
      },
    };
    const clinicSet =
      clinicByLocale[targetClinicLocale === 'ja-JP' ? 'en-US' : targetClinicLocale];
    const userDisplayByLocale: Record<
      SupportedLocale,
      { t0: string; t1: string; t2: string; c1: [string, string, string]; c0: [string, string, string]; c2: [string, string, string] }
    > = {
      'ja-JP': {
        t0: `${displayName}（AI模擬受付）でございます。お電話ありがとうございます。初診のご予約として明日の午前10時半または午後2時半はいかがでしょうか？`,
        t1: 'かしこまりました。海外の医療機関での受診となるため、パスポート等の公的身分証・海外旅行保険証（または現地保険証）・服用中のお薬メモをご持参ください。',
        t2: `ご予約が完了いたしました。場所は${clinicAddress?.trim() || displayName}です。お気をつけてお越しくださいませ。`,
        c0: ['明日の午前10時半でお願いいたします。', '明日の午後2時半でお願いいたします。', '明後日の午後に空きはございますか？'],
        c1: ['海外旅行保険証とパスポート、服用中のお薬メモを持参します。', '現地保険証と公的身分証、お薬メモを持参します。', '保険未加入のためパスポート持参で自費診療を希望します。'],
        c2: ['ありがとうございます。明日よろしくお願いいたします。', '場所を確認して伺います。失礼いたします。', '丁寧にご対応いただきありがとうございます。'],
      },
      'en-US': {
        t0: clinicByLocale['en-US'].t0,
        t1: clinicByLocale['en-US'].t1,
        t2: clinicByLocale['en-US'].t2,
        c0: clinicByLocale['en-US'].c[0],
        c1: clinicByLocale['en-US'].c[1],
        c2: clinicByLocale['en-US'].c[2],
      },
      'cmn-Hans-CN': {
        t0: clinicByLocale['cmn-Hans-CN'].t0,
        t1: clinicByLocale['cmn-Hans-CN'].t1,
        t2: clinicByLocale['cmn-Hans-CN'].t2,
        c0: clinicByLocale['cmn-Hans-CN'].c[0],
        c1: clinicByLocale['cmn-Hans-CN'].c[1],
        c2: clinicByLocale['cmn-Hans-CN'].c[2],
      },
      'yue-Hant-HK': {
        t0: clinicByLocale['yue-Hant-HK'].t0,
        t1: clinicByLocale['yue-Hant-HK'].t1,
        t2: clinicByLocale['yue-Hant-HK'].t2,
        c0: clinicByLocale['yue-Hant-HK'].c[0],
        c1: clinicByLocale['yue-Hant-HK'].c[1],
        c2: clinicByLocale['yue-Hant-HK'].c[2],
      },
      'ko-KR': {
        t0: clinicByLocale['ko-KR'].t0,
        t1: clinicByLocale['ko-KR'].t1,
        t2: clinicByLocale['ko-KR'].t2,
        c0: clinicByLocale['ko-KR'].c[0],
        c1: clinicByLocale['ko-KR'].c[1],
        c2: clinicByLocale['ko-KR'].c[2],
      },
      'fr-FR': {
        t0: clinicByLocale['fr-FR'].t0,
        t1: clinicByLocale['fr-FR'].t1,
        t2: clinicByLocale['fr-FR'].t2,
        c0: clinicByLocale['fr-FR'].c[0],
        c1: clinicByLocale['fr-FR'].c[1],
        c2: clinicByLocale['fr-FR'].c[2],
      },
    };
    const userSet = userDisplayByLocale[effectiveLocale];
    const stepIdx = receptionistCount === 0 ? 0 : receptionistCount === 1 ? 1 : 2;
    const clinicText = stepIdx === 0 ? clinicSet.t0 : stepIdx === 1 ? clinicSet.t1 : clinicSet.t2;
    const userText = stepIdx === 0 ? userSet.t0 : stepIdx === 1 ? userSet.t1 : userSet.t2;
    const clinicChoices = clinicSet.c[stepIdx];
    const userChoices = stepIdx === 0 ? userSet.c0 : stepIdx === 1 ? userSet.c1 : userSet.c2;
    return {
      receptionistJa: clinicText,
      receptionistEn: isSameClinicAndUser ? clinicText : userText,
      isReservationConfirmed: receptionistCount >= 2,
      suggestions: [0, 1, 2].map((i) => ({
        text: clinicChoices[i],
        displayText: isSameClinicAndUser ? clinicChoices[i] : userChoices[i],
        tag: clinicSet.tags[i],
      })),
      ai: fallbackAi,
    };
  }

  const localizedTurn0: Record<
    string,
    { receptionistUser: string; choices: [string, string, string] }
  > = {
    'en-US': {
      receptionistUser: isDefaultSandbox
        ? 'Thank you for calling EchoBridge Care Mock Clinic. For your first visit, we have openings tomorrow at 10:30 AM or 2:30 PM. Which works better for you?'
        : `Thank you for calling ${safeForeignClinicName} (AI Mock Reception). For your first visit, we have openings tomorrow at 10:30 AM or 2:30 PM. Which works better for you?`,
      choices: [
        'Tomorrow at 10:30 AM works for me, please.',
        'Tomorrow at 2:30 PM, please.',
        'Do you have any slots late this afternoon?',
      ],
    },
    'cmn-Hans-CN': {
      receptionistUser: isDefaultSandbox
        ? '感谢致电 EchoBridge Care 模拟诊所。关于初诊预约，明天上午10:30或下午2:30有空位，请问您哪个时间方便？'
        : `这里是${safeForeignClinicName}（AI模拟前台），感谢您的来电。关于初诊预约，明天上午10:30或下午2:30有空位，请问您哪个时间方便？`,
      choices: ['请帮我预约明天上午10:30。', '请帮我预约明天下午2:30。', '请问今天傍晚还有空位吗？'],
    },
    'yue-Hant-HK': {
      receptionistUser: isDefaultSandbox
        ? '多謝致電 EchoBridge Care 模擬診所。初診預約方面，聽日朝早10:30或者下晝2:30都有位，請問邊個時間方便你？'
        : `呢度係${safeForeignClinicName}（AI模擬接待處），多謝致電。初診預約方面，聽日朝早10:30或者下晝2:30都有位，請問邊個時間方便你？`,
      choices: ['唔該幫我約聽日朝早10:30。', '唔該幫我約聽日下晝2:30。', '請問今日傍晚仲有無位？'],
    },
    'ko-KR': {
      receptionistUser: isDefaultSandbox
        ? '전화 감사합니다. EchoBridge Care 모의 클리닉입니다. 초진 예약은 내일 오전 10시 30분 또는 오후 2시 30분에 가능한데, 어느 시간이 괜찮으신가요?'
        : `전화 감사합니다. ${safeForeignClinicName} (AI 모의 접수처)입니다. 초진 예약은 내일 오전 10시 30분 또는 오후 2시 30분에 가능한데, 어느 시간이 괜찮으신가요?`,
      choices: [
        '내일 오전 10시 30분으로 부탁드립니다.',
        '내일 오후 2시 30분으로 부탁드립니다.',
        '혹시 오늘 오후 늦게 가능한 시간이 있나요?',
      ],
    },
    'fr-FR': {
      receptionistUser: isDefaultSandbox
        ? 'Merci d’avoir appelé la clinique simulée EchoBridge Care. Pour une première visite, nous avons de la place demain à 10h30 ou à 14h30. Quel horaire vous convient ?'
        : `Bonjour, ici ${safeForeignClinicName} (réception IA simulée). Pour une première visite, nous avons de la place demain à 10h30 ou à 14h30. Quel horaire vous convient ?`,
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
        "Certainly, we have reserved that time slot for you. Do you have a Japanese health insurance card (or eligibility certificate)? If you are visiting Japan and don't have one, please bring your passport and a payment method.",
      choices: [
        'I will bring my Japanese Health Insurance Card (or Eligibility Certificate).',
        'As a visitor, I will bring my passport and travel insurance.',
        'I am uninsured and would like self-pay care with my passport.',
      ],
    },
    'cmn-Hans-CN': {
      receptionistUser:
        '好的，已为您预留该时段。请问您有日本健康保险证（或资格确认书）吗？如果是来日本旅游等没有保险证的情况，请携带护照和支付方式。',
      choices: [
        '我会携带日本健康保险证（或资格确认书）前往。',
        '我是游客，会携带护照和海外旅行保险单前往。',
        '我未加入保险，希望携带护照按自费诊疗就诊。',
      ],
    },
    'yue-Hant-HK': {
      receptionistUser:
        '好嘅，已經幫你留咗呢個時段。請問你有冇日本健康保險證（或資格確認書）？如果係嚟日本旅遊等無保險證嘅情況，請帶護照同付款方式。',
      choices: [
        '我會帶日本健康保險證（或資格確認書）過嚟。',
        '我係旅客，會帶護照同旅遊保險單過嚟。',
        '我未有保險，希望帶護照以自費方式求診。',
      ],
    },
    'ko-KR': {
      receptionistUser:
        '네, 희망하신 시간으로 예약해 드렸습니다. 일본 건강보험증(또는 자격확인서)을 가지고 계신가요? 여행 등으로 보험증이 없으신 경우 여권과 결제 수단을 지참해 주세요.',
      choices: [
        '일본 건강보험증(또는 자격확인서)을 지참하겠습니다.',
        '관광객이므로 여권과 해외여행자보험 증서를 지참하겠습니다.',
        '보험 미가입이므로 여권을 지참해 자비 진료를 희망합니다.',
      ],
    },
    'fr-FR': {
      receptionistUser:
        'Très bien, ce créneau vous est réservé. Avez-vous une carte d’assurance maladie japonaise (ou attestation d’éligibilité) ? Si vous êtes en visite au Japon et n’en avez pas, veuillez apporter votre passeport et un moyen de paiement.',
      choices: [
        'J’apporterai ma carte d’assurance maladie japonaise (ou attestation d’éligibilité).',
        'En tant que visiteur, j’apporterai mon passeport et mon assurance voyage.',
        'Sans assurance, je souhaite une consultation à mes frais avec mon passeport.',
      ],
    },
  };

  const localizedTurn2: Record<
    string,
    { receptionistUser: string; choices: [string, string, string] }
  > = {
    'en-US': {
      receptionistUser: `Your appointment is confirmed! We are located at ${safeForeignAddress}. Please take care.`,
      choices: [
        'Thank you very much. See you tomorrow.',
        'I will check the map and head over. Goodbye.',
        'Thank you for your kind assistance.',
      ],
    },
    'cmn-Hans-CN': {
      receptionistUser: `您的预约已完成！本院位于${safeForeignAddress}，路上请慢走。`,
      choices: ['非常感谢，明天见。', '好的，我会查看地图前往，再见。', '感谢您的耐心协助。'],
    },
    'yue-Hant-HK': {
      receptionistUser: `你嘅預約已經確認！本院位於${safeForeignAddress}，路上小心。`,
      choices: ['唔該晒，聽日見。', '好嘅，我會睇定地圖過嚟，拜拜。', '多謝你咁細心幫手。'],
    },
    'ko-KR': {
      receptionistUser: `예약이 확정되었습니다! 위치는 ${safeForeignAddress}입니다. 조심히 오세요.`,
      choices: [
        '감사합니다. 내일 뵙겠습니다.',
        '지도를 확인하고 방문하겠습니다. 감사합니다.',
        '친절하게 안내해 주셔서 감사합니다.',
      ],
    },
    'fr-FR': {
      receptionistUser: `Votre rendez-vous est confirmé ! Nous sommes situés au ${safeForeignAddress}. À bientôt.`,
      choices: [
        'Merci beaucoup, à demain.',
        'Je vais vérifier l’itinéraire sur la carte. Au revoir.',
        'Merci infiniment pour votre aide.',
      ],
    },
  };

  const tagsByLocale: Record<
    string,
    { pm: string; ins: string; travel: string; self: string; ok: string; close: string; thanks: string }
  > = {
    'en-US': {
      pm: 'PM',
      ins: 'JP Ins.',
      travel: 'Travel',
      self: 'Self-pay',
      ok: 'OK',
      close: 'Close',
      thanks: 'Thanks',
    },
    'cmn-Hans-CN': {
      pm: '下午',
      ins: '日本医保',
      travel: '旅行险',
      self: '自费',
      ok: '好的',
      close: '知道了',
      thanks: '感谢',
    },
    'yue-Hant-HK': {
      pm: '下晝',
      ins: '日本醫保',
      travel: '旅遊保',
      self: '自費',
      ok: '好呀',
      close: '知道',
      thanks: '多謝',
    },
    'ko-KR': {
      pm: '오후',
      ins: '일본보험',
      travel: '여행보험',
      self: '자비',
      ok: '네',
      close: '확인',
      thanks: '감사',
    },
    'fr-FR': {
      pm: 'Après-midi',
      ins: 'Assur. JP',
      travel: 'Voyage',
      self: 'Sans assur.',
      ok: 'D’accord',
      close: 'Compris',
      thanks: 'Merci',
    },
  };
  const tags = tagsByLocale[effectiveLocale] ?? tagsByLocale['en-US'];

  if (receptionistCount === 0) {
    const t0 = localizedTurn0[effectiveLocale];
    return {
      receptionistJa: isDefaultSandbox
        ? 'お電話ありがとうございます。EchoBridge Care 模擬クリニックでございます。初診のご予約ですね。明日の午前10時30分、または午後2時30分に空きがございますが、ご都合はいかがでしょうか？'
        : `${displayNameJa}（AI模擬受付）でございます。お電話ありがとうございます。初診のご予約ですね。明日の午前10時30分、または午後2時30分に空きがございますが、ご都合はいかがでしょうか？`,
      receptionistEn: t0?.receptionistUser ?? localizedTurn0['en-US'].receptionistUser,
      isReservationConfirmed: false,
      suggestions: t0
        ? [
            { text: '明日の午前10時30分でお願いいたします。', displayText: t0.choices[0], tag: '10:30' },
            { text: '明日の午後2時30分でお願いいたします。', displayText: t0.choices[1], tag: '14:30' },
            { text: '本日の夕方に空きはございますでしょうか？', displayText: t0.choices[2], tag: tags.pm },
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
        'かしこまりました。ご希望の日時でご予約をお取りいたします。健康保険証（または資格確認書）はお持ちですか？観光などで保険証がない場合は、パスポートとお支払い手段をご持参ください。',
      receptionistEn: t1?.receptionistUser ?? localizedTurn1['en-US'].receptionistUser,
      isReservationConfirmed: false,
      suggestions: t1
        ? [
            { text: '健康保険証（または資格確認書）を持参します。', displayText: t1.choices[0], tag: tags.ins },
            { text: '観光客のためパスポートと海外旅行保険証を持参します。', displayText: t1.choices[1], tag: tags.travel },
            { text: '保険未加入のためパスポート持参で自費診療を希望します。', displayText: t1.choices[2], tag: tags.self },
          ]
        : [
            {
              text: '健康保険証（または資格確認書）を持参します。',
              displayText: '健康保険証（または資格確認書）を持参します',
              tag: '健康保険証',
            },
            {
              text: '観光客のためパスポートと海外旅行保険証を持参します。',
              displayText: '観光客のためパスポートと海外旅行保険証を持参します',
              tag: '旅行保険',
            },
            {
              text: '保険未加入のためパスポート持参で自費診療を希望します。',
              displayText: '保険未加入のためパスポート持参で自費診療を希望します',
              tag: '自費・パスポート',
            },
          ],
      ai: fallbackAi,
    };
  }

  const t2 = localizedTurn2[effectiveLocale];
  return {
    receptionistJa: `ご予約が完了いたしました。当院は${resolvedAddressJa}でございます。お気をつけてお越しくださいませ。`,
    receptionistEn: t2?.receptionistUser ?? localizedTurn2['en-US'].receptionistUser,
    isReservationConfirmed: true,
    suggestions: t2
      ? [
          { text: 'ありがとうございます。明日よろしくお願いいたします。', displayText: t2.choices[0], tag: tags.ok },
          { text: '場所を確認して伺います。失礼いたします。', displayText: t2.choices[1], tag: tags.close },
          { text: '丁寧にご案内いただき助かりました。ありがとうございます。', displayText: t2.choices[2], tag: tags.thanks },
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
  japaneseGreeting,
  voice,
  clinic,
  clinicName,
  symptomsMemo,
  preferredSlots,
  departmentLabel,
  originLocation,
  onAiMeta,
  onPhaseChange,
}: SandboxCallViewProps) {
  const { userLanguage, userLocale } = useUserLanguage();
  const isEn = userLanguage === 'en';
  const uiCopy = getSandboxUiCopy(userLocale);
  const sharedCopy = getSharedUiCopy(userLocale);
  const voiceCopy = getVoiceInputUiCopy(userLocale);
  const guideCopy = getGuideCoachCopy(userLocale);
  const wizardCopyLocal = getWizardUiCopy(userLocale);
  const localePreset = getLocalePreset(userLocale);
  const activeClinic = clinic ?? SANDBOX_CLINIC;
  const isLocalizedSandbox =
    Boolean(activeClinic.isSandbox) && userLocale !== 'ja-JP' && userLocale !== 'en-US';
  const defaultDisplayClinicName = isLocalizedSandbox
    ? wizardCopyLocal.sandboxName
    : isEn && activeClinic.nameEn
      ? activeClinic.nameEn
      : activeClinic.name;
  const trimmedClinicNameOverride = clinicName?.trim() ?? '';
  const isGenericSandboxOverride =
    !trimmedClinicNameOverride || /EchoBridge Care/i.test(trimmedClinicNameOverride);
  const matchesSelectedClinicName =
    !trimmedClinicNameOverride ||
    trimmedClinicNameOverride === defaultDisplayClinicName ||
    trimmedClinicNameOverride === activeClinic.name ||
    (Boolean(activeClinic.nameEn) && trimmedClinicNameOverride === activeClinic.nameEn) ||
    (Boolean(activeClinic.isSandbox) && isGenericSandboxOverride);
  const hasCustomClinicName = !matchesSelectedClinicName;
  const effectiveClinicName = hasCustomClinicName
    ? trimmedClinicNameOverride
    : defaultDisplayClinicName;
  const rawEffectiveClinicAddress = isLocalizedSandbox
    ? wizardCopyLocal.sandboxAddress
    : isEn && activeClinic.addressEn
      ? activeClinic.addressEn
      : activeClinic.address;
  const effectiveClinicAddress =
    userLocale !== 'ja-JP'
      ? normalizeRomanizedAddressMacrons(
          formatAddressFloorForLocale(
            localizeJapaneseDomesticAddressForLocale(rawEffectiveClinicAddress, userLocale),
            userLocale,
          ),
        )
      : rawEffectiveClinicAddress;
  const clinicLang = detectClinicLanguageFromLocation({
    clinicName: hasCustomClinicName
      ? trimmedClinicNameOverride
      : [activeClinic.name, activeClinic.nameEn].filter(Boolean).join(' '),
    clinicAddress: hasCustomClinicName
      ? effectiveClinicAddress
      : [activeClinic.address, activeClinic.addressEn].filter(Boolean).join(' '),
    isSandbox: Boolean(activeClinic.isSandbox) && !hasCustomClinicName,
  });
  const effectiveClinicNameJa = clinicLang.isOverseas
    ? effectiveClinicName
    : activeClinic.isSandbox && !hasCustomClinicName
      ? SANDBOX_CLINIC.name
      : normalizeJapaneseDomesticClinicName(
          hasCustomClinicName ? trimmedClinicNameOverride : activeClinic.name,
        );
  const effectiveClinicAddressJa = clinicLang.isOverseas
    ? effectiveClinicAddress
    : activeClinic.isSandbox && !hasCustomClinicName
      ? SANDBOX_CLINIC.address
      : normalizeJapaneseDomesticAddress(
          hasCustomClinicName ? effectiveClinicAddress : activeClinic.address,
        );
  const isSameClinicAndUserLanguage = clinicLang.clinicLocale === userLocale;
  const effectiveClinicPhone = activeClinic.phone?.trim() || uiCopy.sandboxPhoneFallback;
  const customPhrases = useCareCustomPhrases();
  const standardQuickPhrases = getSandboxQuickPhrases6(userLocale);
  const speechProgress = useSyncExternalStore(
    subscribeCareSpeechProgress,
    getCareSpeechProgressSnapshot,
    getServerCareSpeechProgressSnapshot,
  );

  const [phase, setPhase] = useState<'in_call' | 'summarizing' | 'completed'>('in_call');
  const { isKeyboardOpen, resetViewportScroll } = useVisualViewportHeight(
    phase === 'in_call',
  );

  useEffect(() => {
    onPhaseChange?.(phase);
    if (phase !== 'in_call') {
      resetViewportScroll();
    }
  }, [phase, onPhaseChange, resetViewportScroll]);

  const [isDialing, setIsDialing] = useState<boolean>(() => process.env.NODE_ENV !== 'test');
  const [turns, setTurns] = useState<SandboxTurn[]>([]);
  const [suggestions, setSuggestions] = useState<SuggestionItem[]>([]);
  const [isSuggestionsOpen, setIsSuggestionsOpen] = useState(false);
  const [hasInteractedWithSuggestions, setHasInteractedWithSuggestions] = useState(false);
  const [turnPhase, setTurnPhase] = useState<
    'booting' | 'idle' | 'patient_speaking' | 'clinic_thinking' | 'clinic_speaking'
  >('booting');
  const isBotThinking =
    turnPhase === 'booting' ||
    turnPhase === 'patient_speaking' ||
    turnPhase === 'clinic_thinking';
  const [isSubmittingTurn, setIsSubmittingTurn] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [streamingTurn, setStreamingTurn] = useState<{ turnId: string; ratio: number } | null>(null);
  const [ttsEnabled, setTtsEnabled] = useState<boolean>(() => !isCareTtsMuted());
  const ttsEnabledRef = useRef(!isCareTtsMuted());
  const [isReservationConfirmed, setIsReservationConfirmed] = useState(false);
  const [isSavedPhrasesOpen, setIsSavedPhrasesOpen] = useState(false);
  const [inputText, setInputText] = useState('');
  const [isPolishing, setIsPolishing] = useState(false);
  const [appointmentResult, setAppointmentResult] = useState<AppointmentResult | null>(null);
  const [isCalendarPreviewOpen, setIsCalendarPreviewOpen] = useState(true);
  const [savedReservationLocally, setSavedReservationLocally] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [latestAi, setLatestAi] = useState<AiMeta | null>(null);

  const showPatientSpeechProgress =
    turnPhase !== 'clinic_speaking' &&
    ((turnPhase === 'patient_speaking' && isSpeaking) ||
      (speechProgress.speaking && speechProgress.speaker === 'patient'));

  const isProviderSpeakingOrStreaming =
    turnPhase === 'clinic_speaking' ||
    streamingTurn !== null ||
    (speechProgress.speaking && speechProgress.speaker === 'provider');

  const isInputDockHidden =
    isReservationConfirmed ||
    isDialing ||
    isSubmittingTurn ||
    turnPhase !== 'idle' ||
    isSpeaking ||
    isProviderSpeakingOrStreaming ||
    showPatientSpeechProgress;

  const latestPatientTurnId =
    [...turns].reverse().find((t) => t.sender === 'patient')?.id ?? null;

  const voiceInput = useCareVoiceInput({
    lang: userLocale,
    uiLocale: userLocale,
    disabled: isBotThinking || isDialing,
    onTranscript: (text) => {
      polishRequestSeqRef.current += 1;
      setInputText((prev) => appendVoiceTranscript(prev, text, MAX_PATIENT_TEXT_LENGTH));
    },
  });

  const isMountedRef = useRef(true);
  const bootPromiseRef = useRef<Promise<void> | null>(null);
  const turnSeqRef = useRef(0);
  const turnGenRef = useRef(0);
  const polishRequestSeqRef = useRef(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const stopRingtoneRef = useRef<(() => void) | null>(null);
  const typingTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const lastSavedReservationIdRef = useRef<string | null>(null);
  const logContainerRef = useRef<HTMLDivElement>(null);
  const logEndRef = useRef<HTMLDivElement>(null);
  const onAiMetaRef = useRef(onAiMeta);
  useEffect(() => {
    onAiMetaRef.current = onAiMeta;
  }, [onAiMeta]);

  const stopDialingRingtone = useCallback(() => {
    if (stopRingtoneRef.current) {
      stopRingtoneRef.current();
      stopRingtoneRef.current = null;
    }
    stopOutgoingRingtone();
  }, []);

  const stopTypingStream = useCallback((snapToFull = true) => {
    if (typingTimerRef.current) {
      clearInterval(typingTimerRef.current);
      typingTimerRef.current = null;
    }
    if (snapToFull) {
      setStreamingTurn(null);
    }
  }, []);

  const reportAiMeta = useCallback((ai: AiMeta | undefined) => {
    if (!ai) return;
    setLatestAi(ai);
    onAiMetaRef.current?.(ai);
  }, []);

  const nextId = () => {
    turnSeqRef.current += 1;
    return `sb-${turnSeqRef.current}`;
  };

  const speakJapaneseUntilEnd = useCallback(
    async (
      textJa: string,
      speakerVoice: SpeechVoice,
      speakerRole: CareSpeechSpeaker,
      onProgress?: (ratio: number) => void,
    ) => {
      if (!ttsEnabledRef.current) {
        onProgress?.(1);
        return;
      }
      setIsSpeaking(true);
      await speakCareTextUntilEnd(textJa, {
        voice: speakerVoice,
        lang: clinicLang.ttsLanguageCode,
        speaker: speakerRole,
        interrupt: false,
        onStart: () => {
          if (isMountedRef.current) setIsSpeaking(true);
        },
        onProgress,
        onEnd: () => {
          if (isMountedRef.current && !hasPendingCareSpeech()) {
            setIsSpeaking(false);
          }
        },
      });
      if (isMountedRef.current && !hasPendingCareSpeech()) {
        setIsSpeaking(false);
      }
    },
    [clinicLang.ttsLanguageCode],
  );

  const requestReceptionPayload = useCallback(
    async (historySnapshot: SandboxTurn[]): Promise<SandboxReceptionResponse> => {
      const cleanedPreferredSlots = (preferredSlots ?? []).map((s) => s.trim()).filter(Boolean);
      const clinicNameForReception = clinicLang.isOverseas
        ? effectiveClinicName
        : effectiveClinicNameJa;
      const clinicAddressForReception = clinicLang.isOverseas
        ? effectiveClinicAddress
        : effectiveClinicAddressJa;
      try {
        const res = await fetch('/api/sandbox-reception', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'turn',
            intent,
            clinicName: clinicNameForReception,
            clinicNameEn: effectiveClinicName,
            clinicAddress: clinicAddressForReception,
            clinicAddressEn: effectiveClinicAddress,
            clinicLocale: clinicLang.clinicLocale,
            isOverseasClinic: clinicLang.isOverseas,
            preferredSlots: cleanedPreferredSlots,
            history: historySnapshot,
            userLanguage,
            userLocale,
          }),
        });
        if (!res.ok) throw new Error('sandbox_turn_failed');
        return (await res.json()) as SandboxReceptionResponse;
      } catch {
        // 通信エラー時も決して停止させず、即座にローカルフォールバック応答へ切り替えて会話を継続する
        return buildClientFallbackReception(
          historySnapshot,
          userLanguage,
          userLocale,
          clinicNameForReception,
          clinicAddressForReception,
          clinicLang,
          effectiveClinicName,
          effectiveClinicAddress,
        );
      }
    },
    [
      clinicLang,
      effectiveClinicAddress,
      effectiveClinicAddressJa,
      effectiveClinicName,
      effectiveClinicNameJa,
      intent,
      preferredSlots,
      userLanguage,
      userLocale,
    ],
  );

  const runTurnExchange = useCallback(
    async (historySnapshot: SandboxTurn[], patientUtteranceJa?: string) => {
      if (!isMountedRef.current) return;
      const myGen = ++turnGenRef.current;
      setErrorMessage(null);

      // TTS音声再生中であっても裏側で AI 応答生成を先行開始しておく
      let payloadSettled = false;
      const payloadPromise = requestReceptionPayload(historySnapshot).finally(() => {
        payloadSettled = true;
      });

      if (ttsEnabledRef.current && patientUtteranceJa?.trim()) {
        setTurnPhase('patient_speaking');
        await speakJapaneseUntilEnd(patientUtteranceJa.trim(), voice, 'patient');
        if (!isMountedRef.current || myGen !== turnGenRef.current) return;
      }

      if (!payloadSettled) {
        setTurnPhase('clinic_thinking');
      }

      const data = await payloadPromise;
      if (!isMountedRef.current || myGen !== turnGenRef.current) return;

      // 患者発話の読み上げ完了後（または音声OFF時は即時）にクリニック吹き出しを追加し、1文字ずつストリーミング表示
      reportAiMeta(data.ai);
      stopTypingStream(true);
      const safeReceptionistEn = isSameClinicAndUserLanguage
        ? data.receptionistJa
        : clinicLang.clinicLocale === 'ja-JP' &&
            userLocale !== 'ja-JP' &&
            isUntranslatedJapaneseForLocale(data.receptionistEn, data.receptionistJa, userLocale)
          ? translateJapaneseMedicalFallback(data.receptionistJa, userLocale, 'receptionist')
          : data.receptionistEn;
      const botTurn: SandboxTurn = {
        id: nextId(),
        sender: 'receptionist',
        textJa: data.receptionistJa,
        textEn: isSameClinicAndUserLanguage ? undefined : safeReceptionistEn,
      };

      if (ttsEnabledRef.current) {
        setStreamingTurn({ turnId: botTurn.id, ratio: 0 });
        setTurns((prev) => [...prev, botTurn]);
        setTurnPhase('clinic_speaking');
        await speakJapaneseUntilEnd(data.receptionistJa, 'female', 'provider', (ratio) => {
          if (!isMountedRef.current || myGen !== turnGenRef.current) return;
          setStreamingTurn((prev) =>
            prev && prev.turnId === botTurn.id
              ? { turnId: botTurn.id, ratio: Math.max(prev.ratio, ratio) }
              : prev,
          );
        });
        if (isMountedRef.current) {
          setStreamingTurn((prev) => (prev?.turnId === botTurn.id ? null : prev));
        }
        if (!isMountedRef.current || myGen !== turnGenRef.current) return;
      } else {
        setTurns((prev) => [...prev, botTurn]);
        const primaryText =
          userLocale !== 'ja-JP' && botTurn.textEn ? botTurn.textEn : botTurn.textJa;
        const totalChars = Math.max(1, Array.from(primaryText).length);
        let revealed = 1;
        setStreamingTurn({ turnId: botTurn.id, ratio: revealed / totalChars });
        typingTimerRef.current = setInterval(() => {
          if (!isMountedRef.current || myGen !== turnGenRef.current) {
            stopTypingStream(false);
            return;
          }
          revealed += 1;
          if (revealed >= totalChars) {
            stopTypingStream(true);
          } else {
            setStreamingTurn((prev) =>
              prev && prev.turnId === botTurn.id
                ? { turnId: botTurn.id, ratio: revealed / totalChars }
                : prev,
            );
          }
        }, TTS_OFF_CHAR_INTERVAL_MS);
      }

      // クリニック音声の完了後（または音声OFF時は即時）に 3択候補と予約確定案内を表示
      setSuggestions(
        isSameClinicAndUserLanguage
          ? data.suggestions.map((s) => ({ ...s, displayText: s.text }))
          : data.suggestions,
      );
      setIsSuggestionsOpen(false);
      if (data.isReservationConfirmed) {
        setIsReservationConfirmed(true);
      }
      setTurnPhase('idle');
    },
    [
      clinicLang.clinicLocale,
      isSameClinicAndUserLanguage,
      reportAiMeta,
      requestReceptionPayload,
      speakJapaneseUntilEnd,
      stopTypingStream,
      userLocale,
      voice,
    ],
  );

  // React Strict Mode（useEffect二重実行）のクリーンアップで初回接続がキャンセルされない Promise 直列初期化
  useEffect(() => {
    isMountedRef.current = true;

    if (!bootPromiseRef.current) {
      const mappedJaSlots = Array.from(
        new Set(
          (preferredSlots ?? [])
            .map((rawSlot) => {
              const s = rawSlot.trim();
              if (!s) return '';
              const localizedJa = localizePreferredSlot(s, 'ja-JP');
              if (localizedJa && !hasNonJapaneseTextForHospitalSpeech(localizedJa)) {
                return localizedJa;
              }
              const weekdayJa = translateWeekdaySlotToJapanese(s, userLocale);
              return weekdayJa || '';
            })
            .filter(Boolean),
        ),
      );
      const passedGreeting = stripRedundantCallOpeningApology(japaneseGreeting?.trim() ?? '');
      const cleanRawIntent = stripRedundantCallOpeningApology(intent);
      let greetingJa: string;
      if (
        passedGreeting &&
        hasJapaneseCharacters(passedGreeting) &&
        !hasNonJapaneseTextForHospitalSpeech(passedGreeting)
      ) {
        greetingJa = normalizeSentencePunctuation(buildGreeting(passedGreeting, 'medical'), 'ja-JP');
      } else if (
        userLocale === 'ja-JP' &&
        cleanRawIntent &&
        hasJapaneseCharacters(cleanRawIntent) &&
        !hasNonJapaneseTextForHospitalSpeech(cleanRawIntent)
      ) {
        greetingJa = normalizeSentencePunctuation(buildGreeting(cleanRawIntent, 'medical'), 'ja-JP');
      } else {
        const symptomSummaryJa = sanitizePureJapaneseHospitalText(
          symptomsMemo || cleanRawIntent,
          '昨日の夜から発熱と喉の痛み',
        );
        const slotTuple: [string, string, string] = [
          mappedJaSlots[0] ?? '最短（今から一番早い時間）',
          mappedJaSlots[1] ?? '',
          mappedJaSlots[2] ?? '',
        ];
        const jaMessage = buildWizardOpeningMessage({
          symptoms: symptomSummaryJa,
          department: 'ai_auto',
          preferredSlots: slotTuple,
          lang: 'ja',
          locale: 'ja-JP',
        });
        greetingJa = normalizeSentencePunctuation(
          buildGreeting(sanitizePureJapaneseHospitalText(jaMessage, symptomSummaryJa), 'medical'),
          'ja-JP',
        );
      }
      const spokenPrefixByLocale: Record<string, (txt: string) => string> = {
        'en-US': (txt) => `(Spoken in polite Japanese): "${txt}"`,
        'cmn-Hans-CN': (txt) => `（已用礼貌日语向诊所转达）：“${txt}”`,
        'yue-Hant-HK': (txt) => `（已用禮貌日文同診所表達）：「${txt}」`,
        'ko-KR': (txt) => `(정중한 일본어로 전달됨): "${txt}"`,
        'fr-FR': (txt) => `(Prononcé en japonais poli) : « ${txt} »`,
      };
      const defaultIntentByLocale: Record<string, string> = {
        'en-US': 'I am calling via an AI voice assistant to book a first-visit appointment.',
        'cmn-Hans-CN': '我通过AI语音助手致电，想预约初诊。',
        'yue-Hant-HK': '我透過AI語音助手致電，想預約初診。',
        'ko-KR': 'AI 음성 어시스턴트를 통해 초진 예약을 부탁드립니다.',
        'fr-FR': 'J’appelle via un assistant vocal IA pour prendre un premier rendez-vous.',
      };
      const fmtGreetingNote = spokenPrefixByLocale[userLocale];
      const fallbackDisplayIntent =
        defaultIntentByLocale[userLocale] ??
        'I am calling via an AI voice assistant to book a first-visit appointment.';
      const overseasOpeningByLocale: Record<Exclude<ClinicSpokenLocale, 'ja-JP'>, string> = {
        'zh-TW': '我透過AI語音助手致電，想預約初診掛號。',
        'yue-Hant-HK': '我透過AI語音助手致電，想預約初診。',
        'cmn-Hans-CN': '我通过AI语音助手致电，想预约初诊挂号。',
        'ko-KR': 'AI 음성 어시스턴트를 통해 초진 예약을 문의드립니다.',
        'fr-FR': 'J’appelle via un assistant vocal IA pour prendre un premier rendez-vous.',
        'en-US': 'I am calling via an AI voice assistant to book a first-visit appointment.',
      };
      const openingClinicText = clinicLang.isOverseas
        ? isSameClinicAndUserLanguage && cleanRawIntent
          ? normalizeSentencePunctuation(cleanRawIntent, userLocale)
          : overseasOpeningByLocale[
              clinicLang.clinicLocale === 'ja-JP' ? 'en-US' : clinicLang.clinicLocale
            ]
        : greetingJa;
      const safeDisplayIntent = normalizeSentencePunctuation(
        cleanRawIntent || fallbackDisplayIntent,
        userLocale,
      );
      const openingUserNote = isSameClinicAndUserLanguage
        ? undefined
        : clinicLang.isOverseas
          ? safeDisplayIntent
          : fmtGreetingNote
            ? fmtGreetingNote(safeDisplayIntent)
            : isEn
              ? `(Spoken in polite Japanese): "${safeDisplayIntent}"`
              : undefined;
      const openingTurn: SandboxTurn = {
        id: nextId(),
        sender: 'patient',
        textJa: openingClinicText,
        textEn: openingUserNote,
        origin: 'greeting',
      };

      bootPromiseRef.current = (async () => {
        if (process.env.NODE_ENV !== 'test') {
          if (ttsEnabledRef.current && !isOutgoingRingtoneActive()) {
            stopRingtoneRef.current = startOutgoingRingtone();
          }
          const dialingWaitMs = ttsEnabledRef.current
            ? DIALING_DURATION_TTS_ON_MS
            : DIALING_DURATION_TTS_OFF_MS;
          await new Promise<void>((resolve) => setTimeout(resolve, dialingWaitMs));
          stopDialingRingtone();
        } else {
          await Promise.resolve();
        }
        if (!isMountedRef.current) return;
        setIsDialing(false);
        setTurns([openingTurn]);
        await runTurnExchange([openingTurn], openingTurn.textJa);
      })();
    }

    return () => {
      isMountedRef.current = false;
      turnGenRef.current += 1;
      stopDialingRingtone();
      stopTypingStream(false);
      stopCareSpeech();
    };
  }, [
    clinicLang,
    intent,
    japaneseGreeting,
    isEn,
    isSameClinicAndUserLanguage,
    preferredSlots,
    runTurnExchange,
    stopDialingRingtone,
    stopTypingStream,
    userLocale,
  ]);

  useEffect(() => {
    const container = logContainerRef.current;
    if (container) {
      container.scrollTop = container.scrollHeight;
    }
    if (!streamingTurn) {
      logEndRef.current?.scrollIntoView?.({ behavior: 'smooth' });
    }
  }, [
    turns,
    turnPhase,
    isDialing,
    streamingTurn,
    suggestions.length,
    isReservationConfirmed,
    showPatientSpeechProgress,
    isInputDockHidden,
    isKeyboardOpen,
  ]);

  const sendPatientTurn = async (
    textJa: string,
    textEn?: string,
    origin: SandboxTurn['origin'] = 'suggestion',
  ) => {
    if (!textJa.trim() || isBotThinking || isDialing) return;
    unlockCareAudio();
    if (turnPhase === 'clinic_speaking') {
      turnGenRef.current += 1;
      stopTypingStream(true);
      stopCareSpeech();
      setIsSpeaking(false);
    }
    triggerHaptic(origin === 'suggestion' ? 'confirm' : 'tap');
    setHasInteractedWithSuggestions(true);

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
    setTurnPhase(ttsEnabledRef.current ? 'patient_speaking' : 'clinic_thinking');

    await runTurnExchange(updated, patientTurn.textJa);
  };

  const handleSendSavedCustomPhrase = async (rawPhrase: string) => {
    const cleaned = rawPhrase.trim();
    if (!cleaned || isBotThinking || isDialing || isPolishing || isSubmittingTurn) return;
    unlockCareAudio();
    polishRequestSeqRef.current += 1;
    setIsSavedPhrasesOpen(false);
    setIsSubmittingTurn(true);

    try {
      if (isDefaultCareCustomPhraseText(cleaned)) {
        const clinicBoundText = getDefaultCarePhraseForClinicLocale(clinicLang.clinicLocale);
        const userDisplayText = getDefaultCarePhraseForClinicLocale(userLocale);
        await sendPatientTurn(
          clinicBoundText,
          clinicBoundText === userDisplayText ? undefined : userDisplayText,
          'quick_phrase',
        );
        return;
      }

      const needsTranslation =
        !isSameClinicAndUserLanguage &&
        !(clinicLang.clinicLocale === 'ja-JP' && hasJapaneseCharacters(cleaned));

      if (needsTranslation) {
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
              clinicLocale: clinicLang.clinicLocale,
              isOverseasClinic: clinicLang.isOverseas,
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
            const clinicBoundText = clinicLang.isOverseas
              ? data.englishText || cleaned
              : data.japaneseMedicalText || cleaned;
            await sendPatientTurn(clinicBoundText, cleaned, 'quick_phrase');
            return;
          }
        } catch {
          // fallback below
        } finally {
          setIsPolishing(false);
        }
      }

      await sendPatientTurn(cleaned, undefined, 'quick_phrase');
    } finally {
      if (isMountedRef.current) {
        setIsSubmittingTurn(false);
      }
    }
  };

  /** 下部自由入力欄：[✨ AI整形 / AI Polish]（入力欄のテキストを丁寧な医療表現へ書き換え、編集可能にする） */
  const handleRequestPolish = async () => {
    const raw = inputText.trim();
    if (!raw || isPolishing || isBotThinking || isDialing) return;
    const mySeq = ++polishRequestSeqRef.current;
    setIsPolishing(true);
    setErrorMessage(null);
    try {
      const { polishedText, aiSource } = await requestDraftPolish({
        text: raw,
        field: 'chat_reply',
        userLanguage,
        userLocale,
      });
      if (mySeq !== polishRequestSeqRef.current || !isMountedRef.current) {
        return;
      }
      reportAiMeta(
        aiSource === 'gemini'
          ? { source: 'gemini', model: 'gemini-2.5-flash' }
          : { source: 'fallback', reason: 'not_configured' },
      );
      if (polishedText) {
        setInputText(polishedText);
      }
    } finally {
      if (mySeq === polishRequestSeqRef.current) {
        setIsPolishing(false);
      }
    }
  };

  /** 下部自由入力欄：[📤 送信 / Send]（入力欄の文字列そのものを尊重して送信する） */
  const handleSendTypedInput = async () => {
    const exactRaw = inputText.trim();
    if (!exactRaw || isPolishing || isBotThinking || isDialing || isSubmittingTurn) return;
    polishRequestSeqRef.current += 1;
    unlockCareAudio();
    setIsSubmittingTurn(true);
    setErrorMessage(null);
    setInputText('');
    inputRef.current?.blur();
    resetViewportScroll();

    try {
      const needsTranslation =
        !isSameClinicAndUserLanguage &&
        !(clinicLang.clinicLocale === 'ja-JP' && hasJapaneseCharacters(exactRaw));

      if (needsTranslation) {
        setIsPolishing(true);
        try {
          const res = await fetch('/api/sandbox-reception', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              action: 'polish',
              text: exactRaw,
              userLanguage,
              userLocale,
              clinicLocale: clinicLang.clinicLocale,
              isOverseasClinic: clinicLang.isOverseas,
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
            const clinicBoundText = clinicLang.isOverseas
              ? data.englishText || exactRaw
              : data.japaneseMedicalText || exactRaw;
            await sendPatientTurn(clinicBoundText, exactRaw, 'typed');
            return;
          }
        } catch {
          // fallback below
        } finally {
          setIsPolishing(false);
        }
        await sendPatientTurn(exactRaw, exactRaw, 'typed');
        return;
      }

      await sendPatientTurn(exactRaw, undefined, 'typed');
    } finally {
      if (isMountedRef.current) {
        setIsSubmittingTurn(false);
      }
    }
  };

  const handleFreeInputChange = (nextVal: string) => {
    polishRequestSeqRef.current += 1;
    setInputText(nextVal);
  };

  const handleClearFreeInput = () => {
    triggerHaptic('tap');
    polishRequestSeqRef.current += 1;
    setInputText('');
    inputRef.current?.focus();
  };

  const persistReservation = (resolved: AppointmentResult) => {
    const reservationId = createReservationId();
    lastSavedReservationIdRef.current = reservationId;
    const persisted = saveReservationRecord({
      id: reservationId,
      createdAt: new Date().toISOString(),
      clinicName: clinicLang.isOverseas ? effectiveClinicName : effectiveClinicNameJa,
      clinicNameEn: effectiveClinicName,
      address: clinicLang.isOverseas
        ? effectiveClinicAddress || resolved.appointment.address
        : effectiveClinicAddressJa,
      addressEn: effectiveClinicAddress || resolved.appointment.address,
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
      clinicLocale: clinicLang.clinicLocale,
      isOverseasClinic: clinicLang.isOverseas,
    });
    setSavedReservationLocally(persisted);
  };

  const handleFinishCall = async () => {
    triggerHaptic('step');
    turnGenRef.current += 1;
    stopDialingRingtone();
    stopTypingStream(true);
    voiceInput.abort();
    stopCareSpeech();
    setIsSubmittingTurn(false);
    setIsSpeaking(false);
    setTurnPhase('idle');

    const resolvedClinicName = effectiveClinicName;
    const resolvedClinicAddress = effectiveClinicAddress;
    const resolvedDept = departmentLabel?.trim() || activeClinic.departments[0] || '';

    setPhase('summarizing');
    let finalSummary: AppointmentResult;
    try {
      const res = await fetch('/api/sandbox-reception', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'summary',
          intent,
          departmentLabel: resolvedDept,
          clinicName: resolvedClinicName,
          clinicAddress: resolvedClinicAddress,
          clinicLocale: clinicLang.clinicLocale,
          isOverseasClinic: clinicLang.isOverseas,
          history: turns,
          userLocale,
        }),
      });
      if (!res.ok) throw new Error('summary_failed');
      const summary = (await res.json()) as AppointmentResult;
      const localizedTitle = buildLocalizedAppointmentTitle({
        rawTitle: summary.appointment.title,
        clinicName: resolvedClinicName,
        departmentLabel: resolvedDept,
        intent,
        locale: userLocale,
      });
      const localizedAddress = normalizeRomanizedAddressMacrons(
        resolvedClinicAddress || summary.appointment.address,
      );
      finalSummary = {
        ...summary,
        appointment: {
          ...summary.appointment,
          title: localizedTitle,
          location: resolvedClinicName,
          address: localizedAddress,
        },
      };
    } catch {
      const fallbackTitle = buildLocalizedAppointmentTitle({
        rawTitle: undefined,
        clinicName: resolvedClinicName,
        departmentLabel: resolvedDept,
        intent,
        locale: userLocale,
      });
      const itemsPrefixByLocale: Record<string, string> = {
        'ja-JP': '持ち物：',
        'en-US': 'Items to bring: ',
        'cmn-Hans-CN': '携带物品：',
        'yue-Hant-HK': '帶齊物品：',
        'ko-KR': '준비물: ',
        'fr-FR': 'À apporter : ',
      };
      finalSummary = {
        appointment: {
          title: fallbackTitle,
          date: null,
          startTime: '10:30',
          endTime: '11:00',
          location: resolvedClinicName,
          address: resolvedClinicAddress,
          details: `${itemsPrefixByLocale[userLocale] ?? 'Items to bring: '}${getItemsToBringSummary(
            userLocale,
            clinicLang.isOverseas,
          )}`,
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
    const displayClinicName = effectiveClinicName;
    const displayAddress = effectiveClinicAddress;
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
      <div
        className="flex min-h-0 flex-1 flex-col bg-canvas"
        data-testid="sandbox-call-completed"
      >
        <div className="flex-1">
          <div className="mx-auto w-full max-w-md space-y-4 px-4 py-5 pb-6">
            {/* ヘッダーバッジ */}
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-surface px-3.5 py-2.5">
              <span className="inline-flex items-center gap-1 rounded-full bg-voice-soft px-2.5 py-0.5 text-[11px] font-bold text-voice-strong">
                <Bot className="size-3.5" aria-hidden />
                {uiCopy.completedBadge}
              </span>
              <CareAiModeBadge ai={latestAi ?? appointmentResult.ai} compact />
            </div>

            {/* ① 予約確定サマリー（Google Maps 経路案内・持ち物リスト・Google Calendar 登録） */}
            <div className="space-y-4" data-testid="sandbox-completed-summary">
              <div className="space-y-1">
                <h1 className="text-[21px] font-bold leading-snug text-ink">
                  {uiCopy.completedSummaryTitle}
                </h1>
                <p className="text-[13px] leading-relaxed text-ink-2">
                  {uiCopy.completedSummaryDesc}
                </p>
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

              {/* 持ち物リスト（健康保険証（または資格確認書） または パスポート・海外旅行保険証） */}
              <section
                data-testid="completed-items-to-bring"
                className="space-y-1.5 rounded-xl border border-line bg-surface p-3.5"
              >
                <p className="flex items-center gap-1.5 text-[13px] font-bold text-ink">
                  <ClipboardList className="size-4 shrink-0 text-voice-strong" aria-hidden />
                  <span>{uiCopy.itemsToBringHeading}</span>
                </p>
                <p className="text-[13px] leading-relaxed text-ink-2 select-text">
                  {getItemsToBringSummary(userLocale, clinicLang.isOverseas)}
                </p>
              </section>

              {/* Google Maps 経路案内リンク */}
              <section
                aria-labelledby="sandbox-directions-heading"
                className="space-y-3 rounded-xl border border-voice/40 bg-voice-soft p-4"
              >
                <SectionHeading id="sandbox-directions-heading">
                  {uiCopy.directionsHeading}
                </SectionHeading>
                <div className="space-y-1">
                  <p className="text-[14px] font-bold text-ink select-text">{displayClinicName}</p>
                  <p className="text-[13px] text-ink-2 select-text">{displayAddress}</p>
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

              {/* Google Calendar 予約登録プレビュー（デフォルト展開アコーディオン・モバイル縦積み重なり防止） */}
              <section
                aria-labelledby="sandbox-calendar-heading"
                data-testid="sandbox-calendar-accordion"
                className="overflow-hidden rounded-xl border border-line bg-surface"
              >
                <div
                  data-testid="sandbox-calendar-header"
                  className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <CalendarCheck className="size-4 shrink-0 text-voice-strong" aria-hidden />
                    <span
                      id="sandbox-calendar-heading"
                      className="min-w-0 break-words text-[14px] font-bold leading-snug text-ink"
                    >
                      {uiCopy.calendarDraftTitle}
                    </span>
                  </div>
                  <button
                    type="button"
                    data-testid="sandbox-calendar-toggle-button"
                    aria-expanded={isCalendarPreviewOpen}
                    aria-controls="sandbox-calendar-accordion-panel"
                    onClick={() => setIsCalendarPreviewOpen((prev) => !prev)}
                    className={buttonClass(
                      isCalendarPreviewOpen ? 'secondary' : 'accent',
                      'md',
                      'min-h-9 w-full justify-center px-3 text-[12px] whitespace-nowrap sm:w-auto sm:shrink-0',
                    )}
                  >
                    <span>
                      {isCalendarPreviewOpen
                        ? uiCopy.calendarCollapseBtn
                        : uiCopy.calendarExpandBtn}
                    </span>
                    {isCalendarPreviewOpen ? (
                      <ChevronUp className="size-4 shrink-0" aria-hidden />
                    ) : (
                      <ChevronDown className="size-4 shrink-0" aria-hidden />
                    )}
                  </button>
                </div>

                {isCalendarPreviewOpen && (
                  <div
                    id="sandbox-calendar-accordion-panel"
                    data-testid="sandbox-calendar-panel"
                    className="border-t border-line p-3"
                  >
                    <AppointmentReviewCard
                      appointment={appointmentResult.appointment}
                      departmentLabel={departmentLabel?.trim() || activeClinic.departments[0] || ''}
                      source={{
                        kind: 'ai',
                        model:
                          appointmentResult.ai.source === 'gemini'
                            ? appointmentResult.ai.model
                            : 'sandbox-fallback',
                      }}
                    />
                  </div>
                )}
              </section>
            </div>

            {/* ② 予約通話の対話ログ確認（端末ローカル保存） */}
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
                      <p className="text-ink select-text">{turn.textJa}</p>
                      {!isSameClinicAndUserLanguage &&
                        turn.textEn &&
                        turn.textEn.trim() !== turn.textJa.trim() && (
                        <p className="text-[12px] text-ink-2 select-text">
                          {localePreset.flag} {turn.textEn}
                        </p>
                      )}
                    </li>
                  );
                })}
              </ol>
            </details>
          </div>
        </div>

        {/* 当日受診モード（窓口提示カード・持ち物チェック・ミニ地図・診察室への単一遷移ボタン：最下部固定ドック） */}
        <div
          data-testid="completed-step5-sticky-dock"
          className="sticky bottom-0 z-20 flex max-h-[min(75svh,calc(100%-0.5rem))] shrink-0 flex-col border-t-2 border-voice/40 bg-surface/95 px-3 pt-2.5 pb-[max(1.5rem,calc(env(safe-area-inset-bottom)+0.75rem))] shadow-[0_-6px_20px_rgba(0,0,0,0.08)] backdrop-blur-xs"
        >
          <div className="mx-auto flex min-h-0 w-full max-w-md flex-1 flex-col">
            <SameDayVisitPanel
              defaultExpanded={false}
              stickyDock
              reservationId={lastSavedReservationIdRef.current ?? undefined}
              onOpenConsult={() => requestHomeHubReset()}
              clinic={{
                ...activeClinic,
                name: clinicLang.isOverseas ? displayClinicName : effectiveClinicNameJa,
                nameEn: displayClinicName,
                address: clinicLang.isOverseas ? displayAddress : effectiveClinicAddressJa,
                addressEn: displayAddress,
              }}
              symptomsMemo={symptomsMemo?.trim() || intent.trim()}
              departmentLabel={departmentLabel?.trim() || activeClinic.departments[0] || ''}
              appointmentDateTimeLabel={
                [appointmentResult.appointment.date, appointmentResult.appointment.startTime]
                  .filter(Boolean)
                  .join(' ') || undefined
              }
              testId="completed-step5-panel"
            />
          </div>
        </div>
      </div>
    );
  }

  const showSuggestionsGuide =
    !isReservationConfirmed &&
    !hasInteractedWithSuggestions &&
    suggestions.length > 0 &&
    !isSuggestionsOpen &&
    !isBotThinking &&
    !isDialing &&
    !isProviderSpeakingOrStreaming;

  return (
    <div
      className="flex min-h-0 flex-1 flex-col overflow-hidden bg-canvas"
      data-testid="sandbox-call-view"
    >
      {/* 1行〜2行で重ならず収まるコンパクト操作バー（強調AI模擬通話バッジ＋クリニック名＋TTS音声ON/OFF＋通話終了） */}
      <div
        data-testid="sandbox-top-control-bar"
        className="flex shrink-0 flex-col gap-1.5 border-b border-line bg-surface px-3 py-1.5 sm:flex-row sm:items-center sm:justify-between sm:gap-2"
      >
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5">
          <p
            data-testid="twilio-call-mode-badge"
            className="inline-flex max-w-full items-center gap-1.5 rounded-full border-2 border-amber-500 bg-amber-100 px-2.5 py-0.5 text-[11px] font-extrabold tracking-tight text-amber-950 shadow-2xs"
          >
            <span aria-hidden className="eb-live-dot size-2 shrink-0 rounded-full bg-amber-600" />
            <ShieldCheck className="size-3.5 shrink-0 text-amber-800" aria-hidden />
            <span className="truncate">{uiCopy.simulatedCallBadge}</span>
          </p>
          <span
            data-testid="sandbox-clinic-name-badge"
            title={effectiveClinicName}
            className="min-w-0 max-w-full truncate rounded-full border border-voice/30 bg-voice-soft px-2.5 py-0.5 text-[11px] font-bold text-voice-strong sm:max-w-[260px]"
          >
            {effectiveClinicName}
          </span>
        </div>
        <div className="flex shrink-0 items-center justify-end gap-1.5">
          <button
            type="button"
            data-testid="sandbox-tts-toggle-button"
            onClick={() => {
              const next = !ttsEnabled;
              setCareTtsMuted(!next);
              ttsEnabledRef.current = next;
              setTtsEnabled(next);
              if (next) {
                unlockCareAudio();
              } else {
                stopDialingRingtone();
                stopTypingStream(true);
                stopCareSpeech();
                setIsSpeaking(false);
              }
            }}
            aria-pressed={ttsEnabled}
            className={buttonClass(
              'secondary',
              'md',
              'min-h-8 px-2.5 py-0.5 text-[11px] whitespace-nowrap',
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

      {/* 対話タイムライン（吹き出しエリア縦幅を最大限確保） */}
      <div
        ref={logContainerRef}
        data-testid="sandbox-timeline-log"
        className="min-h-0 flex-1 space-y-3 overflow-y-auto px-3.5 py-3.5"
        role="log"
        aria-label={uiCopy.transcriptAccordionTitle}
      >
        {isDialing && (
          <div
            data-testid="sandbox-dialing-indicator"
            className="flex flex-col items-center gap-2.5 rounded-2xl border-2 border-amber-500/80 bg-voice-soft px-4 py-5 text-center shadow-sm"
          >
            <div
              data-testid="sandbox-dialing-no-real-call-banner"
              className="inline-flex max-w-full items-center justify-center gap-1.5 rounded-xl border-2 border-amber-500 bg-amber-100 px-3 py-1.5 text-[12px] font-extrabold tracking-tight text-amber-950 shadow-2xs"
            >
              <ShieldCheck className="size-4 shrink-0 text-amber-800" aria-hidden />
              <span>{uiCopy.simulatedCallBadge}</span>
            </div>
            <div className="relative flex size-14 items-center justify-center rounded-full bg-voice text-on-voice shadow-md">
              <span
                aria-hidden
                className="absolute inset-0 animate-ping rounded-full bg-voice/35"
              />
              <PhoneCall className="relative size-6 animate-pulse" aria-hidden />
            </div>
            <p className="text-[15px] font-bold text-voice-strong">{uiCopy.dialingHeading}</p>
            <p
              data-testid="sandbox-dialing-clinic-name"
              className="max-w-full break-words text-[16px] font-bold text-ink select-text"
            >
              {effectiveClinicName}
            </p>
            <p
              data-testid="sandbox-dialing-clinic-phone"
              className="rounded-full border border-voice/30 bg-surface px-3 py-0.5 text-[12px] font-bold text-ink-2 tabular-nums select-text"
            >
              📞 {effectiveClinicPhone}
            </p>
            <p className="text-[12px] font-bold text-voice-strong">{uiCopy.dialingStatus}</p>
            <p className="rounded-lg border border-amber-300/90 bg-amber-50 px-3 py-1.5 text-[11px] font-bold text-amber-950">
              {uiCopy.dialingNoRealCallNote}
            </p>
          </div>
        )}

        {turns.map((turn) => {
          const isReceptionist = turn.sender === 'receptionist';
          const isStreamingThisTurn = isReceptionist && streamingTurn?.turnId === turn.id;
          const visibleTextJa = isStreamingThisTurn
            ? sliceTextByProgress(turn.textJa, streamingTurn.ratio)
            : turn.textJa;
          const visibleTextEn =
            turn.textEn && isStreamingThisTurn
              ? sliceTextByProgress(turn.textEn, streamingTurn.ratio)
              : turn.textEn;
          return (
            <div
              key={turn.id}
              className={cx('flex flex-col gap-1', isReceptionist ? 'items-start' : 'items-end')}
            >
              <div className="flex items-center gap-2 px-1 text-[11px] text-ink-2">
                <span className="font-bold text-ink">
                  {isReceptionist ? uiCopy.speakerReceptionist : uiCopy.speakerPatient}
                </span>
              </div>
              <div
                data-streaming={isStreamingThisTurn ? 'true' : undefined}
                className={cx(
                  'max-w-[92%] space-y-1.5 rounded-2xl px-3.5 py-2.5 text-[15px] leading-relaxed',
                  isReceptionist
                    ? 'border border-line-strong bg-surface text-ink'
                    : 'bg-voice text-on-voice',
                )}
              >
                <p className="text-pretty break-words select-text">
                  {visibleTextJa}
                  {isStreamingThisTurn &&
                    !(
                      !isSameClinicAndUserLanguage &&
                      turn.textEn &&
                      turn.textEn.trim() !== turn.textJa.trim()
                    ) && (
                    <span
                      aria-hidden
                      className="ml-0.5 inline-block h-[1em] w-[2px] align-text-bottom bg-voice animate-pulse"
                    />
                  )}
                </p>
                {!isSameClinicAndUserLanguage &&
                  turn.textEn &&
                  turn.textEn.trim() !== turn.textJa.trim() && (
                  <p
                    className={cx(
                      'border-t pt-1.5 text-[13px] leading-snug select-text',
                      isReceptionist ? 'border-line text-ink-2' : 'border-white/25 text-white/90',
                    )}
                  >
                    {localePreset.flag} {visibleTextEn}
                    {isStreamingThisTurn && (
                      <span
                        aria-hidden
                        className="ml-0.5 inline-block h-[1em] w-[2px] align-text-bottom bg-voice animate-pulse"
                      />
                    )}
                  </p>
                )}
              </div>
              {!isReceptionist && turn.id === latestPatientTurnId && showPatientSpeechProgress && (
                <SpeechProgressBar
                  label={uiCopy.speakingTtsStatus}
                  progress={
                    speechProgress.speaking && speechProgress.speaker === 'patient'
                      ? speechProgress.progress
                      : 0
                  }
                  testId="sandbox-speaking-status"
                  barTestId="sandbox-speech-progress-bar"
                  className="w-full max-w-[92%]"
                />
              )}
            </div>
          );
        })}

        {turnPhase === 'patient_speaking' && (
          <p
            data-testid="sandbox-listening-status"
            className="flex items-center gap-2 rounded-xl bg-subtle px-3 py-2 text-[12px] text-ink-2"
          >
            <Volume2 className="size-3.5 shrink-0 text-voice" aria-hidden />
            <span>{uiCopy.partnerListeningStatus}</span>
          </p>
        )}

        {turnPhase === 'clinic_thinking' && (
          <p
            data-testid="sandbox-thinking-status"
            className="flex items-center gap-2 rounded-xl bg-subtle px-3 py-2 text-[12px] text-ink-2"
          >
            <LoaderCircle className="size-3.5 shrink-0 animate-spin text-voice" aria-hidden />
            <span>{uiCopy.botThinkingStatus}</span>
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

      {/* 下部入力エリア：AI 3択候補 ＋ 折り返し即答フレーズ＆登録文トグル ＋ 2段自由入力（ターン中は非表示にして会話領域を最大化） */}
      {!isInputDockHidden && (
        <div
          data-testid="sandbox-bottom-dock"
          className="relative z-10 shrink-0 space-y-2 border-t border-line bg-surface px-3 pt-2 pb-[max(0.65rem,env(safe-area-inset-bottom))]"
        >
          {showSuggestionsGuide && (
          <FloatingGuideBadge
            text={guideCopy.callTap3Choice}
            testId="call-suggestions-floating-guide"
          />
        )}

        {suggestions.length > 0 && !isProviderSpeakingOrStreaming && (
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
                setHasInteractedWithSuggestions(true);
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
              <span className="flex min-w-0 items-center gap-1.5">
                {isSuggestionsOpen ? (
                  <ChevronDown className="size-4 shrink-0" aria-hidden />
                ) : (
                  <ChevronUp className="size-4 shrink-0" aria-hidden />
                )}
                <span className="truncate">
                  {isSuggestionsOpen
                    ? uiCopy.closeSuggestionsBtn(suggestions.length)
                    : uiCopy.openSuggestionsBtn(suggestions.length)}
                </span>
              </span>
              <span className="shrink-0 text-[11px] font-normal opacity-90">
                {clinicLang.isOverseas ? clinicLang.shortBadge : uiCopy.jpTtsBadge}
              </span>
            </button>

            {isSuggestionsOpen && (
              <div className="grid gap-1.5 pt-1.5" data-testid="sandbox-suggestions">
                {suggestions.map((item, idx) => {
                  const primary = isSameClinicAndUserLanguage
                    ? item.text || item.displayText || ''
                    : item.displayText ?? item.text;
                  const showSub =
                    !isSameClinicAndUserLanguage &&
                    Boolean(item.displayText && item.displayText !== item.text);
                  const clinicShortLang = clinicLang.shortBadge
                    .replace(clinicLang.flag, '')
                    .trim();
                  const clinicSpokenLabel = clinicLang.isOverseas
                    ? `${clinicLang.flag} ${clinicShortLang}:`
                    : `${clinicLang.flag} ${uiCopy.spokenPrefix}`;
                  return (
                    <button
                      key={`${idx}-${item.text}`}
                      type="button"
                      disabled={isBotThinking || isDialing}
                      onClick={() =>
                        void sendPatientTurn(
                          item.text,
                          isSameClinicAndUserLanguage ? undefined : primary,
                          'suggestion',
                        )
                      }
                      className="flex w-full flex-col items-start gap-0.5 rounded-xl border border-line-strong bg-surface px-3 py-2 text-left transition-colors hover:border-voice hover:bg-voice-soft disabled:opacity-50"
                    >
                      <span className="text-[13px] font-bold leading-snug text-ink">{primary}</span>
                      {showSub && (
                        <span className="text-[11px] text-ink-2">
                          {clinicSpokenLabel} {item.text}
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
                onClick={() => {
                  const clinicText = getSandboxQuickPhraseClinicText(
                    item.id,
                    clinicLang.clinicLocale,
                  );
                  void sendPatientTurn(
                    clinicText,
                    isSameClinicAndUserLanguage ? undefined : item.label,
                    'quick_phrase',
                  );
                }}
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

        {voiceInput.notice && (
          <div data-testid="sandbox-voice-unsupported-notice">
            <Notice tone="caution" role="status">
              {voiceInput.notice}
            </Notice>
          </div>
        )}

        {(voiceInput.isRecording || voiceInput.isTranscribing) && (
          <p
            role="status"
            aria-live="polite"
            data-testid="sandbox-voice-status-notice"
            className={cx(
              'flex items-center gap-1.5 px-1 text-[11px] font-medium',
              voiceInput.isRecording ? 'text-danger' : 'text-ink-2',
            )}
          >
            {voiceInput.isRecording && (
              <span className="size-2 shrink-0 rounded-full bg-danger animate-pulse" aria-hidden />
            )}
            <span>
              {voiceInput.isRecording ? voiceCopy.recordingHint : voiceCopy.transcribingLabel}
            </span>
          </p>
        )}

        <div data-testid="sandbox-active-input-container" className="space-y-1.5">
          {/* 1段目（上段）：テキスト入力欄（1文字以上で右端 × クリアボタン表示） */}
          <div className="relative w-full">
            <input
              ref={inputRef}
              id="sandbox-free-input"
              type="text"
              aria-label={uiCopy.freeInputAriaLabel}
              value={inputText}
              maxLength={MAX_PATIENT_TEXT_LENGTH}
              onChange={(event) => handleFreeInputChange(event.target.value)}
              onFocus={() => {
                const c = logContainerRef.current;
                if (c) c.scrollTop = c.scrollHeight;
              }}
              onBlur={() => resetViewportScroll()}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
                  event.preventDefault();
                  void handleSendTypedInput();
                }
              }}
              placeholder={uiCopy.freeInputPlaceholder}
              className={cx(
                'min-h-10 w-full rounded-lg border border-line-strong bg-canvas pl-3 text-base text-ink select-text placeholder:text-ink-2/70 focus:border-voice',
                inputText.length > 0 ? 'pr-10' : 'pr-3',
              )}
            />
            {inputText.length > 0 && (
              <button
                type="button"
                data-testid="sandbox-clear-input-button"
                aria-label={sharedCopy.clearInputBtn}
                onMouseDown={(event) => event.preventDefault()}
                onClick={handleClearFreeInput}
                className="absolute right-1.5 top-1/2 flex size-7 -translate-y-1/2 items-center justify-center rounded-full bg-ink/15 text-ink transition-all hover:bg-ink/25 active:scale-95"
              >
                <X className="size-4 stroke-[2.5]" aria-hidden />
              </button>
            )}
          </div>

          {/* 2段目（下段）：左から [音声入力]・[AI整形]・[送信] を横並び配置 */}
          <div
            data-testid="sandbox-active-action-row"
            className="grid grid-cols-3 gap-1.5"
          >
            <VoiceInputButton
              testId="sandbox-voice-input-button"
              status={voiceInput.status}
              uiLocale={userLocale}
              disabled={isBotThinking || isDialing}
              compact
              className="w-full"
              {...voiceInput.buttonHandlers}
            />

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
              {isPolishing ? (
                <LoaderCircle className="size-3.5 shrink-0 animate-spin text-voice" aria-hidden />
              ) : (
                <Sparkles className="size-3.5 shrink-0 text-voice-strong" aria-hidden />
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
              <Send className="size-3.5 shrink-0" aria-hidden />
              <span>{uiCopy.sendBtn}</span>
            </button>
          </div>
        </div>
        </div>
      )}
    </div>
  );
}

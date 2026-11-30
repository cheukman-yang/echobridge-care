"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  Bot,
  CalendarClock,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Compass,
  FileCheck2,
  LoaderCircle,
  LocateFixed,
  MapPin,
  Navigation,
  Phone,
  Plus,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  Wand2,
  X,
} from 'lucide-react';
import { AppHeader, CallStatus } from '@/components/AppHeader';
import { CustomPhrasesSection } from '@/components/CustomPhrases';
import { DemoDataNotice } from '@/components/DemoDataNotice';
import { FloatingGuideBadge } from '@/components/FloatingGuideBadge';
import { LanguageSelector } from '@/components/LanguageSelector';
import { OfficialProtocolLinks } from '@/components/OfficialProtocolLinks';
import { SandboxCallView } from '@/components/SandboxCallView';
import { Step0TriageView } from '@/components/Step0TriageView';
import type { Step0ProceedPayload } from '@/components/Step0TriageView';
import { ValidationToast, focusAndScrollToElement } from '@/components/ValidationToast';
import { FieldBadge, Notice, actionCueClass, buttonClass, cx, spotlightCardClass } from '@/components/ui';
import { useUserLanguage } from '@/contexts/UserLanguageContext';
import { restoreIosViewportLayout } from '@/hooks/useVisualViewportHeight';
import type { AiMeta } from '@/lib/aiMeta';
import {
  DEFAULT_SPEECH_VOICE,
  MAX_PATIENT_TEXT_LENGTH,
  SPEECH_VOICES,
  buildGreeting,
  stripRedundantCallOpeningApology,
} from '@/lib/callProtocol';
import type { SpeechVoice } from '@/lib/callProtocol';
import { MAX_PARTNER_NAME_LENGTH } from '@/lib/callPurpose';
import {
  isCareTtsMuted,
  startOutgoingRingtone,
  stopCareSpeech,
  stopOutgoingRingtone,
  unlockCareAudio,
} from '@/lib/careSpeech';
import { CONSULT_PATH, SANDBOX_CLINIC } from '@/lib/careTypes';
import type {
  ClinicCandidate,
  ClinicSearchResult,
  DepartmentChoice,
} from '@/lib/careTypes';
import { localizeJapaneseDomesticAddressForLocale } from '@/lib/clinicRegion';
import { commitPendingCustomPhrase } from '@/lib/customPhrases';
import { requestDraftPolish } from '@/lib/draftPolish';
import {
  extractJapaneseMedicalClausesFromMultilingual,
  hasNonJapaneseTextForHospitalSpeech,
  normalizeSentencePunctuation,
  sanitizePureJapaneseHospitalText,
} from '@/lib/medicalTranslationFallback';
import {
  getServerGuideLanguageSelectedSnapshot,
  hasGuideLanguageSelectedSnapshot,
  subscribeGuideStore,
} from '@/lib/guideStore';
import { triggerHaptic } from '@/lib/haptics';
import {
  consumePendingHomeWizardJump,
  ensureHomeHubReset,
  getHomeResetSnapshot,
  getHomeWizardJumpSnapshot,
  getServerHomeResetSnapshot,
  getServerHomeWizardJumpSnapshot,
  requestConsultReset,
  setTrackedHomeMode,
  subscribeHomeReset,
  subscribeHomeWizardJump,
} from '@/lib/homeReset';
import {
  CARE_EXAMPLES,
  CARE_EXAMPLES_5,
  DEPARTMENT_LABELS_5,
  DEPARTMENT_OPTIONS,
  buildWizardOpeningMessage,
  getDepartmentLabel,
  getPhase1Copy,
  getVoiceLabel,
  inferDepartmentChoiceFromSymptoms,
} from '@/lib/i18n';
import {
  getGuideCoachCopy,
  getHubCopy6,
  getSharedUiCopy,
  getWizardUiCopy,
} from '@/lib/multilingual6Copy';
import {
  WEEKDAY_CODES,
  WEEKDAY_TIME_BANDS,
  buildRollingDateDisplay,
  buildRollingDateSlotLabel,
  buildSlotLabelForTimeFilter,
  buildTodayTimeBandLabel,
  buildWeekdayTimeBandLabel,
  dedupeProximityText,
  formatAddressFloorForLocale,
  getWeekdayTimeBandLabels,
  localizePreferredSlot,
  translateWeekdaySlotToJapanese,
} from '@/lib/placesService';
import type {
  SmartPlacesResponse,
  TimeFilterMode,
  WeekdayCode,
  WeekdayTimeBand,
} from '@/lib/placesService';
import {
  addPreferredSlot,
  removePreferredSlotAt,
} from '@/lib/preferredSlots';
import type { TriageEvaluationResult } from '@/lib/triage/types';

type HomeMode = 'hub' | 'wizard';
type WizardStep = 0 | 1 | 2 | 3 | 4;

/** ひらがな・カタカナを含む場合のみ日本語テキストと判定（中国語・広東語の漢字のみは除外） */
function hasKanaCharacters(text: string): boolean {
  return /[\u3040-\u30ff]/.test(text);
}

export default function EchoBridgeCareHomePage() {
  const resetGeneration = useSyncExternalStore(
    subscribeHomeReset,
    getHomeResetSnapshot,
    getServerHomeResetSnapshot,
  );

  // `/?reset=1` での直接アクセスや Next.js 16 Activity 再表示時にも確実に初期スタート画面へリセットする
  useEffect(() => {
    const consumeResetParam = () => {
      if (typeof window === 'undefined') return;
      const params = new URLSearchParams(window.location.search);
      if (params.get('reset') === '1') {
        ensureHomeHubReset();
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
  }, [resetGeneration]);

  return <EchoBridgeCareHomeContent key={resetGeneration} />;
}

function EchoBridgeCareHomeContent() {
  const { userLanguage, userLocale } = useUserLanguage();
  const isNonJa = userLocale !== 'ja-JP';
  const phase1Copy = getPhase1Copy(userLocale);
  const hubCopy = getHubCopy6(userLocale);
  const guideCopy = getGuideCoachCopy(userLocale);
  const sharedCopy = getSharedUiCopy(userLocale);
  const wizardCopy = getWizardUiCopy(userLocale);

  const guideLanguageSelected = useSyncExternalStore(
    subscribeGuideStore,
    hasGuideLanguageSelectedSnapshot,
    getServerGuideLanguageSelectedSnapshot,
  );
  const wizardJumpGeneration = useSyncExternalStore(
    subscribeHomeWizardJump,
    getHomeWizardJumpSnapshot,
    getServerHomeWizardJumpSnapshot,
  );

  const [mode, setMode] = useState<HomeMode>('hub');
  const [wizardStep, setWizardStep] = useState<WizardStep>(0);
  const [sandboxPhase, setSandboxPhase] = useState<'in_call' | 'summarizing' | 'completed'>('in_call');
  const hasMountedViewportRef = useRef(false);

  useEffect(() => {
    setTrackedHomeMode(mode);
  }, [mode]);

  useEffect(() => {
    if (!hasMountedViewportRef.current) {
      hasMountedViewportRef.current = true;
      return;
    }
    restoreIosViewportLayout();
  }, [mode, wizardStep]);

  // Step 0 Grounded Triage state
  const [activeTriageResult, setActiveTriageResult] = useState<TriageEvaluationResult | null>(null);

  // Step 1 state (現在地GPS・希望エリア・受診希望タイミング・第1〜第3希望日時候補・主訴・診療科)
  const [symptoms, setSymptoms] = useState('');
  const [isPolishingSymptoms, setIsPolishingSymptoms] = useState(false);
  const [preferredDepartment, setPreferredDepartment] = useState<DepartmentChoice>('ai_auto');
  const [hasManuallyPickedDept, setHasManuallyPickedDept] = useState(false);
  const [smartTimeFilter, setSmartTimeFilter] = useState<TimeFilterMode | null>(null);
  const [smartWeekday, setSmartWeekday] = useState<WeekdayCode | null>(null);
  const [smartWeekdayTimeBand, setSmartWeekdayTimeBand] = useState<WeekdayTimeBand>('am');
  const [smartTodayTimeBand, setSmartTodayTimeBand] = useState<WeekdayTimeBand>('am');
  const [rollingDayOffset, setRollingDayOffset] = useState(0);
  const [rollingTimeBand, setRollingTimeBand] = useState<'am' | 'pm'>('am');
  const [preferredSlots, setPreferredSlots] = useState<[string, string, string]>(['', '', '']);
  const [area, setArea] = useState('');
  const [originLocation, setOriginLocation] = useState('');
  const [usingGpsLocation, setUsingGpsLocation] = useState(false);
  const [gpsStatus, setGpsStatus] = useState<string | null>(null);
  const [isLocating, setIsLocating] = useState(false);
  const [step1Errors, setStep1Errors] = useState<{
    area?: boolean;
    weekday?: boolean;
    slot1?: boolean;
    symptoms?: boolean;
  }>({});
  const [validationToast, setValidationToast] = useState<string | null>(null);
  const [lastAiMeta, setLastAiMeta] = useState<AiMeta | null>(null);

  // Step 2 Smart Places state
  const [isSearchingClinics, setIsSearchingClinics] = useState(false);
  const [searchResult, setSearchResult] = useState<ClinicSearchResult | null>(null);
  const [selectedClinic, setSelectedClinic] = useState<ClinicCandidate>(SANDBOX_CLINIC);
  const [hasSelectedClinic, setHasSelectedClinic] = useState(false);
  const [placesSource, setPlacesSource] = useState<'google_places' | 'mock_fallback' | null>(null);

  // Step 3 state
  const [partnerName, setPartnerName] = useState('');
  const [intent, setIntent] = useState('');
  const [hasManuallyEditedIntent, setHasManuallyEditedIntent] = useState(false);
  const lastAutoPartnerNameRef = useRef('');
  const [step3Errors, setStep3Errors] = useState<{
    partnerName?: boolean;
    intent?: boolean;
  }>({});
  const [isPolishingIntent, setIsPolishingIntent] = useState(false);
  const [voice, setVoice] = useState<SpeechVoice>(DEFAULT_SPEECH_VOICE);

  const slotPresets = wizardCopy.slotPresets;
  const weekdayTimeBandLabels = getWeekdayTimeBandLabels(userLocale);
  const isEarliestLocked = smartTimeFilter === 'earliest';
  const earliestSlotLabel = buildSlotLabelForTimeFilter(userLocale, 'earliest');
  const hasEmptyPreferredSlot = preferredSlots.some((s) => !s.trim());
  const filledSlotCount = preferredSlots.filter((s) => s.trim().length > 0).length;

  const updateSlot = (index: 0 | 1 | 2, value: string) => {
    setPreferredSlots((prev) => {
      const next: [string, string, string] = [prev[0], prev[1], prev[2]];
      next[index] = value;
      return next;
    });
    if (index === 0) {
      if (isEarliestLocked && value.trim() !== earliestSlotLabel) {
        setSmartTimeFilter(null);
      }
      if (value.trim()) {
        setStep1Errors((prev) => (prev.slot1 ? { ...prev, slot1: false } : prev));
        setValidationToast(null);
      }
    }
  };

  /** Step 1 の統合日時セクションで「最短 / 今日中 / 曜日指定」を選んだとき */
  const handleSelectStep1Timing = (
    nextMode: TimeFilterMode,
    nextWeekday?: WeekdayCode | null,
  ) => {
    triggerHaptic('tap');
    setValidationToast(null);

    if (nextMode === 'earliest') {
      if (smartTimeFilter === 'earliest') {
        setSmartTimeFilter(null);
        setPreferredSlots(['', '', '']);
      } else {
        setSmartTimeFilter('earliest');
        setStep1Errors((prev) => ({ ...prev, weekday: false, slot1: false }));
        setPreferredSlots([earliestSlotLabel, '', '']);
      }
      return;
    }

    const wasEarliest = smartTimeFilter === 'earliest';
    setSmartTimeFilter(nextMode);

    if (nextMode === 'today') {
      setStep1Errors((prev) => ({ ...prev, weekday: false }));
      if (wasEarliest) {
        setPreferredSlots(['', '', '']);
      }
      return;
    }

    const resolvedWeekday = nextWeekday !== undefined ? nextWeekday : smartWeekday;
    setSmartWeekday(resolvedWeekday ?? null);
    if (resolvedWeekday) {
      setStep1Errors((prev) => ({ ...prev, weekday: false }));
    }
    if (wasEarliest) {
      setPreferredSlots(['', '', '']);
    }
  };

  const handleFillStep1Example = () => {
    triggerHaptic('tap');
    setSmartTimeFilter(null);
    if (userLocale === 'ja-JP' || userLocale === 'en-US') {
      const example = CARE_EXAMPLES[userLanguage];
      setSymptoms(example.clinicSymptoms);
      setPreferredDepartment('internal');
      setPreferredSlots([
        example.preferredSlots[0],
        example.preferredSlots[1],
        example.preferredSlots[2],
      ]);
      setArea(example.clinicArea);
      setOriginLocation(example.clinicOrigin);
    } else {
      const ex6 = CARE_EXAMPLES_5[userLocale];
      setSymptoms(ex6.symptoms);
      setPreferredDepartment('internal');
      setPreferredSlots([
        slotPresets[1],
        slotPresets[2],
        slotPresets[4],
      ]);
      setArea(ex6.area);
      setOriginLocation(ex6.origin);
    }
    setUsingGpsLocation(false);
    setGpsStatus(null);
    setStep1Errors({});
    setValidationToast(null);
  };

  const handlePolishStep1Symptoms = async () => {
    if (!symptoms.trim() || isPolishingSymptoms) return;
    setIsPolishingSymptoms(true);
    try {
      const deptLabel =
        preferredDepartment !== 'ai_auto'
          ? getDepartmentLabel(preferredDepartment, userLanguage, userLocale)
          : '';
      const { polishedText } = await requestDraftPolish({
        text: symptoms,
        field: 'symptoms',
        userLanguage,
        userLocale,
        departmentLabel: deptLabel,
        preferredSlots,
      });
      if (polishedText) setSymptoms(polishedText);
    } finally {
      setIsPolishingSymptoms(false);
    }
  };

  const handleUseCurrentLocation = () => {
    triggerHaptic('tap');
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setUsingGpsLocation(false);
      setGpsStatus(wizardCopy.gpsUnavailableMsg);
      return;
    }

    setIsLocating(true);
    setGpsStatus(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setIsLocating(false);
        const lat = pos.coords.latitude.toFixed(3);
        const lng = pos.coords.longitude.toFixed(3);
        setArea(wizardCopy.gpsCoordLabel(lat, lng));
        setUsingGpsLocation(true);
        setOriginLocation('');
        setStep1Errors((prev) => (prev.area ? { ...prev, area: false } : prev));
        setValidationToast(null);
        setGpsStatus(wizardCopy.gpsAppliedMsg);
      },
      () => {
        setIsLocating(false);
        setUsingGpsLocation(false);
        setGpsStatus(wizardCopy.gpsDeclinedMsg);
      },
      { timeout: 3500, maximumAge: 60_000 },
    );
  };

  const resolveDisplayClinicName = (clinic: ClinicCandidate): string => {
    if (clinic.isSandbox && userLocale !== 'ja-JP' && userLocale !== 'en-US') {
      return wizardCopy.sandboxName;
    }
    return isNonJa && clinic.nameEn ? clinic.nameEn : clinic.name;
  };

  const applyClinicSelectionToStep3 = (
    clinic: ClinicCandidate,
    resolvedSearch: ClinicSearchResult | null,
  ) => {
    triggerHaptic('step');
    setSelectedClinic(clinic);
    setHasSelectedClinic(true);
    setValidationToast(null);
    const displayClinic = resolveDisplayClinicName(clinic);
    lastAutoPartnerNameRef.current = displayClinic;
    setPartnerName(displayClinic);
    setHasManuallyEditedIntent(false);

    const generatedIntent = buildWizardOpeningMessage({
      symptoms,
      department: preferredDepartment,
      preferredSlots,
      suggestedIntent: resolvedSearch?.suggestedIntent,
      lang: userLanguage,
      locale: userLocale,
    });
    setIntent(generatedIntent);
    setStep3Errors({});
    setWizardStep(3);
  };

  const handleStep1Next = async () => {
    const missingArea = !area.trim();
    const missingWeekday = smartTimeFilter === 'weekday' && !smartWeekday;
    const missingSlot1 = !preferredSlots[0].trim();
    const missingSymptoms = !symptoms.trim();
    if (missingArea || missingWeekday || missingSlot1 || missingSymptoms) {
      triggerHaptic('alert');
      setStep1Errors({
        area: missingArea,
        weekday: missingWeekday,
        slot1: missingSlot1,
        symptoms: missingSymptoms,
      });

      const missingFieldLabels: string[] = [];
      if (missingArea) missingFieldLabels.push(sharedCopy.requiredFieldNames.area);
      if (missingWeekday) {
        missingFieldLabels.push(sharedCopy.requiredFieldNames.weekday);
      } else if (missingSlot1) {
        missingFieldLabels.push(sharedCopy.requiredFieldNames.preferredSlot1);
      }
      if (missingSymptoms) missingFieldLabels.push(sharedCopy.requiredFieldNames.symptoms);

      setValidationToast(sharedCopy.missingRequiredToast(missingFieldLabels));

      const targetEl = missingArea
        ? document.getElementById('wizard-area')
        : missingWeekday
          ? (document.querySelector('[data-testid="weekday-chip-mon"]') as HTMLElement | null)
          : missingSlot1
            ? document.getElementById('wizard-preferred-slot-0')
            : document.getElementById('wizard-symptoms');
      focusAndScrollToElement(targetEl);
      return;
    }

    setStep1Errors({});
    setValidationToast(null);
    triggerHaptic('step');
    setIsSearchingClinics(true);
    const effectiveSymptoms = symptoms.trim();

    const cleanedSlots = preferredSlots.map((s) => s.trim()).filter(Boolean);

    let resolved: ClinicSearchResult;
    try {
      const response = await fetch('/api/clinic-search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          symptoms: effectiveSymptoms,
          area: area.trim(),
          preferredDepartment,
          preferredSlots: cleanedSlots,
          userLanguage,
          userLocale,
        }),
      });
      if (!response.ok) throw new Error('clinic_search_failed');
      const candidate = (await response.json()) as Partial<ClinicSearchResult>;
      if (!Array.isArray(candidate.recommendedDepartments) || !Array.isArray(candidate.clinics)) {
        throw new Error('invalid_clinic_search_payload');
      }
      resolved = candidate as ClinicSearchResult;
    } catch {
      const deptChoice: DepartmentChoice =
        preferredDepartment === 'ai_auto'
          ? inferDepartmentChoiceFromSymptoms(effectiveSymptoms) ?? 'internal'
          : preferredDepartment;
      const deptLabel = getDepartmentLabel(deptChoice, userLanguage, userLocale);
      resolved = {
        organizedSymptoms: effectiveSymptoms,
        organizedSymptomsEn: effectiveSymptoms,
        recommendedDepartments: [deptLabel],
        urgencyNote:
          activeTriageResult?.grounded_protocols[0]?.action_guide_user ??
          activeTriageResult?.disclaimer_user ??
          phase1Copy.step0Disclaimer,
        suggestedIntent: buildWizardOpeningMessage({
          symptoms: effectiveSymptoms,
          department: preferredDepartment,
          preferredSlots: [
            preferredSlots[0].trim(),
            preferredSlots[1].trim(),
            preferredSlots[2].trim(),
          ],
          lang: userLanguage,
          locale: userLocale,
        }),
        clinics: [SANDBOX_CLINIC],
        ai: { source: 'fallback', reason: 'not_configured' },
      };
    }

    // Step 1 で選んだ受診希望タイミング（最短 / 今日中 / 曜日指定）と希望エリアで /api/places のスマート病院絞り込みを統合適用
    let resolvedPlacesSource: 'google_places' | 'mock_fallback' = 'mock_fallback';
    try {
      const deptText =
        preferredDepartment !== 'ai_auto'
          ? getDepartmentLabel(preferredDepartment, 'ja', 'ja-JP')
          : activeTriageResult?.recommended_department_ja ??
            resolved.recommendedDepartments?.[0] ??
            '内科';
      const placesRes = await fetch('/api/places', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          department: deptText,
          departmentChoice: preferredDepartment,
          area: area.trim(),
          userLocale,
          timeFilter: smartTimeFilter ?? undefined,
          weekday: smartWeekday ?? undefined,
          timeBand:
            smartTimeFilter === 'weekday'
              ? smartWeekdayTimeBand
              : smartTimeFilter === 'today'
                ? smartTodayTimeBand
                : undefined,
          preferredSlots: cleanedSlots,
        }),
      });
      if (placesRes.ok) {
        const placesData = (await placesRes.json()) as Partial<SmartPlacesResponse>;
        if (Array.isArray(placesData.places) && placesData.places.length > 0) {
          resolvedPlacesSource =
            placesData.source === 'google_places' ? 'google_places' : 'mock_fallback';
          resolved = {
            ...resolved,
            clinics: placesData.places,
          };
        }
      }
    } catch {
      // Keep clinic-search result when offline
    } finally {
      setIsSearchingClinics(false);
    }

    setPlacesSource(resolvedPlacesSource);
    setLastAiMeta(resolved.ai);
    setSearchResult(resolved);
    setSelectedClinic(resolved.clinics[0] ?? SANDBOX_CLINIC);
    setHasSelectedClinic(false);
    setWizardStep(2);
  };

  /** Step 0 トリアージ完了後、独立した Step 1（現在地GPS・希望エリア・希望日時・病院検索条件）へ遷移 */
  const handleProceedFromStep0 = (payload: Step0ProceedPayload) => {
    triggerHaptic('step');
    setActiveTriageResult(payload.triage);
    setSymptoms(payload.symptomsText);
    const inheritedDept =
      payload.triage.department_choice && payload.triage.department_choice !== 'ai_auto'
        ? payload.triage.department_choice
        : inferDepartmentChoiceFromSymptoms(
            `${payload.triage.recommended_department_ja} ${payload.symptomsText}`,
          ) ?? 'ai_auto';
    setPreferredDepartment(inheritedDept);
    setHasManuallyPickedDept(false);
    setLastAiMeta(payload.triage.ai);
    setStep1Errors((prev) => (prev.symptoms ? { ...prev, symptoms: false } : prev));
    setWizardStep(1);
  };

  const handleFillStep3Example = () => {
    triggerHaptic('tap');
    if (!partnerName.trim()) {
      setPartnerName(resolveDisplayClinicName(SANDBOX_CLINIC));
    }
    const defaultSymptoms =
      userLocale === 'ja-JP' || userLocale === 'en-US'
        ? CARE_EXAMPLES[userLanguage].clinicSymptoms
        : CARE_EXAMPLES_5[userLocale].symptoms;
    const defaultSlots: [string, string, string] =
      userLocale === 'ja-JP' || userLocale === 'en-US'
        ? CARE_EXAMPLES[userLanguage].preferredSlots
        : [slotPresets[1], slotPresets[2], slotPresets[4]];

    setHasManuallyEditedIntent(false);
    setIntent(
      buildWizardOpeningMessage({
        symptoms: symptoms.trim() || defaultSymptoms,
        department: preferredDepartment === 'ai_auto' ? 'internal' : preferredDepartment,
        preferredSlots: preferredSlots.some((s) => s.trim()) ? preferredSlots : defaultSlots,
        lang: userLanguage,
        locale: userLocale,
      }),
    );
    setStep3Errors({});
    setValidationToast(null);
  };

  // 利用ガイドモーダル等からの「Step 0 / Step 1-2 / Step 3-4」直接ジャンプ（同一画面＆/consultからの遷移）
  useEffect(() => {
    let targetStep = consumePendingHomeWizardJump();
    if (targetStep === null && typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const rawStep = params.get('step');
      if (rawStep === '0' || rawStep === '1' || rawStep === '3') {
        targetStep = Number(rawStep) as 0 | 1 | 3;
      }
      if (params.has('step')) {
        params.delete('step');
        const nextQuery = params.toString();
        const cleanUrl = `${window.location.pathname}${nextQuery ? `?${nextQuery}` : ''}${window.location.hash}`;
        window.history.replaceState(window.history.state, '', cleanUrl);
      }
    }
    if (targetStep === null) return;
    setValidationToast(null);
    setMode('wizard');
    setWizardStep(targetStep);
    if (targetStep === 3) {
      if (!partnerName.trim()) {
        const displayClinic = resolveDisplayClinicName(selectedClinic);
        lastAutoPartnerNameRef.current = displayClinic;
        setPartnerName(displayClinic);
      }
      if (!intent.trim()) {
        const generated = buildWizardOpeningMessage({
          symptoms,
          department: preferredDepartment,
          preferredSlots,
          suggestedIntent: searchResult?.suggestedIntent,
          lang: userLanguage,
          locale: userLocale,
        });
        setHasManuallyEditedIntent(false);
        setIntent(generated);
      }
    }
    if (typeof window !== 'undefined') {
      window.scrollTo?.({ top: 0, behavior: 'smooth' });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wizardJumpGeneration]);

  // Step 3 表示中にヘッダーで言語切替された場合、Step 0 の手入力症状自体は上書きせず、
  // Step 3 の相手表示名と Opening Message（自動生成時）のみ切替先言語へクリーンに再生成する。
  useEffect(() => {
    if (mode !== 'wizard' || wizardStep !== 3) return;
    const localizedPartner =
      selectedClinic.isSandbox && userLocale !== 'ja-JP' && userLocale !== 'en-US'
        ? wizardCopy.sandboxName
        : isNonJa && selectedClinic.nameEn
          ? selectedClinic.nameEn
          : selectedClinic.name;
    if (!partnerName.trim() || partnerName === lastAutoPartnerNameRef.current) {
      lastAutoPartnerNameRef.current = localizedPartner;
      setPartnerName(localizedPartner);
    }
    if (!hasManuallyEditedIntent) {
      const regenerated = buildWizardOpeningMessage({
        symptoms,
        department: preferredDepartment,
        preferredSlots,
        suggestedIntent: searchResult?.suggestedIntent,
        lang: userLanguage,
        locale: userLocale,
      });
      if (regenerated && regenerated !== intent) {
        setIntent(regenerated);
      }
    }
  }, [
    mode,
    wizardStep,
    userLocale,
    userLanguage,
    isNonJa,
    wizardCopy.sandboxName,
    selectedClinic,
    symptoms,
    preferredDepartment,
    preferredSlots,
    searchResult?.suggestedIntent,
    hasManuallyEditedIntent,
    partnerName,
    intent,
  ]);

  const handleWizardBack = () => {
    setValidationToast(null);
    if (wizardStep === 4) {
      stopOutgoingRingtone();
      stopCareSpeech();
      setWizardStep(3);
      return;
    }
    if (wizardStep === 3) {
      setWizardStep(2);
      return;
    }
    if (wizardStep === 2) {
      setWizardStep(1);
      return;
    }
    if (wizardStep === 1) {
      setWizardStep(0);
      return;
    }
    setMode('hub');
  };

  const handleExitWizardToHub = () => {
    stopOutgoingRingtone();
    stopCareSpeech();
    setValidationToast(null);
    setHasManuallyEditedIntent(false);
    setMode('hub');
    setWizardStep(0);
  };

  // 病院受付へ読み上げる日本語グリーティング（医療通話の性質上ここは常に日本語 ja-JP・重複付与・冗長前置き・英語混入・二重句点なし）
  const japaneseGreetingPreview = (() => {
    const trimmed = stripRedundantCallOpeningApology(intent);
    if (!trimmed) return null;
    if (
      userLocale === 'ja-JP' &&
      hasKanaCharacters(trimmed) &&
      !hasNonJapaneseTextForHospitalSpeech(trimmed)
    ) {
      return normalizeSentencePunctuation(buildGreeting(trimmed, 'medical'), 'ja-JP');
    }

    const triageMemoJa = activeTriageResult?.objective_symptom_memo_ja?.trim() ?? '';
    const organizedSymptomsJa = searchResult?.organizedSymptoms?.trim() ?? '';
    const extractedFromSymptoms = extractJapaneseMedicalClausesFromMultilingual(symptoms);
    const extractedFromIntent = extractJapaneseMedicalClausesFromMultilingual(trimmed);

    const pickCleanJa = (candidate: string): string =>
      candidate && hasKanaCharacters(candidate) && !hasNonJapaneseTextForHospitalSpeech(candidate)
        ? sanitizePureJapaneseHospitalText(candidate, '')
        : '';

    const jaSymptomSummary =
      pickCleanJa(triageMemoJa) ||
      pickCleanJa(organizedSymptomsJa) ||
      pickCleanJa(extractedFromSymptoms) ||
      pickCleanJa(extractedFromIntent) ||
      sanitizePureJapaneseHospitalText(symptoms || trimmed, '発熱と症状の相談');

    const effectiveWeekday = smartWeekday ?? 'mon';
    const activeTimingForGreeting: TimeFilterMode = smartTimeFilter ?? 'earliest';
    const activeBandForGreeting =
      smartTimeFilter === 'weekday'
        ? smartWeekdayTimeBand
        : smartTimeFilter === 'today'
          ? smartTodayTimeBand
          : undefined;
    const currentFilterLabelJa = buildSlotLabelForTimeFilter(
      'ja-JP',
      activeTimingForGreeting,
      effectiveWeekday,
      activeBandForGreeting,
    );
    const mappedJaSlots = Array.from(
      new Set(
        preferredSlots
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

    const effectiveJaSlots: [string, string, string] = [
      mappedJaSlots[0] ?? currentFilterLabelJa,
      mappedJaSlots[1] ?? '',
      mappedJaSlots[2] ?? '',
    ];

    const jaMessage = buildWizardOpeningMessage({
      symptoms: jaSymptomSummary,
      department: preferredDepartment === 'ai_auto' ? 'internal' : preferredDepartment,
      preferredSlots: effectiveJaSlots,
      lang: 'ja',
      locale: 'ja-JP',
    });
    const cleanJaBody = sanitizePureJapaneseHospitalText(jaMessage, jaSymptomSummary);
    return normalizeSentencePunctuation(buildGreeting(cleanJaBody, 'medical'), 'ja-JP');
  })();

  const resolvedDepartmentLabel =
    preferredDepartment !== 'ai_auto'
      ? getDepartmentLabel(preferredDepartment, userLanguage, userLocale)
      : searchResult?.recommendedDepartments?.[0] ?? '';

  const handlePolishStep3Intent = async () => {
    if (!intent.trim() || isPolishingIntent) return;
    setIsPolishingIntent(true);
    try {
      const { polishedText } = await requestDraftPolish({
        text: intent,
        field: 'intent',
        userLanguage,
        userLocale,
        departmentLabel: resolvedDepartmentLabel,
        preferredSlots,
      });
      if (polishedText) {
        setHasManuallyEditedIntent(true);
        setIntent(polishedText);
      }
    } finally {
      setIsPolishingIntent(false);
    }
  };

  const isStep1Valid =
    Boolean(area.trim()) &&
    Boolean(symptoms.trim()) &&
    Boolean(preferredSlots[0].trim()) &&
    (smartTimeFilter !== 'weekday' || Boolean(smartWeekday));
  const isStep3Valid = Boolean(partnerName.trim()) && Boolean(intent.trim());

  const handleStartStep4Call = () => {
    const missingPartner = !partnerName.trim();
    const missingIntent = !intent.trim();
    if (missingPartner || missingIntent) {
      triggerHaptic('alert');
      setStep3Errors({ partnerName: missingPartner, intent: missingIntent });
      const missingStep3: string[] = [];
      if (missingPartner) missingStep3.push(sharedCopy.requiredFieldNames.partnerName);
      if (missingIntent) missingStep3.push(sharedCopy.requiredFieldNames.openingMessage);
      setValidationToast(sharedCopy.missingRequiredToast(missingStep3));
      const targetEl = missingPartner
        ? document.getElementById('wizard-partner-name')
        : document.getElementById('wizard-intent');
      focusAndScrollToElement(targetEl);
      return;
    }
    setStep3Errors({});
    setValidationToast(null);
    unlockCareAudio();
    if (process.env.NODE_ENV !== 'test' && !isCareTtsMuted()) {
      startOutgoingRingtone();
    }
    triggerHaptic('step');
    commitPendingCustomPhrase(userLanguage, userLocale);
    setSandboxPhase('in_call');
    setWizardStep(4);
  };

  const isCallDockActive = mode === 'wizard' && wizardStep === 4 && sandboxPhase === 'in_call';

  return (
    <div
      className={cx(
        'flex flex-col bg-canvas',
        isCallDockActive
          ? 'eb-viewport-dock-screen overflow-hidden'
          : 'min-h-screen min-h-[100svh]',
      )}
    >
      {mode === 'wizard' && (
        <ValidationToast
          message={validationToast}
          onDismiss={() => setValidationToast(null)}
          testId="wizard-validation-toast"
        />
      )}
      <AppHeader
        aiMeta={lastAiMeta}
        showLocaleSwitcher
        showGuideToggle
        slim={mode === 'wizard' && wizardStep === 4}
        compactOnMobile={mode === 'wizard' && wizardStep === 4}
        onReset={handleExitWizardToHub}
        status={
          mode === 'wizard' ? (
            <div className="flex flex-wrap items-center gap-2">
              <CallStatus
                tone={wizardStep === 4 ? 'live' : 'idle'}
                label={
                  wizardStep === 4
                    ? wizardCopy.liveCallLabel
                    : wizardStep === 0
                    ? 'Step 0'
                    : `Step ${wizardStep}/4`
                }
                detail={
                  wizardStep === 4
                    ? wizardCopy.noRealCallDetail
                    : wizardCopy.stepTitles[wizardStep]
                }
              />
            </div>
          ) : undefined
        }
        actions={
          mode === 'wizard' ? (
            <Link
              href={CONSULT_PATH}
              onClick={() => {
                const chosenClinic =
                  partnerName.trim() ||
                  (hasSelectedClinic ? resolveDisplayClinicName(selectedClinic) : '');
                if (chosenClinic) {
                  const rawChosenAddress =
                    isNonJa && selectedClinic.addressEn
                      ? selectedClinic.addressEn
                      : localizeJapaneseDomesticAddressForLocale(
                          selectedClinic.address,
                          userLocale,
                        );
                  const chosenAddress = isNonJa
                    ? formatAddressFloorForLocale(rawChosenAddress, userLocale)
                    : rawChosenAddress;
                  requestConsultReset({
                    clinicName: chosenClinic,
                    clinicAddress: chosenAddress,
                    chiefComplaint: symptoms.trim() || intent.trim(),
                  });
                  return;
                }
                requestConsultReset();
              }}
              data-testid="wizard-header-consult-link"
              className={buttonClass('secondary', 'md', 'min-h-8 px-2.5 py-1 text-[12px] whitespace-nowrap')}
            >
              <Stethoscope className="size-3.5 shrink-0" aria-hidden />
              <span>{wizardCopy.headerConsultBtn}</span>
            </Link>
          ) : undefined
        }
      />

      {/* 予約ウィザード進行インジケーターバー（Step 0 / Step 1/4 〜 Step 4/4 ＋ 戻るボタン） */}
      {mode === 'wizard' && (
        <div
          className={cx(
            'shrink-0 border-b border-line bg-surface px-3.5',
            wizardStep === 4 ? 'py-1.5' : 'py-2',
          )}
        >
          <div className="mx-auto flex w-full max-w-md flex-col gap-1.5">
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                data-testid="wizard-back-button"
                onClick={handleWizardBack}
                className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-line-strong bg-canvas px-2.5 py-1 text-[12px] font-bold text-ink hover:bg-subtle"
              >
                <ArrowLeft className="size-3.5 shrink-0" aria-hidden />
                <span>
                  {wizardStep === 0 ? wizardCopy.backToHomeBtn : wizardCopy.backBtn}
                </span>
              </button>
              <div className="text-right">
                <span
                  data-testid="wizard-step-indicator"
                  className="inline-flex items-center rounded-full bg-voice-soft px-2.5 py-0.5 text-[11px] font-bold text-voice-strong"
                >
                  {wizardStep === 0 ? 'Step 0' : `Step ${wizardStep}/4`}
                </span>
                {wizardStep !== 4 && (
                  <p className="mt-0.5 text-[11px] font-bold text-ink-2">
                    {wizardCopy.stepTitles[wizardStep]}
                  </p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-4 gap-1.5" aria-hidden>
              {([1, 2, 3, 4] as const).map((s) => (
                <div
                  key={s}
                  className={cx(
                    'h-1.5 rounded-full transition-colors',
                    s <= wizardStep ? 'bg-voice' : 'bg-line-strong/50',
                  )}
                />
              ))}
            </div>
          </div>
        </div>
      )}

      <main className="flex min-h-0 flex-1 flex-col">
        {/* ==================== ファーストビュー：1画面に美しく収まるシンプル言語選択スタート画面 ==================== */}
        {mode === 'hub' && (
          <div className="flex min-h-0 flex-1 flex-col justify-center overflow-hidden" data-testid="home-hub">
            <div className="mx-auto flex w-full max-w-md flex-col justify-center gap-4 px-4 py-3">
              {/* アプリタイトル・見出し（選択言語へリアルタイム切替） */}
              <div className="space-y-1 text-center">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-voice-soft px-3 py-0.5 text-[11px] font-bold text-voice-strong">
                  <ShieldCheck className="size-3.5 shrink-0" aria-hidden />
                  {hubCopy.heroBadge}
                </span>
                <h1
                  data-testid="hub-hero-title"
                  className="text-lg font-bold leading-snug text-balance text-ink sm:text-2xl"
                >
                  {hubCopy.heroTitle}
                </h1>
                <p className="text-[12px] leading-snug text-ink-2">
                  {hubCopy.heroSubtitle}
                </p>
              </div>

              {/* 6言語選択カード（1画面1箇所のガイドポップアップ付き・タップで自然に消える） */}
              <div className="space-y-1.5" data-testid="hub-top-language-hero">
                {!guideLanguageSelected && (
                  <div className="flex justify-center">
                    <FloatingGuideBadge
                      text={guideCopy.hubSelectLanguage}
                      testId="hub-language-guide"
                    />
                  </div>
                )}
                <LanguageSelector
                  className={spotlightCardClass(!guideLanguageSelected ? 'active' : 'default')}
                />
              </div>

              {/* 選択言語での開始ボタン（穏やかなリングパルス） */}
              <button
                type="button"
                data-testid="hub-card-triage"
                onClick={() => {
                  triggerHaptic('step');
                  setMode('wizard');
                  setWizardStep(0);
                }}
                className={buttonClass(
                  'primary',
                  'lg',
                  cx('w-full py-3.5 text-[15px] shadow-md', actionCueClass(true)),
                )}
              >
                <span>{hubCopy.startPrimaryBtn}</span>
                <ArrowRight className="size-5 shrink-0" aria-hidden />
              </button>
            </div>
          </div>
        )}

        {/* ==================== Step 0: AIマルチモーダル症状トリアージ専用画面 ==================== */}
        {mode === 'wizard' && wizardStep === 0 && (
          <Step0TriageView
            initialSymptoms={symptoms}
            onAiMeta={setLastAiMeta}
            onProceedToStep1={handleProceedFromStep0}
          />
        )}

        {/* ==================== Step 1: 受診条件（現在地GPS・希望エリア・希望日時）＆ 病院検索画面 ==================== */}
        {mode === 'wizard' && wizardStep === 1 && (
          <div className="flex-1" data-testid="wizard-step-1">
            <div className="mx-auto flex w-full max-w-md flex-col gap-4 px-4 py-5">
              {/* Step 1 見出し */}
              <div className="space-y-1">
                <h1 className="text-[18px] font-bold leading-snug text-ink">
                  {wizardCopy.step1Heading}
                </h1>
                <p className="text-[12px] leading-relaxed text-ink-2">
                  {wizardCopy.step1Subheading}
                </p>
              </div>

              {/* Step 0 判定結果の引き継ぎバッジ または Step 0 ショートカット */}
              {activeTriageResult ? (
                <div
                  data-testid="step1-grounding-badge"
                  className="space-y-1.5 rounded-xl border border-voice bg-voice-soft/65 p-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 rounded-full bg-voice px-2.5 py-0.5 text-[11px] font-bold text-on-voice">
                      <FileCheck2 className="size-3.5 shrink-0" aria-hidden />
                      <span>{phase1Copy.groundedBadgeLabel}</span>
                    </span>
                    <button
                      type="button"
                      data-testid="open-step0-triage-button"
                      onClick={() => {
                        triggerHaptic('tap');
                        setWizardStep(0);
                      }}
                      className="text-[11px] font-bold text-voice-strong underline hover:opacity-80"
                    >
                      Step 0
                    </button>
                  </div>
                  <p className="text-[12px] font-bold text-ink">
                    {wizardCopy.step1GroundingInheritedPrefix}{' '}
                    {activeTriageResult.recommended_department_user}
                    {activeTriageResult.grounded_protocols[0]
                      ? ` (${activeTriageResult.grounded_protocols[0].symptom_classification_user})`
                      : ''}
                  </p>
                </div>
              ) : (
                <button
                  type="button"
                  data-testid="open-step0-triage-button"
                  onClick={() => {
                    triggerHaptic('step');
                    setWizardStep(0);
                  }}
                  className="flex w-full items-center justify-between gap-2 rounded-xl border border-voice/60 bg-voice-soft/60 px-3.5 py-2.5 text-left text-[13px] font-bold text-voice-strong transition-colors hover:bg-voice-soft"
                >
                  <span className="flex items-center gap-1.5">
                    <Compass className="size-4 shrink-0" aria-hidden />
                    <span>{phase1Copy.step0CardTitle}</span>
                  </span>
                  <ArrowRight className="size-4 shrink-0" aria-hidden />
                </button>
              )}

              <DemoDataNotice side="user" />

              {/* 各画面1箇所のガイドポップアップ（エリア未選択時にGPS/駅選択を案内し、入力開始で自然に消える） */}
              {!area.trim() && (
                <div>
                  <FloatingGuideBadge
                    text={guideCopy.step1SelectArea}
                    testId="step1-area-guide"
                  />
                </div>
              )}

              {/* 現在地（GPS）・希望エリア（必須）＆ 出発地（任意） */}
              <section
                className={cx(
                  'space-y-2.5 rounded-xl border bg-surface p-4',
                  step1Errors.area
                    ? 'border-danger ring-2 ring-danger/25'
                    : cx('border-line', spotlightCardClass(!area.trim() ? 'active' : 'default')),
                )}
              >
                <div className="space-y-2">
                  <label
                    htmlFor="wizard-area"
                    className="flex flex-wrap items-center gap-2 text-[15px] font-bold text-ink"
                  >
                    <span>{wizardCopy.areaHeading}</span>
                    <FieldBadge required label={sharedCopy.requiredBadge} />
                  </label>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      data-testid="area-fill-example-button"
                      onClick={() => {
                        triggerHaptic('tap');
                        setArea(wizardCopy.areaExampleValue);
                        setOriginLocation(wizardCopy.originExampleValue);
                        setUsingGpsLocation(false);
                        setGpsStatus(null);
                        setStep1Errors((prev) => (prev.area ? { ...prev, area: false } : prev));
                        setValidationToast(null);
                      }}
                      className={buttonClass(
                        'secondary',
                        'md',
                        'min-h-9 shrink-0 px-3 py-1 text-[12px] whitespace-nowrap',
                      )}
                    >
                      <Wand2 className="size-3.5 shrink-0 text-voice-strong" aria-hidden />
                      <span>{wizardCopy.fillFieldExampleBtn}</span>
                    </button>
                    <button
                      type="button"
                      data-testid="use-gps-button"
                      disabled={isLocating}
                      aria-pressed={usingGpsLocation}
                      onClick={handleUseCurrentLocation}
                      className={cx(
                        'inline-flex min-h-9 shrink-0 items-center justify-center gap-1.5 rounded-lg border px-3 py-1 text-[12px] font-bold whitespace-nowrap transition-colors disabled:cursor-not-allowed disabled:opacity-60',
                        usingGpsLocation
                          ? 'border-voice bg-voice text-on-voice shadow-xs'
                          : 'border-line-strong bg-surface text-ink hover:border-voice/60 hover:bg-subtle',
                      )}
                    >
                      {isLocating ? (
                        <LoaderCircle className="size-3.5 shrink-0 animate-spin text-voice" aria-hidden />
                      ) : (
                        <LocateFixed
                          className={cx(
                            'size-3.5 shrink-0',
                            usingGpsLocation ? 'text-on-voice' : 'text-voice-strong',
                          )}
                          aria-hidden
                        />
                      )}
                      <span>{isLocating ? wizardCopy.locatingGpsBtn : wizardCopy.useGpsBtn}</span>
                    </button>
                  </div>
                </div>

                {/* 駅名・地域名のワンタップ入力例チップ（折り返し表示・省略なし・6言語連動・SVGアイコン1個のみ） */}
                <div className="flex flex-wrap gap-2" data-testid="area-preset-chips">
                  {wizardCopy.areaPresetChips.map((chip, idx) => {
                    const selected = !usingGpsLocation && area === chip;
                    return (
                      <button
                        key={chip}
                        type="button"
                        data-testid={`area-preset-chip-${idx}`}
                        aria-pressed={selected}
                        onClick={() => {
                          triggerHaptic('tap');
                          setArea(chip);
                          setUsingGpsLocation(false);
                          setGpsStatus(null);
                          setStep1Errors((prev) => (prev.area ? { ...prev, area: false } : prev));
                          setValidationToast(null);
                        }}
                        className={cx(
                          'inline-flex items-center justify-center gap-1.5 whitespace-normal text-left leading-snug rounded-full border px-3 py-1.5 text-[12px] font-bold transition-colors',
                          selected
                            ? 'border-voice bg-voice text-on-voice'
                            : 'border-line-strong bg-canvas text-ink-2 hover:border-voice hover:text-ink',
                        )}
                      >
                        <MapPin className="size-3 shrink-0" aria-hidden />
                        <span>{chip}</span>
                      </button>
                    );
                  })}
                </div>

                <input
                  id="wizard-area"
                  data-testid="wizard-area-input"
                  type="text"
                  value={area}
                  maxLength={100}
                  aria-invalid={step1Errors.area || undefined}
                  onChange={(event) => {
                    const val = event.target.value;
                    setArea(val);
                    setUsingGpsLocation(false);
                    if (val.trim()) {
                      setStep1Errors((prev) => (prev.area ? { ...prev, area: false } : prev));
                      setValidationToast(null);
                    }
                  }}
                  placeholder={wizardCopy.areaPlaceholder}
                  className={cx(
                    'min-h-11 w-full rounded-lg border bg-canvas px-3 text-base text-ink select-text placeholder:text-ink-2/70 focus:border-voice',
                    step1Errors.area ? 'border-danger ring-1 ring-danger/30' : 'border-line-strong',
                  )}
                />
                {step1Errors.area && (
                  <p
                    role="alert"
                    data-testid="step1-area-error"
                    className="text-[13px] font-bold text-danger"
                  >
                    {wizardCopy.step1AreaError}
                  </p>
                )}

                {!usingGpsLocation && (
                  <div className="space-y-1 pt-1">
                    <label
                      htmlFor="wizard-origin"
                      className="flex flex-wrap items-center gap-1.5 text-[12px] font-bold text-ink-2"
                    >
                      <Navigation className="size-3.5 shrink-0 text-voice-strong" aria-hidden />
                      <span>{wizardCopy.originLabel}</span>
                      <FieldBadge required={false} label={sharedCopy.optionalBadge} />
                    </label>
                    <input
                      id="wizard-origin"
                      data-testid="wizard-origin-input"
                      type="text"
                      value={originLocation}
                      maxLength={100}
                      onChange={(event) => setOriginLocation(event.target.value)}
                      placeholder={wizardCopy.originPlaceholder}
                      className="min-h-10 w-full rounded-lg border border-line-strong bg-canvas px-3 text-base text-ink select-text placeholder:text-ink-2/70 focus:border-voice"
                    />
                  </div>
                )}
                {gpsStatus && (
                  <p data-testid="gps-status-message" className="text-[12px] text-ink-2">
                    {gpsStatus}
                  </p>
                )}
              </section>

              {/* 3. 受診希望タイミング（必須：最短 / 今日中 / 曜日指定）＆ 第1〜第3希望日時候補 */}
              {!preferredSlots[0].trim() && (
                <div>
                  <FloatingGuideBadge
                    text={guideCopy.step1SelectTiming}
                    testId="step1-timing-guide"
                  />
                </div>
              )}

              <section
                data-testid="unified-preferred-timing-section"
                className={cx(
                  'space-y-3 rounded-xl border bg-surface p-4',
                  step1Errors.weekday || step1Errors.slot1
                    ? 'border-danger ring-2 ring-danger/25'
                    : cx(
                        'border-line',
                        spotlightCardClass(
                          Boolean(area.trim()) && !preferredSlots[0].trim() ? 'active' : 'default',
                        ),
                      ),
                )}
              >
                <div className="space-y-1">
                  <p className="flex flex-wrap items-center gap-1.5 text-[15px] font-bold text-ink">
                    <CalendarClock className="size-4 shrink-0 text-voice-strong" aria-hidden />
                    <span>{wizardCopy.timingHeading}</span>
                    <FieldBadge required label={sharedCopy.requiredBadge} />
                  </p>
                  <p className="text-[12px] text-ink-2">{wizardCopy.timingHint}</p>
                </div>

                {/* ワンタップ受診希望タイミング（最短 / 今日中 / 曜日指定） */}
                <div className="space-y-2 rounded-xl border border-line bg-subtle/60 p-2.5">
                  <div className="grid grid-cols-3 gap-1.5">
                    <button
                      type="button"
                      data-testid="time-filter-earliest"
                      aria-pressed={smartTimeFilter === 'earliest'}
                      onClick={() => handleSelectStep1Timing('earliest')}
                      className={cx(
                        'min-h-9 rounded-lg border px-2 py-1 text-[12px] font-bold transition-colors',
                        smartTimeFilter === 'earliest'
                          ? 'border-voice bg-voice text-on-voice shadow-2xs'
                          : 'border-line-strong bg-surface text-ink hover:border-voice',
                      )}
                    >
                      {phase1Copy.filterEarliest}
                    </button>
                    <button
                      type="button"
                      data-testid="time-filter-today"
                      aria-pressed={smartTimeFilter === 'today'}
                      onClick={() => handleSelectStep1Timing('today')}
                      className={cx(
                        'min-h-9 rounded-lg border px-2 py-1 text-[12px] font-bold transition-colors',
                        smartTimeFilter === 'today'
                          ? 'border-voice bg-voice text-on-voice shadow-2xs'
                          : 'border-line-strong bg-surface text-ink hover:border-voice',
                      )}
                    >
                      {phase1Copy.filterToday}
                    </button>
                    <button
                      type="button"
                      data-testid="time-filter-weekday"
                      aria-pressed={smartTimeFilter === 'weekday'}
                      onClick={() => handleSelectStep1Timing('weekday', smartWeekday)}
                      className={cx(
                        'min-h-9 rounded-lg border px-2 py-1 text-[12px] font-bold transition-colors',
                        smartTimeFilter === 'weekday'
                          ? 'border-voice bg-voice text-on-voice shadow-2xs'
                          : 'border-line-strong bg-surface text-ink hover:border-voice',
                      )}
                    >
                      {phase1Copy.filterWeekday}
                    </button>
                  </div>

                  {smartTimeFilter === 'today' && (
                    <div className="space-y-2">
                      <p className="text-[11px] font-bold text-ink-2">
                        {wizardCopy.todayTimeBandLabel}
                      </p>
                      <div
                        data-testid="smart-today-timeband-chips"
                        className="grid grid-cols-3 gap-1.5"
                      >
                        {WEEKDAY_TIME_BANDS.map((band) => {
                          const active = smartTodayTimeBand === band;
                          return (
                            <button
                              key={band}
                              type="button"
                              data-testid={`today-timeband-${band}`}
                              aria-pressed={active}
                              onClick={() => {
                                triggerHaptic('tap');
                                setSmartTodayTimeBand(band);
                              }}
                              className={cx(
                                'min-h-8 rounded-lg border px-1.5 py-1 text-[11px] font-bold leading-tight transition-colors',
                                active
                                  ? 'border-voice bg-voice-soft text-voice-strong ring-1 ring-voice/50'
                                  : 'border-line-strong bg-surface text-ink hover:border-voice',
                              )}
                            >
                              {weekdayTimeBandLabels[band]}
                            </button>
                          );
                        })}
                      </div>
                      {(() => {
                        const todayBandLabel = buildTodayTimeBandLabel(
                          userLocale,
                          smartTodayTimeBand,
                        );
                        const alreadyAdded = preferredSlots.includes(todayBandLabel);
                        return (
                          <button
                            type="button"
                            data-testid="today-add-slot-button"
                            aria-pressed={alreadyAdded}
                            disabled={!alreadyAdded && !hasEmptyPreferredSlot}
                            onClick={() => {
                              triggerHaptic('tap');
                              const nextSlots = addPreferredSlot(
                                preferredSlots,
                                todayBandLabel,
                              );
                              setPreferredSlots(nextSlots);
                              if (nextSlots[0].trim()) {
                                setStep1Errors((prev) =>
                                  prev.slot1 ? { ...prev, slot1: false } : prev,
                                );
                                setValidationToast(null);
                              }
                            }}
                            className={cx(
                              'flex min-h-9 w-full items-center justify-center gap-1.5 rounded-lg border px-3 py-1.5 text-[12px] font-bold transition-colors disabled:opacity-45',
                              alreadyAdded
                                ? 'border-voice bg-voice text-on-voice shadow-2xs'
                                : 'border-voice/60 bg-surface text-voice-strong hover:bg-voice-soft',
                            )}
                          >
                            {alreadyAdded ? (
                              <Check className="size-3.5 shrink-0" aria-hidden />
                            ) : (
                              <Plus className="size-3.5 shrink-0" aria-hidden />
                            )}
                            <span>
                              {alreadyAdded
                                ? `${wizardCopy.weekdaySlotAddedBtn}（${todayBandLabel}）`
                                : wizardCopy.weekdayAddSlotBtn(todayBandLabel)}
                            </span>
                          </button>
                        );
                      })()}
                    </div>
                  )}

                  {smartTimeFilter === 'weekday' && (
                    <div className="space-y-2">
                      <div
                        data-testid="smart-weekday-chips"
                        className={cx(
                          'grid grid-cols-7 gap-1 rounded-lg p-1',
                          step1Errors.weekday && 'border border-danger bg-danger-soft/40',
                        )}
                      >
                        {WEEKDAY_CODES.map((dayCode, idx) => {
                          const active = smartWeekday === dayCode;
                          return (
                            <button
                              key={dayCode}
                              type="button"
                              data-testid={`weekday-chip-${dayCode}`}
                              aria-pressed={active}
                              onClick={() => handleSelectStep1Timing('weekday', dayCode)}
                              className={cx(
                                'min-h-8 rounded-lg border text-[12px] font-bold transition-colors',
                                active
                                  ? 'border-voice bg-voice text-on-voice'
                                  : 'border-line-strong bg-surface text-ink hover:border-voice',
                              )}
                            >
                              {phase1Copy.weekdays[idx]}
                            </button>
                          );
                        })}
                      </div>

                      <div className="space-y-1.5">
                        <p className="text-[11px] font-bold text-ink-2">
                          {wizardCopy.weekdayTimeBandLabel}
                        </p>
                        <div
                          data-testid="smart-weekday-timeband-chips"
                          className="grid grid-cols-3 gap-1.5"
                        >
                          {WEEKDAY_TIME_BANDS.map((band) => {
                            const active = smartWeekdayTimeBand === band;
                            return (
                              <button
                                key={band}
                                type="button"
                                data-testid={`weekday-timeband-${band}`}
                                aria-pressed={active}
                                onClick={() => {
                                  triggerHaptic('tap');
                                  setSmartWeekdayTimeBand(band);
                                  if (!smartWeekday) {
                                    setSmartWeekday('mon');
                                  }
                                  setStep1Errors((prev) =>
                                    prev.weekday ? { ...prev, weekday: false } : prev,
                                  );
                                }}
                                className={cx(
                                  'min-h-8 rounded-lg border px-1.5 py-1 text-[11px] font-bold leading-tight transition-colors',
                                  active
                                    ? 'border-voice bg-voice-soft text-voice-strong ring-1 ring-voice/50'
                                    : 'border-line-strong bg-surface text-ink hover:border-voice',
                                )}
                              >
                                {weekdayTimeBandLabels[band]}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {(() => {
                        const targetWeekday = smartWeekday ?? 'mon';
                        const combinedLabel = buildWeekdayTimeBandLabel(
                          userLocale,
                          targetWeekday,
                          smartWeekdayTimeBand,
                        );
                        const alreadyAdded = preferredSlots.includes(combinedLabel);
                        return (
                          <button
                            type="button"
                            data-testid="weekday-add-slot-button"
                            aria-pressed={alreadyAdded}
                            disabled={!alreadyAdded && !hasEmptyPreferredSlot}
                            onClick={() => {
                              triggerHaptic('tap');
                              if (!smartWeekday) {
                                setSmartWeekday(targetWeekday);
                              }
                              const nextSlots = addPreferredSlot(
                                preferredSlots,
                                combinedLabel,
                              );
                              setPreferredSlots(nextSlots);
                              setStep1Errors((prev) => ({
                                ...prev,
                                weekday: false,
                                ...(nextSlots[0].trim() ? { slot1: false } : {}),
                              }));
                              if (nextSlots[0].trim()) {
                                setValidationToast(null);
                              }
                            }}
                            className={cx(
                              'flex min-h-9 w-full items-center justify-center gap-1.5 rounded-lg border px-3 py-1.5 text-[12px] font-bold transition-colors disabled:opacity-45',
                              alreadyAdded
                                ? 'border-voice bg-voice text-on-voice shadow-2xs'
                                : 'border-voice/60 bg-surface text-voice-strong hover:bg-voice-soft',
                            )}
                          >
                            {alreadyAdded ? (
                              <Check className="size-3.5 shrink-0" aria-hidden />
                            ) : (
                              <Plus className="size-3.5 shrink-0" aria-hidden />
                            )}
                            <span>
                              {alreadyAdded
                                ? `${wizardCopy.weekdaySlotAddedBtn}（${combinedLabel}）`
                                : wizardCopy.weekdayAddSlotBtn(combinedLabel)}
                            </span>
                          </button>
                        );
                      })()}
                    </div>
                  )}

                  {step1Errors.weekday && (
                    <p
                      role="alert"
                      data-testid="step1-weekday-error"
                      className="text-[13px] font-bold text-danger"
                    >
                      {wizardCopy.step1WeekdayError}
                    </p>
                  )}

                  {isEarliestLocked && (
                    <p
                      data-testid="earliest-slot-lock-notice"
                      className="text-[11px] font-medium text-voice-strong"
                    >
                      {wizardCopy.earliestSlotLockNotice}
                    </p>
                  )}
                </div>

                {/* 日付ローリング＋午前/午後選択＋追加ボタン（第1〜第3希望へ順番追加） */}
                <div
                  data-testid="date-rolling-picker"
                  className="space-y-2 rounded-xl border border-line bg-subtle/50 p-2.5"
                >
                  <p className="text-[11px] font-bold text-ink-2">
                    {wizardCopy.dateRollingLabel}
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="flex items-center gap-1 rounded-lg border border-line-strong bg-surface p-0.5">
                      <button
                        type="button"
                        data-testid="rolling-date-prev"
                        aria-label={wizardCopy.dateRollingPrevAria}
                        disabled={isEarliestLocked || rollingDayOffset <= 0}
                        onClick={() => {
                          triggerHaptic('tap');
                          setRollingDayOffset((prev) => Math.max(0, prev - 1));
                        }}
                        className="inline-flex size-8 items-center justify-center rounded-md text-ink transition-colors hover:bg-canvas disabled:opacity-35"
                      >
                        <ChevronLeft className="size-4" aria-hidden />
                      </button>
                      <span
                        data-testid="rolling-date-display"
                        className="min-w-22 px-1.5 text-center text-[13px] font-bold text-ink tabular-nums"
                      >
                        {buildRollingDateDisplay(userLocale, rollingDayOffset)}
                      </span>
                      <button
                        type="button"
                        data-testid="rolling-date-next"
                        aria-label={wizardCopy.dateRollingNextAria}
                        disabled={isEarliestLocked || rollingDayOffset >= 30}
                        onClick={() => {
                          triggerHaptic('tap');
                          setRollingDayOffset((prev) => Math.min(30, prev + 1));
                        }}
                        className="inline-flex size-8 items-center justify-center rounded-md text-ink transition-colors hover:bg-canvas disabled:opacity-35"
                      >
                        <ChevronRight className="size-4" aria-hidden />
                      </button>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        data-testid="rolling-band-am"
                        aria-pressed={rollingTimeBand === 'am'}
                        disabled={isEarliestLocked}
                        onClick={() => {
                          triggerHaptic('tap');
                          setRollingTimeBand('am');
                        }}
                        className={cx(
                          'min-h-9 rounded-lg border px-2.5 py-1 text-[12px] font-bold transition-colors disabled:opacity-45',
                          rollingTimeBand === 'am'
                            ? 'border-voice bg-voice-soft text-voice-strong ring-1 ring-voice/50'
                            : 'border-line-strong bg-surface text-ink hover:border-voice',
                        )}
                      >
                        {wizardCopy.dateRollingAm}
                      </button>
                      <button
                        type="button"
                        data-testid="rolling-band-pm"
                        aria-pressed={rollingTimeBand === 'pm'}
                        disabled={isEarliestLocked}
                        onClick={() => {
                          triggerHaptic('tap');
                          setRollingTimeBand('pm');
                        }}
                        className={cx(
                          'min-h-9 rounded-lg border px-2.5 py-1 text-[12px] font-bold transition-colors disabled:opacity-45',
                          rollingTimeBand === 'pm'
                            ? 'border-voice bg-voice-soft text-voice-strong ring-1 ring-voice/50'
                            : 'border-line-strong bg-surface text-ink hover:border-voice',
                        )}
                      >
                        {wizardCopy.dateRollingPm}
                      </button>
                    </div>

                    <button
                      type="button"
                      data-testid="rolling-date-add-button"
                      disabled={isEarliestLocked || filledSlotCount >= 3 || !hasEmptyPreferredSlot}
                      onClick={() => {
                        triggerHaptic('tap');
                        const nextLabel = buildRollingDateSlotLabel(
                          userLocale,
                          rollingDayOffset,
                          rollingTimeBand,
                        );
                        const nextSlots = addPreferredSlot(preferredSlots, nextLabel);
                        setPreferredSlots(nextSlots);
                        if (nextSlots[0].trim()) {
                          setStep1Errors((prev) =>
                            prev.slot1 ? { ...prev, slot1: false } : prev,
                          );
                          setValidationToast(null);
                        }
                      }}
                      className={buttonClass(
                        'primary',
                        'md',
                        'min-h-9 shrink-0 px-3 py-1 text-[12px] font-bold whitespace-nowrap disabled:opacity-45',
                      )}
                    >
                      <Plus className="size-3.5 shrink-0" aria-hidden />
                      <span>{wizardCopy.dateRollingAddBtn}</span>
                    </button>
                  </div>
                </div>

                {/* 第1〜第3希望入力欄（右端の × でワンクリック削除＋上詰め） */}
                <div className="space-y-2">
                  {([0, 1, 2] as const).map((idx) => {
                    const hasValue = preferredSlots[idx].trim().length > 0;
                    const slotDisabled = isEarliestLocked && idx > 0;
                    return (
                      <div key={idx} className="space-y-1">
                        <div className="flex items-center gap-1.5">
                          <label
                            htmlFor={`wizard-preferred-slot-${idx}`}
                            className="w-20 shrink-0 text-[12px] font-bold text-ink-2"
                          >
                            {wizardCopy.slotChoiceLabels[idx]}
                          </label>
                          <input
                            id={`wizard-preferred-slot-${idx}`}
                            type="text"
                            data-testid={`preferred-slot-${idx}`}
                            value={preferredSlots[idx]}
                            maxLength={80}
                            disabled={slotDisabled}
                            aria-invalid={idx === 0 && step1Errors.slot1 ? true : undefined}
                            onChange={(event) => updateSlot(idx, event.target.value)}
                            placeholder={slotPresets[idx] ?? ''}
                            className={cx(
                              'min-h-10 min-w-0 flex-1 rounded-lg border bg-canvas px-3 text-base text-ink select-text placeholder:text-ink-2/60 focus:border-voice disabled:cursor-not-allowed disabled:opacity-50',
                              idx === 0 && step1Errors.slot1
                                ? 'border-danger ring-2 ring-danger/30'
                                : 'border-line-strong',
                            )}
                          />
                          <button
                            type="button"
                            data-testid={`clear-slot-${idx}`}
                            aria-label={wizardCopy.clearSlotAria(wizardCopy.slotChoiceLabels[idx])}
                            disabled={!hasValue || slotDisabled}
                            onClick={() => {
                              triggerHaptic('tap');
                              const next = removePreferredSlotAt(preferredSlots, idx);
                              setPreferredSlots(next);
                              if (
                                (idx === 0 && isEarliestLocked) ||
                                !next.some((s) => s.trim())
                              ) {
                                setSmartTimeFilter(null);
                              }
                            }}
                            className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg border border-line-strong bg-canvas text-ink-2 transition-colors hover:border-danger hover:bg-danger-soft hover:text-danger disabled:opacity-35"
                          >
                            <X className="size-4" aria-hidden />
                          </button>
                        </div>
                        {idx === 0 && step1Errors.slot1 && (
                          <p
                            role="alert"
                            data-testid="step1-slot1-error"
                            className="text-[13px] font-bold text-danger"
                          >
                            {wizardCopy.step1Slot1Error}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* 1. 主訴・具体的な要件（必須：Step 0 から自動引き継ぎ・微調整可能） */}
              <section
                className={cx(
                  'space-y-2.5 rounded-xl border bg-surface p-4',
                  step1Errors.symptoms
                    ? 'border-danger ring-2 ring-danger/25'
                    : 'border-line',
                )}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label
                    htmlFor="wizard-symptoms"
                    className="flex min-w-0 flex-wrap items-center gap-2 text-[15px] font-bold text-ink"
                  >
                    <span>{wizardCopy.symptomsLabel}</span>
                    <FieldBadge required label={sharedCopy.requiredBadge} />
                  </label>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      data-testid="step1-ai-polish-button"
                      disabled={!symptoms.trim() || isPolishingSymptoms}
                      title={!symptoms.trim() ? wizardCopy.polishEmptyTitle : undefined}
                      onClick={() => void handlePolishStep1Symptoms()}
                      className={buttonClass(
                        'secondary',
                        'md',
                        'min-h-9 shrink-0 px-2.5 py-1.5 text-[12px] whitespace-nowrap',
                      )}
                    >
                      {isPolishingSymptoms ? (
                        <LoaderCircle className="size-3.5 shrink-0 animate-spin text-voice" aria-hidden />
                      ) : (
                        <Sparkles className="size-3.5 shrink-0 text-voice-strong" aria-hidden />
                      )}
                      <span>
                        {isPolishingSymptoms ? wizardCopy.polishingLabel : wizardCopy.polishBtn}
                      </span>
                    </button>
                    <button
                      type="button"
                      data-testid="clinic-fill-example-button"
                      onClick={handleFillStep1Example}
                      className={buttonClass(
                        'accent',
                        'md',
                        'min-h-9 shrink-0 px-3 py-1.5 text-[12px] whitespace-nowrap',
                      )}
                    >
                      <Wand2 className="size-3.5 shrink-0" aria-hidden />
                      <span>{wizardCopy.fillExampleBtn}</span>
                    </button>
                  </div>
                </div>
                <textarea
                  id="wizard-symptoms"
                  rows={3}
                  value={symptoms}
                  maxLength={500}
                  aria-invalid={step1Errors.symptoms || undefined}
                  onChange={(event) => {
                    const val = event.target.value;
                    setSymptoms(val);
                    if (!hasManuallyPickedDept) {
                      const autoDept = inferDepartmentChoiceFromSymptoms(val);
                      if (autoDept) {
                        setPreferredDepartment(autoDept);
                      }
                    }
                    if (val.trim()) {
                      setStep1Errors((prev) =>
                        prev.symptoms ? { ...prev, symptoms: false } : prev,
                      );
                      setValidationToast(null);
                    }
                  }}
                  placeholder={wizardCopy.symptomsPlaceholder}
                  className={cx(
                    'w-full resize-none rounded-lg border bg-canvas px-3 py-2.5 text-base leading-relaxed text-ink select-text placeholder:text-ink-2/70 focus:border-voice',
                    step1Errors.symptoms
                      ? 'border-danger ring-1 ring-danger/30'
                      : 'border-line-strong',
                  )}
                />
                {symptoms.length > 0 && (
                  <div className="flex justify-end">
                    <button
                      type="button"
                      data-testid="step1-clear-symptoms-button"
                      onClick={() => {
                        triggerHaptic('tap');
                        setSymptoms('');
                        setHasManuallyPickedDept(false);
                      }}
                      className="inline-flex min-h-8 items-center gap-1 rounded-md border border-line bg-canvas px-2.5 py-1 text-[12px] font-bold text-ink-2 hover:border-line-strong hover:text-ink"
                    >
                      <X className="size-3.5 shrink-0" aria-hidden />
                      <span>{sharedCopy.clearInputBtn}</span>
                    </button>
                  </div>
                )}
                {step1Errors.symptoms && (
                  <p
                    role="alert"
                    data-testid="step1-symptoms-error"
                    className="text-[13px] font-bold text-danger"
                  >
                    {wizardCopy.step1SymptomsError}
                  </p>
                )}
              </section>

              {/* 2. 希望する診療科チップ（必須：Step 0 推奨診療科を引き継ぎ・6言語連動） */}
              <section className="space-y-2.5 rounded-xl border border-line bg-surface p-4">
                <p className="flex flex-wrap items-center gap-2 text-[15px] font-bold text-ink">
                  <span>{wizardCopy.deptHeading}</span>
                  <FieldBadge required label={sharedCopy.requiredBadge} />
                </p>
                <div
                  role="radiogroup"
                  aria-label={wizardCopy.deptAria}
                  className="flex flex-wrap gap-2"
                >
                  {DEPARTMENT_OPTIONS.map((dept) => {
                    const checked = preferredDepartment === dept.id;
                    const label =
                      DEPARTMENT_LABELS_5[dept.id]?.[userLocale] ??
                      (isNonJa ? dept.labelEn : dept.labelJa);
                    return (
                      <button
                        key={dept.id}
                        type="button"
                        role="radio"
                        aria-checked={checked}
                        data-testid={`dept-chip-${dept.id}`}
                        onClick={() => {
                          triggerHaptic('tap');
                          setPreferredDepartment(dept.id);
                          setHasManuallyPickedDept(dept.id !== 'ai_auto');
                        }}
                        className={cx(
                          'min-h-10 rounded-full border px-3.5 py-1.5 text-[13px] font-bold transition-colors',
                          checked
                            ? 'border-voice bg-voice text-on-voice'
                            : 'border-line-strong bg-canvas text-ink hover:border-voice',
                        )}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* 必須入力がすべて揃ったときのみ穏やかなリングパルス */}
              <button
                type="button"
                data-testid="wizard-step1-next"
                disabled={isSearchingClinics}
                onClick={() => void handleStep1Next()}
                className={buttonClass(
                  'primary',
                  'lg',
                  cx('w-full', actionCueClass(isStep1Valid && !isSearchingClinics)),
                )}
              >
                {isSearchingClinics ? (
                  <>
                    <LoaderCircle className="size-5 shrink-0 animate-spin" aria-hidden />
                    <span>{wizardCopy.searchingClinicsBtn}</span>
                  </>
                ) : (
                  <>
                    <span>{wizardCopy.searchClinicsBtn}</span>
                    <ArrowRight className="size-5 shrink-0" aria-hidden />
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {/* ==================== Step 2: スマート病院検索・選定（Step 1 の希望条件を自動引き継ぎ） ==================== */}
        {mode === 'wizard' && wizardStep === 2 && (
          <div className="flex-1" data-testid="wizard-step-2">
            <div className="mx-auto flex w-full max-w-md flex-col gap-4 px-4 py-5">
              {/* Step 0 公的プロトコル・グラウンディング根拠バッジ */}
              {activeTriageResult && (
                <div
                  data-testid="step2-grounding-badge"
                  className="space-y-1.5 rounded-xl border border-voice bg-voice-soft/60 p-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <span className="inline-flex items-center gap-1 rounded-full bg-voice px-2.5 py-0.5 text-[11px] font-bold text-on-voice">
                      <FileCheck2 className="size-3.5 shrink-0" aria-hidden />
                      <span>{phase1Copy.groundedBadgeLabel}</span>
                    </span>
                    {placesSource && (
                      <span
                        data-testid="step2-places-source-badge"
                        className="rounded-md border border-line bg-surface px-2 py-0.5 text-[10px] font-bold text-ink-2"
                      >
                        {placesSource === 'google_places'
                          ? wizardCopy.placesSourceGoogle
                          : wizardCopy.placesSourceMock}
                      </span>
                    )}
                  </div>
                  <p className="text-[12px] font-bold text-ink">
                    {phase1Copy.officialProtocolSourceTitle}
                  </p>
                  {activeTriageResult.grounded_protocols.map((p) => (
                    <p key={p.symptom_code} className="text-[12px] font-bold text-voice-strong">
                      {p.symptom_classification_user}
                    </p>
                  ))}
                  <OfficialProtocolLinks compact testIdPrefix="step2-source" />
                </div>
              )}

              {/* Step 1 の整理サマリー ＋ 引き継がれた希望タイミング表示 */}
              {searchResult && (
                <section className="space-y-2 rounded-xl border border-line bg-surface p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-[12px] font-bold text-voice-strong">
                      {wizardCopy.organizedSummaryBadge}
                    </p>
                    <span
                      data-testid="step2-inherited-timing-badge"
                      className="inline-flex items-center gap-1 rounded-full border border-voice/40 bg-voice-soft px-2.5 py-0.5 text-[11px] font-bold text-voice-strong"
                    >
                      <Clock className="size-3 shrink-0" aria-hidden />
                      <span>
                        {preferredSlots.find((s) => s.trim())
                          ? localizePreferredSlot(
                              preferredSlots.find((s) => s.trim())!,
                              userLocale,
                            )
                          : buildSlotLabelForTimeFilter(
                              userLocale,
                              smartTimeFilter ?? 'earliest',
                              smartWeekday ?? undefined,
                              smartTimeFilter === 'weekday'
                                ? smartWeekdayTimeBand
                                : smartTimeFilter === 'today'
                                  ? smartTodayTimeBand
                                  : undefined,
                            )}
                      </span>
                    </span>
                  </div>
                  <p className="text-[14px] font-bold leading-snug text-ink">
                    {isNonJa && searchResult.organizedSymptomsEn
                      ? searchResult.organizedSymptomsEn
                      : searchResult.organizedSymptoms}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {searchResult.recommendedDepartments.map((dept) => (
                      <span
                        key={dept}
                        className="rounded-full bg-voice-soft px-2.5 py-0.5 text-[12px] font-bold text-voice-strong"
                      >
                        {wizardCopy.recommendedPrefix(dept)}
                      </span>
                    ))}
                  </div>
                  <p className="text-[12px] leading-relaxed text-ink-2">
                    {searchResult.urgencyNote}
                  </p>
                </section>
              )}

              <div>
                <FloatingGuideBadge
                  text={guideCopy.step2SelectClinic}
                  testId="step2-clinic-guide"
                />
              </div>

              {/* 実在クリニック候補（取得成功時は先頭に安全サンドボックス安心バナーを表示し、Mock Clinic はフォールバック専用） */}
              {(() => {
                const rawClinics = searchResult?.clinics ?? [SANDBOX_CLINIC];
                const realGoogleClinics =
                  placesSource === 'google_places'
                    ? rawClinics.filter((clinic) => !clinic.isSandbox)
                    : [];
                const hasRealGoogleClinics = realGoogleClinics.length > 0;
                const visibleClinics = hasRealGoogleClinics
                  ? realGoogleClinics
                  : rawClinics.length > 0
                    ? rawClinics
                    : [SANDBOX_CLINIC];

                return (
                  <div
                    id="step2-clinic-list"
                    data-testid="step2-clinic-list"
                    className="space-y-3"
                  >
                    {hasRealGoogleClinics && (
                      <div
                        role="status"
                        data-testid="step2-safe-sandbox-banner"
                        className="rounded-xl border border-voice/40 bg-voice-soft/80 px-3 py-2 text-[12px] font-bold leading-snug text-voice-strong"
                      >
                        {wizardCopy.safeSandboxBanner}
                      </div>
                    )}

                    {visibleClinics.map((clinic, clinicIdx) => {
                      const isLocalizedSandbox =
                        Boolean(clinic.isSandbox) &&
                        userLocale !== 'ja-JP' &&
                        userLocale !== 'en-US';
                      const displayName = isLocalizedSandbox
                        ? wizardCopy.sandboxName
                        : isNonJa && clinic.nameEn
                          ? clinic.nameEn
                          : clinic.name;
                      const displayDepts = isLocalizedSandbox
                        ? wizardCopy.sandboxDepts
                        : isNonJa && clinic.departmentsEn
                          ? clinic.departmentsEn
                          : clinic.departments;
                      const rawDisplayAddress = isLocalizedSandbox
                        ? wizardCopy.sandboxAddress
                        : isNonJa && clinic.addressEn
                          ? clinic.addressEn
                          : clinic.address;
                      const displayAddress = isNonJa
                        ? formatAddressFloorForLocale(rawDisplayAddress, userLocale)
                        : rawDisplayAddress;
                      const rawDisplayDistance = isLocalizedSandbox
                        ? wizardCopy.sandboxDistance
                        : isNonJa && clinic.distanceNoteEn
                          ? clinic.distanceNoteEn
                          : clinic.distanceNote;
                      const displayDistance = dedupeProximityText(rawDisplayDistance);
                      const rawDisplayReason = isLocalizedSandbox
                        ? wizardCopy.sandboxReason
                        : isNonJa && clinic.matchReasonEn
                          ? clinic.matchReasonEn
                          : clinic.matchReason;
                      const displayReason = rawDisplayReason
                        ? dedupeProximityText(rawDisplayReason)
                        : rawDisplayReason;
                      const displayHours =
                        clinic.isSandbox && userLocale !== 'ja-JP'
                          ? wizardCopy.sandboxHours
                          : clinic.hours;
                      const displayFeatures =
                        clinic.isSandbox && userLocale !== 'ja-JP'
                          ? wizardCopy.sandboxFeatures
                          : clinic.features;
                      const displayPhone =
                        clinic.isSandbox && userLocale !== 'ja-JP' && clinic.phone
                          ? `03-0000-0000 (${wizardCopy.noRealCallDetail})`
                          : clinic.phone;
                      const isPrimaryCard =
                        Boolean(clinic.isSandbox) || (hasRealGoogleClinics && clinicIdx === 0);

                      return (
                        <div
                          key={clinic.id}
                          data-testid={
                            clinic.isSandbox ? 'sandbox-clinic-card' : `clinic-card-${clinic.id}`
                          }
                          className={cx(
                            'space-y-2.5 rounded-2xl border-2 p-4 transition-colors',
                            clinic.isSandbox
                              ? cx('border-voice bg-voice-soft/70 shadow-sm', spotlightCardClass('active'))
                              : 'border-line-strong bg-surface',
                          )}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="space-y-1">
                              {clinic.isSandbox && (
                                <span className="inline-flex items-center gap-1 rounded-full bg-voice px-2.5 py-0.5 text-[11px] font-bold text-on-voice">
                                  <Bot className="size-3" aria-hidden />
                                  {wizardCopy.pinnedSandboxBadge}
                                </span>
                              )}
                              <h2 className="text-[16px] font-bold leading-snug text-ink">
                                {displayName}
                              </h2>
                            </div>
                          </div>

                          <p className="text-[12px] font-medium text-ink-2">
                            {displayDepts.join(' / ')} ・ {displayDistance}
                          </p>

                          {/* 電話番号・住所・診察時間の明示表示 */}
                          <div className="space-y-1 rounded-xl border border-line bg-canvas/80 px-3 py-2 text-[12px] text-ink-2">
                            <p className="flex items-start gap-1.5">
                              <MapPin className="mt-0.5 size-3.5 shrink-0 text-voice-strong" aria-hidden />
                              <span className="select-text">
                                <strong className="text-ink">{phase1Copy.addressLabel}:</strong>{' '}
                                {displayAddress}
                              </span>
                            </p>
                            <p className="flex items-start gap-1.5">
                              <Clock className="mt-0.5 size-3.5 shrink-0 text-voice-strong" aria-hidden />
                              <span className="select-text">
                                <strong className="text-ink">{phase1Copy.hoursLabel}:</strong>{' '}
                                {displayHours}
                                {clinic.earliestSlotLabel ? ` · ${clinic.earliestSlotLabel}` : ''}
                              </span>
                            </p>
                            {displayPhone && (
                              <p
                                className="flex items-start gap-1.5"
                                data-testid={`clinic-phone-${clinic.id}`}
                              >
                                <Phone className="mt-0.5 size-3.5 shrink-0 text-voice-strong" aria-hidden />
                                <span className="select-text">
                                  <strong className="text-ink">{phase1Copy.phoneLabel}:</strong>{' '}
                                  {displayPhone}
                                </span>
                              </p>
                            )}
                          </div>

                          <div className="flex flex-wrap gap-1">
                            {displayFeatures.map((feat) => (
                              <span
                                key={feat}
                                className="rounded-md border border-line bg-canvas px-2 py-0.5 text-[11px] text-ink-2"
                              >
                                {feat}
                              </span>
                            ))}
                          </div>
                          <p className="text-[12px] leading-relaxed text-ink">{displayReason}</p>

                          {/* 2段構成（flex-col）＋ SVGアイコン1個のみのクリニック選択ボタン */}
                          <button
                            type="button"
                            data-testid={
                              clinic.isSandbox
                                ? 'select-sandbox-clinic-button'
                                : `select-clinic-${clinic.id}`
                            }
                            onClick={() => applyClinicSelectionToStep3(clinic, searchResult)}
                            className={buttonClass(
                              isPrimaryCard ? 'primary' : 'secondary',
                              'md',
                              cx(
                                'w-full flex-col gap-0.5 py-2.5 text-center',
                                actionCueClass(isPrimaryCard),
                              ),
                            )}
                          >
                            <span className="inline-flex items-center justify-center gap-1.5 text-[14px] font-bold leading-snug">
                              <span>
                                {clinic.isSandbox
                                  ? wizardCopy.selectSandboxMain
                                  : wizardCopy.selectRegularMain}
                              </span>
                              <ArrowRight className="size-4 shrink-0" aria-hidden />
                            </span>
                            <span
                              className={cx(
                                'text-[11px] font-medium leading-tight',
                                isPrimaryCard ? 'text-white/90' : 'text-ink-2',
                              )}
                            >
                              {wizardCopy.selectClinicSub}
                            </span>
                          </button>
                        </div>
                      );
                    })}
                  </div>
                );
              })()}
            </div>
          </div>
        )}

        {/* ==================== Step 3: 発信前の最終確認＆よく使う文 ==================== */}
        {mode === 'wizard' && wizardStep === 3 && (
          <div className="flex-1" data-testid="wizard-step-3">
            <div className="mx-auto flex w-full max-w-md flex-col gap-5 px-4 py-5">
              <Notice tone="neutral">{wizardCopy.preCallNotice}</Notice>

              <div
                className={cx(
                  'space-y-4 rounded-2xl border border-line bg-surface p-4',
                  spotlightCardClass('active'),
                )}
              >
                {/* 連絡先クリニック名（必須） */}
                <div className="space-y-1.5">
                  <label
                    htmlFor="wizard-partner-name"
                    className="flex flex-wrap items-center gap-2 text-[14px] font-bold text-ink"
                  >
                    <span>{wizardCopy.partnerNameLabel}</span>
                    <FieldBadge required label={sharedCopy.requiredBadge} />
                  </label>
                  <input
                    id="wizard-partner-name"
                    type="text"
                    value={partnerName}
                    maxLength={MAX_PARTNER_NAME_LENGTH}
                    aria-invalid={step3Errors.partnerName || undefined}
                    onChange={(event) => {
                      const val = event.target.value;
                      setPartnerName(val);
                      if (val.trim()) {
                        setStep3Errors((prev) =>
                          prev.partnerName ? { ...prev, partnerName: false } : prev,
                        );
                        setValidationToast(null);
                      }
                    }}
                    className={cx(
                      'min-h-11 w-full rounded-lg border bg-canvas px-3.5 text-base text-ink select-text focus:border-voice',
                      step3Errors.partnerName
                        ? 'border-danger ring-1 ring-danger/30'
                        : 'border-line-strong',
                    )}
                  />
                  {step3Errors.partnerName && (
                    <p
                      role="alert"
                      data-testid="step3-partner-error"
                      className="text-[13px] font-bold text-danger"
                    >
                      {wizardCopy.step3PartnerError}
                    </p>
                  )}
                </div>

                {/* 最初に伝える用件（必須：自動生成＋編集可能） */}
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label
                      htmlFor="wizard-intent"
                      className="flex flex-wrap items-center gap-2 text-[14px] font-bold text-ink"
                    >
                      <span>{wizardCopy.openingMsgLabel}</span>
                      <FieldBadge required label={sharedCopy.requiredBadge} />
                    </label>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        data-testid="step3-ai-polish-button"
                        disabled={!intent.trim() || isPolishingIntent}
                        title={!intent.trim() ? wizardCopy.intentPolishEmptyTitle : undefined}
                        onClick={() => void handlePolishStep3Intent()}
                        className={buttonClass(
                          'secondary',
                          'md',
                          'min-h-8 shrink-0 px-2.5 py-1 text-[12px] whitespace-nowrap',
                        )}
                      >
                        {isPolishingIntent ? (
                          <LoaderCircle className="size-3.5 shrink-0 animate-spin text-voice" aria-hidden />
                        ) : (
                          <Sparkles className="size-3.5 shrink-0 text-voice-strong" aria-hidden />
                        )}
                        <span>
                          {isPolishingIntent ? wizardCopy.polishingLabel : wizardCopy.polishBtn}
                        </span>
                      </button>
                      <button
                        type="button"
                        data-testid="setup-fill-example-button"
                        onClick={handleFillStep3Example}
                        className={buttonClass(
                          'accent',
                          'md',
                          'min-h-8 shrink-0 px-2.5 py-1 text-[12px] whitespace-nowrap',
                        )}
                      >
                        <Wand2 className="size-3.5 shrink-0" aria-hidden />
                        <span>{wizardCopy.fillExampleBtn}</span>
                      </button>
                    </div>
                  </div>
                  <textarea
                    id="wizard-intent"
                    rows={4}
                    value={intent}
                    maxLength={MAX_PATIENT_TEXT_LENGTH}
                    aria-invalid={step3Errors.intent || undefined}
                    onChange={(event) => {
                      const val = event.target.value;
                      setHasManuallyEditedIntent(true);
                      setIntent(val);
                      if (val.trim()) {
                        setStep3Errors((prev) =>
                          prev.intent ? { ...prev, intent: false } : prev,
                        );
                        setValidationToast(null);
                      }
                    }}
                    placeholder={wizardCopy.openingMsgPlaceholder}
                    className={cx(
                      'w-full resize-none rounded-lg border bg-canvas px-3.5 py-2.5 text-base leading-relaxed text-ink select-text focus:border-voice',
                      step3Errors.intent
                        ? 'border-danger ring-1 ring-danger/30'
                        : 'border-line-strong',
                    )}
                  />
                  {intent.length > 0 && (
                    <div className="flex justify-end">
                      <button
                        type="button"
                        data-testid="step3-clear-intent-button"
                        onClick={() => {
                          triggerHaptic('tap');
                          setHasManuallyEditedIntent(true);
                          setIntent('');
                        }}
                        className="inline-flex min-h-8 items-center gap-1 rounded-md border border-line bg-canvas px-2.5 py-1 text-[12px] font-bold text-ink-2 hover:border-line-strong hover:text-ink"
                      >
                        <X className="size-3.5 shrink-0" aria-hidden />
                        <span>{sharedCopy.clearInputBtn}</span>
                      </button>
                    </div>
                  )}
                  {step3Errors.intent && (
                    <p
                      role="alert"
                      data-testid="step3-intent-error"
                      className="text-[13px] font-bold text-danger"
                    >
                      {wizardCopy.step3IntentError}
                    </p>
                  )}
                </div>

                {/* 日本語読み上げプレビュー（病院受付への読み上げは常に日本語 ja-JP） */}
                {japaneseGreetingPreview && (
                  <div
                    data-testid="greeting-preview"
                    className="space-y-1 rounded-xl border border-line bg-subtle px-3.5 py-2.5"
                  >
                    <p className="text-[12px] font-bold text-ink-2">
                      {wizardCopy.jpGreetingPreviewLabel}
                    </p>
                    <p className="text-[14px] leading-relaxed text-ink">
                      {japaneseGreetingPreview}
                    </p>
                  </div>
                )}

                {/* 読み上げの声 */}
                <div className="space-y-1.5">
                  <p className="text-[14px] font-bold text-ink">
                    {wizardCopy.readingVoiceLabel}
                  </p>
                  <div
                    role="radiogroup"
                    aria-label={wizardCopy.readingVoiceLabel}
                    className="grid grid-cols-2 gap-2"
                  >
                    {SPEECH_VOICES.map((option) => {
                      const checked = voice === option;
                      return (
                        <button
                          key={option}
                          type="button"
                          role="radio"
                          aria-checked={checked}
                          onClick={() => setVoice(option)}
                          className={cx(
                            'min-h-10 rounded-lg border px-3 py-2 text-[14px] font-bold transition-colors',
                            checked
                              ? 'border-voice bg-voice-soft text-voice-strong'
                              : 'border-line-strong bg-canvas text-ink hover:border-voice',
                          )}
                        >
                          {getVoiceLabel(option, userLanguage, userLocale)}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {isStep3Valid && (
                  <div>
                    <FloatingGuideBadge
                      text={guideCopy.step3StartCall}
                      testId="step3-call-guide"
                    />
                  </div>
                )}

                {/* Step 4 通話開始ボタン */}
                <button
                  type="button"
                  data-testid="wizard-step3-start-call"
                  onClick={handleStartStep4Call}
                  className={buttonClass(
                    'primary',
                    'lg',
                    cx('w-full', actionCueClass(isStep3Valid)),
                  )}
                >
                  <Bot className="size-5 shrink-0" aria-hidden />
                  <span>{wizardCopy.startCallBtn}</span>
                </button>
              </div>

              {/* 折りたたみアコーディオン：よく使う文の登録（任意バッジ付き） */}
              <CustomPhrasesSection mode="setup" prominentConfirm />
            </div>
          </div>
        )}

        {/* ==================== Step 4: AI模擬クリニック通話＆予約完了アクション ==================== */}
        {mode === 'wizard' && wizardStep === 4 && (
          <div className="flex min-h-0 flex-1 flex-col" data-testid="wizard-step-4">
            <SandboxCallView
              intent={intent.trim()}
              japaneseGreeting={japaneseGreetingPreview ?? undefined}
              voice={voice}
              clinic={selectedClinic}
              clinicName={partnerName.trim() || resolveDisplayClinicName(selectedClinic)}
              symptomsMemo={symptoms.trim() || intent.trim()}
              preferredSlots={preferredSlots}
              departmentLabel={resolvedDepartmentLabel}
              originLocation={usingGpsLocation ? '' : originLocation}
              onAiMeta={setLastAiMeta}
              onPhaseChange={setSandboxPhase}
              onExit={handleExitWizardToHub}
            />
          </div>
        )}
      </main>
    </div>
  );
}

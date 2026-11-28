"use client";

import { useEffect, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  Bot,
  CalendarClock,
  CheckCircle2,
  Clock,
  Compass,
  FileCheck2,
  LoaderCircle,
  LocateFixed,
  MapPin,
  Navigation,
  Phone,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  Wand2,
} from 'lucide-react';
import { AppHeader, CallStatus } from '@/components/AppHeader';
import { CareAiModeBadge } from '@/components/CareAiModeBadge';
import { CustomPhrasesSection } from '@/components/CustomPhrases';
import { DemoDataNotice } from '@/components/DemoDataNotice';
import { FloatingGuideBadge } from '@/components/FloatingGuideBadge';
import { HomeHistorySection } from '@/components/HomeHistorySection';
import { LanguageSelector } from '@/components/LanguageSelector';
import { SameDayVisitPanel } from '@/components/SameDayVisitPanel';
import { SandboxCallView } from '@/components/SandboxCallView';
import { Step0TriageView } from '@/components/Step0TriageView';
import type { Step0ProceedPayload } from '@/components/Step0TriageView';
import { Notice, actionCueClass, buttonClass, cx, spotlightCardClass } from '@/components/ui';
import { useUserLanguage } from '@/contexts/UserLanguageContext';
import type { AiMeta } from '@/lib/aiMeta';
import {
  DEFAULT_SPEECH_VOICE,
  MAX_PATIENT_TEXT_LENGTH,
  SPEECH_VOICES,
  buildGreeting,
} from '@/lib/callProtocol';
import type { SpeechVoice } from '@/lib/callProtocol';
import { MAX_PARTNER_NAME_LENGTH } from '@/lib/callPurpose';
import { stopCareSpeech } from '@/lib/careSpeech';
import {
  getSavedReservationsSnapshot,
  getServerSavedReservationsSnapshot,
  subscribeSavedReservations,
} from '@/lib/careStorage';
import { CONSULT_PATH, SANDBOX_CLINIC } from '@/lib/careTypes';
import type {
  ClinicCandidate,
  ClinicSearchResult,
  DepartmentChoice,
} from '@/lib/careTypes';
import { commitPendingCustomPhrase } from '@/lib/customPhrases';
import { requestDraftPolish } from '@/lib/draftPolish';
import {
  getServerGuideLanguageSelectedSnapshot,
  hasGuideLanguageSelectedSnapshot,
  subscribeGuideStore,
} from '@/lib/guideStore';
import { triggerHaptic } from '@/lib/haptics';
import {
  ensureHomeHubReset,
  getHomeResetSnapshot,
  getServerHomeResetSnapshot,
  requestConsultReset,
  setTrackedHomeMode,
  subscribeHomeReset,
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
} from '@/lib/i18n';
import {
  getGuideCoachCopy,
  getHubCopy6,
  getWizardUiCopy,
} from '@/lib/multilingual6Copy';
import { WEEKDAY_CODES, buildSlotLabelForTimeFilter } from '@/lib/placesService';
import type { SmartPlacesResponse, TimeFilterMode, WeekdayCode } from '@/lib/placesService';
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
  const isEn = userLanguage === 'en';
  const phase1Copy = getPhase1Copy(userLocale);
  const hubCopy = getHubCopy6(userLocale);
  const guideCopy = getGuideCoachCopy(userLocale);
  const wizardCopy = getWizardUiCopy(userLocale);

  const guideLanguageSelected = useSyncExternalStore(
    subscribeGuideStore,
    hasGuideLanguageSelectedSnapshot,
    getServerGuideLanguageSelectedSnapshot,
  );

  const savedReservations = useSyncExternalStore(
    subscribeSavedReservations,
    getSavedReservationsSnapshot,
    getServerSavedReservationsSnapshot,
  );
  const latestReservation = savedReservations[0] ?? null;

  const [mode, setMode] = useState<HomeMode>('hub');
  const [wizardStep, setWizardStep] = useState<WizardStep>(1);
  const [step5AutoExpand, setStep5AutoExpand] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).get('step5') === '1';
  });

  useEffect(() => {
    setTrackedHomeMode(mode);
  }, [mode]);

  // Step 0 Grounded Triage state
  const [activeTriageResult, setActiveTriageResult] = useState<TriageEvaluationResult | null>(null);

  // Step 1 state (現在地GPS・希望エリア・受診希望タイミング・第1〜第3希望日時候補・主訴・診療科)
  const [symptoms, setSymptoms] = useState('');
  const [isPolishingSymptoms, setIsPolishingSymptoms] = useState(false);
  const [preferredDepartment, setPreferredDepartment] = useState<DepartmentChoice>('ai_auto');
  const [smartTimeFilter, setSmartTimeFilter] = useState<TimeFilterMode>('earliest');
  const [smartWeekday, setSmartWeekday] = useState<WeekdayCode>('mon');
  const [preferredSlots, setPreferredSlots] = useState<[string, string, string]>(['', '', '']);
  const [area, setArea] = useState('');
  const [originLocation, setOriginLocation] = useState('');
  const [usingGpsLocation, setUsingGpsLocation] = useState(false);
  const [gpsStatus, setGpsStatus] = useState<string | null>(null);
  const [isLocating, setIsLocating] = useState(false);
  const [lastAiMeta, setLastAiMeta] = useState<AiMeta | null>(null);

  // Step 2 Smart Places state
  const [isSearchingClinics, setIsSearchingClinics] = useState(false);
  const [searchResult, setSearchResult] = useState<ClinicSearchResult | null>(null);
  const [selectedClinic, setSelectedClinic] = useState<ClinicCandidate>(SANDBOX_CLINIC);
  const [placesSource, setPlacesSource] = useState<'google_places' | 'mock_fallback' | null>(null);

  // Step 3 state
  const [partnerName, setPartnerName] = useState('');
  const [intent, setIntent] = useState('');
  const [isPolishingIntent, setIsPolishingIntent] = useState(false);
  const [voice, setVoice] = useState<SpeechVoice>(DEFAULT_SPEECH_VOICE);

  const slotPresets = wizardCopy.slotPresets;

  const updateSlot = (index: 0 | 1 | 2, value: string) => {
    setPreferredSlots((prev) => {
      const next: [string, string, string] = [prev[0], prev[1], prev[2]];
      next[index] = value;
      return next;
    });
  };

  /** Step 1 の統合日時セクションで「⚡ 最短 / 📅 今日中 / 🗓️ 曜日指定」を選んだとき第1希望にも自動反映 */
  const handleSelectStep1Timing = (
    nextMode: TimeFilterMode,
    nextWeekday: WeekdayCode = smartWeekday,
  ) => {
    triggerHaptic('tap');
    setSmartTimeFilter(nextMode);
    setSmartWeekday(nextWeekday);
    const label = buildSlotLabelForTimeFilter(userLocale, nextMode, nextWeekday);
    updateSlot(0, label);
  };

  const handleFillStep1Example = () => {
    triggerHaptic('tap');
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
      setArea((prev) => prev || wizardCopy.gpsUnavailableFallbackArea);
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
    return isEn && clinic.nameEn ? clinic.nameEn : clinic.name;
  };

  const applyClinicSelectionToStep3 = (
    clinic: ClinicCandidate,
    resolvedSearch: ClinicSearchResult | null,
  ) => {
    triggerHaptic('step');
    setSelectedClinic(clinic);
    setPartnerName(resolveDisplayClinicName(clinic));

    const generatedIntent = buildWizardOpeningMessage({
      symptoms,
      department: preferredDepartment,
      preferredSlots,
      suggestedIntent: resolvedSearch?.suggestedIntent,
      lang: userLanguage,
      locale: userLocale,
    });
    setIntent(generatedIntent);
    setWizardStep(3);
  };

  const handleStep1Next = async () => {
    triggerHaptic('step');
    setIsSearchingClinics(true);
    const defaultSymptoms =
      userLocale === 'ja-JP' || userLocale === 'en-US'
        ? CARE_EXAMPLES[userLanguage].clinicSymptoms
        : CARE_EXAMPLES_5[userLocale].symptoms;
    const effectiveSymptoms = symptoms.trim() || defaultSymptoms;

    // 希望枠がすべて空欄の場合は、選択中のタイミング（最短/今日中/曜日指定）を第1希望として自動引き継ぎ
    const autoTimingSlot = buildSlotLabelForTimeFilter(
      userLocale,
      smartTimeFilter,
      smartWeekday,
    );
    const hasAnySlot = preferredSlots.some((s) => s.trim().length > 0);
    const effectiveSlotsTuple: [string, string, string] = hasAnySlot
      ? preferredSlots
      : [autoTimingSlot, '', ''];
    if (!hasAnySlot) {
      setPreferredSlots(effectiveSlotsTuple);
    }
    const cleanedSlots = effectiveSlotsTuple.map((s) => s.trim()).filter(Boolean);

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
        preferredDepartment === 'ai_auto' ? 'internal' : preferredDepartment;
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
          preferredSlots: effectiveSlotsTuple,
          lang: userLanguage,
          locale: userLocale,
        }),
        clinics: [SANDBOX_CLINIC],
        ai: { source: 'fallback', reason: 'not_configured' },
      };
    }

    // Step 1 で選んだ受診希望タイミング（最短 / 今日中 / 曜日指定）と希望エリアで /api/places のスマート病院絞り込みを統合適用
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
          timeFilter: smartTimeFilter,
          weekday: smartWeekday,
        }),
      });
      if (placesRes.ok) {
        const placesData = (await placesRes.json()) as Partial<SmartPlacesResponse>;
        if (Array.isArray(placesData.places) && placesData.places.length > 0) {
          setPlacesSource(
            placesData.source === 'google_places' ? 'google_places' : 'mock_fallback',
          );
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

    setLastAiMeta(resolved.ai);
    setSearchResult(resolved);
    setSelectedClinic(SANDBOX_CLINIC);
    setWizardStep(2);
  };

  /** Step 0 トリアージ完了後、独立した Step 1（現在地GPS・希望エリア・希望日時・病院検索条件）へ遷移 */
  const handleProceedFromStep0 = (payload: Step0ProceedPayload) => {
    triggerHaptic('step');
    setActiveTriageResult(payload.triage);
    setSymptoms(payload.symptomsText);
    setPreferredDepartment(payload.triage.department_choice);
    setLastAiMeta(payload.triage.ai);

    // まだ希望日時が未入力の場合は「⚡ 最短」ラベルを第1希望として初期セット（Step 1 で変更可能）
    if (!preferredSlots.some((s) => s.trim().length > 0)) {
      const defaultEarliest = buildSlotLabelForTimeFilter(
        userLocale,
        smartTimeFilter,
        smartWeekday,
      );
      setPreferredSlots([defaultEarliest, '', '']);
    }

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

    setIntent(
      buildWizardOpeningMessage({
        symptoms: symptoms.trim() || defaultSymptoms,
        department: preferredDepartment === 'ai_auto' ? 'internal' : preferredDepartment,
        preferredSlots: preferredSlots.some((s) => s.trim()) ? preferredSlots : defaultSlots,
        lang: userLanguage,
        locale: userLocale,
      }),
    );
  };

  const handleWizardBack = () => {
    if (wizardStep === 4) {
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
    if (wizardStep === 1 && activeTriageResult) {
      setWizardStep(0);
      return;
    }
    setMode('hub');
  };

  const handleExitWizardToHub = () => {
    stopCareSpeech();
    setMode('hub');
    setWizardStep(1);
  };

  const handleOpenStep5Simulation = () => {
    stopCareSpeech();
    setStep5AutoExpand(true);
    setMode('hub');
    setWizardStep(1);
  };

  // 病院受付へ読み上げる日本語グリーティング（医療通話の性質上ここは常に日本語 ja-JP・重複付与なし）
  const japaneseGreetingPreview = (() => {
    const trimmed = intent.trim();
    if (!trimmed) return null;
    if (userLocale === 'ja-JP' || hasKanaCharacters(trimmed)) {
      return buildGreeting(trimmed, 'medical');
    }
    const jaSymptomSummary =
      activeTriageResult?.objective_symptom_memo_ja ||
      searchResult?.organizedSymptoms ||
      '発熱と症状の相談';
    const jaPresets = getWizardUiCopy('ja-JP').slotPresets;
    const currentFilterLabelUser = buildSlotLabelForTimeFilter(
      userLocale,
      smartTimeFilter,
      smartWeekday,
    );
    const currentFilterLabelJa = buildSlotLabelForTimeFilter(
      'ja-JP',
      smartTimeFilter,
      smartWeekday,
    );
    const mappedJaSlots = preferredSlots
      .map((rawSlot) => {
        const s = rawSlot.trim();
        if (!s) return '';
        if (hasKanaCharacters(s)) return s;
        if (s === currentFilterLabelUser) return currentFilterLabelJa;
        const presetIdx = wizardCopy.slotPresets.findIndex((p) => p === s);
        if (presetIdx >= 0) return jaPresets[presetIdx] ?? currentFilterLabelJa;
        if (/earliest|au plus tôt|最早|가장 빠른/i.test(s)) {
          return buildSlotLabelForTimeFilter('ja-JP', 'earliest', smartWeekday);
        }
        if (/within today|today\b|今天之内|今日之內|오늘 중|aujourd’hui|aujourd'hui/i.test(s) && !/am|pm|上午|下午|朝早|下晝|오전|오후|matin|après-midi/i.test(s)) {
          return buildSlotLabelForTimeFilter('ja-JP', 'today', smartWeekday);
        }
        return currentFilterLabelJa;
      })
      .filter(Boolean);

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
    return buildGreeting(jaMessage, 'medical');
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
      if (polishedText) setIntent(polishedText);
    } finally {
      setIsPolishingIntent(false);
    }
  };

  return (
    <div className="flex h-dvh flex-col bg-canvas">
      <AppHeader
        showLocaleSwitcher={mode !== 'hub'}
        showGuideToggle
        compactOnMobile={mode === 'wizard' && wizardStep === 4}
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
              <CareAiModeBadge ai={lastAiMeta} compact />
            </div>
          ) : lastAiMeta ? (
            <CareAiModeBadge ai={lastAiMeta} compact />
          ) : undefined
        }
        actions={
          mode === 'wizard' ? (
            <Link
              href={CONSULT_PATH}
              onClick={() => requestConsultReset()}
              className={buttonClass('secondary', 'md', 'px-3 text-[12px] whitespace-nowrap')}
            >
              <Stethoscope className="size-4 shrink-0" aria-hidden />
              <span>{wizardCopy.headerConsultBtn}</span>
            </Link>
          ) : undefined
        }
      />

      {/* 予約ウィザード進行インジケーターバー（Step 0 / Step 1/4 〜 Step 4/4 ＋ 戻るボタン） */}
      {mode === 'wizard' && (
        <div className="shrink-0 border-b border-line bg-surface px-4 py-2.5">
          <div className="mx-auto flex w-full max-w-md flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                data-testid="wizard-back-button"
                onClick={handleWizardBack}
                className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-line-strong bg-canvas px-2.5 py-1 text-[13px] font-bold text-ink hover:bg-subtle"
              >
                <ArrowLeft className="size-4 shrink-0" aria-hidden />
                <span>
                  {wizardStep === 0 || (wizardStep === 1 && !activeTriageResult)
                    ? wizardCopy.backToHomeBtn
                    : wizardCopy.backBtn}
                </span>
              </button>
              <div className="text-right">
                <span
                  data-testid="wizard-step-indicator"
                  className="inline-flex items-center rounded-full bg-voice-soft px-2.5 py-0.5 text-[12px] font-bold text-voice-strong"
                >
                  {wizardStep === 0 ? 'Step 0' : `Step ${wizardStep}/4`}
                </span>
                <p className="mt-0.5 text-[11px] font-bold text-ink-2">
                  {wizardCopy.stepTitles[wizardStep]}
                </p>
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

      <main className="min-h-0 flex-1">
        {/* ==================== ファーストビュー：「あなたの言語」6言語カード（3×2）中心のシンプルスタート画面 ==================== */}
        {mode === 'hub' && (
          <div className="h-full overflow-y-auto" data-testid="home-hub">
            <div className="mx-auto flex min-h-full w-full max-w-md flex-col justify-center gap-5 px-4 py-6">
              {/* 画面中央メイン最上部：「あなたの言語 / Select Your Language」6言語カード（3×2グリッド） */}
              <div className="space-y-2" data-testid="hub-top-language-hero">
                {!guideLanguageSelected && (
                  <FloatingGuideBadge
                    text={guideCopy.hubSelectLanguage}
                    testId="hub-language-guide"
                  />
                )}
                <LanguageSelector
                  className={spotlightCardClass(!guideLanguageSelected ? 'active' : 'default')}
                />
              </div>

              {/* クリーンな見出し（選択言語に即座に同期） */}
              <div className="space-y-1.5 text-center">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-voice-soft px-3 py-1 text-[12px] font-bold text-voice-strong">
                  <ShieldCheck className="size-3.5 shrink-0" aria-hidden />
                  {hubCopy.heroBadge}
                </span>
                <h1
                  data-testid="hub-hero-title"
                  className="text-lg font-bold leading-snug text-balance text-ink sm:text-2xl"
                >
                  {hubCopy.heroTitle}
                </h1>
                <p className="text-[13px] leading-relaxed text-ink-2">
                  {hubCopy.heroSubtitle}
                </p>
              </div>

              {/* メイン進行CTA：「次へ：AI症状トリアージへ進む」（Step 0 へ一直線誘導） */}
              <div className="space-y-2">
                {guideLanguageSelected && (
                  <FloatingGuideBadge
                    text={guideCopy.hubChooseMode}
                    testId="hub-mode-guide"
                  />
                )}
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
                    cx(
                      'w-full py-4 text-[16px] shadow-md ring-2 ring-teal-400/35',
                      actionCueClass(true),
                    ),
                  )}
                >
                  <Compass className="size-5 shrink-0" aria-hidden />
                  <span>{hubCopy.startPrimaryBtn}</span>
                </button>
              </div>

              {/* 控えめなサブ導線（当日受診カード・対面診察モード・トリアージスキップ予約・履歴） */}
              <div
                data-testid="hub-sub-links"
                className="space-y-3 border-t border-line pt-4"
              >
                <p className="text-[11px] font-bold tracking-wide text-ink-2">
                  {hubCopy.startSubLinksLabel}
                </p>

                {/* 当日受診カードを開く（Step 5 ドック：デフォルト折りたたみ） */}
                <SameDayVisitPanel
                  reservation={latestReservation}
                  testId="hub-step5-dock"
                  defaultExpanded={step5AutoExpand}
                />

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <Link
                    href={CONSULT_PATH}
                    onClick={() => {
                      triggerHaptic('step');
                      requestConsultReset();
                    }}
                    data-testid="hub-card-consult"
                    className="flex min-h-11 items-center justify-between gap-2 rounded-xl border border-line-strong bg-surface px-3.5 py-2.5 text-left text-[12px] font-bold text-ink transition-colors hover:border-voice hover:bg-voice-soft"
                  >
                    <span className="line-clamp-2">{hubCopy.subConsultBtn}</span>
                    <ArrowRight className="size-4 shrink-0 text-voice-strong" aria-hidden />
                  </Link>

                  <button
                    type="button"
                    data-testid="hub-card-booking"
                    onClick={() => {
                      triggerHaptic('step');
                      setActiveTriageResult(null);
                      setMode('wizard');
                      setWizardStep(1);
                    }}
                    className="flex min-h-11 items-center justify-between gap-2 rounded-xl border border-line-strong bg-surface px-3.5 py-2.5 text-left text-[12px] font-bold text-ink transition-colors hover:border-voice hover:bg-voice-soft"
                  >
                    <span className="line-clamp-2">{hubCopy.subSkipBookingBtn}</span>
                    <ArrowRight className="size-4 shrink-0 text-voice-strong" aria-hidden />
                  </button>
                </div>

                {/* ローカル履歴（予約・受診件数と直近プレビュー） */}
                <HomeHistorySection
                  onStartRebooking={({ clinicName: name, symptomsMemo, originLocation: prevOrigin }) => {
                    triggerHaptic('step');
                    setSymptoms(symptomsMemo);
                    setPartnerName(name);
                    if (prevOrigin) setOriginLocation(prevOrigin);
                    setMode('wizard');
                    setWizardStep(1);
                  }}
                />
              </div>
            </div>
          </div>
        )}

        {/* ==================== Step 0: AIマルチモーダル症状トリアージ専用画面 ==================== */}
        {mode === 'wizard' && wizardStep === 0 && (
          <Step0TriageView
            initialSymptoms={symptoms}
            onProceedToStep1={handleProceedFromStep0}
          />
        )}

        {/* ==================== Step 1: 受診条件（現在地GPS・希望エリア・希望日時）＆ 病院検索画面 ==================== */}
        {mode === 'wizard' && wizardStep === 1 && (
          <div className="h-full overflow-y-auto" data-testid="wizard-step-1">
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
                      ? ` (${activeTriageResult.grounded_protocols[0].protocol_id})`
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

              {!symptoms.trim() && (
                <FloatingGuideBadge
                  text={guideCopy.step1EnterSymptoms}
                  testId="step1-symptoms-guide"
                />
              )}

              {/* 4 -> 上部配置で即アクセス可能にしつつラベル番号・testIdを完全維持：現在地（GPS）・希望エリア */}
              <section
                className={cx(
                  'space-y-2.5 rounded-xl border border-line bg-surface p-4',
                  spotlightCardClass(symptoms.trim() && !area.trim() ? 'active' : 'default'),
                )}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label htmlFor="wizard-area" className="text-[15px] font-bold text-ink">
                    {wizardCopy.areaHeading}
                  </label>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      data-testid="area-fill-example-button"
                      onClick={() => {
                        triggerHaptic('tap');
                        setArea(wizardCopy.areaExampleValue);
                        setOriginLocation(wizardCopy.originExampleValue);
                        setUsingGpsLocation(false);
                        setGpsStatus(null);
                      }}
                      className={buttonClass(
                        'secondary',
                        'md',
                        'min-h-9 shrink-0 px-2.5 py-1 text-[12px] whitespace-nowrap',
                      )}
                    >
                      <span>{wizardCopy.fillFieldExampleBtn}</span>
                    </button>
                    <button
                      type="button"
                      data-testid="use-gps-button"
                      disabled={isLocating}
                      onClick={handleUseCurrentLocation}
                      className={buttonClass(
                        'accent',
                        'md',
                        'min-h-9 shrink-0 px-3 py-1 text-[12px] whitespace-nowrap',
                      )}
                    >
                      {isLocating ? (
                        <LoaderCircle className="size-3.5 animate-spin text-voice" aria-hidden />
                      ) : (
                        <LocateFixed className="size-3.5 text-voice-strong" aria-hidden />
                      )}
                      <span>{wizardCopy.useGpsBtn}</span>
                    </button>
                  </div>
                </div>

                {/* 駅名・地域名のワンタップ入力例チップ（3駅横1行・6言語連動） */}
                <div className="grid grid-cols-3 gap-1.5" data-testid="area-preset-chips">
                  {wizardCopy.areaPresetChips.map((chip, idx) => {
                    const selected = area === chip;
                    return (
                      <button
                        key={chip}
                        type="button"
                        data-testid={`area-preset-chip-${idx}`}
                        onClick={() => {
                          triggerHaptic('tap');
                          setArea(chip);
                          setUsingGpsLocation(false);
                          setGpsStatus(null);
                        }}
                        className={cx(
                          'inline-flex items-center justify-center whitespace-nowrap rounded-full border px-2 py-1 text-[12px] font-bold transition-colors',
                          selected
                            ? 'border-voice bg-voice text-on-voice'
                            : 'border-line-strong bg-canvas text-ink-2 hover:border-voice hover:text-ink',
                        )}
                      >
                        📍 {chip}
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
                  onChange={(event) => {
                    setArea(event.target.value);
                    setUsingGpsLocation(false);
                  }}
                  placeholder={wizardCopy.areaPlaceholder}
                  className="min-h-11 w-full rounded-lg border border-line-strong bg-canvas px-3 text-[14px] text-ink placeholder:text-ink-2/70 focus:border-voice"
                />
                {!usingGpsLocation && (
                  <div className="space-y-1 pt-1">
                    <label
                      htmlFor="wizard-origin"
                      className="flex items-center gap-1.5 text-[12px] font-bold text-ink-2"
                    >
                      <Navigation className="size-3.5 shrink-0 text-voice-strong" aria-hidden />
                      <span>{wizardCopy.originLabel}</span>
                    </label>
                    <input
                      id="wizard-origin"
                      data-testid="wizard-origin-input"
                      type="text"
                      value={originLocation}
                      maxLength={100}
                      onChange={(event) => setOriginLocation(event.target.value)}
                      placeholder={wizardCopy.originPlaceholder}
                      className="min-h-10 w-full rounded-lg border border-line-strong bg-canvas px-3 text-[13px] text-ink placeholder:text-ink-2/70 focus:border-voice"
                    />
                  </div>
                )}
                {gpsStatus && (
                  <p data-testid="gps-status-message" className="text-[12px] text-ink-2">
                    {gpsStatus}
                  </p>
                )}
              </section>

              {/* 3. 受診希望タイミング（最短 / 今日中 / 曜日指定）＆ 第1〜第3希望日時候補 */}
              <section
                data-testid="unified-preferred-timing-section"
                className="space-y-3 rounded-xl border border-line bg-surface p-4"
              >
                <div className="space-y-1">
                  <p className="flex items-center gap-1.5 text-[15px] font-bold text-ink">
                    <CalendarClock className="size-4 shrink-0 text-voice-strong" aria-hidden />
                    <span>{wizardCopy.timingHeading}</span>
                  </p>
                  <p className="text-[12px] text-ink-2">{wizardCopy.timingHint}</p>
                </div>

                {/* ワンタップ受診希望タイミング（⚡ 最短 / 📅 今日中 / 🗓️ 曜日指定） */}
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

                  {smartTimeFilter === 'weekday' && (
                    <div
                      data-testid="smart-weekday-chips"
                      className="grid grid-cols-7 gap-1 pt-0.5"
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
                  )}
                </div>

                {/* クイック日時候補チップ（6言語完全同期） */}
                <div className="flex flex-wrap gap-1.5">
                  {slotPresets.map((preset) => {
                    const isUsed = preferredSlots.includes(preset);
                    return (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => {
                          if (isUsed) return;
                          triggerHaptic('tap');
                          const emptyIdx = preferredSlots.findIndex((s) => !s.trim());
                          const targetIdx = (emptyIdx >= 0 ? emptyIdx : 0) as 0 | 1 | 2;
                          updateSlot(targetIdx, preset);
                        }}
                        className={cx(
                          'rounded-full border px-2.5 py-1 text-[12px] font-bold transition-colors',
                          isUsed
                            ? 'border-voice/50 bg-voice-soft text-voice-strong'
                            : 'border-line-strong bg-canvas text-ink-2 hover:border-voice hover:text-ink',
                        )}
                      >
                        + {preset}
                      </button>
                    );
                  })}
                </div>

                {/* 第1〜第3希望入力欄 */}
                <div className="space-y-2">
                  {([0, 1, 2] as const).map((idx) => (
                    <label key={idx} className="flex items-center gap-2">
                      <span className="w-20 shrink-0 text-[12px] font-bold text-ink-2">
                        {wizardCopy.slotChoiceLabels[idx]}
                      </span>
                      <input
                        type="text"
                        data-testid={`preferred-slot-${idx}`}
                        value={preferredSlots[idx]}
                        maxLength={80}
                        onChange={(event) => updateSlot(idx, event.target.value)}
                        placeholder={slotPresets[idx] ?? ''}
                        className="min-h-10 min-w-0 flex-1 rounded-lg border border-line-strong bg-canvas px-3 text-[13px] text-ink placeholder:text-ink-2/60 focus:border-voice"
                      />
                    </label>
                  ))}
                </div>
              </section>

              {/* 1. 主訴・具体的な要件（Step 0 から自動引き継ぎ・微調整可能） */}
              <section
                className={cx(
                  'space-y-2.5 rounded-xl border border-line bg-surface p-4',
                  spotlightCardClass(!symptoms.trim() ? 'active' : 'default'),
                )}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label htmlFor="wizard-symptoms" className="min-w-0 text-[15px] font-bold text-ink">
                    {wizardCopy.symptomsLabel}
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
                        cx(
                          'min-h-9 shrink-0 px-3 py-1.5 text-[12px] whitespace-nowrap',
                          !symptoms.trim() && 'ring-2 ring-teal-300/60',
                          actionCueClass(!symptoms.trim()),
                        ),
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
                  onChange={(event) => setSymptoms(event.target.value)}
                  placeholder={wizardCopy.symptomsPlaceholder}
                  className="w-full resize-none rounded-lg border border-line-strong bg-canvas px-3 py-2.5 text-[15px] leading-relaxed text-ink placeholder:text-ink-2/70 focus:border-voice"
                />
              </section>

              {/* 2. 希望する診療科チップ（Step 0 推奨診療科を引き継ぎ・6言語連動） */}
              <section className="space-y-2.5 rounded-xl border border-line bg-surface p-4">
                <p className="text-[15px] font-bold text-ink">{wizardCopy.deptHeading}</p>
                <div
                  role="radiogroup"
                  aria-label={wizardCopy.deptAria}
                  className="flex flex-wrap gap-2"
                >
                  {DEPARTMENT_OPTIONS.map((dept) => {
                    const checked = preferredDepartment === dept.id;
                    const label =
                      DEPARTMENT_LABELS_5[dept.id]?.[userLocale] ??
                      (isEn ? dept.labelEn : dept.labelJa);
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

              {Boolean(symptoms.trim()) && !isSearchingClinics && (
                <FloatingGuideBadge
                  text={guideCopy.step1ProceedSearch}
                  testId="step1-next-guide"
                />
              )}

              <button
                type="button"
                data-testid="wizard-step1-next"
                disabled={isSearchingClinics}
                onClick={() => void handleStep1Next()}
                className={buttonClass(
                  'primary',
                  'lg',
                  cx('w-full', actionCueClass(Boolean(symptoms.trim()) && !isSearchingClinics)),
                )}
              >
                {isSearchingClinics ? (
                  <>
                    <LoaderCircle className="size-5 animate-spin" aria-hidden />
                    <span>{wizardCopy.searchingClinicsBtn}</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="size-5 shrink-0" aria-hidden />
                    <span>{wizardCopy.searchClinicsBtn}</span>
                    <ArrowRight className="size-4 shrink-0" aria-hidden />
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {/* ==================== Step 2: スマート病院検索・選定（Step 1 の希望条件を自動引き継ぎ） ==================== */}
        {mode === 'wizard' && wizardStep === 2 && (
          <div className="h-full overflow-y-auto" data-testid="wizard-step-2">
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
                      <span className="rounded-md border border-line bg-surface px-2 py-0.5 text-[10px] font-bold text-ink-2">
                        {placesSource === 'google_places'
                          ? 'Google Maps Places API'
                          : 'Smart Places Mock Fallback'}
                      </span>
                    )}
                  </div>
                  {activeTriageResult.grounded_protocols.map((p) => (
                    <p key={p.protocol_id} className="text-[12px] font-bold text-ink">
                      {p.protocol_id} · {p.protocol_source}
                    </p>
                  ))}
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
                        {preferredSlots.find((s) => s.trim()) ||
                          buildSlotLabelForTimeFilter(userLocale, smartTimeFilter, smartWeekday)}
                      </span>
                    </span>
                  </div>
                  <p className="text-[14px] font-bold leading-snug text-ink">
                    {isEn && searchResult.organizedSymptomsEn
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

              <FloatingGuideBadge
                text={guideCopy.step2SelectClinic}
                testId="step2-clinic-guide"
              />

              {/* 最上部固定：[審査・検証用] EchoBridge Care 模擬クリニック ＋ 参考クリニック候補 */}
              <div className="space-y-3">
                {(searchResult?.clinics ?? [SANDBOX_CLINIC]).map((clinic) => {
                  const isLocalizedSandbox =
                    Boolean(clinic.isSandbox) &&
                    userLocale !== 'ja-JP' &&
                    userLocale !== 'en-US';
                  const displayName = isLocalizedSandbox
                    ? wizardCopy.sandboxName
                    : isEn && clinic.nameEn
                      ? clinic.nameEn
                      : clinic.name;
                  const displayDepts = isLocalizedSandbox
                    ? wizardCopy.sandboxDepts
                    : isEn && clinic.departmentsEn
                      ? clinic.departmentsEn
                      : clinic.departments;
                  const displayAddress = isLocalizedSandbox
                    ? wizardCopy.sandboxAddress
                    : isEn && clinic.addressEn
                      ? clinic.addressEn
                      : clinic.address;
                  const displayDistance = isLocalizedSandbox
                    ? wizardCopy.sandboxDistance
                    : isEn && clinic.distanceNoteEn
                      ? clinic.distanceNoteEn
                      : clinic.distanceNote;
                  const displayReason = isLocalizedSandbox
                    ? wizardCopy.sandboxReason
                    : isEn && clinic.matchReasonEn
                      ? clinic.matchReasonEn
                      : clinic.matchReason;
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

                  return (
                    <div
                      key={clinic.id}
                      data-testid={clinic.isSandbox ? 'sandbox-clinic-card' : `clinic-card-${clinic.id}`}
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
                          <span>
                            <strong className="text-ink">{phase1Copy.addressLabel}:</strong>{' '}
                            {displayAddress}
                          </span>
                        </p>
                        <p className="flex items-start gap-1.5">
                          <Clock className="mt-0.5 size-3.5 shrink-0 text-voice-strong" aria-hidden />
                          <span>
                            <strong className="text-ink">{phase1Copy.hoursLabel}:</strong>{' '}
                            {displayHours}
                            {clinic.earliestSlotLabel ? ` · ${clinic.earliestSlotLabel}` : ''}
                          </span>
                        </p>
                        {displayPhone && (
                          <p className="flex items-start gap-1.5" data-testid={`clinic-phone-${clinic.id}`}>
                            <Phone className="mt-0.5 size-3.5 shrink-0 text-voice-strong" aria-hidden />
                            <span>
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

                      <button
                        type="button"
                        data-testid={
                          clinic.isSandbox
                            ? 'select-sandbox-clinic-button'
                            : `select-clinic-${clinic.id}`
                        }
                        onClick={() => applyClinicSelectionToStep3(clinic, searchResult)}
                        className={buttonClass(
                          clinic.isSandbox ? 'primary' : 'secondary',
                          'md',
                          cx(
                            'w-full text-[14px]',
                            clinic.isSandbox && 'ring-3 ring-teal-300/60',
                            actionCueClass(Boolean(clinic.isSandbox)),
                          ),
                        )}
                      >
                        <CheckCircle2 className="size-4 shrink-0" aria-hidden />
                        <span>
                          {clinic.isSandbox
                            ? wizardCopy.selectSandboxBtn
                            : wizardCopy.selectRegularClinicBtn}
                        </span>
                        {clinic.isSandbox && <ArrowRight className="size-4 shrink-0" aria-hidden />}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* ==================== Step 3: 発信前の最終確認＆よく使う文 ==================== */}
        {mode === 'wizard' && wizardStep === 3 && (
          <div className="h-full overflow-y-auto" data-testid="wizard-step-3">
            <div className="mx-auto flex w-full max-w-md flex-col gap-5 px-4 py-5">
              <Notice tone="neutral">{wizardCopy.preCallNotice}</Notice>

              <div
                className={cx(
                  'space-y-4 rounded-2xl border border-line bg-surface p-4',
                  spotlightCardClass('active'),
                )}
              >
                {/* 連絡先クリニック名 */}
                <div className="space-y-1.5">
                  <label htmlFor="wizard-partner-name" className="block text-[14px] font-bold text-ink">
                    {wizardCopy.partnerNameLabel}
                  </label>
                  <input
                    id="wizard-partner-name"
                    type="text"
                    value={partnerName}
                    maxLength={MAX_PARTNER_NAME_LENGTH}
                    onChange={(event) => setPartnerName(event.target.value)}
                    className="min-h-11 w-full rounded-lg border border-line-strong bg-canvas px-3.5 text-[15px] text-ink focus:border-voice"
                  />
                </div>

                {/* 最初に伝える用件（自動生成＋編集可能・重複付与なし） */}
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label htmlFor="wizard-intent" className="text-[14px] font-bold text-ink">
                      {wizardCopy.openingMsgLabel}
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
                          cx(
                            'min-h-8 shrink-0 px-2.5 py-1 text-[12px] whitespace-nowrap',
                            actionCueClass(!intent.trim()),
                          ),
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
                    onChange={(event) => setIntent(event.target.value)}
                    placeholder={wizardCopy.openingMsgPlaceholder}
                    className="w-full resize-none rounded-lg border border-line-strong bg-canvas px-3.5 py-2.5 text-[15px] leading-relaxed text-ink focus:border-voice"
                  />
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

                {Boolean(intent.trim()) && (
                  <FloatingGuideBadge
                    text={guideCopy.step3StartCall}
                    testId="step3-call-guide"
                  />
                )}

                {/* Step 4 通話開始ボタン */}
                <button
                  type="button"
                  data-testid="wizard-step3-start-call"
                  disabled={!intent.trim()}
                  onClick={() => {
                    triggerHaptic('step');
                    commitPendingCustomPhrase(userLanguage, userLocale);
                    setWizardStep(4);
                  }}
                  className={buttonClass(
                    'primary',
                    'lg',
                    cx('w-full', actionCueClass(Boolean(intent.trim()))),
                  )}
                >
                  <Bot className="size-5 shrink-0" aria-hidden />
                  <span>{wizardCopy.startCallBtn}</span>
                </button>
              </div>

              {/* 折りたたみアコーディオン：よく使う文の登録（任意） */}
              <CustomPhrasesSection mode="setup" prominentConfirm />
            </div>
          </div>
        )}

        {/* ==================== Step 4: AI模擬クリニック通話＆予約完了アクション ==================== */}
        {mode === 'wizard' && wizardStep === 4 && (
          <div className="h-full" data-testid="wizard-step-4">
            <SandboxCallView
              intent={
                intent.trim() ||
                buildWizardOpeningMessage({
                  symptoms,
                  department: preferredDepartment,
                  preferredSlots,
                  lang: userLanguage,
                  locale: userLocale,
                })
              }
              voice={voice}
              clinic={selectedClinic}
              symptomsMemo={symptoms.trim() || intent.trim()}
              preferredSlots={preferredSlots}
              departmentLabel={resolvedDepartmentLabel}
              originLocation={usingGpsLocation ? '' : originLocation}
              onAiMeta={setLastAiMeta}
              onExit={handleExitWizardToHub}
              onOpenStep5Simulation={handleOpenStep5Simulation}
            />
          </div>
        )}
      </main>
    </div>
  );
}

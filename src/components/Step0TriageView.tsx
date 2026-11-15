"use client";

import { useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Camera,
  CheckCircle2,
  FileCheck2,
  LoaderCircle,
  MapPin,
  Navigation,
  PhoneCall,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trash2,
  Wand2,
} from 'lucide-react';
import { useUserLanguage } from '@/contexts/UserLanguageContext';
import { SANDBOX_CLINIC } from '@/lib/careTypes';
import type { ClinicCandidate } from '@/lib/careTypes';
import {
  CARE_EXAMPLES_5,
  DEPARTMENT_LABELS_5,
  getLocalePreset,
  getPhase1Copy,
} from '@/lib/i18n';
import type { SmartPlacesResponse } from '@/lib/placesService';
import { buildSlotLabelForTimeFilter } from '@/lib/placesService';
import { CLIENT_QUICK_SYMPTOM_TAGS } from '@/lib/triage/types';
import type {
  SymptomCode,
  TriageEvaluationResult,
  TriageQaItem,
} from '@/lib/triage/types';
import { LanguageSelector } from './LanguageSelector';
import { Notice, actionCueClass, buttonClass, cx } from './ui';

export interface Step0ProceedPayload {
  triage: TriageEvaluationResult;
  places: ClinicCandidate[];
  placesSource: 'google_places' | 'mock_fallback';
  resolvedSlotLabel: string;
  symptomsText: string;
  area: string;
  originLocation: string;
}

interface Step0TriageViewProps {
  initialArea?: string;
  initialOrigin?: string;
  initialSymptoms?: string;
  onProceedToStep1: (payload: Step0ProceedPayload) => void;
}

/**
 * 通信断絶時でも Step 0 の安全判定が決して止まらないクライアント側フォールバック。
 */
function buildClientEmergencyOrStandardFallback(params: {
  symptomsText: string;
  selectedTags: readonly SymptomCode[];
  hasImage: boolean;
  userLocale: ReturnType<typeof useUserLanguage>['userLocale'];
}): TriageEvaluationResult {
  const { symptomsText, selectedTags, hasImage, userLocale } = params;
  const lower = symptomsText.toLowerCase();
  const isEmergency =
    selectedTags.includes('chest_pain') ||
    selectedTags.includes('dyspnea') ||
    /胸痛|胸の痛み|息苦し|呼吸困難|意識|麻痺|chest pain|shortness of breath|difficulty breathing|剧烈胸痛|呼吸困难|心口劇痛|唞唔到氣|가슴 통증|호흡곤란/.test(
      lower,
    );

  const isSkin =
    selectedTags.includes('rash') ||
    hasImage ||
    /発疹|赤み|かゆみ|rash|redness|红疹|皮疹|紅疹|발진/.test(lower);

  const deptChoice = isEmergency ? 'internal' : isSkin ? 'dermatology' : 'internal';
  const deptJa = isEmergency
    ? '救急外来（循環器・救急科）'
    : DEPARTMENT_LABELS_5[deptChoice]['ja-JP'];
  const deptUser = isEmergency
    ? 'Emergency Department (119)'
    : DEPARTMENT_LABELS_5[deptChoice][userLocale];

  const code: SymptomCode = isEmergency
    ? 'chest_pain'
    : isSkin
    ? 'rash'
    : 'fever_mild';
  const protocolId = isEmergency
    ? 'FDMA-EM-001'
    : isSkin
    ? 'MHLW-7119-104'
    : 'MHLW-7119-101';
  const protocolSource = isEmergency
    ? '総務省消防庁『救急車利用マニュアル』 / FDMA Ambulance Guide'
    : '厚生労働省・総務省消防庁『#7119 緊急度判定プロトコル』';

  const memoJa = symptomsText.trim()
    ? `患者申告症状：${symptomsText.trim()}`
    : '患者選択タグによる受診相談';

  return {
    urgency_level: isEmergency ? 'EMERGENCY' : 'STANDARD',
    is_red_flag: isEmergency,
    symptom_codes: [code],
    recommended_department_ja: deptJa,
    recommended_department_user: deptUser,
    department_choice: deptChoice,
    visual_observations: hasImage
      ? ['Photo attached: Objective appearance logged for doctor review (non-diagnostic).']
      : [],
    visual_observations_ja: hasImage
      ? ['添付画像あり：患部またはお薬手帳の客観的記録あり（病名判定なし）']
      : [],
    follow_up_questions: [],
    objective_symptom_memo_ja: memoJa,
    objective_symptom_memo_user: symptomsText.trim() || deptUser,
    grounded_protocols: [
      {
        symptom_code: code,
        protocol_id: protocolId,
        protocol_source: protocolSource,
        urgency_level: isEmergency ? 'EMERGENCY' : 'STANDARD',
        is_red_flag: isEmergency,
        label_ja: isEmergency ? '激しい胸痛・呼吸苦' : '一般外来受診相談',
        label_user: isEmergency ? 'Emergency Red-Flag Symptom' : deptUser,
        recommended_department_ja: deptJa,
        recommended_department_user: deptUser,
        action_guide_ja: isEmergency
          ? '直ちに119番で救急車を要請してください。'
          : '推奨診療科のクリニックを予約して受診してください。',
        action_guide_user: isEmergency
          ? 'Call 119 immediately for an ambulance.'
          : 'Proceed to smart clinic search for an outpatient visit.',
      },
    ],
    protocol_data_source: 'local_master',
    emergency_card: isEmergency
      ? {
          japaneseText: `【救急要請・周囲の方へ】急病のため 119番（救急車）の要請をお願いします。\n【申告メモ】${memoJa}`,
          patientText: `[119 Emergency] Show this card to paramedics or people nearby.\n${symptomsText.trim()}`,
          protocolIds: [protocolId],
        }
      : null,
    disclaimer_ja:
      '本機能は医療診断・病名の特定を行うものではなく、公的緊急度判定基準に基づく受診目安の案内です。',
    disclaimer_user: getPhase1Copy(userLocale).step0Disclaimer,
    ai: { source: 'fallback', reason: 'not_configured' },
  };
}

export function Step0TriageView({
  initialArea = '',
  initialOrigin = '',
  initialSymptoms = '',
  onProceedToStep1,
}: Step0TriageViewProps) {
  const { userLocale } = useUserLanguage();
  const copy = getPhase1Copy(userLocale);
  const localePreset = getLocalePreset(userLocale);

  const [area, setArea] = useState(initialArea);
  const [originLocation, setOriginLocation] = useState(initialOrigin);
  const [symptomsText, setSymptomsText] = useState(initialSymptoms);
  const [selectedTags, setSelectedTags] = useState<SymptomCode[]>([]);
  const [imageDataUrl, setImageDataUrl] = useState<string | null>(null);
  const [imageMimeType, setImageMimeType] = useState<string>('image/jpeg');
  const [imageFileName, setImageFileName] = useState<string>('');

  const [isEvaluating, setIsEvaluating] = useState(false);
  const [isSearchingPlaces, setIsSearchingPlaces] = useState(false);
  const [triageResult, setTriageResult] = useState<TriageEvaluationResult | null>(null);
  const [followUpAnswers, setFollowUpAnswers] = useState<[string, string]>(['', '']);
  const [qaSubmitted, setQaSubmitted] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const toggleQuickTag = (code: SymptomCode) => {
    setSelectedTags((prev) =>
      prev.includes(code) ? prev.filter((item) => item !== code) : [...prev, code],
    );
  };

  const handleFillStandardExample = () => {
    const ex = CARE_EXAMPLES_5[userLocale];
    setSymptomsText(ex.symptoms);
    setArea(ex.area);
    setOriginLocation(ex.origin);
    setSelectedTags(['fever_mild', 'sore_throat', 'rash']);
    setTriageResult(null);
    setQaSubmitted(false);
  };

  const handleFillEmergencyExample = () => {
    const ex = CARE_EXAMPLES_5[userLocale];
    setSymptomsText(ex.emergencySymptoms);
    setArea(ex.area);
    setOriginLocation(ex.origin);
    setSelectedTags(['chest_pain', 'dyspnea']);
    setTriageResult(null);
    setQaSubmitted(false);
  };

  const handleImageChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setImageFileName(file.name);
    setImageMimeType(file.type || 'image/jpeg');

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setImageDataUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveImage = () => {
    setImageDataUrl(null);
    setImageFileName('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const runTriageEvaluation = async (qaHistory: readonly TriageQaItem[] = []) => {
    if (!symptomsText.trim() && selectedTags.length === 0 && !imageDataUrl) return;
    setIsEvaluating(true);
    try {
      const response = await fetch('/api/triage', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          symptomsText: symptomsText.trim(),
          quickTags: selectedTags,
          userLocale,
          imageBase64: imageDataUrl ?? undefined,
          imageMimeType: imageDataUrl ? imageMimeType : undefined,
          imageFileName: imageFileName || undefined,
          qaHistory,
        }),
      });
      if (!response.ok) throw new Error('triage_http_error');
      const data = (await response.json()) as Partial<TriageEvaluationResult>;
      if (
        data &&
        typeof data.urgency_level === 'string' &&
        Array.isArray(data.grounded_protocols)
      ) {
        setTriageResult(data as TriageEvaluationResult);
      } else {
        throw new Error('invalid_triage_payload');
      }
    } catch {
      setTriageResult(
        buildClientEmergencyOrStandardFallback({
          symptomsText,
          selectedTags,
          hasImage: Boolean(imageDataUrl),
          userLocale,
        }),
      );
    } finally {
      setIsEvaluating(false);
    }
  };

  const handleSubmitFollowUp = async () => {
    if (!triageResult) return;
    const qaItems: TriageQaItem[] = triageResult.follow_up_questions
      .map((q, idx) => ({
        question: q,
        answer: (followUpAnswers[idx as 0 | 1] ?? '').trim(),
      }))
      .filter((item) => item.answer.length > 0);
    setQaSubmitted(true);
    await runTriageEvaluation(qaItems);
  };

  const handleProceedToSmartPlaces = async () => {
    if (!triageResult || triageResult.is_red_flag || triageResult.urgency_level === 'EMERGENCY') {
      return;
    }
    setIsSearchingPlaces(true);
    const effectiveArea = area.trim() || CARE_EXAMPLES_5[userLocale].area;
    let places: ClinicCandidate[] = [SANDBOX_CLINIC];
    let placesSource: 'google_places' | 'mock_fallback' = 'mock_fallback';
    let resolvedSlotLabel = buildSlotLabelForTimeFilter(userLocale, 'earliest');

    try {
      const res = await fetch('/api/places', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          department: triageResult.recommended_department_ja,
          departmentChoice: triageResult.department_choice,
          area: effectiveArea,
          userLocale,
          timeFilter: 'earliest',
        }),
      });
      if (res.ok) {
        const payload = (await res.json()) as Partial<SmartPlacesResponse>;
        if (Array.isArray(payload.places) && payload.places.length > 0) {
          places = payload.places;
          placesSource = payload.source === 'google_places' ? 'google_places' : 'mock_fallback';
          if (payload.resolvedSlotLabel) {
            resolvedSlotLabel = payload.resolvedSlotLabel;
          }
        }
      }
    } catch {
      // Keep SANDBOX_CLINIC fallback
    } finally {
      setIsSearchingPlaces(false);
    }

    onProceedToStep1({
      triage: triageResult,
      places,
      placesSource,
      resolvedSlotLabel,
      symptomsText: symptomsText.trim() || triageResult.objective_symptom_memo_user,
      area: effectiveArea,
      originLocation: originLocation.trim(),
    });
  };

  const hasAnyInput =
    Boolean(symptomsText.trim()) || selectedTags.length > 0 || Boolean(imageDataUrl);
  const isEmergency =
    Boolean(triageResult) &&
    (triageResult!.is_red_flag || triageResult!.urgency_level === 'EMERGENCY');

  return (
    <div className="h-full overflow-y-auto" data-testid="wizard-step-0">
      <div className="mx-auto flex w-full max-w-md flex-col gap-4 px-4 py-5">
        {/* 5言語セレクター */}
        <LanguageSelector compact />

        {/* Step 0 見出し */}
        <div className="space-y-1.5">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-voice-soft px-3 py-1 text-[11px] font-bold text-voice-strong">
            <ShieldCheck className="size-3.5 shrink-0" aria-hidden />
            <span>
              {localePreset.flag} {localePreset.nativeName} · Hybrid Grounded Triage
            </span>
          </span>
          <h1 className="text-[20px] font-bold leading-snug text-ink">{copy.step0Heading}</h1>
          <p className="text-[13px] leading-relaxed text-ink-2">{copy.step0Subheading}</p>
        </div>

        {/* ワンタップ検証ボタン（通常外来例 / 緊急レッドフラッグ例） */}
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            data-testid="step0-fill-standard-button"
            onClick={handleFillStandardExample}
            className={buttonClass(
              'accent',
              'md',
              cx('min-h-9 px-3 py-1.5 text-[12px]', actionCueClass(!hasAnyInput)),
            )}
          >
            <Wand2 className="size-3.5 shrink-0" aria-hidden />
            <span>{copy.step0FillStandardBtn}</span>
          </button>
          <button
            type="button"
            data-testid="step0-fill-emergency-button"
            onClick={handleFillEmergencyExample}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-danger/60 bg-danger-soft px-3 py-1.5 text-[12px] font-bold text-danger transition-colors hover:bg-danger hover:text-white"
          >
            <AlertTriangle className="size-3.5 shrink-0" aria-hidden />
            <span>{copy.step0FillEmergencyBtn}</span>
          </button>
        </div>

        {/* 1. エリア・出発地入力 */}
        <section className="space-y-2.5 rounded-xl border border-line bg-surface p-4">
          <div className="space-y-1">
            <label
              htmlFor="step0-area-input"
              className="flex items-center gap-1.5 text-[14px] font-bold text-ink"
            >
              <MapPin className="size-4 shrink-0 text-voice-strong" aria-hidden />
              <span>{copy.step0AreaLabel}</span>
            </label>
            <input
              id="step0-area-input"
              data-testid="step0-area-input"
              type="text"
              value={area}
              maxLength={100}
              onChange={(e) => setArea(e.target.value)}
              placeholder={copy.step0AreaPlaceholder}
              className="min-h-10 w-full rounded-lg border border-line-strong bg-canvas px-3 text-[14px] text-ink placeholder:text-ink-2/70 focus:border-voice"
            />
          </div>

          <div className="space-y-1">
            <label
              htmlFor="step0-origin-input"
              className="flex items-center gap-1.5 text-[12px] font-bold text-ink-2"
            >
              <Navigation className="size-3.5 shrink-0 text-voice-strong" aria-hidden />
              <span>{copy.step0OriginLabel}</span>
            </label>
            <input
              id="step0-origin-input"
              data-testid="step0-origin-input"
              type="text"
              value={originLocation}
              maxLength={100}
              onChange={(e) => setOriginLocation(e.target.value)}
              placeholder={copy.step0OriginPlaceholder}
              className="min-h-10 w-full rounded-lg border border-line-strong bg-canvas px-3 text-[13px] text-ink placeholder:text-ink-2/70 focus:border-voice"
            />
          </div>
        </section>

        {/* 2. 症状テキスト入力 ＆ クイック症状タグ */}
        <section className="space-y-3 rounded-xl border border-line bg-surface p-4">
          <div className="space-y-1.5">
            <label
              htmlFor="step0-symptoms-input"
              className="block text-[14px] font-bold text-ink"
            >
              {copy.step0SymptomsLabel}
            </label>
            <textarea
              id="step0-symptoms-input"
              data-testid="step0-symptoms-input"
              rows={3}
              value={symptomsText}
              maxLength={500}
              onChange={(e) => setSymptomsText(e.target.value)}
              placeholder={copy.step0SymptomsPlaceholder}
              className="w-full resize-none rounded-lg border border-line-strong bg-canvas px-3 py-2 text-[14px] leading-relaxed text-ink placeholder:text-ink-2/70 focus:border-voice"
            />
          </div>

          <div className="space-y-1.5">
            <p className="text-[12px] font-bold text-ink-2">{copy.step0QuickTagsLabel}</p>
            <div className="flex flex-wrap gap-1.5" data-testid="step0-quick-tags">
              {CLIENT_QUICK_SYMPTOM_TAGS.map((tag) => {
                const selected = selectedTags.includes(tag.code);
                return (
                  <button
                    key={tag.code}
                    type="button"
                    aria-pressed={selected}
                    data-testid={`step0-tag-${tag.code}`}
                    onClick={() => toggleQuickTag(tag.code)}
                    className={cx(
                      'rounded-full border px-2.5 py-1 text-[12px] font-bold transition-colors',
                      selected
                        ? tag.isRedFlag
                          ? 'border-danger bg-danger text-white'
                          : 'border-voice bg-voice text-on-voice'
                        : tag.isRedFlag
                        ? 'border-danger/50 bg-danger-soft/60 text-danger hover:border-danger'
                        : 'border-line-strong bg-canvas text-ink hover:border-voice',
                    )}
                  >
                    {tag.label[userLocale]}
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* 3. マルチモーダル画像1枚アップロード（発疹・患部・お薬手帳・市販薬パッケージ） */}
        <section className="space-y-2.5 rounded-xl border border-line bg-surface p-4">
          <div className="space-y-1">
            <p className="flex items-center gap-1.5 text-[14px] font-bold text-ink">
              <Camera className="size-4 shrink-0 text-voice-strong" aria-hidden />
              <span>{copy.step0ImageLabel}</span>
            </p>
            <p className="text-[12px] text-ink-2">{copy.step0ImageHint}</p>
          </div>

          <input
            ref={fileInputRef}
            id="step0-image-input"
            data-testid="step0-image-input"
            type="file"
            accept="image/*"
            onChange={handleImageChange}
            className="sr-only"
          />

          {!imageDataUrl ? (
            <label
              htmlFor="step0-image-input"
              data-testid="step0-image-upload-label"
              className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-lg border border-dashed border-voice bg-voice-soft/50 px-3.5 py-2 text-[13px] font-bold text-voice-strong transition-colors hover:bg-voice-soft"
            >
              <span>{copy.step0ImageUploadBtn}</span>
            </label>
          ) : (
            <div
              data-testid="step0-image-preview"
              className="flex items-center justify-between gap-3 rounded-xl border border-voice/50 bg-voice-soft/40 p-2.5"
            >
              <div className="flex min-w-0 items-center gap-2.5">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={imageDataUrl}
                  alt={imageFileName || 'Uploaded symptom or medication reference'}
                  className="size-12 shrink-0 rounded-lg border border-line object-cover"
                />
                <span className="truncate text-[12px] font-bold text-ink">
                  {imageFileName || 'attached-image.jpg'}
                </span>
              </div>
              <button
                type="button"
                data-testid="step0-image-remove-button"
                onClick={handleRemoveImage}
                className="inline-flex min-h-8 shrink-0 items-center gap-1 rounded-lg border border-line-strong bg-surface px-2.5 py-1 text-[12px] font-bold text-danger hover:bg-danger-soft"
              >
                <Trash2 className="size-3.5" aria-hidden />
                <span>{copy.step0ImageRemoveBtn}</span>
              </button>
            </div>
          )}
        </section>

        {/* トリアージ判定実行ボタン */}
        <button
          type="button"
          data-testid="step0-run-triage-button"
          disabled={!hasAnyInput || isEvaluating}
          onClick={() => {
            setQaSubmitted(false);
            void runTriageEvaluation([]);
          }}
          className={buttonClass(
            'primary',
            'lg',
            cx(
              'w-full',
              actionCueClass(hasAnyInput && !triageResult && !isEvaluating),
            ),
          )}
        >
          {isEvaluating ? (
            <>
              <LoaderCircle className="size-5 shrink-0 animate-spin" aria-hidden />
              <span>{copy.step0RunningBtn}</span>
            </>
          ) : (
            <>
              <Sparkles className="size-5 shrink-0" aria-hidden />
              <span>{copy.step0RunTriageBtn}</span>
            </>
          )}
        </button>

        {/* ==================== 分岐 A（緊急・レッドフラッグ検出時）：予約ブロック ＆ 119 / #7119 緊急アラート ==================== */}
        {triageResult && isEmergency && (
          <section
            role="alert"
            data-testid="triage-emergency-alert"
            className="space-y-4 rounded-2xl border-2 border-danger bg-danger-soft p-4 shadow-md"
          >
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-danger">
                <ShieldAlert className="size-6 shrink-0" aria-hidden />
                <h2 className="text-[18px] font-bold leading-snug">
                  {copy.emergencyBannerTitle}
                </h2>
              </div>
              <p className="text-[13px] font-medium leading-relaxed text-ink">
                {copy.emergencyBannerSubtitle}
              </p>
            </div>

            {/* 公的プロトコル根拠タグ */}
            <div className="space-y-1 rounded-xl border border-danger/40 bg-surface p-3">
              <p className="text-[11px] font-bold uppercase tracking-wide text-danger">
                {copy.groundedBadgeLabel} ({triageResult.protocol_data_source === 'firestore' ? 'Firestore' : 'Official Master'})
              </p>
              {triageResult.grounded_protocols.map((p) => (
                <div key={p.protocol_id} className="space-y-0.5 text-[12px]">
                  <p className="font-bold text-ink">
                    [{p.protocol_id}] {p.protocol_source}
                  </p>
                  <p className="text-ink-2">{p.action_guide_user}</p>
                </div>
              ))}
            </div>

            {/* 119番 / #7119 即時発信リンク（通常予約ボタンは一切表示しない） */}
            <div className="grid gap-2.5">
              <a
                href="tel:119"
                data-testid="emergency-call-119"
                className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-danger px-4 py-3 text-[16px] font-bold text-white shadow-sm transition-opacity hover:opacity-95"
              >
                <PhoneCall className="size-5 shrink-0" aria-hidden />
                <span>{copy.emergencyCall119Btn}</span>
              </a>
              <a
                href="tel:#7119"
                data-testid="emergency-call-7119"
                className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border-2 border-danger bg-surface px-4 py-2.5 text-[14px] font-bold text-danger transition-colors hover:bg-danger-soft"
              >
                <PhoneCall className="size-4 shrink-0" aria-hidden />
                <span>{copy.emergencyCall7119Btn}</span>
              </a>
            </div>

            {/* 救急隊員・周囲の人に見せるための2言語（日本語 ja-JP + 選択言語）緊急提示カード */}
            {triageResult.emergency_card && (
              <div
                data-testid="emergency-paramedic-card"
                className="space-y-3 rounded-2xl border-2 border-ink bg-white p-4 text-black shadow-sm"
              >
                <div className="space-y-0.5">
                  <p className="text-[14px] font-bold text-danger">
                    {copy.emergencyParamedicCardTitle}
                  </p>
                  <p className="text-[12px] text-neutral-700">
                    {copy.emergencyParamedicCardHint}
                  </p>
                </div>

                <div
                  data-testid="emergency-card-ja"
                  className="space-y-1 rounded-xl border-2 border-neutral-900 bg-amber-50 p-3"
                >
                  <span className="inline-block rounded bg-neutral-900 px-2 py-0.5 text-[11px] font-bold text-white">
                    🇯🇵 救急隊・周囲の方へ（日本語 / ja-JP）
                  </span>
                  <p className="whitespace-pre-line text-[16px] font-bold leading-relaxed text-neutral-950">
                    {triageResult.emergency_card.japaneseText}
                  </p>
                </div>

                {userLocale !== 'ja-JP' && (
                  <div
                    data-testid="emergency-card-user"
                    className="space-y-1 rounded-xl border border-neutral-400 bg-neutral-50 p-3"
                  >
                    <span className="inline-block rounded bg-neutral-700 px-2 py-0.5 text-[11px] font-bold text-white">
                      {localePreset.flag} {localePreset.nativeName} ({userLocale})
                    </span>
                    <p className="whitespace-pre-line text-[14px] font-medium leading-relaxed text-neutral-900">
                      {triageResult.emergency_card.patientText}
                    </p>
                  </div>
                )}
              </div>
            )}

            <button
              type="button"
              data-testid="emergency-reset-button"
              onClick={() => setTriageResult(null)}
              className={buttonClass('secondary', 'md', 'w-full bg-surface')}
            >
              <RefreshCw className="size-4 shrink-0" aria-hidden />
              <span>{copy.emergencyResetBtn}</span>
            </button>
          </section>
        )}

        {/* ==================== 分岐 B（通常受診・準緊急）：公的プロトコル根拠バッジ ＆ Step 1 引き継ぎ ==================== */}
        {triageResult && !isEmergency && (
          <section
            data-testid="triage-standard-result"
            className="space-y-4 rounded-2xl border-2 border-voice bg-voice-soft/50 p-4 shadow-sm"
          >
            {/* Grounded in Official Triage Guidelines バッジ */}
            <div
              data-testid="triage-grounding-badge"
              className="space-y-1.5 rounded-xl border border-voice/50 bg-surface p-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-1.5">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-voice px-2.5 py-0.5 text-[11px] font-bold text-on-voice">
                  <FileCheck2 className="size-3.5 shrink-0" aria-hidden />
                  <span>{copy.groundedBadgeLabel}</span>
                </span>
                <span className="rounded-md border border-line bg-canvas px-2 py-0.5 text-[11px] font-bold text-ink-2">
                  {triageResult.protocol_data_source === 'firestore'
                    ? 'Cloud Firestore (triage_protocols)'
                    : 'Official Protocol Master'}
                </span>
              </div>

              {triageResult.grounded_protocols.map((p) => (
                <div key={p.protocol_id} className="space-y-0.5 pt-1 text-[12px]">
                  <p className="font-bold text-ink">
                    {p.protocol_id} · {p.protocol_source}
                  </p>
                  <p className="text-ink-2">{p.action_guide_user}</p>
                </div>
              ))}
            </div>

            {/* 確定した推奨診療科 */}
            <div
              data-testid="triage-recommended-department"
              className="space-y-1 rounded-xl border border-line bg-surface p-3.5"
            >
              <p className="text-[12px] font-bold text-voice-strong">
                {copy.recommendedDeptLabel}
              </p>
              <p className="text-[18px] font-bold text-ink">
                {triageResult.recommended_department_user}
              </p>
              {userLocale !== 'ja-JP' && (
                <p className="text-[13px] font-bold text-ink-2">
                  🇯🇵 {triageResult.recommended_department_ja}
                </p>
              )}
            </div>

            {/* 画像からの客観的所見メモ（非診断） */}
            {triageResult.visual_observations.length > 0 && (
              <div
                data-testid="triage-visual-observations"
                className="space-y-1 rounded-xl border border-line bg-surface p-3"
              >
                <p className="text-[12px] font-bold text-voice-strong">
                  {copy.visualFindingsLabel}
                </p>
                <ul className="list-disc space-y-0.5 pl-4 text-[13px] text-ink">
                  {triageResult.visual_observations.map((obs, idx) => (
                    <li key={idx}>{obs}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* 追加確認質問（最大2問・任意回答で再判定可能） */}
            {!qaSubmitted && triageResult.follow_up_questions.length > 0 && (
              <div
                data-testid="triage-followup-card"
                className="space-y-2.5 rounded-xl border border-line bg-surface p-3.5"
              >
                <p className="text-[12px] font-bold text-ink">
                  {copy.step0FollowUpHeading}
                </p>
                {triageResult.follow_up_questions.slice(0, 2).map((q, idx) => (
                  <label key={idx} className="block space-y-1">
                    <span className="text-[12px] font-medium text-ink-2">
                      Q{idx + 1}. {q}
                    </span>
                    <input
                      type="text"
                      data-testid={`triage-followup-input-${idx}`}
                      value={followUpAnswers[idx as 0 | 1]}
                      onChange={(e) => {
                        const val = e.target.value;
                        setFollowUpAnswers((prev) =>
                          idx === 0 ? [val, prev[1]] : [prev[0], val],
                        );
                      }}
                      className="min-h-9 w-full rounded-lg border border-line-strong bg-canvas px-2.5 text-[13px] text-ink focus:border-voice"
                    />
                  </label>
                ))}
                <button
                  type="button"
                  data-testid="triage-followup-submit-button"
                  disabled={isEvaluating || followUpAnswers.every((a) => !a.trim())}
                  onClick={() => void handleSubmitFollowUp()}
                  className={buttonClass('secondary', 'md', 'w-full text-[12px]')}
                >
                  <span>{copy.step0FollowUpSubmitBtn}</span>
                </button>
              </div>
            )}

            {/* Step 1 スマート病院検索へ自動引き継ぎ */}
            <button
              type="button"
              data-testid="triage-proceed-step1-button"
              disabled={isSearchingPlaces}
              onClick={() => void handleProceedToSmartPlaces()}
              className={buttonClass(
                'primary',
                'lg',
                cx('w-full ring-4 ring-teal-300/60', actionCueClass(!isSearchingPlaces)),
              )}
            >
              {isSearchingPlaces ? (
                <>
                  <LoaderCircle className="size-5 shrink-0 animate-spin" aria-hidden />
                  <span>Loading Smart Places...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="size-5 shrink-0" aria-hidden />
                  <span>{copy.proceedToSmartPlacesBtn}</span>
                  <ArrowRight className="size-4 shrink-0" aria-hidden />
                </>
              )}
            </button>
          </section>
        )}

        {/* 画面下部に必ず明記する医療非診断免責事項 */}
        <div data-testid="triage-disclaimer">
          <Notice tone="caution">{copy.step0Disclaimer}</Notice>
        </div>
      </div>
    </div>
  );
}

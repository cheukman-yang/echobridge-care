"use client";

import { useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Camera,
  CheckCircle2,
  FileCheck2,
  LoaderCircle,
  PhoneCall,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trash2,
  Wand2,
} from 'lucide-react';
import { useUserLanguage } from '@/contexts/UserLanguageContext';
import { triggerHaptic } from '@/lib/haptics';
import {
  CARE_EXAMPLES_5,
  DEPARTMENT_LABELS_5,
  getLocalePreset,
  getPhase1Copy,
} from '@/lib/i18n';
import { getGuideCoachCopy } from '@/lib/multilingual6Copy';
import { CLIENT_QUICK_SYMPTOM_TAGS } from '@/lib/triage/types';
import type {
  SymptomCode,
  TriageEvaluationResult,
  TriageQaItem,
} from '@/lib/triage/types';
import type { SupportedLocale } from '@/lib/userLanguage';
import { FloatingGuideBadge } from './FloatingGuideBadge';
import { Notice, actionCueClass, buttonClass, cx, spotlightCardClass } from './ui';

export interface Step0ProceedPayload {
  triage: TriageEvaluationResult;
  symptomsText: string;
}

interface Step0TriageViewProps {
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
    /胸痛|胸の痛み|息苦し|呼吸困難|意識|麻痺|chest pain|shortness of breath|difficulty breathing|douleur thoracique|essoufflement|剧烈胸痛|呼吸困难|心口劇痛|唞唔到氣|가슴 통증|호흡곤란/.test(
      lower,
    );

  const isSkin =
    selectedTags.includes('rash') ||
    hasImage ||
    /発疹|赤み|かゆみ|rash|redness|éruption|rougeur|红疹|皮疹|紅疹|발진/.test(lower);

  const deptChoice = isEmergency ? 'internal' : isSkin ? 'dermatology' : 'internal';
  const deptJa = isEmergency
    ? '救急外来（循環器・救急科）'
    : DEPARTMENT_LABELS_5[deptChoice]['ja-JP'];
  const emergencyDeptByLocale: Record<SupportedLocale, string> = {
    'ja-JP': '救急外来（循環器・救急科）',
    'en-US': 'Emergency Department (119)',
    'cmn-Hans-CN': '急诊科（119急救）',
    'yue-Hant-HK': '急症室（119救護車）',
    'ko-KR': '응급실 (119 구급)',
    'fr-FR': 'Service des urgences (119)',
  };
  const deptUser = isEmergency
    ? emergencyDeptByLocale[userLocale]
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

  const hasKana = /[\u3040-\u30ff]/.test(symptomsText);
  const memoJa =
    symptomsText.trim() && (userLocale === 'ja-JP' || hasKana)
      ? `患者申告症状：${symptomsText.trim()}`
      : isEmergency
      ? '激しい胸痛・呼吸苦の申告あり'
      : isSkin
      ? '皮膚症状・添付画像による受診相談'
      : '発熱・体調不良に関する受診相談';

  const photoObsByLocale: Record<SupportedLocale, string> = {
    'ja-JP': '添付画像あり：患部またはお薬手帳の客観的記録あり（病名判定なし）',
    'en-US': 'Photo attached: Objective appearance logged for doctor review (non-diagnostic).',
    'cmn-Hans-CN': '已附照片：已记录患处或药物手册的客观外观供医生参考（不做病名诊断）。',
    'yue-Hant-HK': '已附相片：已記錄患處或藥袋外觀供醫生參考（唔會斷症）。',
    'ko-KR': '사진 첨부됨: 의사 확인용 객관적 외관 기록 완료 (병명 진단 없음).',
    'fr-FR': 'Photo jointe : Observation objective enregistrée pour le médecin (sans diagnostic).',
  };
  const emergencyLabelByLocale: Record<SupportedLocale, string> = {
    'ja-JP': '激しい胸痛・呼吸苦',
    'en-US': 'Emergency Red-Flag Symptom',
    'cmn-Hans-CN': '剧烈胸痛・呼吸困难（紧急红旗症状）',
    'yue-Hant-HK': '劇烈心口痛・呼吸困難（緊急紅旗症狀）',
    'ko-KR': '심한 흉통 · 호흡곤란 (응급 위험 신호)',
    'fr-FR': 'Symptôme d’urgence vitale (douleur thoracique / dyspnée)',
  };
  const actionGuideByLocale: Record<SupportedLocale, string> = isEmergency
    ? {
        'ja-JP': '直ちに119番で救急車を要請してください。',
        'en-US': 'Call 119 immediately for an ambulance.',
        'cmn-Hans-CN': '请立即拨打 119 呼叫救护车。',
        'yue-Hant-HK': '請即刻打 119 叫救護車。',
        'ko-KR': '즉시 119에 전화해 구급차를 요청하세요.',
        'fr-FR': 'Appelez immédiatement le 119 pour demander une ambulance.',
      }
    : {
        'ja-JP': '推奨診療科のクリニックを予約して受診してください。',
        'en-US': 'Proceed to smart clinic search for an outpatient visit.',
        'cmn-Hans-CN': '请前往智能诊所检索，预约推荐科室就诊。',
        'yue-Hant-HK': '請前往智能診所搜尋，預約建議專科求診。',
        'ko-KR': '스마트 병원 검색으로 이동해 권장 진료과 외래를 예약하세요.',
        'fr-FR': 'Passez à la recherche de cliniques pour prendre rendez-vous.',
      };
  const emergencyPatientCardPrefix: Record<SupportedLocale, string> = {
    'ja-JP': '【119番 緊急カード】周囲の方や救急隊員にこの画面を見せてください。',
    'en-US': '[119 Emergency] Show this card to paramedics or people nearby.',
    'cmn-Hans-CN': '【119 急救卡】请将此画面出示给周围人员或急救队员。',
    'yue-Hant-HK': '【119 急救卡】請將呢個畫面畀身邊嘅人或者救護員睇。',
    'ko-KR': '[119 응급 카드] 주변 사람이나 구급대원에게 이 화면을 보여주세요.',
    'fr-FR': '[Urgence 119] Montrez cet écran aux secours ou aux personnes autour de vous.',
  };

  return {
    urgency_level: isEmergency ? 'EMERGENCY' : 'STANDARD',
    is_red_flag: isEmergency,
    symptom_codes: [code],
    recommended_department_ja: deptJa,
    recommended_department_user: deptUser,
    department_choice: deptChoice,
    visual_observations: hasImage ? [photoObsByLocale[userLocale]] : [],
    visual_observations_ja: hasImage ? [photoObsByLocale['ja-JP']] : [],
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
        label_user: isEmergency ? emergencyLabelByLocale[userLocale] : deptUser,
        recommended_department_ja: deptJa,
        recommended_department_user: deptUser,
        action_guide_ja: isEmergency
          ? '直ちに119番で救急車を要請してください。'
          : '推奨診療科のクリニックを予約して受診してください。',
        action_guide_user: actionGuideByLocale[userLocale],
      },
    ],
    protocol_data_source: 'local_master',
    emergency_card: isEmergency
      ? {
          japaneseText: `【救急要請・周囲の方へ】急病のため 119番（救急車）の要請をお願いします。\n【申告メモ】${memoJa}`,
          patientText: `${emergencyPatientCardPrefix[userLocale]}\n${symptomsText.trim()}`,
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
  initialSymptoms = '',
  onProceedToStep1,
}: Step0TriageViewProps) {
  const { userLocale } = useUserLanguage();
  const copy = getPhase1Copy(userLocale);
  const localePreset = getLocalePreset(userLocale);
  const guideCopy = getGuideCoachCopy(userLocale);

  const [symptomsText, setSymptomsText] = useState(initialSymptoms);
  const [selectedTags, setSelectedTags] = useState<SymptomCode[]>([]);
  const [imageDataUrl, setImageDataUrl] = useState<string | null>(null);
  const [imageMimeType, setImageMimeType] = useState<string>('image/jpeg');
  const [imageFileName, setImageFileName] = useState<string>('');

  const [isEvaluating, setIsEvaluating] = useState(false);
  const [triageResult, setTriageResult] = useState<TriageEvaluationResult | null>(null);
  const [followUpAnswers, setFollowUpAnswers] = useState<[string, string]>(['', '']);
  const [qaSubmitted, setQaSubmitted] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const toggleQuickTag = (code: SymptomCode) => {
    triggerHaptic('tap');
    setSelectedTags((prev) =>
      prev.includes(code) ? prev.filter((item) => item !== code) : [...prev, code],
    );
  };

  const handleFillStandardExample = () => {
    triggerHaptic('tap');
    const ex = CARE_EXAMPLES_5[userLocale];
    setSymptomsText(ex.symptoms);
    setSelectedTags(['fever_mild', 'sore_throat', 'rash']);
    setTriageResult(null);
    setQaSubmitted(false);
  };

  const handleFillEmergencyExample = () => {
    triggerHaptic('tap');
    const ex = CARE_EXAMPLES_5[userLocale];
    setSymptomsText(ex.emergencySymptoms);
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
        const resolved = data as TriageEvaluationResult;
        if (resolved.is_red_flag || resolved.urgency_level === 'EMERGENCY') {
          triggerHaptic('alert');
        } else {
          triggerHaptic('confirm');
        }
        setTriageResult(resolved);
      } else {
        throw new Error('invalid_triage_payload');
      }
    } catch {
      const fb = buildClientEmergencyOrStandardFallback({
        symptomsText,
        selectedTags,
        hasImage: Boolean(imageDataUrl),
        userLocale,
      });
      if (fb.is_red_flag || fb.urgency_level === 'EMERGENCY') {
        triggerHaptic('alert');
      } else {
        triggerHaptic('confirm');
      }
      setTriageResult(fb);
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

  const handleProceedToStep1Conditions = () => {
    if (!triageResult || triageResult.is_red_flag || triageResult.urgency_level === 'EMERGENCY') {
      return;
    }
    triggerHaptic('step');
    onProceedToStep1({
      triage: triageResult,
      symptomsText: symptomsText.trim() || triageResult.objective_symptom_memo_user,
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
        {/* Step 0 見出し（症状トリアージ専用） */}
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

        {/* ステージ 1（未入力時）：症状入力・サンプル入力へ誘導 */}
        {!hasAnyInput && (
          <div>
            <FloatingGuideBadge
              text={guideCopy.step0EnterSymptoms}
              testId="step0-floating-guide"
            />
          </div>
        )}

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

        {/* 1. 症状テキスト入力 ＆ クイック症状タグ */}
        <section
          className={cx(
            'space-y-3 rounded-xl border border-line bg-surface p-4',
            spotlightCardClass(!triageResult ? 'active' : 'muted'),
          )}
        >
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

        {/* 2. マルチモーダル画像1枚アップロード（発疹・患部・お薬手帳・市販薬パッケージ） */}
        <section
          className={cx(
            'space-y-2.5 rounded-xl border border-line bg-surface p-4',
            spotlightCardClass(triageResult ? 'muted' : 'default'),
          )}
        >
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

        {/* ステージ 2（入力後・判定前）：公的プロトコル照合ボタン直上に浮動矢印＋優しいグロウ */}
        <div className="space-y-2">
          {hasAnyInput && !triageResult && !isEvaluating && (
            <div>
              <FloatingGuideBadge
                text={guideCopy.step0RunTriage}
                testId="step0-floating-guide"
              />
            </div>
          )}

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
        </div>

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

        {/* ==================== 分岐 B（通常受診・準緊急）：公的プロトコル根拠バッジ ＆ Step 1 受診条件画面へ引き継ぎ ==================== */}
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

            {/* ステージ 3（判定完了時）：「次へ：希望エリア・日時を選んで病院を探す →」ボタン直上に浮動矢印＋優しいグロウ */}
            <div className="space-y-2">
              <div>
                <FloatingGuideBadge
                  text={guideCopy.step0ProceedSearch}
                  testId="step0-floating-guide"
                />
              </div>

              <button
                type="button"
                data-testid="triage-proceed-step1-button"
                onClick={handleProceedToStep1Conditions}
                className={buttonClass(
                  'primary',
                  'lg',
                  cx('w-full ring-4 ring-teal-300/60', actionCueClass(true)),
                )}
              >
                <CheckCircle2 className="size-5 shrink-0" aria-hidden />
                <span>{copy.proceedToSmartPlacesBtn}</span>
                <ArrowRight className="size-4 shrink-0" aria-hidden />
              </button>
            </div>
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

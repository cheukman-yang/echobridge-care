"use client";

import { useState } from 'react';
import Link from 'next/link';
import {
  CheckCircle2,
  CheckSquare,
  ChevronDown,
  ChevronUp,
  IdCard,
  MapPin,
  MessageSquare,
  PenLine,
  Square,
  Stethoscope,
  Volume2,
  XCircle,
} from 'lucide-react';
import { useUserLanguage } from '@/contexts/UserLanguageContext';
import { resolveClinicMapQuery } from '@/lib/appointment';
import { speakCareText } from '@/lib/careSpeech';
import { CONSULT_PATH, SANDBOX_CLINIC } from '@/lib/careTypes';
import type { ClinicCandidate, SavedReservationRecord } from '@/lib/careTypes';
import {
  detectClinicLanguageFromLocation,
  getClinicQuickCounterPhrase,
  getClinicReceptionCardCopy,
  getItemsToBringChecklist,
  localizeJapaneseDomesticAddressForLocale,
  normalizeJapaneseDomesticAddress,
  normalizeJapaneseDomesticClinicName,
} from '@/lib/clinicRegion';
import { requestConsultReset } from '@/lib/homeReset';
import { getLocalePreset, getPhase1Copy } from '@/lib/i18n';
import { getWizardUiCopy } from '@/lib/multilingual6Copy';
import { formatAddressFloorForLocale } from '@/lib/placesService';
import { actionCueClass, buttonClass, cx } from './ui';

export const CHECKLIST_STORAGE_KEY = 'echobridge.care.checklist.v1';

function loadCheckedItems(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(CHECKLIST_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === 'string') : [];
  } catch {
    return [];
  }
}

function saveCheckedItems(ids: readonly string[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(CHECKLIST_STORAGE_KEY, JSON.stringify(ids));
  } catch {
    // Ignore storage quota errors
  }
}

export function buildEmbeddedMapSrc(
  mapQuery: string,
  publicGoogleMapsApiKey?: string,
): string {
  const cleanQuery = mapQuery.trim() || '東京都千代田区丸の内1-9-1';
  const key = (
    publicGoogleMapsApiKey ??
    process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY ??
    ''
  ).trim();

  if (key) {
    return `https://www.google.com/maps/embed/v1/place?key=${encodeURIComponent(
      key,
    )}&q=${encodeURIComponent(cleanQuery)}`;
  }
  return `https://maps.google.com/maps?q=${encodeURIComponent(cleanQuery)}&output=embed`;
}

interface SameDayVisitPanelProps {
  reservation?: SavedReservationRecord | null;
  reservationId?: string;
  onOpenConsult?: () => void;
  clinic?: ClinicCandidate | null;
  symptomsMemo?: string;
  departmentLabel?: string;
  appointmentDateTimeLabel?: string;
  /** トップ画面最上部に常駐する際は折りたたみ可能にする。予約完了画面などでは常時展開可能。 */
  alwaysExpanded?: boolean;
  defaultExpanded?: boolean;
  stickyDock?: boolean;
  testId?: string;
}

export function SameDayVisitPanel({
  reservation,
  reservationId,
  onOpenConsult,
  clinic,
  symptomsMemo,
  departmentLabel,
  appointmentDateTimeLabel,
  alwaysExpanded = false,
  defaultExpanded = false,
  stickyDock = false,
  testId = 'same-day-visit-panel',
}: SameDayVisitPanelProps) {
  const { userLocale } = useUserLanguage();
  const copy = getPhase1Copy(userLocale);
  const preset = getLocalePreset(userLocale);

  const [isExpanded, setIsExpanded] = useState<boolean>(alwaysExpanded || defaultExpanded);
  const [prevDefaultExpanded, setPrevDefaultExpanded] = useState<boolean>(defaultExpanded);
  if (defaultExpanded !== prevDefaultExpanded) {
    setPrevDefaultExpanded(defaultExpanded);
    if (defaultExpanded) {
      setIsExpanded(true);
    }
  }
  const [checkedIds, setCheckedIds] = useState<string[]>(() => loadCheckedItems());
  const [activeReplyKey, setActiveReplyKey] = useState<'yes' | 'no' | 'written' | null>(null);

  const effectiveExpanded = alwaysExpanded || isExpanded;

  const resolvedClinicNameRaw =
    reservation?.clinicName || clinic?.name || SANDBOX_CLINIC.name;
  const isSandboxClinic =
    Boolean(clinic?.isSandbox) || resolvedClinicNameRaw.includes('EchoBridge Care');
  const resolvedAddressRaw =
    reservation?.address || clinic?.address || SANDBOX_CLINIC.address;
  const clinicLang = detectClinicLanguageFromLocation({
    clinicName: [resolvedClinicNameRaw, reservation?.clinicNameEn, clinic?.nameEn]
      .filter(Boolean)
      .join(' '),
    clinicAddress: [resolvedAddressRaw, reservation?.addressEn, clinic?.addressEn]
      .filter(Boolean)
      .join(' '),
    isSandbox: isSandboxClinic,
  });
  const resolvedClinicNameJa = clinicLang.isOverseas
    ? resolvedClinicNameRaw
    : isSandboxClinic
      ? SANDBOX_CLINIC.name
      : normalizeJapaneseDomesticClinicName(resolvedClinicNameRaw);
  const resolvedAddressJa = clinicLang.isOverseas
    ? resolvedAddressRaw
    : isSandboxClinic
      ? SANDBOX_CLINIC.address
      : normalizeJapaneseDomesticAddress(resolvedAddressRaw);
  const resolvedClinicNameUser =
    userLocale !== 'ja-JP'
      ? isSandboxClinic && userLocale !== 'en-US'
        ? getWizardUiCopy(userLocale).sandboxName
        : reservation?.clinicNameEn || clinic?.nameEn || resolvedClinicNameRaw
      : resolvedClinicNameJa;
  const rawAddressUser =
    userLocale !== 'ja-JP'
      ? isSandboxClinic && userLocale !== 'en-US'
        ? getWizardUiCopy(userLocale).sandboxAddress
        : reservation?.addressEn || clinic?.addressEn || resolvedAddressRaw
      : resolvedAddressJa;
  const resolvedAddressUser =
    userLocale !== 'ja-JP'
      ? formatAddressFloorForLocale(rawAddressUser, userLocale)
      : rawAddressUser;
  const effectiveHospitalAddress = clinicLang.isOverseas
    ? resolvedAddressUser
    : resolvedAddressJa;
  const clinicCardCopy = getClinicReceptionCardCopy(clinicLang.clinicLocale);
  const resolvedPhone =
    reservation?.phone || clinic?.phone || SANDBOX_CLINIC.phone || '';

  // 病院側提示カード（ja-JP）用の日本語値（外国語メモがそのまま混入しないようかな判定を行う）
  const rawDeptCandidate =
    departmentLabel ||
    reservation?.departmentLabel ||
    clinic?.departments?.[0] ||
    '総合内科';
  const resolvedDeptJa =
    userLocale === 'ja-JP' || /[\u3040-\u30ff]|内科|外科|耳鼻|皮膚|小児|整形/.test(rawDeptCandidate)
      ? rawDeptCandidate
      : clinic?.departments?.[0] || '総合内科';
  const rawSlotCandidate = reservation?.preferredSlots?.[0] || '';
  const resolvedDateTimeJa =
    appointmentDateTimeLabel ||
    (reservation?.date || reservation?.startTime
      ? [reservation.date, reservation.startTime].filter(Boolean).join(' ')
      : /[\u3040-\u30ff]/.test(rawSlotCandidate)
      ? rawSlotCandidate
      : '本日（初診受付）');
  const rawSymptomsCandidate =
    symptomsMemo?.trim() || reservation?.symptomsMemo?.trim() || '';
  const resolvedSymptomsJa =
    rawSymptomsCandidate && (userLocale === 'ja-JP' || /[\u3040-\u30ff]/.test(rawSymptomsCandidate))
      ? rawSymptomsCandidate
      : reservation?.turns?.[0]?.textJa || '発熱・体調不良のため受診を希望しています。';

  // 患者確認用（6言語）デフォルト値
  const defaultDeptByLocale = {
    'ja-JP': '総合内科',
    'en-US': 'General Internal Medicine',
    'cmn-Hans-CN': '综合内科',
    'yue-Hant-HK': '綜合內科',
    'ko-KR': '종합내과',
    'fr-FR': 'Médecine interne générale',
  }[userLocale];
  const defaultDateTimeByLocale = {
    'ja-JP': '本日（初診受付）',
    'en-US': 'Today (First Visit)',
    'cmn-Hans-CN': '今天（初诊挂号）',
    'yue-Hant-HK': '今日（初診登記）',
    'ko-KR': '오늘 (초진 접수)',
    'fr-FR': 'Aujourd’hui (Première visite)',
  }[userLocale];
  const defaultSymptomsByLocale = {
    'ja-JP': '発熱・体調不良のため受診を希望しています。',
    'en-US': 'Requesting consultation for fever / feeling unwell.',
    'cmn-Hans-CN': '因发烧及身体不适希望就诊。',
    'yue-Hant-HK': '因為發燒同身體唔舒服希望睇醫生。',
    'ko-KR': '발열 및 컨디션 저하로 진료를 희망합니다.',
    'fr-FR': 'Demande de consultation pour fièvre et malaise général.',
  }[userLocale];

  const resolvedDeptUser =
    departmentLabel ||
    reservation?.departmentLabel ||
    (userLocale !== 'ja-JP' ? clinic?.departmentsEn?.[0] : undefined) ||
    clinic?.departments?.[0] ||
    defaultDeptByLocale;
  const resolvedDateTimeUser =
    appointmentDateTimeLabel ||
    (reservation?.date || reservation?.startTime
      ? [reservation.date, reservation.startTime].filter(Boolean).join(' ')
      : reservation?.preferredSlots?.[0] || defaultDateTimeByLocale);
  const resolvedSymptomsUser =
    symptomsMemo?.trim() ||
    reservation?.symptomsMemo?.trim() ||
    defaultSymptomsByLocale;

  const mapQuery = resolveClinicMapQuery(
    clinic ?? {
      isSandbox: isSandboxClinic || resolvedClinicNameJa.includes('模擬クリニック'),
      address: effectiveHospitalAddress,
    },
    effectiveHospitalAddress,
  );
  const embedMapSrc = buildEmbeddedMapSrc(mapQuery);

  const toggleCheckItem = (id: string) => {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate(12);
      } catch {
        // ignore
      }
    }
    setCheckedIds((prev) => {
      const next = prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id];
      saveCheckedItems(next);
      return next;
    });
  };

  const handleQuickCounterReply = (key: 'yes' | 'no' | 'written') => {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate(15);
      } catch {
        // ignore
      }
    }
    setActiveReplyKey(key);
    const phraseObj =
      key === 'yes'
        ? copy.quickReplyYes
        : key === 'no'
        ? copy.quickReplyNo
        : copy.quickReplyWritten;
    const spokenText = clinicLang.isOverseas
      ? getClinicQuickCounterPhrase(clinicLang.clinicLocale, key)
      : phraseObj.ja;
    void speakCareText(spokenText, {
      lang: clinicLang.ttsLanguageCode,
      voice: 'female',
      interrupt: true,
    });
  };

  const activeReplyObj =
    activeReplyKey === 'yes'
      ? copy.quickReplyYes
      : activeReplyKey === 'no'
      ? copy.quickReplyNo
      : activeReplyKey === 'written'
      ? copy.quickReplyWritten
      : null;
  const activeReplySpokenText =
    activeReplyKey && activeReplyObj
      ? clinicLang.isOverseas
        ? getClinicQuickCounterPhrase(clinicLang.clinicLocale, activeReplyKey)
        : activeReplyObj.ja
      : null;

  const activeReplyBannerLabel = clinicLang.isOverseas
    ? `${clinicLang.flag} ${clinicLang.shortBadge}`
    : {
        'ja-JP': '🇯🇵 窓口提示 ＆ 音声読み上げ',
        'en-US': '🇯🇵 Show to Reception & Japanese Audio',
        'cmn-Hans-CN': '🇯🇵 出示给前台 ＆ 日语语音朗读',
        'yue-Hant-HK': '🇯🇵 出示畀登記處 ＆ 日語發聲',
        'ko-KR': '🇯🇵 창구 제시 ＆ 일본어 음성 재생',
        'fr-FR': '🇯🇵 Afficher au guichet & Audio japonais',
      }[userLocale];

  const patientConfirmationSummaryByLocale = (() => {
    switch (userLocale) {
      case 'ja-JP':
        return `予約先：${resolvedClinicNameJa}（${resolvedDeptUser}）／ 日時：${resolvedDateTimeUser} ／ 症状メモ：${resolvedSymptomsUser}`;
      case 'en-US':
        return `Clinic: ${resolvedClinicNameUser} (${resolvedDeptUser}) · Slot: ${resolvedDateTimeUser} · Note: ${resolvedSymptomsUser}`;
      case 'cmn-Hans-CN':
        return `就诊医院：${resolvedClinicNameUser}（${resolvedDeptUser}）· 预约时间：${resolvedDateTimeUser} · 症状备注：${resolvedSymptomsUser}`;
      case 'yue-Hant-HK':
        return `求診診所：${resolvedClinicNameUser}（${resolvedDeptUser}）· 預約時間：${resolvedDateTimeUser} · 症狀備註：${resolvedSymptomsUser}`;
      case 'ko-KR':
        return `방문 병원: ${resolvedClinicNameUser} (${resolvedDeptUser}) · 예약 일시: ${resolvedDateTimeUser} · 증상 메모: ${resolvedSymptomsUser}`;
      case 'fr-FR':
        return `Clinique : ${resolvedClinicNameUser} (${resolvedDeptUser}) · Créneau : ${resolvedDateTimeUser} · Symptômes : ${resolvedSymptomsUser}`;
    }
  })();

  return (
    <section
      data-testid={testId}
      className={cx(
        'rounded-2xl border-2 border-voice/70 bg-surface shadow-sm',
        stickyDock && 'flex min-h-0 max-h-full flex-col overflow-hidden',
      )}
    >
      {/* 常駐ヘッダーバー（トップ画面ではワンタップで展開・折りたたみ可能） */}
      {!alwaysExpanded && (
        <div
          data-testid="step5-dock-header"
          className={cx(
            'flex flex-col sm:flex-row sm:items-center sm:justify-between',
            stickyDock ? 'shrink-0 gap-2 px-3 py-2.5' : 'gap-2.5 px-4 py-3',
          )}
        >
          <div className="min-w-0 space-y-1 sm:flex-1 select-none">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1 rounded-full bg-voice-soft px-2.5 py-0.5 text-[11px] font-bold text-voice-strong">
                <IdCard className="size-3.5 shrink-0" aria-hidden />
                <span>{copy.step5DockBadge}</span>
              </span>
              {reservation && (
                <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-900">
                  📌 {resolvedDateTimeUser}
                </span>
              )}
            </div>
            <p className="text-[14px] font-bold leading-snug text-ink">
              {copy.step5DockTitle}
            </p>
            <p className={cx('text-[12px] text-ink-2', stickyDock && 'hidden sm:block')}>
              {copy.step5DockSubtitle}
            </p>
          </div>

          <button
            type="button"
            data-testid="step5-toggle-button"
            aria-expanded={effectiveExpanded}
            onClick={() => setIsExpanded((prev) => !prev)}
            className={buttonClass(
              effectiveExpanded ? 'secondary' : 'accent',
              stickyDock ? 'sm' : 'md',
              cx(
                'w-full justify-center whitespace-normal leading-tight sm:w-auto sm:shrink-0 sm:whitespace-nowrap',
                stickyDock
                  ? 'px-3 py-2 text-xs'
                  : 'min-h-10 px-3 py-2 text-[13px] sm:min-h-9 sm:py-1.5 sm:text-[12px]',
                stickyDock && !effectiveExpanded && actionCueClass(true),
              ),
            )}
          >
            <span>{effectiveExpanded ? copy.step5CloseBtn : copy.step5OpenBtn}</span>
            {stickyDock ? (
              effectiveExpanded ? (
                <ChevronDown className="size-4 shrink-0" aria-hidden />
              ) : (
                <ChevronUp className="size-4 shrink-0" aria-hidden />
              )
            ) : effectiveExpanded ? (
              <ChevronUp className="size-4 shrink-0" aria-hidden />
            ) : (
              <ChevronDown className="size-4 shrink-0" aria-hidden />
            )}
          </button>
        </div>
      )}

      {effectiveExpanded && (() => {
        const bodyContent = (
          <>
          {/* 1. 大文字・高コントラスト2言語「受付提示カード」（病院側言語 ＋ 患者選択言語） */}
          <div
            data-testid="step5-reception-card"
            className="space-y-3 rounded-2xl border-2 border-neutral-900 bg-white p-4 text-neutral-950 shadow-sm"
          >
            <div className="space-y-0.5">
              <h3 className="text-[16px] font-bold text-neutral-950">
                {copy.receptionCardTitle}
              </h3>
              <p className="text-[12px] text-neutral-700">{copy.receptionCardSubtitle}</p>
            </div>

            {/* 上段：医療機関側の現地言語を大文字・高コントラストで表示 */}
            <div
              data-testid="reception-card-ja"
              className="space-y-1.5 rounded-xl border-2 border-neutral-900 bg-amber-50 p-3.5"
            >
              <span className="inline-block rounded bg-neutral-900 px-2.5 py-0.5 text-[11px] font-bold text-white">
                {clinicLang.isOverseas ? clinicCardCopy.badgeLabel : copy.hospitalLangBadge}
              </span>
              <p className="text-[19px] font-extrabold leading-snug text-neutral-950 select-text">
                {clinicCardCopy.headline}
              </p>
              <div className="space-y-1 pt-1 text-[15px] font-bold leading-relaxed text-neutral-900 select-text">
                <p>
                  {clinicCardCopy.clinicLabel}
                  {clinicLang.isOverseas ? resolvedClinicNameUser : resolvedClinicNameJa}
                </p>
                {effectiveHospitalAddress && (
                  <p data-testid="reception-card-ja-address">
                    {clinicCardCopy.addressLabel}
                    {effectiveHospitalAddress}
                  </p>
                )}
                <p>
                  {clinicCardCopy.deptAndTimeLabel(
                    clinicLang.isOverseas ? resolvedDeptUser : resolvedDeptJa,
                    clinicLang.isOverseas ? resolvedDateTimeUser : resolvedDateTimeJa,
                  )}
                </p>
                <p>
                  {clinicCardCopy.symptomsLabel}
                  {clinicLang.isOverseas ? resolvedSymptomsUser : resolvedSymptomsJa}
                </p>
                <p className="text-[13px] font-bold text-teal-900">
                  {clinicCardCopy.accessibilityNote}
                </p>
              </div>
            </div>

            {/* 下段：常に患者が選択している言語（6言語いずれか）を併記 */}
            <div
              data-testid="reception-card-user"
              className="space-y-1 rounded-xl border border-neutral-400 bg-neutral-50 p-3"
            >
              <span className="inline-block rounded bg-teal-800 px-2.5 py-0.5 text-[11px] font-bold text-white">
                {preset.flag} {copy.patientLangBadge}
              </span>
              <p className="text-[14px] font-bold leading-relaxed text-neutral-900 select-text">
                {patientConfirmationSummaryByLocale}
              </p>
              {resolvedPhone && (
                <p className="text-[12px] text-neutral-700 select-text">
                  {copy.phoneLabel}: {resolvedPhone}
                </p>
              )}
            </div>
          </div>

          {/* 2. 窓口での質問に対するワンタップ簡易返答ボタン（はい / いいえ / 筆談希望） */}
          <div
            data-testid="step5-quick-replies"
            className="space-y-2.5 rounded-xl border border-line bg-canvas p-3.5"
          >
            <p className="flex items-center gap-1.5 text-[13px] font-bold text-ink">
              <MessageSquare className="size-4 shrink-0 text-voice-strong" aria-hidden />
              <span>{copy.quickCounterTitle}</span>
            </p>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                data-testid="step5-reply-yes"
                onClick={() => handleQuickCounterReply('yes')}
                className={cx(
                  'flex min-h-11 items-center justify-center gap-1.5 rounded-xl border-2 px-2 py-2 text-center text-[13px] font-bold transition-colors',
                  activeReplyKey === 'yes'
                    ? 'border-voice bg-voice text-on-voice'
                    : 'border-line-strong bg-surface text-ink hover:border-voice',
                )}
              >
                <CheckCircle2 className="size-4 shrink-0" aria-hidden />
                <span>{copy.quickReplyYes.btn}</span>
              </button>
              <button
                type="button"
                data-testid="step5-reply-no"
                onClick={() => handleQuickCounterReply('no')}
                className={cx(
                  'flex min-h-11 items-center justify-center gap-1.5 rounded-xl border-2 px-2 py-2 text-center text-[13px] font-bold transition-colors',
                  activeReplyKey === 'no'
                    ? 'border-voice bg-voice text-on-voice'
                    : 'border-line-strong bg-surface text-ink hover:border-voice',
                )}
              >
                <XCircle className="size-4 shrink-0" aria-hidden />
                <span>{copy.quickReplyNo.btn}</span>
              </button>
              <button
                type="button"
                data-testid="step5-reply-written"
                onClick={() => handleQuickCounterReply('written')}
                className={cx(
                  'flex min-h-11 items-center justify-center gap-1.5 rounded-xl border-2 px-2 py-2 text-center text-[13px] font-bold transition-colors',
                  activeReplyKey === 'written'
                    ? 'border-voice bg-voice text-on-voice'
                    : 'border-line-strong bg-surface text-ink hover:border-voice',
                )}
              >
                <PenLine className="size-4 shrink-0" aria-hidden />
                <span>{copy.quickReplyWritten.btn}</span>
              </button>
            </div>

            {activeReplyObj && activeReplySpokenText && (
              <div
                data-testid="step5-active-reply-banner"
                className="space-y-1 rounded-xl border-2 border-neutral-900 bg-white p-3 text-neutral-950"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-teal-800">
                    {activeReplyBannerLabel}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      void speakCareText(activeReplySpokenText, {
                        lang: clinicLang.ttsLanguageCode,
                        voice: 'female',
                        interrupt: true,
                      })
                    }
                    className="inline-flex items-center gap-1 rounded-md border border-neutral-300 px-2 py-0.5 text-[11px] font-bold text-neutral-800 hover:bg-neutral-100"
                  >
                    <Volume2 className="size-3.5" aria-hidden />
                    <span>
                      {userLocale === 'ja-JP'
                        ? '音声'
                        : userLocale === 'cmn-Hans-CN'
                        ? '语音'
                        : userLocale === 'yue-Hant-HK'
                        ? '語音'
                        : userLocale === 'ko-KR'
                        ? '음성'
                        : userLocale === 'fr-FR'
                        ? 'Voix'
                        : 'Voice'}
                    </span>
                  </button>
                </div>
                <p className="text-[20px] font-extrabold leading-snug text-neutral-950 select-text">
                  {activeReplySpokenText}
                </p>
                {userLocale !== clinicLang.clinicLocale && (
                  <p className="text-[13px] font-medium text-neutral-700 select-text">
                    {preset.flag} {activeReplyObj.user}
                  </p>
                )}
              </div>
            )}
          </div>

          {/* 3. タップでチェックできる「持ち物チェックリスト」 */}
          <div
            data-testid="step5-checklist"
            className="space-y-2 rounded-xl border border-line bg-canvas p-3.5"
          >
            <p className="text-[13px] font-bold text-ink">{copy.checklistTitle}</p>
            <div className="space-y-1.5">
              {getItemsToBringChecklist(
                userLocale,
                clinicLang.clinicLocale,
                clinicLang.isOverseas,
              ).map((item) => {
                const checked = checkedIds.includes(item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="checkbox"
                    aria-checked={checked}
                    data-testid={`step5-check-${item.id}`}
                    onClick={() => toggleCheckItem(item.id)}
                    className={cx(
                      'flex w-full items-start gap-2.5 rounded-xl border px-3 py-2 text-left transition-colors',
                      checked
                        ? 'border-voice bg-voice-soft/70 text-ink'
                        : 'border-line-strong bg-surface text-ink hover:border-voice',
                    )}
                  >
                    {checked ? (
                      <CheckSquare className="mt-0.5 size-4 shrink-0 text-voice-strong" aria-hidden />
                    ) : (
                      <Square className="mt-0.5 size-4 shrink-0 text-ink-2" aria-hidden />
                    )}
                    <span className="space-y-0.5">
                      <span
                        className={cx(
                          'block text-[13px] font-bold select-text',
                          checked && 'line-through opacity-80',
                        )}
                      >
                        {item.userText}
                      </span>
                      {userLocale !== clinicLang.clinicLocale &&
                        item.clinicText !== item.userText && (
                          <span className="block text-[11px] text-ink-2 select-text">
                            {clinicLang.flag} {item.clinicText}
                          </span>
                        )}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 4. 病院周辺の埋め込みミニマップ（Embedded Map / キー未設定時は output=embed 自動フォールバック） */}
          <div
            data-testid="step5-embedded-map-section"
            className="space-y-2 rounded-xl border border-line bg-canvas p-3.5"
          >
            <div className="flex items-center justify-between gap-2">
              <p className="flex items-center gap-1.5 text-[13px] font-bold text-ink">
                <MapPin className="size-4 shrink-0 text-voice-strong" aria-hidden />
                <span>{copy.embeddedMapTitle}</span>
              </p>
              <span className="truncate text-[11px] text-ink-2">{mapQuery}</span>
            </div>
            <div className="overflow-hidden rounded-xl border border-line-strong bg-subtle">
              <iframe
                data-testid="step5-embedded-map"
                title={`Clinic Area Map - ${resolvedClinicNameJa}`}
                src={embedMapSrc}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                className="h-44 w-full border-0"
              />
            </div>
          </div>
          </>
        );

        {/* 5. 診察室へ入ったらこちら（180度反転対面診察 /consult を開く） */}
        const consultLink = (
          <Link
            href={CONSULT_PATH}
            onClick={() => {
              const handoffClinicName =
                userLocale === 'ja-JP' ? resolvedClinicNameJa : resolvedClinicNameUser;
              const handoffClinicAddress =
                userLocale === 'ja-JP'
                  ? resolvedAddressJa
                  : localizeJapaneseDomesticAddressForLocale(
                      resolvedAddressUser || effectiveHospitalAddress,
                      userLocale,
                    );
              const handoffComplaint =
                userLocale === 'ja-JP'
                  ? resolvedSymptomsJa
                  : rawSymptomsCandidate || resolvedSymptomsJa;
              requestConsultReset({
                clinicName: handoffClinicName,
                clinicAddress: handoffClinicAddress,
                chiefComplaint: handoffComplaint,
                reservationId: reservation?.id ?? reservationId,
              });
              onOpenConsult?.();
            }}
            data-testid="step5-open-consult-link"
            className={buttonClass(
              'primary',
              'lg',
              cx(
                'w-full px-3 py-3 text-center text-[13px] sm:text-[14px] whitespace-normal leading-snug',
                actionCueClass(alwaysExpanded || defaultExpanded || stickyDock),
              ),
            )}
          >
            <Stethoscope className="size-5 shrink-0" aria-hidden />
            <span>{copy.enterExamRoomBtn}</span>
          </Link>
        );

        return (
          <div
            data-testid="step5-expanded-body"
            className={cx(
              stickyDock
                ? 'flex min-h-0 max-h-[55svh] flex-1 flex-col overflow-hidden'
                : 'space-y-4 px-4 pt-4 pb-6',
              !alwaysExpanded && 'border-t border-line',
            )}
          >
            {stickyDock ? (
              <>
                <div className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain px-3.5 py-3.5">
                  {bodyContent}
                </div>
                <div className="shrink-0 border-t border-line bg-surface px-3.5 pt-3 pb-6">
                  {consultLink}
                </div>
              </>
            ) : (
              <>
                {bodyContent}
                {consultLink}
              </>
            )}
          </div>
        );
      })()}
    </section>
  );
}

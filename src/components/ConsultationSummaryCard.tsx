"use client";

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Calendar,
  CalendarPlus,
  ClipboardList,
  Clock,
  Home,
  MapPin,
  Pill,
  Plus,
  RotateCcw,
  Stethoscope,
} from 'lucide-react';
import { useUserLanguage } from '@/contexts/UserLanguageContext';
import {
  buildCalendarAllDayUrl,
  buildCalendarDayUrl,
  buildCalendarUrl,
  formatLocalizedDateInputValue,
  formatLocalizedDateWithWeekday,
  hasJapaneseBookingLeakForLocale,
  isValidDate,
  isValidTime,
  localizeSpokenCallPhrase,
  toIntlDateLocale,
  tokyoToday,
} from '@/lib/appointment';
import { formatSavedRecordTimestamp } from '@/lib/careStorage';
import { SANDBOX_CLINIC } from '@/lib/careTypes';
import type { ConsultationSummary, ConsultationTurn, DoctorLanguage } from '@/lib/careTypes';
import {
  getClinicLanguageMeta,
  localizeJapaneseDomesticAddressForLocale,
  normalizeClinicSpokenLocale,
  normalizeRomanizedAddressMacrons,
} from '@/lib/clinicRegion';
import type { ClinicSpokenLocale } from '@/lib/clinicRegion';
import { HOME_HUB_RESET_HREF, requestConsultReset, requestHomeHubReset } from '@/lib/homeReset';
import { getLocalePreset } from '@/lib/i18n';
import { getConsultUiCopy, getWizardUiCopy } from '@/lib/multilingual6Copy';
import type { SupportedLocale, UserLanguage } from '@/lib/userLanguage';
import { CareAiModeBadge } from './CareAiModeBadge';
import { LocalStorageBadge } from './LocalStorageBadge';
import { SectionHeading, buttonClass, cx } from './ui';

interface ConsultationSummaryCardProps {
  clinicName: string;
  clinicAddress?: string;
  recordedAt?: string;
  userLanguage?: UserLanguage;
  userLocale?: SupportedLocale;
  doctorLanguage?: DoctorLanguage;
  doctorLocale?: ClinicSpokenLocale | string;
  summary: ConsultationSummary;
  turns: ConsultationTurn[];
  savedLocally: boolean;
  onStartNew: () => void;
}

/**
 * 対面診察終了後のGemini構造化要約（主訴・診断ポイント・処方/指示）と次回受診日の自動抽出・Google Calendar登録画面。
 */
export function ConsultationSummaryCard({
  clinicName,
  clinicAddress,
  recordedAt,
  userLanguage: propLanguage,
  userLocale: propLocale,
  doctorLanguage = 'ja',
  doctorLocale,
  summary,
  turns,
  savedLocally,
  onStartNew,
}: ConsultationSummaryCardProps) {
  const { userLanguage: contextLanguage, userLocale: contextLocale } = useUserLanguage();
  const activeLanguage = propLanguage ?? contextLanguage ?? 'ja';
  const isEn = activeLanguage === 'en';
  const isOverseasEnDoctor =
    doctorLanguage === 'en' || (Boolean(doctorLocale) && doctorLocale !== 'ja-JP');

  const effectiveLocale: SupportedLocale =
    propLocale ??
    (activeLanguage === 'ja' || isOverseasEnDoctor
      ? 'ja-JP'
      : contextLocale === 'ja-JP'
      ? 'en-US'
      : contextLocale);
  const copy = getConsultUiCopy(effectiveLocale);
  const preset = getLocalePreset(effectiveLocale);
  const resolvedDoctorLocale: ClinicSpokenLocale =
    doctorLocale && doctorLocale !== 'ja-JP'
      ? normalizeClinicSpokenLocale(doctorLocale)
      : contextLocale === 'ja-JP'
      ? 'en-US'
      : contextLocale;
  const doctorClinicMeta = getClinicLanguageMeta(resolvedDoctorLocale);
  const wizardCopy = getWizardUiCopy(effectiveLocale);

  const intlDateLocale = toIntlDateLocale(effectiveLocale);

  const localizedClinicName = /EchoBridge Care/i.test(clinicName)
    ? effectiveLocale !== 'ja-JP'
      ? wizardCopy.sandboxName
      : SANDBOX_CLINIC.name
    : clinicName;

  const resolvedDefaultAddress =
    clinicAddress !== undefined && clinicAddress.trim() !== ''
      ? clinicAddress.trim().includes('1-2-3 Shinjuku') ||
        clinicAddress.trim() === SANDBOX_CLINIC.address
        ? effectiveLocale !== 'ja-JP'
          ? wizardCopy.sandboxAddress
          : SANDBOX_CLINIC.address
        : normalizeRomanizedAddressMacrons(
            localizeJapaneseDomesticAddressForLocale(clinicAddress.trim(), effectiveLocale),
          )
      : /EchoBridge Care/i.test(clinicName)
        ? effectiveLocale !== 'ja-JP'
          ? wizardCopy.sandboxAddress
          : SANDBOX_CLINIC.address
        : '';

  const resolvedDefaultTitle =
    summary.followUp.title &&
    !hasJapaneseBookingLeakForLocale(summary.followUp.title, effectiveLocale)
      ? summary.followUp.title.replace(
          /EchoBridge Care\s*(?:模擬クリニック|模擬診所|模拟诊所|모의 클리닉|Clinique simulée|Mock Clinic)/gi,
          localizedClinicName,
        )
      : copy.followUpDefaultTitle(localizedClinicName);

  const hasExplicitFollowUp = Boolean(
    summary.followUp.spokenText || summary.followUp.recommendedDate,
  );
  const [isFollowUpOpen, setIsFollowUpOpen] = useState<boolean>(hasExplicitFollowUp);

  const [followUpDate, setFollowUpDate] = useState<string>(
    summary.followUp.recommendedDate ?? tokyoToday(new Date()),
  );
  const [followUpTime, setFollowUpTime] = useState<string>(
    summary.followUp.recommendedStartTime ?? '',
  );
  const [hasEditedTitle, setHasEditedTitle] = useState(false);
  const [hasEditedAddress, setHasEditedAddress] = useState(false);
  const [followUpTitle, setFollowUpTitle] = useState<string>(resolvedDefaultTitle);
  const [followUpAddress, setFollowUpAddress] = useState<string>(resolvedDefaultAddress);

  useEffect(() => {
    if (!hasEditedTitle) {
      setFollowUpTitle(resolvedDefaultTitle);
    }
  }, [hasEditedTitle, resolvedDefaultTitle]);

  useEffect(() => {
    if (!hasEditedAddress) {
      setFollowUpAddress(resolvedDefaultAddress);
    }
  }, [hasEditedAddress, resolvedDefaultAddress]);

  const formatLocalizedFollowUpDate = (isoDate: string): string =>
    formatLocalizedDateWithWeekday(isoDate, effectiveLocale);

  const formatLocalizedPickerDate = (isoDate: string): string =>
    formatLocalizedDateInputValue(isoDate, effectiveLocale);

  const trimmedTime = followUpTime.trim();
  const safeFollowUpSpokenText = (() => {
    const raw = summary.followUp.spokenText?.trim();
    if (!raw) return null;
    if (!hasJapaneseBookingLeakForLocale(raw, effectiveLocale)) {
      return raw;
    }
    const localized = localizeSpokenCallPhrase(
      raw,
      effectiveLocale,
      'date',
      followUpDate,
      trimmedTime,
    );
    if (localized && !hasJapaneseBookingLeakForLocale(localized, effectiveLocale)) {
      return isValidTime(trimmedTime) && !localized.includes(trimmedTime)
        ? `${localized} ${trimmedTime}`
        : localized;
    }
    if (isValidDate(followUpDate)) {
      const dateText = formatLocalizedFollowUpDate(followUpDate);
      return isValidTime(trimmedTime) ? `${dateText} ${trimmedTime}` : dateText;
    }
    return formatLocalizedFollowUpDate(
      summary.followUp.recommendedDate ?? tokyoToday(new Date()),
    );
  })();

  const trimmedAddress = followUpAddress.trim();
  const isAllDayFollowUp = trimmedTime === '';
  const canOpenCalendar =
    isValidDate(followUpDate) &&
    Boolean(followUpTitle.trim()) &&
    (isAllDayFollowUp || isValidTime(trimmedTime));
  const calendarHref = canOpenCalendar
    ? isAllDayFollowUp
      ? buildCalendarAllDayUrl({
          title: followUpTitle.trim(),
          date: followUpDate,
          location: localizedClinicName,
          address: trimmedAddress,
          details: summary.followUp.details,
        })
      : buildCalendarUrl({
          title: followUpTitle.trim(),
          date: followUpDate,
          startTime: trimmedTime,
          endTime: null,
          location: localizedClinicName,
          address: trimmedAddress,
          details: summary.followUp.details,
        })
    : null;

  const handleBackToTop = () => {
    onStartNew();
    requestConsultReset();
    requestHomeHubReset();
  };

  return (
    <div className="mx-auto w-full max-w-md space-y-5 px-4 py-6" data-testid="consultation-summary-card">
      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <CareAiModeBadge
            ai={summary.ai}
            compact
            languageOverride={activeLanguage}
            localeOverride={effectiveLocale}
          />
          {isOverseasEnDoctor && (
            <span className="inline-flex items-center rounded-full bg-voice-soft px-2.5 py-0.5 text-[11px] font-bold text-voice-strong">
              {copy.overseasPairTitle(doctorClinicMeta.nativeName)}
            </span>
          )}
          {localizedClinicName && (
            <span
              data-testid="summary-clinic-name"
              className="inline-flex max-w-full items-center rounded-full border border-voice/30 bg-voice-soft px-2.5 py-0.5 text-left text-[11px] font-bold text-voice-strong break-words whitespace-normal"
            >
              {localizedClinicName}
            </span>
          )}
          {recordedAt && formatSavedRecordTimestamp(recordedAt) && (
            <span
              data-testid="summary-recorded-at"
              className="inline-flex items-center rounded-full border border-line bg-surface px-2.5 py-0.5 text-[11px] font-bold text-ink-2"
            >
              {formatSavedRecordTimestamp(recordedAt)}
            </span>
          )}
        </div>
        <h1 className="text-[22px] font-bold leading-snug text-ink">{copy.summaryCardTitle}</h1>
        <p className="text-[13px] text-ink-2">
          {savedLocally ? copy.summarySavedDesc : copy.summaryRestrictedDesc}
        </p>
      </div>

      <LocalStorageBadge localeOverride={effectiveLocale} />

      {/* 1. 主訴 */}
      <section className="space-y-2 rounded-xl border border-line bg-surface p-4">
        <div className="flex items-center gap-2">
          <ClipboardList className="size-4 shrink-0 text-voice-strong" aria-hidden />
          <h2 className="text-[15px] font-bold text-ink">{copy.chiefComplaintHeading}</h2>
        </div>
        {isEn && summary.chiefComplaintEn ? (
          <>
            <p className="text-[15px] font-bold leading-relaxed text-ink select-text">
              {preset.flag} {summary.chiefComplaintEn}
            </p>
            <p className="text-[13px] leading-relaxed text-ink-2 select-text">🇯🇵 {summary.chiefComplaint}</p>
          </>
        ) : (
          <>
            <p className="text-[15px] leading-relaxed text-ink select-text">{summary.chiefComplaint}</p>
            {isOverseasEnDoctor && summary.chiefComplaintEn && (
              <p className="text-[12px] leading-relaxed text-ink-2 select-text">
                {doctorClinicMeta.flag} {summary.chiefComplaintEn}
              </p>
            )}
          </>
        )}
      </section>

      {/* 2. 診断ポイント */}
      <section
        data-testid="summary-diagnostic-points-section"
        className="space-y-2.5 rounded-xl border border-line bg-surface p-4"
      >
        <div className="flex items-center gap-2">
          <Stethoscope className="size-4 shrink-0 text-voice-strong" aria-hidden />
          <h2 className="text-[15px] font-bold text-ink">{copy.diagnosticPointsHeading}</h2>
        </div>
        <ul className="list-disc space-y-1.5 pl-5 text-[14px] leading-relaxed text-ink select-text">
          {summary.diagnosticPoints.map((point, idx) => {
            const cleanedPoint = point.replace(/^[・•\-]\s*/, '');
            const enPoint = summary.diagnosticPointsEn?.[idx]?.replace(/^[・•\-]\s*/, '');
            return (
              <li key={`${idx}-${cleanedPoint}`}>
                {isEn && enPoint ? (
                  <>
                    <span className="font-bold">
                      {preset.flag} {enPoint}
                    </span>
                    <span className="mt-0.5 block text-[12px] text-ink-2">🇯🇵 {cleanedPoint}</span>
                  </>
                ) : (
                  <>
                    <span>{cleanedPoint}</span>
                    {isOverseasEnDoctor && enPoint && (
                      <span className="mt-0.5 block text-[12px] text-ink-2">
                        {doctorClinicMeta.flag} {enPoint}
                      </span>
                    )}
                  </>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      {/* 3. 処方・指示 */}
      <section
        data-testid="summary-prescriptions-section"
        className="space-y-2.5 rounded-xl border border-line bg-surface p-4"
      >
        <div className="flex items-center gap-2">
          <Pill className="size-4 shrink-0 text-voice-strong" aria-hidden />
          <h2 className="text-[15px] font-bold text-ink">{copy.prescriptionsHeading}</h2>
        </div>
        <ul className="list-disc space-y-1.5 pl-5 text-[14px] leading-relaxed text-ink select-text">
          {summary.prescriptionsAndInstructions.map((item, idx) => {
            const cleanedItem = item.replace(/^[・•\-]\s*/, '');
            const enItem = summary.prescriptionsAndInstructionsEn?.[idx]?.replace(/^[・•\-]\s*/, '');
            return (
              <li key={`${idx}-${cleanedItem}`}>
                {isEn && enItem ? (
                  <>
                    <span className="font-bold">
                      {preset.flag} {enItem}
                    </span>
                    <span className="mt-0.5 block text-[12px] text-ink-2">🇯🇵 {cleanedItem}</span>
                  </>
                ) : (
                  <>
                    <span>{cleanedItem}</span>
                    {isOverseasEnDoctor && enItem && (
                      <span className="mt-0.5 block text-[12px] text-ink-2">
                        {doctorClinicMeta.flag} {enItem}
                      </span>
                    )}
                  </>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      {/* 4. 再診日の自動抽出 ＋ Google Calendar 登録（明確な再診時期がない場合は初期折りたたみ） */}
      <section
        aria-labelledby="followup-calendar-heading"
        className="space-y-3 overflow-hidden rounded-xl border border-voice/40 bg-voice-soft p-4"
      >
        <SectionHeading id="followup-calendar-heading">{copy.followUpHeading}</SectionHeading>

        {safeFollowUpSpokenText ? (
          <p className="rounded-lg bg-surface px-3 py-2 text-[13px] font-bold text-voice-strong break-words">
            {copy.followUpExtracted(safeFollowUpSpokenText)}
          </p>
        ) : (
          <p className="text-[13px] text-ink-2">{copy.followUpNone}</p>
        )}

        {!isFollowUpOpen ? (
          <button
            type="button"
            data-testid="expand-manual-followup-button"
            onClick={() => setIsFollowUpOpen(true)}
            className={buttonClass('accent', 'md', 'w-full text-[13px]')}
          >
            <Plus className="size-4 shrink-0 text-voice-strong" aria-hidden />
            <span>{copy.followUpManualExpandBtn}</span>
          </button>
        ) : (
          <>
            <div className="space-y-2.5">
              <label className="block space-y-1">
                <span className="block text-[12px] font-bold text-ink-2">
                  {copy.followUpTitleLabel}
                </span>
                <textarea
                  rows={2}
                  data-testid="followup-title-input"
                  value={followUpTitle}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') event.preventDefault();
                  }}
                  onChange={(event) => {
                    setHasEditedTitle(true);
                    setFollowUpTitle(event.target.value.replace(/[\r\n]+/g, ' '));
                  }}
                  className="min-h-11 w-full resize-none rounded-lg border border-line-strong bg-surface px-3 py-2 text-base leading-snug text-ink break-words whitespace-pre-wrap select-text"
                />
              </label>

              <label className="block space-y-1">
                <span className="flex items-center gap-1 text-[12px] font-bold text-ink-2">
                  <MapPin className="size-3.5 shrink-0 text-voice-strong" aria-hidden />
                  <span>{copy.followUpAddressLabel}</span>
                </span>
                <textarea
                  rows={2}
                  data-testid="followup-clinic-address-input"
                  aria-label={copy.followUpAddressLabel}
                  value={followUpAddress}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') event.preventDefault();
                  }}
                  onChange={(event) => {
                    setHasEditedAddress(true);
                    setFollowUpAddress(event.target.value.replace(/[\r\n]+/g, ' '));
                  }}
                  placeholder={copy.followUpAddressPlaceholder}
                  className="min-h-11 w-full resize-none rounded-lg border border-line-strong bg-surface px-3 py-2 text-base leading-snug text-ink break-words whitespace-pre-wrap select-text"
                />
              </label>

              <div className="grid grid-cols-1 gap-2.5 min-[360px]:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
                <label className="block min-w-0 space-y-1">
                  <span className="block text-[12px] font-bold text-ink-2">
                    {copy.followUpDateLabel}
                  </span>
                  <div className="relative flex min-h-11 w-full min-w-0 items-center justify-between gap-1.5 rounded-lg border border-line-strong bg-surface px-2.5 text-[14px] sm:text-[15px] text-ink focus-within:border-voice focus-within:ring-2 focus-within:ring-voice/25">
                    <span
                      data-testid="followup-date-display"
                      className={cx(
                        'whitespace-nowrap font-medium tabular-nums',
                        !isValidDate(followUpDate) && 'text-ink-2',
                      )}
                    >
                      {formatLocalizedPickerDate(followUpDate)}
                    </span>
                    <Calendar className="size-4 shrink-0 text-ink-2" aria-hidden />
                    <input
                      type="date"
                      lang={intlDateLocale}
                      data-testid="followup-date-input"
                      aria-label={copy.followUpDateLabel}
                      value={followUpDate}
                      onClick={(event) => {
                        try {
                          event.currentTarget.showPicker?.();
                        } catch {
                          // Fallback to default browser behavior when showPicker is unsupported
                        }
                      }}
                      onChange={(event) => setFollowUpDate(event.target.value)}
                      className="absolute inset-0 h-full w-full cursor-pointer text-base opacity-0"
                    />
                  </div>
                </label>
                <label className="block min-w-0 space-y-1">
                  <span className="block text-[12px] font-bold text-ink-2">
                    {copy.followUpTimeLabel}
                  </span>
                  <div className="relative flex min-h-11 w-full min-w-0 items-center justify-between gap-1.5 rounded-lg border border-line-strong bg-surface px-2.5 text-[14px] sm:text-[15px] text-ink focus-within:border-voice focus-within:ring-2 focus-within:ring-voice/25">
                    <span className={cx('whitespace-nowrap font-medium tabular-nums', !trimmedTime && 'text-ink-2')}>
                      {isValidTime(trimmedTime) ? trimmedTime : '--:--'}
                    </span>
                    <Clock className="size-4 shrink-0 text-ink-2" aria-hidden />
                    <input
                      type="time"
                      lang={intlDateLocale}
                      data-testid="followup-time-input"
                      aria-label={copy.followUpTimeLabel}
                      value={followUpTime}
                      onClick={(event) => {
                        try {
                          event.currentTarget.showPicker?.();
                        } catch {
                          // Fallback to default browser behavior when showPicker is unsupported
                        }
                      }}
                      onChange={(event) => setFollowUpTime(event.target.value)}
                      className="absolute inset-0 h-full w-full cursor-pointer text-base opacity-0"
                    />
                  </div>
                </label>
              </div>

              {isValidDate(followUpDate) && (
                <p className="text-[13px] font-bold text-ink">
                  {formatLocalizedFollowUpDate(followUpDate)}
                </p>
              )}

              {isAllDayFollowUp && (
                <p className="text-[12px] text-ink-2" data-testid="followup-allday-hint">
                  {copy.followUpAllDayHint}
                </p>
              )}
            </div>

            {calendarHref && (
              <a
                href={calendarHref}
                target="_blank"
                rel="noopener noreferrer"
                data-testid="followup-calendar-link"
                className={buttonClass('primary', 'lg', 'w-full')}
              >
                <CalendarPlus className="size-5 shrink-0" aria-hidden />
                <span>{copy.followUpAddCalendarBtn}</span>
              </a>
            )}

            <a
              href={buildCalendarDayUrl(followUpDate)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-block text-[13px] font-bold text-voice-strong underline underline-offset-2"
            >
              {copy.followUpViewDayLink}
            </a>
          </>
        )}
      </section>

      {/* 対話ログ控え */}
      <details className="rounded-xl border border-line bg-surface">
        <summary className="flex min-h-11 cursor-pointer items-center justify-between px-4 py-3 text-[14px] font-bold text-ink">
          <span>{copy.transcriptAccordionTitle}</span>
          <span className="shrink-0 font-normal text-ink-2">
            {copy.transcriptCountLabel(turns.length)}
          </span>
        </summary>
        <ol className="space-y-2.5 border-t border-line px-4 py-3 text-[14px]">
          {turns.map((turn) => (
            <li key={turn.id} className="space-y-0.5">
              <p className="text-[12px] font-bold text-ink-2">
                {turn.speaker === 'doctor'
                  ? isOverseasEnDoctor
                    ? copy.overseasDoctorSpeakerLabel(doctorClinicMeta.nativeName)
                    : copy.speakerDoctor
                  : copy.speakerPatient}
              </p>
              <p className="text-ink select-text">{turn.japaneseText}</p>
              {(effectiveLocale !== 'ja-JP' || isOverseasEnDoctor) &&
                turn.englishText &&
                turn.englishText.trim() !== turn.japaneseText.trim() && (
                <p className="text-[12px] text-ink-2 select-text">
                  {isOverseasEnDoctor ? doctorClinicMeta.flag : preset.flag} {turn.englishText}
                </p>
              )}
            </li>
          ))}
        </ol>
      </details>

      <div className="space-y-2.5 pt-1">
        <Link
          href={HOME_HUB_RESET_HREF}
          onClick={handleBackToTop}
          data-testid="consult-back-to-top-link"
          className={buttonClass('primary', 'lg', 'w-full')}
        >
          <Home className="size-4 shrink-0" aria-hidden />
          <span>{copy.backToHomeBtn}</span>
        </Link>

        <button type="button" onClick={onStartNew} className={buttonClass('secondary', 'md', 'w-full')}>
          <RotateCcw className="size-4 shrink-0" aria-hidden />
          <span>{copy.startAnotherConsultBtn}</span>
        </button>
      </div>
    </div>
  );
}

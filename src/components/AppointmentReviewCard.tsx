"use client";

import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { AlertTriangle, Calendar, CalendarDays, CalendarPlus, Clock, Info, MapPin, Navigation } from 'lucide-react';
import { useIsMobileFrame } from '@/contexts/MobileFrameContext';
import { useUserLanguage } from '@/contexts/UserLanguageContext';
import { MOCK_AI_MODEL } from '@/lib/aiMeta';
import {
  SANDBOX_REAL_MAP_LANDMARK,
  buildCalendarDayUrl,
  buildCalendarUrl,
  buildLocalizedAppointmentTitle,
  buildMapsDirectionsUrl,
  buildMapsSearchUrl,
  checkSchedule,
  describeIssue,
  formatLocalizedDateInputValue,
  formatLocalizedDateWithWeekday,
  isReadyForCalendar,
  isValidDate,
  isValidTime,
  joinPlace,
  localizeSpokenCallPhrase,
  toIntlDateLocale,
} from '@/lib/appointment';
import type { ScheduleProblem } from '@/lib/appointment';
import type { AppointmentDraft, AppointmentField, AppointmentIssue } from '@/lib/callProtocol';
import { localizeJapaneseDomesticAddressForLocale, normalizeRomanizedAddressMacrons } from '@/lib/clinicRegion';
import { getSharedUiCopy } from '@/lib/multilingual6Copy';
import type { SupportedLocale } from '@/lib/userLanguage';
import { buttonClass, cx } from './ui';

/** 下書きの出どころ。AIが読み取ったものか、本人が一から入力するものか。 */
export type AppointmentSource = { kind: 'ai'; model: string } | { kind: 'manual' };

interface AppointmentReviewCardProps {
  appointment: AppointmentDraft;
  source: AppointmentSource;
  departmentLabel?: string;
}

// 高さは48px。日付と時刻の欄は、iOSで空のときに潰れないよう globals.css でも補う。
const INPUT_CLASS =
  'block min-h-12 w-full min-w-0 max-w-full box-border appearance-none rounded-lg border border-line-strong bg-surface px-3 py-2.5 text-[16px] text-ink focus:border-voice aria-invalid:border-danger';

function Field({
  label,
  needsCheck = false,
  fromAi = false,
  requiredBadgeLabel,
  aiExtractedBadgeLabel,
  children,
}: {
  label: string;
  needsCheck?: boolean;
  fromAi?: boolean;
  requiredBadgeLabel: string;
  aiExtractedBadgeLabel: string;
  children: ReactNode;
}) {
  return (
    <label className="block min-w-0 space-y-1.5">
      {/* 印はラベルのすぐ後ろに置く。幅が狭いと次の行へ回るので、並んだ欄は下端でそろえる。 */}
      <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] font-bold text-ink-2">
        {label}
        {needsCheck && (
          <span className="rounded-full border border-caution-line bg-caution-soft px-2 py-0.5 text-[12px] font-bold text-caution">
            {requiredBadgeLabel}
          </span>
        )}
        {fromAi && (
          <span className="rounded-full border border-voice/40 bg-voice-soft px-2 py-0.5 text-[12px] font-bold text-voice-strong">
            {aiExtractedBadgeLabel}
          </span>
        )}
      </span>
      {children}
    </label>
  );
}

type NoteTone = 'info' | 'caution' | 'danger';

const NOTE_TONES: Record<NoteTone, string> = {
  info: 'text-ink-2',
  caution: 'text-caution',
  danger: 'text-danger-strong',
};

function Note({ tone, children }: { tone: NoteTone; children: ReactNode }) {
  const Icon = tone === 'info' ? Info : AlertTriangle;
  return (
    <p className={cx('flex items-start gap-1.5 text-[13px] leading-relaxed', NOTE_TONES[tone], tone !== 'info' && 'font-bold')}>
      <Icon className="mt-[3px] size-3.5 shrink-0" aria-hidden />
      <span className="min-w-0 text-pretty [overflow-wrap:anywhere]">{children}</span>
    </p>
  );
}

function describeProblemForLocale(problem: ScheduleProblem, locale: string): string {
  const dict: Record<string, Record<ScheduleProblem['code'], string>> = {
    'en-US': {
      missing_date: 'Please select an appointment date.',
      missing_start: 'Please enter a start time.',
      past_date: 'This date is in the past — please verify.',
      past_time: 'This time has already passed today — please verify.',
      end_before_start: 'End time must be after start time.',
      differs_from_conversation: 'Differs from what was spoken in the conversation — please double-check.',
    },
    'cmn-Hans-CN': {
      missing_date: '请选择预约日期。',
      missing_start: '请输入开始时间。',
      past_date: '该日期已过去，请确认。',
      past_time: '今天该时间已过，请确认。',
      end_before_start: '结束时间必须晚于开始时间。',
      differs_from_conversation: '与通话中提到的时间不一致，请再次确认。',
    },
    'yue-Hant-HK': {
      missing_date: '請揀選預約日期。',
      missing_start: '請輸入開始時間。',
      past_date: '呢個日期已經過咗，請確認。',
      past_time: '今日呢個時間已經過咗，請確認。',
      end_before_start: '結束時間必須遲過開始時間。',
      differs_from_conversation: '同通話入面講嘅時間唔同，請再確認一次。',
    },
    'ko-KR': {
      missing_date: '예약 날짜를 선택해 주세요.',
      missing_start: '시작 시간을 입력해 주세요.',
      past_date: '이미 지난 날짜입니다. 다시 확인해 주세요.',
      past_time: '오늘 이미 지난 시간입니다. 다시 확인해 주세요.',
      end_before_start: '종료 시간은 시작 시간 이후여야 합니다.',
      differs_from_conversation: '통화에서 언급된 내용과 다릅니다. 다시 확인해 주세요.',
    },
    'fr-FR': {
      missing_date: 'Veuillez sélectionner une date de rendez-vous.',
      missing_start: 'Veuillez saisir une heure de début.',
      past_date: 'Cette date est déjà passée — veuillez vérifier.',
      past_time: 'Cette heure est déjà passée aujourd’hui — veuillez vérifier.',
      end_before_start: 'L’heure de fin doit être postérieure à l’heure de début.',
      differs_from_conversation: 'Diffère de ce qui a été dit pendant l’appel — veuillez vérifier.',
    },
  };
  return (dict[locale] ?? dict['en-US'])[problem.code];
}

function describeIssueForLocale(item: AppointmentIssue, locale: SupportedLocale): string {
  const value = item.value ?? '';
  const localizedSaid =
    localizeSpokenCallPhrase(
      item.said,
      locale,
      item.field === 'date' ? 'date' : 'time',
      item.field === 'date' ? value : undefined,
      item.field !== 'date' ? value : undefined,
    ) ??
    item.said ??
    '';
  const said = localizedSaid;
  if (locale === 'cmn-Hans-CN') {
    switch (item.code) {
      case 'weekday_mismatch':
        return `${value} 的星期与通话中的“${said}”不一致，请确认并选择日期。`;
      case 'date_mismatch':
        return `提取的日期（${value}）与通话中的“${said}”不一致，请确认并选择日期。`;
      case 'past_date':
        return `提取的日期（${value}）已过去，请确认并重新选择日期。`;
      case 'not_in_conversation':
        return item.field === 'date'
          ? '通话中未提及具体日期，已留空，请确认并输入日期。'
          : '通话中未提及具体时间，已留空，请确认并输入时间。';
      case 'unclear_time':
        return `无法从“${said}”确定具体时刻，请确认并输入时间。`;
      case 'time_mismatch':
        return `提取的时间（${value}）与通话中的“${said}”不一致，请确认并输入时间。`;
      case 'end_before_start':
        return `提取的结束时间（${value}）早于开始时间，已留空。`;
    }
  }
  if (locale === 'yue-Hant-HK') {
    switch (item.code) {
      case 'weekday_mismatch':
        return `${value} 嘅星期同通話入面講嘅「${said}」唔夾，請確認並揀選日期。`;
      case 'date_mismatch':
        return `擷取嘅日期（${value}）同通話入面講嘅「${said}」唔夾，請確認並揀選日期。`;
      case 'past_date':
        return `擷取嘅日期（${value}）已經過咗，請確認並重新揀選日期。`;
      case 'not_in_conversation':
        return item.field === 'date'
          ? '通話入面未提到確實日期，已留空，請確認並輸入日期。'
          : '通話入面未提到確實時間，已留空，請確認並輸入時間。';
      case 'unclear_time':
        return `未能由「${said}」判斷確實時間，請確認並輸入時間。`;
      case 'time_mismatch':
        return `擷取嘅時間（${value}）同通話入面講嘅「${said}」唔夾，請確認並輸入時間。`;
      case 'end_before_start':
        return `擷取嘅結束時間（${value}）早過開始時間，已留空。`;
    }
  }
  if (locale === 'ko-KR') {
    switch (item.code) {
      case 'weekday_mismatch':
        return `${value}의 요일이 통화 내용("${said}")과 일치하지 않습니다. 날짜를 확인해 주세요.`;
      case 'date_mismatch':
        return `추출된 날짜(${value})가 통화 내용("${said}")과 일치하지 않습니다. 날짜를 확인해 주세요.`;
      case 'past_date':
        return `추출된 날짜(${value})가 과거입니다. 날짜를 다시 선택해 주세요.`;
      case 'not_in_conversation':
        return item.field === 'date'
          ? '통화에서 구체적인 날짜가 언급되지 않아 비워 두었습니다. 날짜를 입력해 주세요.'
          : '통화에서 구체적인 시간이 언급되지 않아 비워 두었습니다. 시간을 입력해 주세요.';
      case 'unclear_time':
        return `"${said}"에서 정확한 시간을 특정할 수 없습니다. 시간을 확인해 입력해 주세요.`;
      case 'time_mismatch':
        return `추출된 시간(${value})이 통화 내용("${said}")과 다릅니다. 시간을 확인해 주세요.`;
      case 'end_before_start':
        return `추출된 종료 시간(${value})이 시작 시간보다 빨라 비워 두었습니다.`;
    }
  }
  if (locale === 'fr-FR') {
    switch (item.code) {
      case 'weekday_mismatch':
        return `Le jour de ${value} ne correspond pas à « ${said} » dans l’appel. Veuillez vérifier la date.`;
      case 'date_mismatch':
        return `La date extraite (${value}) ne correspond pas à « ${said} ». Veuillez vérifier la date.`;
      case 'past_date':
        return `La date extraite (${value}) est dans le passé. Veuillez sélectionner la date.`;
      case 'not_in_conversation':
        return item.field === 'date'
          ? 'Aucune date précise n’a été mentionnée pendant l’appel. Veuillez saisir la date.'
          : 'Aucune heure précise n’a été mentionnée pendant l’appel. Veuillez saisir l’heure.';
      case 'unclear_time':
        return `Impossible de déterminer une heure exacte à partir de « ${said} ». Veuillez saisir l’heure.`;
      case 'time_mismatch':
        return `L’heure extraite (${value}) ne correspond pas à « ${said} ». Veuillez vérifier l’heure.`;
      case 'end_before_start':
        return `L’heure de fin extraite (${value}) était antérieure au début et a été effacée.`;
    }
  }
  switch (item.code) {
    case 'weekday_mismatch':
      return `The weekday of ${value} did not match "${said}" in the call. Please confirm and select the date.`;
    case 'date_mismatch':
      return `Extracted date (${value}) did not match "${said}" in the call. Please confirm and select the date.`;
    case 'past_date':
      return `Extracted date (${value}) is in the past. Please confirm and select the date.`;
    case 'not_in_conversation':
      return item.field === 'date'
        ? 'No specific date was mentioned in the call, so it was left blank. Please confirm and enter the date.'
        : 'No specific time was mentioned in the call, so it was left blank. Please confirm and enter the time.';
    case 'unclear_time':
      return `Could not determine an exact time from "${said}". Please confirm and enter the time.`;
    case 'time_mismatch':
      return `Extracted time (${value}) did not match "${said}" in the call. Please confirm and enter the time.`;
    case 'end_before_start':
      return `Extracted end time (${value}) was earlier than the start time, so it was left blank.`;
  }
}

/**
 * 予定を本人が確認・修正するカード。
 * AIが入れた値には印を付け、本人が直したら外す。AIの値と本人の入力を混同させない。
 * 日時がそろわない・矛盾している間はカレンダーへ進めない。保存するのはGoogleカレンダーの画面で、本人が押したとき。
 */
export function AppointmentReviewCard({
  appointment,
  source,
  departmentLabel,
}: AppointmentReviewCardProps) {
  const { userLanguage, userLocale } = useUserLanguage();
  const isEn = userLanguage === 'en';
  const sharedCopy = getSharedUiCopy(userLocale);
  const isMobileFrame = useIsMobileFrame();
  const computeLocalizedTitle = (loc: SupportedLocale) =>
    buildLocalizedAppointmentTitle({
      rawTitle: appointment.title,
      clinicName: appointment.location,
      departmentLabel,
      locale: loc,
    });
  const computeLocalizedAddress = (loc: SupportedLocale) => {
    const rawAddr = normalizeRomanizedAddressMacrons(appointment.address ?? '');
    if (!rawAddr) return '';
    return loc === 'ja-JP'
      ? localizeJapaneseDomesticAddressForLocale(rawAddr, 'ja-JP')
      : normalizeRomanizedAddressMacrons(localizeJapaneseDomesticAddressForLocale(rawAddr, loc));
  };

  const [hasEditedTitle, setHasEditedTitle] = useState(false);
  const [hasEditedAddress, setHasEditedAddress] = useState(false);
  const [draft, setDraft] = useState<AppointmentDraft>(() => ({
    ...appointment,
    title: computeLocalizedTitle(userLocale),
    address: computeLocalizedAddress(userLocale),
  }));

  useEffect(() => {
    setDraft((prev) => {
      const nextTitle = hasEditedTitle ? prev.title : computeLocalizedTitle(userLocale);
      const nextAddress = hasEditedAddress ? prev.address : computeLocalizedAddress(userLocale);
      if (nextTitle === prev.title && nextAddress === prev.address) return prev;
      return { ...prev, title: nextTitle, address: nextAddress };
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userLocale, hasEditedTitle, hasEditedAddress]);

  // 過ぎた日時の判定に使う。カードを開いた時刻で十分で、表示のたびに変わらない値にする。
  const [openedAt] = useState(() => new Date());
  const update = (patch: Partial<AppointmentDraft>) => setDraft((prev) => ({ ...prev, ...patch }));
  const check = checkSchedule(draft, openedAt);
  const ready = check.blocking.length === 0 && isReadyForCalendar(draft);
  const address = draft.address ?? '';
  // 本人が直した場所で検索する。模擬クリニックの場合は実在する代表駅ランドマークへ補正する。
  const place = joinPlace(draft.location, address);
  const isSandboxPlace =
    /模擬クリニック|Mock Clinic|丸の内メディカルプラザ|Marunouchi Medical Plaza/i.test(place);
  const mapsUrl = buildMapsSearchUrl(isSandboxPlace ? SANDBOX_REAL_MAP_LANDMARK : place);
  const directionsUrl = buildMapsDirectionsUrl(
    isSandboxPlace ? SANDBOX_REAL_MAP_LANDMARK : address.trim() || place,
  );

  const aiFields = new Set<AppointmentField>(source.kind === 'ai' ? (appointment.aiFields ?? []) : []);
  // AIが入れた値のまま残っている項目だけに印を付ける（UI言語に合わせた初期整形時はAI抽出バッジを維持）。
  const fromAi = (field: AppointmentField) => {
    if (!aiFields.has(field)) return false;
    if (field === 'title') return !hasEditedTitle;
    if (field === 'address') return !hasEditedAddress;
    return draft[field] === appointment[field];
  };

  const localizedSpokenDate = localizeSpokenCallPhrase(
    draft.spoken?.date,
    userLocale,
    'date',
    draft.date,
    draft.startTime,
  );
  const localizedSpokenTime = localizeSpokenCallPhrase(
    draft.spoken?.time,
    userLocale,
    'time',
    draft.date,
    draft.startTime,
  );

  // AIの日時を採用しなかった理由。本人がその欄を入れるまで見せる。
  const pendingIssues = (fields: AppointmentIssue['field'][]) =>
    (appointment.issues ?? []).filter(
      (item) => fields.includes(item.field) && draft[item.field] === appointment[item.field],
    );
  const problemsFor = (fields: ScheduleProblem['field'][], list: ScheduleProblem[]) =>
    list.filter(
      (problem) =>
        fields.includes(problem.field) && problem.code !== 'missing_date' && problem.code !== 'missing_start',
    );
  const hasBlocking = (field: ScheduleProblem['field']) =>
    check.blocking.some((problem) => problem.field === field && !problem.code.startsWith('missing'));

  const dateNotes = {
    issues: pendingIssues(['date']),
    blocking: problemsFor(['date'], check.blocking),
    warnings: problemsFor(['date'], check.warnings),
  };
  const timeNotes = {
    issues: pendingIssues(['startTime', 'endTime']),
    blocking: problemsFor(['startTime', 'endTime'], check.blocking),
    warnings: problemsFor(['startTime', 'endTime'], check.warnings),
  };

  const openCalendar = () => {
    if (ready && isReadyForCalendar(draft)) {
      window.open(buildCalendarUrl(draft), '_blank', 'noopener');
    }
  };

  const intlDateLocale = toIntlDateLocale(userLocale);

  return (
    <div className="space-y-5 rounded-xl border border-line bg-surface p-4">
      {source.kind === 'ai' && source.model === MOCK_AI_MODEL ? (
        <p className="text-[14px] font-bold leading-relaxed text-caution">
          {sharedCopy.calMockNotice}
        </p>
      ) : source.kind === 'ai' ? (
        <p className="text-[14px] leading-relaxed text-ink-2">
          {sharedCopy.calAiNotice(source.model)}
        </p>
      ) : (
        <p className="text-[14px] leading-relaxed text-ink-2">
          {sharedCopy.calManualNotice(Boolean(appointment.location))}
        </p>
      )}

      <Field
        label={sharedCopy.calEventTitleLabel}
        fromAi={fromAi('title')}
        requiredBadgeLabel={sharedCopy.calRequiredBadge}
        aiExtractedBadgeLabel={sharedCopy.calAiExtractedBadge}
      >
        <input
          value={draft.title}
          onChange={(event) => {
            setHasEditedTitle(true);
            update({ title: event.target.value });
          }}
          className={INPUT_CLASS}
        />
      </Field>

      <div
        className={cx(
          'grid gap-4',
          !isMobileFrame && 'sm:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] sm:items-start',
        )}
      >
        <div className="min-w-0 space-y-2">
          <Field
            label={sharedCopy.calDateLabel}
            needsCheck={!draft.date}
            fromAi={fromAi('date')}
            requiredBadgeLabel={sharedCopy.calRequiredBadge}
            aiExtractedBadgeLabel={sharedCopy.calAiExtractedBadge}
          >
            <div
              className={cx(
                'relative flex min-h-12 w-full min-w-0 items-center justify-between gap-1.5 rounded-lg border bg-surface px-2.5 py-2.5 text-[14px] sm:text-[15px] text-ink focus-within:border-voice focus-within:ring-2 focus-within:ring-voice/25',
                hasBlocking('date') ? 'border-danger' : 'border-line-strong',
              )}
            >
              <span
                data-testid="appointment-date-display"
                className={cx(
                  'whitespace-nowrap font-medium tabular-nums',
                  !(draft.date && isValidDate(draft.date)) && 'text-ink-2',
                )}
              >
                {formatLocalizedDateInputValue(draft.date, userLocale)}
              </span>
              <Calendar className="size-4 shrink-0 text-ink-2" aria-hidden />
              <input
                type="date"
                lang={intlDateLocale}
                value={draft.date ?? ''}
                onClick={(event) => {
                  try {
                    event.currentTarget.showPicker?.();
                  } catch {
                    // Fallback to default browser behavior when showPicker is unsupported
                  }
                }}
                onChange={(event) => update({ date: event.target.value || null })}
                aria-describedby="appointment-date-notes"
                aria-invalid={hasBlocking('date') || undefined}
                className="absolute inset-0 h-full w-full cursor-pointer text-[16px] opacity-0"
              />
            </div>
          </Field>
          <div id="appointment-date-notes" className="space-y-1">
            {draft.date && isValidDate(draft.date) && (
              <p className="text-[14px] font-bold text-ink tabular-nums">
                {formatLocalizedDateWithWeekday(draft.date, userLocale)}
              </p>
            )}
            {localizedSpokenDate && (
              <Note tone="info">{sharedCopy.calSpokenInCall(localizedSpokenDate)}</Note>
            )}
            {dateNotes.issues.map((item) => (
              <Note key={item.code} tone="caution">
                {isEn ? describeIssueForLocale(item, userLocale) : describeIssue(item)}
              </Note>
            ))}
            {dateNotes.blocking.map((problem) => (
              <Note key={problem.code} tone="danger">
                {isEn ? describeProblemForLocale(problem, userLocale) : problem.message}
              </Note>
            ))}
            {dateNotes.warnings.map((problem) => (
              <Note key={problem.code} tone="caution">
                {isEn ? describeProblemForLocale(problem, userLocale) : problem.message}
              </Note>
            ))}
          </div>
        </div>

        <div className="min-w-0 space-y-2">
          <div className="grid grid-cols-1 gap-3 min-[360px]:grid-cols-2 items-end">
            <Field
              label={sharedCopy.calStartLabel}
              needsCheck={!draft.startTime}
              fromAi={fromAi('startTime')}
              requiredBadgeLabel={sharedCopy.calRequiredBadge}
              aiExtractedBadgeLabel={sharedCopy.calAiExtractedBadge}
            >
              <div
                className={cx(
                  'relative flex min-h-12 w-full min-w-0 items-center justify-between gap-2 rounded-lg border bg-surface px-3 py-2.5 text-[16px] text-ink focus-within:border-voice focus-within:ring-2 focus-within:ring-voice/25',
                  hasBlocking('startTime') ? 'border-danger' : 'border-line-strong',
                )}
              >
                <span
                  className={cx(
                    'truncate font-medium tabular-nums',
                    !(draft.startTime && isValidTime(draft.startTime)) && 'text-ink-2',
                  )}
                >
                  {draft.startTime && isValidTime(draft.startTime) ? draft.startTime : '--:--'}
                </span>
                <Clock className="size-4 shrink-0 text-ink-2" aria-hidden />
                <input
                  type="time"
                  lang={intlDateLocale}
                  value={draft.startTime ?? ''}
                  onClick={(event) => {
                    try {
                      event.currentTarget.showPicker?.();
                    } catch {
                      // Fallback to default browser behavior when showPicker is unsupported
                    }
                  }}
                  onChange={(event) => update({ startTime: event.target.value || null })}
                  aria-describedby="appointment-time-notes"
                  aria-invalid={hasBlocking('startTime') || undefined}
                  className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                />
              </div>
            </Field>
            <Field
              label={sharedCopy.calEndLabel}
              fromAi={fromAi('endTime')}
              requiredBadgeLabel={sharedCopy.calRequiredBadge}
              aiExtractedBadgeLabel={sharedCopy.calAiExtractedBadge}
            >
              <div
                className={cx(
                  'relative flex min-h-12 w-full min-w-0 items-center justify-between gap-2 rounded-lg border bg-surface px-3 py-2.5 text-[16px] text-ink focus-within:border-voice focus-within:ring-2 focus-within:ring-voice/25',
                  hasBlocking('endTime') ? 'border-danger' : 'border-line-strong',
                )}
              >
                <span
                  className={cx(
                    'truncate font-medium tabular-nums',
                    !(draft.endTime && isValidTime(draft.endTime)) && 'text-ink-2',
                  )}
                >
                  {draft.endTime && isValidTime(draft.endTime) ? draft.endTime : '--:--'}
                </span>
                <Clock className="size-4 shrink-0 text-ink-2" aria-hidden />
                <input
                  type="time"
                  lang={intlDateLocale}
                  value={draft.endTime ?? ''}
                  onClick={(event) => {
                    try {
                      event.currentTarget.showPicker?.();
                    } catch {
                      // Fallback to default browser behavior when showPicker is unsupported
                    }
                  }}
                  onChange={(event) => update({ endTime: event.target.value || null })}
                  aria-describedby="appointment-time-notes"
                  aria-invalid={hasBlocking('endTime') || undefined}
                  className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                />
              </div>
            </Field>
          </div>
          <div id="appointment-time-notes" className="space-y-1">
            {localizedSpokenTime && (
              <Note tone="info">{sharedCopy.calSpokenInCall(localizedSpokenTime)}</Note>
            )}
            {timeNotes.issues.map((item) => (
              <Note key={`${item.field}-${item.code}`} tone="caution">
                {isEn ? describeIssueForLocale(item, userLocale) : describeIssue(item)}
              </Note>
            ))}
            {timeNotes.blocking.map((problem) => (
              <Note key={`${problem.field}-${problem.code}`} tone="danger">
                {isEn ? describeProblemForLocale(problem, userLocale) : problem.message}
              </Note>
            ))}
            {timeNotes.warnings.map((problem) => (
              <Note key={`${problem.field}-${problem.code}`} tone="caution">
                {isEn ? describeProblemForLocale(problem, userLocale) : problem.message}
              </Note>
            ))}
          </div>
        </div>
      </div>

      <div className="space-y-3">
        <Field
          label={sharedCopy.calLocationLabel}
          fromAi={fromAi('location')}
          requiredBadgeLabel={sharedCopy.calRequiredBadge}
          aiExtractedBadgeLabel={sharedCopy.calAiExtractedBadge}
        >
          <input
            value={draft.location}
            onChange={(event) => update({ location: event.target.value })}
            className={INPUT_CLASS}
          />
        </Field>
        <Field
          label={sharedCopy.calAddressLabel}
          fromAi={fromAi('address')}
          requiredBadgeLabel={sharedCopy.calRequiredBadge}
          aiExtractedBadgeLabel={sharedCopy.calAiExtractedBadge}
        >
          <input
            value={address}
            onChange={(event) => {
              setHasEditedAddress(true);
              update({ address: event.target.value });
            }}
            placeholder={sharedCopy.calAddressPlaceholder}
            className={INPUT_CLASS}
          />
        </Field>
        {mapsUrl && (
          <div className="space-y-1 text-[13px] leading-relaxed text-ink-2">
            <div className="flex flex-wrap gap-x-4 gap-y-1">
              <a
                href={mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 max-w-full items-start gap-1.5 py-2.5 font-bold text-voice-strong underline underline-offset-2"
              >
                <MapPin className="mt-0.5 size-4 shrink-0" aria-hidden />
                <span className="min-w-0 [overflow-wrap:anywhere]">
                  {sharedCopy.calSearchMaps(place)}
                </span>
              </a>
              {directionsUrl && (
                <a
                  href={directionsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 max-w-full items-start gap-1.5 py-2.5 font-bold text-voice-strong underline underline-offset-2"
                >
                  <Navigation className="mt-0.5 size-4 shrink-0" aria-hidden />
                  <span className="min-w-0">{sharedCopy.calOpenDirections}</span>
                </a>
              )}
            </div>
            <p>{sharedCopy.calVerifyMapsHint}</p>
          </div>
        )}
      </div>

      <Field
        label={sharedCopy.calNotesLabel}
        fromAi={fromAi('details')}
        requiredBadgeLabel={sharedCopy.calRequiredBadge}
        aiExtractedBadgeLabel={sharedCopy.calAiExtractedBadge}
      >
        <textarea
          value={draft.details}
          onChange={(event) => update({ details: event.target.value })}
          rows={2}
          className={`${INPUT_CLASS} resize-none leading-relaxed`}
        />
      </Field>

      <div className="space-y-2 border-t border-line pt-4">
        <button
          type="button"
          onClick={openCalendar}
          disabled={!ready}
          aria-describedby="appointment-calendar-status"
          className={buttonClass('primary', 'lg', 'w-full px-4')}
        >
          <CalendarPlus className="size-5 shrink-0" aria-hidden />
          {sharedCopy.calAddBtnSingle ? (
            <span>{sharedCopy.calAddBtnSingle}</span>
          ) : (
            <span className="min-w-0 text-left">
              <span className="whitespace-nowrap">Google カレンダー</span>
              <span className="whitespace-nowrap">に追加</span>
            </span>
          )}
        </button>
        <div id="appointment-calendar-status" className="text-[13px] leading-relaxed text-ink-2">
          {ready ? (
            <p>{sharedCopy.calReadyHint}</p>
          ) : (
            <>
              <p className="font-bold text-ink">{sharedCopy.calFixHeading}</p>
              <ul className="list-disc space-y-0.5 pl-5">
                {check.blocking.map((problem) => (
                  <li key={`${problem.field}-${problem.code}`}>
                    {isEn ? describeProblemForLocale(problem, userLocale) : problem.message}
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
        <a
          href={buildCalendarDayUrl(draft.date)}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-11 max-w-full items-start gap-1.5 py-2.5 text-[14px] font-bold text-voice-strong underline underline-offset-2"
        >
          <CalendarDays className="mt-0.5 size-4 shrink-0" aria-hidden />
          <span className="min-w-0">
            {draft.date ? sharedCopy.calViewDay : sharedCopy.calOpenCalendar}
          </span>
        </a>
      </div>
    </div>
  );
}

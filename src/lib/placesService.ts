import { resolveClinicMapQuery } from './appointment';
import { SANDBOX_CLINIC } from './careTypes';
import type { ClinicCandidate, DepartmentChoice } from './careTypes';
import {
  detectClinicLanguageFromLocation,
  normalizeJapaneseDomesticAddress,
  normalizeJapaneseDomesticClinicName,
  normalizeRomanizedAddressMacrons,
} from './clinicRegion';
import { DEPARTMENT_LABELS_5, getPhase1Copy, inferDepartmentChoiceFromSymptoms } from './i18n';
import {
  doesClinicMatchParsedSlot,
  localizePreferredSlot,
  parsePreferredSlots,
  resolveTargetWeekdayForSlot,
  type ParsedPreferredSlot,
} from './preferredSlotParser';

export { localizePreferredSlot };
import { normalizeToSupportedLocale } from './userLanguage';
import type { SupportedLocale } from './userLanguage';

export const PLACES_TIMEOUT_MS = 3_500;

export const WEEKDAY_CODES = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'] as const;
export type WeekdayCode = (typeof WEEKDAY_CODES)[number];

export const WEEKDAY_TIME_BANDS = ['am', 'pm', 'all_day'] as const;
export type WeekdayTimeBand = (typeof WEEKDAY_TIME_BANDS)[number];

export const TIME_FILTER_MODES = ['earliest', 'today', 'weekday'] as const;
export type TimeFilterMode = (typeof TIME_FILTER_MODES)[number];

export type PlacesDataSource = 'google_places' | 'mock_fallback';

export interface SmartPlacesRequest {
  department?: string;
  departmentChoice?: DepartmentChoice;
  area?: string;
  userLocale?: string;
  timeFilter?: TimeFilterMode;
  weekday?: WeekdayCode;
  timeBand?: WeekdayTimeBand;
  preferredSlots?: string[];
}

export interface SmartPlacesResponse {
  places: ClinicCandidate[];
  source: PlacesDataSource;
  resolvedSlotLabel: string;
  appliedFilter: TimeFilterMode;
  appliedWeekday?: WeekdayCode;
}

interface GooglePlacesApiItem {
  id?: string;
  displayName?: { text?: string };
  formattedAddress?: string;
  nationalPhoneNumber?: string;
  currentOpeningHours?: { openNow?: boolean; weekdayDescriptions?: string[] };
  regularOpeningHours?: { weekdayDescriptions?: string[] };
}

interface GooglePlacesTextSearchPayload {
  places?: GooglePlacesApiItem[];
}

const WEEKDAY_INDEX_MAP: Record<WeekdayCode, number> = {
  mon: 0,
  tue: 1,
  wed: 2,
  thu: 3,
  fri: 4,
  sat: 5,
  sun: 6,
};

const WEEKDAY_TIME_BAND_LABELS: Record<SupportedLocale, Record<WeekdayTimeBand, string>> = {
  'ja-JP': { am: '午前 9:30〜12:00', pm: '午後 14:00〜17:00', all_day: '終日可' },
  'en-US': { am: 'AM 9:30–12:00', pm: 'PM 14:00–17:00', all_day: 'All day' },
  'cmn-Hans-CN': { am: '上午 9:30〜12:00', pm: '下午 14:00〜17:00', all_day: '全天可' },
  'yue-Hant-HK': { am: '朝早 9:30〜12:00', pm: '下晝 14:00〜17:00', all_day: '全日可' },
  'ko-KR': { am: '오전 9:30~12:00', pm: '오후 14:00~17:00', all_day: '종일 가능' },
  'fr-FR': { am: 'Matin 9h30–12h00', pm: 'Après-midi 14h00–17h00', all_day: 'Toute la journée' },
};

export function getWeekdayTimeBandLabels(
  locale: SupportedLocale,
): Record<WeekdayTimeBand, string> {
  return WEEKDAY_TIME_BAND_LABELS[locale] ?? WEEKDAY_TIME_BAND_LABELS['ja-JP'];
}

export function buildWeekdayTimeBandLabel(
  locale: SupportedLocale,
  weekday: WeekdayCode,
  timeBand: WeekdayTimeBand,
): string {
  const copy = getPhase1Copy(locale);
  const dayIdx = WEEKDAY_INDEX_MAP[weekday] ?? 0;
  const dayLabel = copy.weekdays[dayIdx] ?? copy.weekdays[0];

  switch (locale) {
    case 'ja-JP':
      if (timeBand === 'am') return `${dayLabel}曜 午前(9:30〜12:00)`;
      if (timeBand === 'pm') return `${dayLabel}曜 午後(14:00〜17:00)`;
      return `${dayLabel}曜 終日可`;
    case 'en-US':
      if (timeBand === 'am') return `${dayLabel} Morning (9:30–12:00)`;
      if (timeBand === 'pm') return `${dayLabel} Afternoon (14:00–17:00)`;
      return `${dayLabel} All day`;
    case 'cmn-Hans-CN':
      if (timeBand === 'am') return `${dayLabel} 上午(9:30〜12:00)`;
      if (timeBand === 'pm') return `${dayLabel} 下午(14:00〜17:00)`;
      return `${dayLabel} 全天可`;
    case 'yue-Hant-HK':
      if (timeBand === 'am') return `${dayLabel} 朝早(9:30〜12:00)`;
      if (timeBand === 'pm') return `${dayLabel} 下晝(14:00〜17:00)`;
      return `${dayLabel} 全日可`;
    case 'ko-KR':
      if (timeBand === 'am') return `${dayLabel}요일 오전(9:30~12:00)`;
      if (timeBand === 'pm') return `${dayLabel}요일 오후(14:00~17:00)`;
      return `${dayLabel}요일 종일 가능`;
    case 'fr-FR':
      if (timeBand === 'am') return `${dayLabel} Matin (9h30–12h00)`;
      if (timeBand === 'pm') return `${dayLabel} Après-midi (14h00–17h00)`;
      return `${dayLabel} Toute la journée`;
  }
}

export function translateWeekdaySlotToJapanese(
  slot: string,
  locale: SupportedLocale,
): string | null {
  const trimmed = slot.trim();
  if (!trimmed) return null;

  const weekdayMatchers: readonly { code: WeekdayCode; pattern: RegExp }[] = [
    { code: 'mon', pattern: /月曜|^mon\b|\bmon\b|周一|星期一|월요일|월요|\blun/i },
    { code: 'tue', pattern: /火曜|^tue\b|\btue\b|周二|星期二|화요일|화요|\bmar/i },
    { code: 'wed', pattern: /水曜|^wed\b|\bwed\b|周三|星期三|수요일|수요|\bmer/i },
    { code: 'thu', pattern: /木曜|^thu\b|\bthu\b|周四|星期四|목요일|목요|\bjeu/i },
    { code: 'fri', pattern: /金曜|^fri\b|\bfri\b|周五|星期五|금요일|금요|\bven/i },
    { code: 'sat', pattern: /土曜|^sat\b|\bsat\b|周六|星期六|토요일|토요|\bsam/i },
    { code: 'sun', pattern: /日曜|^sun\b|\bsun\b|周日|星期日|일요일|일요|\bdim/i },
  ];

  let matchedDay: WeekdayCode | null = null;
  for (const matcher of weekdayMatchers) {
    if (matcher.pattern.test(trimmed)) {
      matchedDay = matcher.code;
      break;
    }
  }
  if (!matchedDay) {
    if (locale === 'ja-JP') return null;
    return null;
  }

  let band: WeekdayTimeBand = 'all_day';
  if (/午前|morning|\bam\b|上午|朝早|오전|matin|9:30|9h30/i.test(trimmed)) {
    band = 'am';
  } else if (/午後|afternoon|\bpm\b|下午|下晝|오후|après-midi|14:00|14h00/i.test(trimmed)) {
    band = 'pm';
  }

  return buildWeekdayTimeBandLabel('ja-JP', matchedDay, band);
}

export function buildTodayTimeBandLabel(
  locale: SupportedLocale,
  timeBand: WeekdayTimeBand,
): string {
  switch (locale) {
    case 'ja-JP':
      if (timeBand === 'am') return '今日 午前(9:30〜12:00)';
      if (timeBand === 'pm') return '今日 午後(14:00〜17:00)';
      return '今日 終日可';
    case 'en-US':
      if (timeBand === 'am') return 'Today Morning (9:30–12:00)';
      if (timeBand === 'pm') return 'Today Afternoon (14:00–17:00)';
      return 'Today All day';
    case 'cmn-Hans-CN':
      if (timeBand === 'am') return '今天 上午(9:30〜12:00)';
      if (timeBand === 'pm') return '今天 下午(14:00〜17:00)';
      return '今天 全天可';
    case 'yue-Hant-HK':
      if (timeBand === 'am') return '今日 朝早(9:30〜12:00)';
      if (timeBand === 'pm') return '今日 下晝(14:00〜17:00)';
      return '今日 全日可';
    case 'ko-KR':
      if (timeBand === 'am') return '오늘 오전(9:30~12:00)';
      if (timeBand === 'pm') return '오늘 오후(14:00~17:00)';
      return '오늘 종일 가능';
    case 'fr-FR':
      if (timeBand === 'am') return 'Aujourd’hui Matin (9h30–12h00)';
      if (timeBand === 'pm') return 'Aujourd’hui Après-midi (14h00–17h00)';
      return 'Aujourd’hui Toute la journée';
  }
}

const ROLLING_WEEKDAY_SHORT: Record<SupportedLocale, readonly string[]> = {
  'ja-JP': ['日', '月', '火', '水', '木', '金', '土'],
  'en-US': ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
  'cmn-Hans-CN': ['周日', '周一', '周二', '周三', '周四', '周五', '周六'],
  'yue-Hant-HK': ['日', '一', '二', '三', '四', '五', '六'],
  'ko-KR': ['일', '월', '화', '수', '목', '금', '토'],
  'fr-FR': ['dim.', 'lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.'],
};

const TODAY_TOMORROW_DAY_LABELS: Record<SupportedLocale, readonly string[]> = {
  'ja-JP': ['日曜', '月曜', '火曜', '水曜', '木曜', '金曜', '土曜'],
  'en-US': ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
  'cmn-Hans-CN': ['周日', '周一', '周二', '周三', '周四', '周五', '周六'],
  'yue-Hant-HK': ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'],
  'ko-KR': ['일요일', '월요일', '화요일', '수요일', '목요일', '금요일', '토요일'],
  'fr-FR': ['dim.', 'lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.'],
};

const CLOSED_LABEL_BY_LOCALE: Record<SupportedLocale, string> = {
  'ja-JP': '休診',
  'en-US': 'Closed',
  'cmn-Hans-CN': '休诊',
  'yue-Hant-HK': '休息',
  'ko-KR': '휴진',
  'fr-FR': 'Fermé',
};

const WEEKDAY_LINE_MATCHERS: ReadonlyArray<{ code: WeekdayCode; pattern: RegExp }> = [
  { code: 'mon', pattern: /^(?:月曜日?|Monday|星期一|周一|월요일|lundi)\s*[:：]/i },
  { code: 'tue', pattern: /^(?:火曜日?|Tuesday|星期二|周二|화요일|mardi)\s*[:：]/i },
  { code: 'wed', pattern: /^(?:水曜日?|Wednesday|星期三|周三|수요일|mercredi)\s*[:：]/i },
  { code: 'thu', pattern: /^(?:木曜日?|Thursday|星期四|周四|목요일|jeudi)\s*[:：]/i },
  { code: 'fri', pattern: /^(?:金曜日?|Friday|星期五|周五|금요일|vendredi)\s*[:：]/i },
  { code: 'sat', pattern: /^(?:土曜日?|Saturday|星期六|周六|토요일|samedi)\s*[:：]/i },
  { code: 'sun', pattern: /^(?:日曜日?|Sunday|星期日|周日|일요일|dimanche)\s*[:：]/i },
];

const JS_DAY_TO_WEEKDAY_CODE: readonly WeekdayCode[] = [
  'sun',
  'mon',
  'tue',
  'wed',
  'thu',
  'fri',
  'sat',
];

function normalizeHoursRangeText(raw: string, locale: SupportedLocale): string {
  const cleaned = raw
    .trim()
    .replace(/(\d{1,2})時(\d{2})分/gu, '$1:$2')
    .replace(/(\d{1,2})時/gu, '$1:00')
    .replace(/[～〜~]/g, locale === 'ja-JP' || locale === 'cmn-Hans-CN' || locale === 'yue-Hant-HK' ? '〜' : '–');
  if (/^(?:定休日|休診|Closed|休息|休诊|휴무|휴진|Fermé)/i.test(cleaned)) {
    return CLOSED_LABEL_BY_LOCALE[locale];
  }
  return cleaned;
}

function extractHoursValueForWeekday(
  weekdayDescriptions: readonly string[] | undefined,
  supportedWeekdays: readonly WeekdayCode[] | undefined,
  defaultOpenRange: string,
  dayCode: WeekdayCode,
  locale: SupportedLocale,
): string {
  if (weekdayDescriptions && weekdayDescriptions.length > 0) {
    const matcher = WEEKDAY_LINE_MATCHERS.find((m) => m.code === dayCode);
    const matchedLine =
      (matcher ? weekdayDescriptions.find((line) => matcher.pattern.test(line.trim())) : undefined) ??
      (weekdayDescriptions.length === 7
        ? weekdayDescriptions[WEEKDAY_INDEX_MAP[dayCode] ?? 0]
        : undefined);
    if (matchedLine) {
      const stripped = matchedLine.trim().replace(/^[^:：]+[:：]\s*/, '');
      if (stripped) {
        return normalizeHoursRangeText(stripped, locale);
      }
    }
  }

  if (supportedWeekdays && supportedWeekdays.length > 0) {
    return supportedWeekdays.includes(dayCode)
      ? normalizeHoursRangeText(defaultOpenRange, locale)
      : CLOSED_LABEL_BY_LOCALE[locale];
  }

  return normalizeHoursRangeText(defaultOpenRange, locale);
}

/**
 * 固定の月曜・火曜表示ではなく、「現在の曜日（本日）＋翌日（明日）」の診療時間を抽出・整形して返す。
 * 例（日曜実行時）: `本日(日曜): 休診 / 明日(月曜): 8:30〜19:00`
 */
export function formatTodayAndTomorrowHours(params: {
  weekdayDescriptions?: readonly string[];
  supportedWeekdays?: readonly WeekdayCode[];
  defaultOpenRange?: string;
  locale: SupportedLocale;
  baseDate?: Date;
}): string {
  const {
    weekdayDescriptions,
    supportedWeekdays,
    defaultOpenRange = '9:00〜13:00 / 14:30〜18:30',
    locale,
    baseDate = new Date(),
  } = params;

  const todayParts = getTokyoCalendarParts(0, baseDate);
  const tomorrowParts = getTokyoCalendarParts(1, baseDate);
  const todayCode = JS_DAY_TO_WEEKDAY_CODE[todayParts.dayOfWeekIndex] ?? 'mon';
  const tomorrowCode = JS_DAY_TO_WEEKDAY_CODE[tomorrowParts.dayOfWeekIndex] ?? 'tue';
  const labels = TODAY_TOMORROW_DAY_LABELS[locale] ?? TODAY_TOMORROW_DAY_LABELS['ja-JP'];
  const todayLabel = labels[todayParts.dayOfWeekIndex] ?? labels[0]!;
  const tomorrowLabel = labels[tomorrowParts.dayOfWeekIndex] ?? labels[1]!;

  const todayVal = extractHoursValueForWeekday(
    weekdayDescriptions,
    supportedWeekdays,
    defaultOpenRange,
    todayCode,
    locale,
  );
  const tomorrowVal = extractHoursValueForWeekday(
    weekdayDescriptions,
    supportedWeekdays,
    defaultOpenRange,
    tomorrowCode,
    locale,
  );

  switch (locale) {
    case 'ja-JP':
      return `本日(${todayLabel}): ${todayVal} / 明日(${tomorrowLabel}): ${tomorrowVal}`;
    case 'en-US':
      return `Today (${todayLabel}): ${todayVal} / Tomorrow (${tomorrowLabel}): ${tomorrowVal}`;
    case 'cmn-Hans-CN':
      return `今天(${todayLabel}): ${todayVal} / 明天(${tomorrowLabel}): ${tomorrowVal}`;
    case 'yue-Hant-HK':
      return `今日(${todayLabel}): ${todayVal} / 聽日(${tomorrowLabel}): ${tomorrowVal}`;
    case 'ko-KR':
      return `오늘(${todayLabel}): ${todayVal} / 내일(${tomorrowLabel}): ${tomorrowVal}`;
    case 'fr-FR':
      return `Aujourd’hui (${todayLabel}) : ${todayVal} / Demain (${tomorrowLabel}) : ${tomorrowVal}`;
  }
}

function getTokyoCalendarParts(dayOffset: number, baseDate = new Date()) {
  const jstMs = baseDate.getTime() + 9 * 60 * 60 * 1000 + dayOffset * 24 * 60 * 60 * 1000;
  const d = new Date(jstMs);
  return {
    month: d.getUTCMonth() + 1,
    day: d.getUTCDate(),
    dayOfWeekIndex: d.getUTCDay(), // 0 = Sun .. 6 = Sat
  };
}

/**
 * 今日の日付を基準に `<` / `>` で日付ローリング切替するときの表示文字列（例: `11/29(日)` / `11/29 (Sun)`）を返す。
 */
export function buildRollingDateDisplay(
  locale: SupportedLocale,
  dayOffset: number,
  baseDate = new Date(),
): string {
  const { month, day, dayOfWeekIndex } = getTokyoCalendarParts(dayOffset, baseDate);
  const wLabel = (ROLLING_WEEKDAY_SHORT[locale] ?? ROLLING_WEEKDAY_SHORT['ja-JP'])[dayOfWeekIndex] ?? '日';
  if (locale === 'en-US') {
    return `${month}/${day} (${wLabel})`;
  }
  if (locale === 'fr-FR') {
    return `${day}/${month} (${wLabel})`;
  }
  return `${month}/${day}(${wLabel})`;
}

/**
 * Step 1 の「日付ローリング ＋ 午前/午後 ＋ 追加」で追加する標準フォーマットの日時候補文字列を生成する。
 * 例（日本語）: `11/30(月) 午後(14:00〜17:00)`
 */
export function buildRollingDateSlotLabel(
  locale: SupportedLocale,
  dayOffset: number,
  band: 'am' | 'pm',
  baseDate = new Date(),
): string {
  const datePart = buildRollingDateDisplay(locale, dayOffset, baseDate);
  switch (locale) {
    case 'ja-JP':
      return band === 'am' ? `${datePart} 午前(9:30〜12:00)` : `${datePart} 午後(14:00〜17:00)`;
    case 'en-US':
      return band === 'am' ? `${datePart} AM (9:30–12:00)` : `${datePart} PM (14:00–17:00)`;
    case 'cmn-Hans-CN':
      return band === 'am' ? `${datePart} 上午(9:30〜12:00)` : `${datePart} 下午(14:00〜17:00)`;
    case 'yue-Hant-HK':
      return band === 'am' ? `${datePart} 朝早(9:30〜12:00)` : `${datePart} 下晝(14:00〜17:00)`;
    case 'ko-KR':
      return band === 'am' ? `${datePart} 오전(9:30~12:00)` : `${datePart} 오후(14:00~17:00)`;
    case 'fr-FR':
      return band === 'am'
        ? `${datePart} Matin (9h30–12h00)`
        : `${datePart} Après-midi (14h00–17h00)`;
  }
}

export function buildSlotLabelForTimeFilter(
  locale: SupportedLocale,
  timeFilter: TimeFilterMode,
  weekday: WeekdayCode = 'mon',
  timeBand?: WeekdayTimeBand,
): string {
  if (timeFilter === 'earliest') {
    const map: Record<SupportedLocale, string> = {
      'ja-JP': '最短（今から一番早い時間）',
      'en-US': 'Earliest available slot from now',
      'cmn-Hans-CN': '最快可约时间（从现在起最早时段）',
      'yue-Hant-HK': '最快可約時間（由而家起最早時段）',
      'ko-KR': '최단 시간 (지금부터 가장 빠른 시간)',
      'fr-FR': 'Au plus tôt (premier créneau disponible)',
    };
    return map[locale];
  }
  if (timeFilter === 'today') {
    if (timeBand) {
      return buildTodayTimeBandLabel(locale, timeBand);
    }
    const map: Record<SupportedLocale, string> = {
      'ja-JP': '今日中（本日受診希望）',
      'en-US': 'Within Today (Same-day visit)',
      'cmn-Hans-CN': '今天之内（希望当日就诊）',
      'yue-Hant-HK': '今日之內（希望即日睇症）',
      'ko-KR': '오늘 중 (당일 진료 희망)',
      'fr-FR': 'Aujourd’hui (consultation le jour même)',
    };
    return map[locale];
  }

  return buildWeekdayTimeBandLabel(locale, weekday, timeBand ?? 'all_day');
}

function inferDepartmentChoice(
  departmentText: string,
  explicit?: DepartmentChoice,
): Exclude<DepartmentChoice, 'ai_auto'> {
  if (explicit && explicit !== 'ai_auto') return explicit;
  return inferDepartmentChoiceFromSymptoms(departmentText) ?? 'internal';
}

function toAsciiDigits(text: string): string {
  return text.replace(/[０-９]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0xfee0));
}

/**
 * Google Places API の住所に含まれる日本語の階数表記（例: `4階`, `3階 4階・5階`, `B1階`）を
 * 非日本語 UI ロケール（en-US / ko-KR / fr-FR: `4F`・`3F-5F`, zh-CN: `4层`・`3-5层`, yue-Hant-HK: `4樓`・`3-5樓`）へ整形する。
 */
export function formatAddressFloorForLocale(address: string, locale: SupportedLocale): string {
  const macronNormalized = normalizeRomanizedAddressMacrons(address);
  if (!macronNormalized || locale === 'ja-JP' || !macronNormalized.includes('階')) {
    return macronNormalized;
  }

  const formatSingle = (n: string): string => {
    if (locale === 'cmn-Hans-CN') return `${n}层`;
    if (locale === 'yue-Hant-HK') return `${n}樓`;
    return `${n}F`;
  };

  const formatBasement = (n: string): string => {
    if (locale === 'cmn-Hans-CN') return `B${n}层`;
    if (locale === 'yue-Hant-HK') return `B${n}樓`;
    return `B${n}F`;
  };

  const formatRange = (start: string, end: string): string => {
    if (locale === 'cmn-Hans-CN') return `${start}-${end}层`;
    if (locale === 'yue-Hant-HK') return `${start}-${end}樓`;
    return `${start}F-${end}F`;
  };

  const formatFloorList = (nums: number[]): string => {
    if (nums.length === 0) return '';
    const runs: Array<{ start: number; end: number }> = [];
    for (const num of nums) {
      const last = runs[runs.length - 1];
      if (!last) {
        runs.push({ start: num, end: num });
      } else if (num === last.end) {
        continue;
      } else if (num === last.end + 1) {
        last.end = num;
      } else {
        runs.push({ start: num, end: num });
      }
    }
    const separator = locale === 'cmn-Hans-CN' || locale === 'yue-Hant-HK' ? '、' : ', ';
    return runs
      .map((run) =>
        run.start === run.end
          ? formatSingle(String(run.start))
          : formatRange(String(run.start), String(run.end)),
      )
      .join(separator);
  };

  let out = macronNormalized;

  // 1) 地下階（例: 地下1階, B2階, Ｂ１階）
  out = out.replace(/(?:地下\s*|[BＢ]\s*)([0-9０-９]+)\s*階/gu, (_, d: string) =>
    formatBasement(toAsciiDigits(d)),
  );

  // 2) 明示的な階数レンジ（例: 3階〜5階, 3〜5階, 3-5階）
  out = out.replace(
    /([0-9０-９]+)\s*階\s*[〜～~\-−ー]\s*([0-9０-９]+)\s*階/gu,
    (_, a: string, b: string) => formatRange(toAsciiDigits(a), toAsciiDigits(b)),
  );
  out = out.replace(/([0-9０-９]+)\s*[〜～~]\s*([0-9０-９]+)\s*階/gu, (_, a: string, b: string) =>
    formatRange(toAsciiDigits(a), toAsciiDigits(b)),
  );
  out = out.replace(
    /(^|[^0-9０-９\-−ー])([0-9０-９]+)\s*[-−ー]\s*([0-9０-９]+)\s*階/gu,
    (_, prefix: string, a: string, b: string) =>
      `${prefix}${formatRange(toAsciiDigits(a), toAsciiDigits(b))}`,
  );

  // 3) 複数階リスト（例: 3階 4階・5階, 3階, 4階, 2階・5階）
  out = out.replace(/((?:[0-9０-９]+\s*階\s*[・･、,/／\s]*)+[0-9０-９]+\s*階)/gu, (match: string) => {
    const nums = Array.from(match.matchAll(/([0-9０-９]+)\s*階/gu), (m) =>
      Number(toAsciiDigits(m[1])),
    );
    return formatFloorList(nums);
  });

  // 4) 末尾のみ「階」の並列リスト（例: 3・4・5階, 3、4階）※番地 1-2-3 等と誤結合しないよう保護
  out = out.replace(
    /(^|[^0-9０-９\-−ー])((?:[0-9０-９]+\s*[・･、]\s*)+[0-9０-９]+\s*階)/gu,
    (_, prefix: string, listStr: string) => {
      const nums = Array.from(listStr.matchAll(/[0-9０-９]+/gu), (m) =>
        Number(toAsciiDigits(m[0])),
      );
      return `${prefix}${formatFloorList(nums)}`;
    },
  );

  // 5) 単独階（例: 4階, ４階）
  out = out.replace(/([0-9０-９]+)\s*階/gu, (_, d: string) => formatSingle(toAsciiDigits(d)));

  // 6) en-US / ko-KR / fr-FR では建物名・文字直後に F 表記が密着しないよう半角スペースを補う（B1F は維持）
  if (locale === 'en-US' || locale === 'ko-KR' || locale === 'fr-FR') {
    out = out.replace(
      /([A-Za-z\u3040-\u30ff\u4e00-\u9fff\uac00-\ud7af])(B?\d+F(?:-\d+F)?)\b/g,
      (full, prev: string, token: string, offset: number) => {
        if (prev === 'B' && !token.startsWith('B') && (offset === 0 || /[\s,(（]/.test(out[offset - 1] ?? ''))) {
          return full;
        }
        return `${prev} ${token}`;
      },
    );
  }

  return out.replace(/\s+/g, ' ').trim();
}

/**
 * 希望エリア文字列に含まれる前後置の「周辺・Around・Near・Autour de・주변」等の修飾語を取り除き、
 * 純粋な駅名・地名（例: `Shibuya Station`, `新宿駅`）だけを抽出する。
 */
export function stripAreaProximityWrapper(rawArea: string): string {
  const original = rawArea.trim();
  if (!original) return '';

  let working = original;
  for (let i = 0; i < 4; i++) {
    const prev = working;
    working = working
      .replace(/^(?:around|near|nearby|close\s+to|in\s+the\s+vicinity\s+of|vicinity\s+of)\s+/i, '')
      .replace(
        /^(?:à\s+proximité\s+d(?:e\s+|['’])|autour\s+d(?:e\s+|['’])|près\s+d(?:e\s+|['’])|aux\s+environs\s+d(?:e\s+|['’])|environs\s+d(?:e\s+|['’])|proche\s+d(?:e\s+|['’]))/i,
        '',
      )
      .replace(/^(?:距|距離|距离)\s*/u, '')
      .replace(/(?:の)?(?:周辺|付近|近辺|エリア)+$/u, '')
      .replace(/(?:的)?(?:周边|附近|一带|区域)+$/u, '')
      .replace(/(?:嘅)?(?:附近|周邊|一帶|區域)+$/u, '')
      .replace(/\s*(?:주변|근처|부근|인근|일대)+$/u, '')
      .replace(/\s+(?:area|vicinity|neighborhood|surroundings)$/i, '')
      .replace(/(\S+?)\s*(?:の)?(?:周辺|付近|周边|附近|周邊|주변)(?=\s*[（(])/gu, '$1')
      .trim();
    if (working === prev) break;
  }

  return working || original;
}

function formatFrDePhrase(cleanArea: string): string {
  if (/^position\s+actuelle\b/i.test(cleanArea)) {
    return `de votre ${cleanArea.charAt(0).toLowerCase()}${cleanArea.slice(1)}`;
  }
  if (/^(?:la|le|les)\s+/i.test(cleanArea) || /^l['’]/i.test(cleanArea)) {
    return `de ${cleanArea}`;
  }
  if (/^gare\b/i.test(cleanArea)) {
    return `de la ${cleanArea}`;
  }
  if (/^[aeiouyhàâéèêëîïôùûüœæ]/i.test(cleanArea)) {
    return `d’${cleanArea}`;
  }
  return `de ${cleanArea}`;
}

/**
 * 全6言語の周辺・距離表現における前置詞・修飾語の重複（例: `Near Around ...`, `around Around ...`, `周辺 周辺`）を除去する。
 */
export function dedupeProximityText(text: string): string {
  return text
    .replace(/\b(Near)\s+(?:Near|Around|Nearby)\b/gi, '$1')
    .replace(/\b(Around)\s+(?:Around|Near|Nearby)\b/gi, '$1')
    .replace(
      /\b(À proximité)\s+(?:de\s+|d['’])(?:autour|près|à proximité)\s+(?:de\s+|d['’])?/gi,
      '$1 de ',
    )
    .replace(
      /\b(autour)\s+(?:de\s+|d['’])(?:autour|près|à proximité)\s+(?:de\s+|d['’])?/gi,
      '$1 de ',
    )
    .replace(/(周辺)\s*周辺/gu, '$1')
    .replace(/(周边)\s*周边/gu, '$1')
    .replace(/(附近)\s*附近/gu, '$1')
    .replace(/(주변)\s*주변/gu, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

function buildMockClinics(params: {
  deptChoice: Exclude<DepartmentChoice, 'ai_auto'>;
  area: string;
  locale: SupportedLocale;
  baseDate?: Date;
}): ClinicCandidate[] {
  const { deptChoice, area, locale, baseDate = new Date() } = params;
  const rawArea = area.trim() || '東京駅周辺';
  const areaRegion = detectClinicLanguageFromLocation({ area: rawArea });
  const cleanStation =
    stripAreaProximityWrapper(rawArea)
      .replace(/^(?:la\s+|le\s+|l['’]|gare\s+d(?:e\s+|['’]))/gi, '')
      .trim() || '東京駅';
  const cleanStationJa = areaRegion.isOverseas
    ? cleanStation
    : normalizeJapaneseDomesticClinicName(cleanStation) || '東京駅';

  const deptJa = DEPARTMENT_LABELS_5[deptChoice]['ja-JP'];
  const deptLocale = DEPARTMENT_LABELS_5[deptChoice][locale === 'ja-JP' ? 'en-US' : locale];
  const baseMapQuery = resolveClinicMapQuery({ address: cleanStation });

  const c1HoursTodayTomorrow = formatTodayAndTomorrowHours({
    supportedWeekdays: ['mon', 'tue', 'wed', 'thu', 'fri', 'sat'],
    defaultOpenRange:
      locale === 'fr-FR' ? '9h00–13h00 / 14h30–18h30' : '9:00〜13:00 / 14:30〜18:30',
    locale,
    baseDate,
  });
  const c2HoursTodayTomorrow = formatTodayAndTomorrowHours({
    supportedWeekdays: ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'],
    defaultOpenRange: locale === 'fr-FR' ? '10h00–19h00' : '10:00〜19:00',
    locale,
    baseDate,
  });
  const c3HoursTodayTomorrow = formatTodayAndTomorrowHours({
    supportedWeekdays: ['mon', 'tue', 'thu', 'fri'],
    defaultOpenRange:
      locale === 'fr-FR' ? '9h00–12h30 / 15h00–17h30' : '9:00〜12:30 / 15:00〜17:30',
    locale,
    baseDate,
  });

  const phoneNote = {
    'ja-JP': '（デモ参考番号）',
    'en-US': ' (Demo Ref.)',
    'cmn-Hans-CN': '（演示参考号码）',
    'yue-Hant-HK': '（示範參考號碼）',
    'ko-KR': ' (데모 참고 번호)',
    'fr-FR': ' (Numéro démo)',
  }[locale];

  const c1 = {
    'ja-JP': {
      nameUser: `${cleanStation} ${deptLocale} & General Clinic (Reference)`,
      deptsUser: [deptLocale, 'General Internal Medicine', 'Walk-in / First Visit'],
      addrUser: `${cleanStation} Front Medical Bldg. 2F`,
      slot: '本日 14:30〜 案内可能',
      hours: '月〜土 9:00〜13:00 / 14:30〜18:30（日祝休診）',
      distUser: `3 min walk from ${cleanStation}`,
      features: ['当日初診対応', '多言語タブレット受付', 'Web問診あり'],
      reasonUser: `Accepts same-day and earliest ${deptLocale} appointments for first-time patients.`,
    },
    'en-US': {
      nameUser: `${cleanStation} ${deptLocale} & General Clinic (Reference)`,
      deptsUser: [deptLocale, 'General Internal Medicine', 'Walk-in / First Visit'],
      addrUser: `${cleanStation} Front Medical Bldg. 2F`,
      slot: 'Available today from 14:30',
      hours: 'Mon–Sat 9:00–13:00 / 14:30–18:30 (Closed Sun & Holidays)',
      distUser: `3 min walk from ${cleanStation}`,
      features: ['Same-Day First Visit', 'Multilingual Tablet Check-in', 'Web Pre-Intake'],
      reasonUser: `Accepts same-day and earliest ${deptLocale} appointments for first-time patients.`,
    },
    'cmn-Hans-CN': {
      nameUser: `${cleanStation}${deptLocale}・综合诊所（参考候选）`,
      deptsUser: [deptLocale, '综合内科', '初诊门诊'],
      addrUser: `${cleanStation}前 医疗大厦 2层`,
      slot: '今天 14:30 起可预约',
      hours: '周一至周六 9:00〜13:00 / 14:30〜18:30（周日及节假日休诊）',
      distUser: `距${cleanStation}步行3分钟`,
      features: ['支持当日初诊', '多语言平板挂号', '在线预问诊'],
      reasonUser: `支持${deptLocale}当日与最快时段初诊预约。`,
    },
    'yue-Hant-HK': {
      nameUser: `${cleanStation}${deptLocale}・綜合診所（參考候補）`,
      deptsUser: [deptLocale, '綜合內科', '初診門診'],
      addrUser: `${cleanStation}前 醫療大樓 2樓`,
      slot: '今日 14:30 起有位',
      hours: '星期一至六 9:00〜13:00 / 14:30〜18:30（星期日及公眾假期休息）',
      distUser: `${cleanStation}行3分鐘`,
      features: ['支援即日初診', '多語言平板登記', '網上預先問診'],
      reasonUser: `支援${deptLocale}即日及最快時段初診預約。`,
    },
    'ko-KR': {
      nameUser: `${cleanStation} ${deptLocale} · 종합클리닉 (참고 후보)`,
      deptsUser: [deptLocale, '종합내과', '당일 초진 외래'],
      addrUser: `${cleanStation} 앞 메디컬빌딩 2F`,
      slot: '오늘 14:30~ 안내 가능',
      hours: '월~토 9:00~13:00 / 14:30~18:30 (일 · 공휴일 휴진)',
      distUser: `${cleanStation} 도보 3분`,
      features: ['당일 초진 가능', '다국어 태블릿 접수', '모바일 사전 문진'],
      reasonUser: `${deptLocale} 당일 · 최단 시간대 초진 예약이 가능합니다.`,
    },
    'fr-FR': {
      nameUser: `Clinique générale & ${deptLocale} ${cleanStation} (Référence)`,
      deptsUser: [deptLocale, 'Médecine interne', 'Première visite'],
      addrUser: `Immeuble médical ${cleanStation} 2F`,
      slot: 'Disponible aujourd’hui dès 14h30',
      hours: 'Lun–Sam 9h00–13h00 / 14h30–18h30 (Fermé dim. & jours fériés)',
      distUser: `À 3 min à pied de ${cleanStation}`,
      features: ['Première visite le jour même', 'Accueil tablette multilingue', 'Pré-questionnaire web'],
      reasonUser: `Accepte les premiers rendez-vous le jour même en ${deptLocale}.`,
    },
  }[locale];

  const c2 = {
    'ja-JP': {
      nameUser: `${cleanStation} International ${deptLocale} Clinic (Open Weekends)`,
      deptsUser: [deptLocale, 'Internal Medicine', 'Multilingual Care'],
      addrUser: `${cleanStation} South Exit Central Tower 4F`,
      slot: '本日 16:00〜 / 土日も診療',
      hours: '月〜日 10:00〜19:00（年中無休・土日診療）',
      distUser: `5 min walk from ${cleanStation}`,
      features: ['土日祝診療', '外国語・筆談対応', 'クレジット・電子マネー可'],
      reasonUser: 'Open 7 days a week including Saturdays & Sundays with multilingual reception support.',
    },
    'en-US': {
      nameUser: `${cleanStation} International ${deptLocale} Clinic (Open Weekends)`,
      deptsUser: [deptLocale, 'Internal Medicine', 'Multilingual Care'],
      addrUser: `${cleanStation} South Exit Central Tower 4F`,
      slot: 'Today from 16:00 · Open Weekends',
      hours: 'Mon–Sun 10:00–19:00 (Open 7 Days / Weekends)',
      distUser: `5 min walk from ${cleanStation}`,
      features: ['Open Weekends & Holidays', 'Multilingual & Written Support', 'Credit Cards Accepted'],
      reasonUser: 'Open 7 days a week including Saturdays & Sundays with multilingual reception support.',
    },
    'cmn-Hans-CN': {
      nameUser: `${cleanStation}国际${deptLocale}诊所（周末营业・参考候选）`,
      deptsUser: [deptLocale, '内科', '多语言门诊'],
      addrUser: `${cleanStation}南口 中央大厦 4层`,
      slot: '今天 16:00 起 · 周六周日营业',
      hours: '周一至周日 10:00〜19:00（全年无休・周末接诊）',
      distUser: `距${cleanStation}步行5分钟`,
      features: ['周末及节假日接诊', '多语言与笔谈支持', '支持信用卡支付'],
      reasonUser: `除工作日外，周六与周日也可预约${deptLocale}门诊。`,
    },
    'yue-Hant-HK': {
      nameUser: `${cleanStation}國際${deptLocale}診所（週末應診・參考候補）`,
      deptsUser: [deptLocale, '內科', '多語言門診'],
      addrUser: `${cleanStation}南口 中央大樓 4樓`,
      slot: '今日 16:00 起 · 星期六日照常應診',
      hours: '星期一至日 10:00〜19:00（年中無休・週末應診）',
      distUser: `${cleanStation}行5分鐘`,
      features: ['星期六日及假期應診', '外語及筆談支援', '接受信用卡及電子支付'],
      reasonUser: `除平日外，星期六同星期日都可以預約睇${deptLocale}。`,
    },
    'ko-KR': {
      nameUser: `${cleanStation} 인터내셔널 ${deptLocale} 클리닉 (주말 진료 · 참고 후보)`,
      deptsUser: [deptLocale, '내과', '다국어 외래'],
      addrUser: `${cleanStation} 남쪽 출구 센트럴타워 4F`,
      slot: '오늘 16:00~ / 주말 진료 가능',
      hours: '월~일 10:00~19:00 (연중무휴 · 토/일 진료)',
      distUser: `${cleanStation} 도보 5분`,
      features: ['주말 · 공휴일 진료', '외국어 · 필담 대응', '신용카드 결제 가능'],
      reasonUser: `평일뿐만 아니라 토요일 · 일요일에도 ${deptLocale} 진료 예약이 가능합니다.`,
    },
    'fr-FR': {
      nameUser: `Clinique internationale ${deptLocale} ${cleanStation} (Ouvert le week-end)`,
      deptsUser: [deptLocale, 'Médecine interne', 'Soins multilingues'],
      addrUser: `Tour Centrale Sortie Sud 4F, ${cleanStation}`,
      slot: 'Aujourd’hui dès 16h00 · Ouvert sam./dim.',
      hours: 'Lun–Dim 10h00–19h00 (Ouvert 7j/7 et week-ends)',
      distUser: `À 5 min à pied de ${cleanStation}`,
      features: ['Ouvert week-ends & fériés', 'Accueil multilingue & écrit', 'Cartes bancaires acceptées'],
      reasonUser: `Ouvert 7j/7 y compris samedi et dimanche pour une consultation en ${deptLocale}.`,
    },
  }[locale];

  const c3 = {
    'ja-JP': {
      nameUser: `${cleanStation} East Exit ${deptLocale} Office (Weekdays)`,
      deptsUser: [deptLocale],
      addrUser: `1-4-2 East Exit, ${cleanStation}`,
      slot: '翌営業日 9:30〜 案内可能',
      hours: '月・火・木・金 9:00〜12:30 / 15:00〜17:30（水・土日休診）',
      distUser: `6 min walk from ${cleanStation}`,
      features: ['専門医在籍', '院内処方あり'],
      reasonUser: 'Ideal for scheduled weekday visits (Mon/Tue/Thu/Fri) with a specialist.',
    },
    'en-US': {
      nameUser: `${cleanStation} East Exit ${deptLocale} Office (Weekdays)`,
      deptsUser: [deptLocale],
      addrUser: `1-4-2 East Exit, ${cleanStation}`,
      slot: 'Next business day from 9:30',
      hours: 'Mon/Tue/Thu/Fri 9:00–12:30 / 15:00–17:30 (Closed Wed & Weekends)',
      distUser: `6 min walk from ${cleanStation}`,
      features: ['Board-Certified Specialist', 'In-Clinic Pharmacy'],
      reasonUser: 'Ideal for scheduled weekday visits (Mon/Tue/Thu/Fri) with a specialist.',
    },
    'cmn-Hans-CN': {
      nameUser: `${cleanStation}东口${deptLocale}医院（工作日・参考候选）`,
      deptsUser: [deptLocale],
      addrUser: `${cleanStation}东口 1-4-2`,
      slot: '下一工作日 9:30 起可约',
      hours: '周一・二・四・五 9:00〜12:30 / 15:00〜17:30（周三及周末休诊）',
      distUser: `距${cleanStation}步行6分钟`,
      features: ['专科医生坐诊', '院内直接取药'],
      reasonUser: `适合按指定工作日（周一・二・四・五）预约${deptLocale}专科医生。`,
    },
    'yue-Hant-HK': {
      nameUser: `${cleanStation}東口${deptLocale}醫務所（平日・參考候補）`,
      deptsUser: [deptLocale],
      addrUser: `${cleanStation}東口 1-4-2`,
      slot: '下一個工作天 9:30 起有位',
      hours: '星期一・二・四・五 9:00〜12:30 / 15:00〜17:30（星期三及週末休息）',
      distUser: `${cleanStation}行6分鐘`,
      features: ['專科醫生駐診', '診所內直接配藥'],
      reasonUser: `適合指定平日（星期一・二・四・五）預約睇${deptLocale}專科醫生。`,
    },
    'ko-KR': {
      nameUser: `${cleanStation} 동쪽 출구 ${deptLocale} 의원 (평일 · 참고 후보)`,
      deptsUser: [deptLocale],
      addrUser: `${cleanStation} 동쪽 출구 1-4-2`,
      slot: '다음 영업일 9:30~ 안내 가능',
      hours: '월 · 화 · 목 · 금 9:00~12:30 / 15:00~17:30 (수 · 주말 휴진)',
      distUser: `${cleanStation} 도보 6분`,
      features: ['전문의 진료', '원내 처방 가능'],
      reasonUser: `요일 지정(월 · 화 · 목 · 금)으로 차분히 ${deptLocale} 전문의 진료를 원할 때 적합합니다.`,
    },
    'fr-FR': {
      nameUser: `Cabinet spécialisé ${deptLocale} Sortie Est ${cleanStation} (Semaine)`,
      deptsUser: [deptLocale],
      addrUser: `1-4-2 Sortie Est, ${cleanStation}`,
      slot: 'Prochain jour ouvré dès 9h30',
      hours: 'Lun/Mar/Jeu/Ven 9h00–12h30 / 15h00–17h30 (Fermé mer. & week-end)',
      distUser: `À 6 min à pied de ${cleanStation}`,
      features: ['Médecin spécialiste', 'Pharmacie sur place'],
      reasonUser: `Idéal pour une consultation sur rendez-vous en semaine (lun./mar./jeu./ven.) en ${deptLocale}.`,
    },
  }[locale];

  return [
    {
      id: `mock-clinic-${deptChoice}-central`,
      name: `${cleanStationJa}${deptJa}・総合クリニック（参考候補）`,
      nameEn: c1.nameUser,
      isSandbox: false,
      departments: [deptJa, '総合内科', '発熱・初診外来'],
      departmentsEn: c1.deptsUser,
      address: areaRegion.isOverseas ? `${cleanStation} Medical Center 2F` : `${cleanStationJa}前 メディカルビル 2階`,
      addressEn: c1.addrUser,
      phone: `03-0000-2101${phoneNote}`,
      openNow: true,
      earliestSlotLabel: c1.slot,
      supportedWeekdays: ['mon', 'tue', 'wed', 'thu', 'fri', 'sat'],
      mapQuery: baseMapQuery,
      hours: c1HoursTodayTomorrow,
      distanceNote: `${cleanStationJa} 徒歩3分`,
      distanceNoteEn: c1.distUser,
      features: c1.features,
      matchReason: `${deptJa}の当日・最短枠に対応しており、初診受付が可能です。`,
      matchReasonEn: c1.reasonUser,
    },
    {
      id: `mock-clinic-${deptChoice}-weekend`,
      name: `${cleanStationJa}インターナショナル${deptJa}クリニック（土日診療・参考候補）`,
      nameEn: c2.nameUser,
      isSandbox: false,
      departments: [deptJa, '内科', '多言語外来'],
      departmentsEn: c2.deptsUser,
      address: areaRegion.isOverseas ? `${cleanStation} International Clinic 4F` : `${cleanStationJa}南口 セントラルタワー 4階`,
      addressEn: c2.addrUser,
      phone: `03-0000-8855${phoneNote}`,
      openNow: true,
      earliestSlotLabel: c2.slot,
      supportedWeekdays: ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'],
      mapQuery: baseMapQuery,
      hours: c2HoursTodayTomorrow,
      distanceNote: `${cleanStationJa} 徒歩5分`,
      distanceNoteEn: c2.distUser,
      features: c2.features,
      matchReason: `平日だけでなく土曜・日曜も${deptJa}の受診予約が可能です。`,
      matchReasonEn: c2.reasonUser,
    },
    {
      id: `mock-clinic-${deptChoice}-weekday-morning`,
      name: `${cleanStationJa}東口${deptJa}医院（平日午前・参考候補）`,
      nameEn: c3.nameUser,
      isSandbox: false,
      departments: [deptJa],
      departmentsEn: c3.deptsUser,
      address: areaRegion.isOverseas ? `${cleanStation} East Clinic 1-4-2` : `${cleanStationJa}東口 1-4-2`,
      addressEn: c3.addrUser,
      phone: `03-0000-3390${phoneNote}`,
      openNow: false,
      earliestSlotLabel: c3.slot,
      supportedWeekdays: ['mon', 'tue', 'thu', 'fri'],
      mapQuery: baseMapQuery,
      hours: c3HoursTodayTomorrow,
      distanceNote: `${cleanStationJa} 徒歩6分`,
      distanceNoteEn: c3.distUser,
      features: c3.features,
      matchReason: `曜日指定（月・火・木・金）で落ち着いて${deptJa}を受診したい場合に適しています。`,
      matchReasonEn: c3.reasonUser,
    },
  ];
}

function parseSupportedWeekdaysFromDescriptions(descriptions?: string[]): WeekdayCode[] {
  if (!descriptions || descriptions.length === 0) {
    return ['mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
  }
  const detected = new Set<WeekdayCode>();
  const rules: ReadonlyArray<{ code: WeekdayCode; pattern: RegExp }> = [
    { code: 'mon', pattern: /月曜|Monday|星期一|周一|월요일|lundi/i },
    { code: 'tue', pattern: /火曜|Tuesday|星期二|周二|화요일|mardi/i },
    { code: 'wed', pattern: /水曜|Wednesday|星期三|周三|수요일|mercredi/i },
    { code: 'thu', pattern: /木曜|Thursday|星期四|周四|목요일|jeudi/i },
    { code: 'fri', pattern: /金曜|Friday|星期五|周五|금요일|vendredi/i },
    { code: 'sat', pattern: /土曜|Saturday|星期六|周六|토요일|samedi/i },
    { code: 'sun', pattern: /日曜|Sunday|星期日|周日|일요일|dimanche/i },
  ];

  for (const line of descriptions) {
    const isClosed = /定休日|休診|Closed|休息|休诊|휴무|휴진|Fermé/i.test(line);
    if (isClosed) continue;
    for (const rule of rules) {
      if (rule.pattern.test(line)) {
        detected.add(rule.code);
      }
    }
  }

  return detected.size > 0
    ? Array.from(detected)
    : ['mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
}

function filterAndRankClinics(
  candidates: readonly ClinicCandidate[],
  timeFilter: TimeFilterMode,
  weekday: WeekdayCode,
  parsedSlots: readonly ParsedPreferredSlot[] = [],
): ClinicCandidate[] {
  const constrainedSlots = parsedSlots.filter(
    (slot) =>
      slot.relativeDay !== 'earliest' &&
      (slot.weekday !== null ||
        slot.relativeDay !== null ||
        slot.startMinutes !== null ||
        slot.timeBand === 'am' ||
        slot.timeBand === 'pm'),
  );

  let filtered = candidates.filter((clinic) => {
    if (clinic.isSandbox) return true;
    if (timeFilter === 'today') {
      return clinic.openNow !== false;
    }
    if (timeFilter === 'weekday') {
      if (!clinic.supportedWeekdays || clinic.supportedWeekdays.length === 0) return true;
      return clinic.supportedWeekdays.includes(weekday);
    }
    return true;
  });

  if (constrainedSlots.length > 0) {
    const matchingNonSandbox = filtered.filter(
      (clinic) =>
        !clinic.isSandbox &&
        constrainedSlots.some((slot) => doesClinicMatchParsedSlot(clinic, slot)),
    );
    if (matchingNonSandbox.length > 0) {
      filtered = filtered.filter(
        (clinic) =>
          clinic.isSandbox ||
          constrainedSlots.some((slot) => doesClinicMatchParsedSlot(clinic, slot)),
      );
    }
  }

  const slotScore = (clinic: ClinicCandidate): number => {
    if (clinic.isSandbox) return 1000;
    if (constrainedSlots.length === 0) return 0;
    const matchedIdx = constrainedSlots.findIndex((slot) => doesClinicMatchParsedSlot(clinic, slot));
    return matchedIdx >= 0 ? constrainedSlots.length - matchedIdx : -1;
  };

  return [...filtered].sort((a, b) => {
    if (a.isSandbox !== b.isSandbox) return a.isSandbox ? -1 : 1;
    const scoreDiff = slotScore(b) - slotScore(a);
    if (scoreDiff !== 0) return scoreDiff;
    if (timeFilter === 'earliest') {
      const aOpen = a.openNow ? 1 : 0;
      const bOpen = b.openNow ? 1 : 0;
      return bOpen - aOpen;
    }
    return 0;
  });
}

/**
 * area 文字列から緯度・経度（例: "北緯35.692・東経139.697", "Lat: 35.692, Lng: 139.697", "35.692, 139.697"）を抽出する。
 */
export function extractCoordinatesFromArea(
  area: string,
): { lat: number; lng: number } | null {
  const labeledMatch = area.match(
    /(?:北緯|南緯|北纬|南纬|북위|남위|\blat(?:itude)?\b)\s*[:：=]?\s*([+-]?\d{1,2}(?:\.\d+)?)\D+(?:東経|西経|东经|西经|東經|西經|동경|서경|\b(?:lng|lon(?:gitude)?)\b)\s*[:：=]?\s*([+-]?\d{1,3}(?:\.\d+)?)/i,
  );
  const pairMatch =
    labeledMatch ??
    area.match(/([+-]?\d{1,2}\.\d+)\s*(?:[,，・·/／]|\s)+\s*([+-]?\d{1,3}\.\d+)/);

  if (!pairMatch) return null;

  const lat = Number.parseFloat(pairMatch[1]);
  const lng = Number.parseFloat(pairMatch[2]);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return null;

  return { lat, lng };
}

/**
 * Google Maps Places API（Text Search New）によるスマート病院検索。
 * APIキー未設定時・通信エラー時は自動的に内蔵モック病院データへフォールバックする。
 */
export async function searchSmartClinics(
  input: SmartPlacesRequest,
  options?: {
    env?: Record<string, string | undefined>;
    fetchImpl?: typeof fetch;
    timeoutMs?: number;
    now?: Date;
  },
): Promise<SmartPlacesResponse> {
  const baseDate = options?.now ?? new Date();
  const locale = normalizeToSupportedLocale(input.userLocale);
  const parsedSlots = parsePreferredSlots(input.preferredSlots ?? []);
  const firstParsed = parsedSlots[0];
  const inferredTimeFilter: TimeFilterMode =
    input.timeFilter && TIME_FILTER_MODES.includes(input.timeFilter)
      ? input.timeFilter
      : firstParsed?.weekday
      ? 'weekday'
      : firstParsed?.relativeDay === 'today'
      ? 'today'
      : 'earliest';
  const timeFilter: TimeFilterMode = inferredTimeFilter;
  const parsedWeekday =
    parsedSlots.find((s) => s.weekday !== null)?.weekday ??
    (firstParsed ? resolveTargetWeekdayForSlot(firstParsed) : null);
  const weekday: WeekdayCode =
    input.weekday && WEEKDAY_CODES.includes(input.weekday)
      ? input.weekday
      : parsedWeekday ?? 'mon';
  const timeBand: WeekdayTimeBand =
    input.timeBand && WEEKDAY_TIME_BANDS.includes(input.timeBand)
      ? input.timeBand
      : firstParsed?.timeBand ?? 'all_day';
  const deptChoice = inferDepartmentChoice(input.department ?? '', input.departmentChoice);
  const deptJa = DEPARTMENT_LABELS_5[deptChoice]['ja-JP'];
  const deptEn = DEPARTMENT_LABELS_5[deptChoice]['en-US'];
  const area = input.area?.trim() || '東京駅周辺';
  const resolvedSlotLabel = buildSlotLabelForTimeFilter(
    locale,
    timeFilter,
    weekday,
    input.timeBand ? timeBand : timeFilter === 'weekday' ? timeBand : undefined,
  );

  const env = options?.env ?? process.env;
  const apiKey = (
    env.GOOGLE_MAPS_API_KEY ??
    env.PLACES_API_KEY ??
    env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY ??
    ''
  ).trim();
  const fetchFn = options?.fetchImpl ?? fetch;
  const timeoutMs = options?.timeoutMs ?? PLACES_TIMEOUT_MS;

  const placesLangCodeMap: Record<SupportedLocale, string> = {
    'ja-JP': 'ja',
    'en-US': 'en',
    'cmn-Hans-CN': 'zh-CN',
    'yue-Hant-HK': 'zh-HK',
    'ko-KR': 'ko',
    'fr-FR': 'fr',
  };
  const deptLocale = DEPARTMENT_LABELS_5[deptChoice][locale];
  const cleanArea = stripAreaProximityWrapper(area) || area;
  const frCleanAreaPhrase = formatFrDePhrase(cleanArea);

  const placesCopyMap: Record<
    SupportedLocale,
    {
      fallbackName: (n: number) => string;
      hoursFallback: string;
      phoneFallback: string;
      slotOpen: string;
      slotClosed: string;
      distance: string;
      featureSource: string;
      featureOpen: string;
      featureHours: string;
      reason: string;
    }
  > = {
    'ja-JP': {
      fallbackName: (n) => `医療機関候補 ${n}`,
      hoursFallback: '診療時間は窓口またはお電話でご確認ください',
      phoneFallback: '電話番号は詳細ページ参照',
      slotOpen: '現在診療時間内（電話で最短枠を確認可能）',
      slotClosed: '診療時間外（次回診療枠の予約相談）',
      distance: `${cleanArea} 周辺`,
      featureSource: 'Google Maps Places 実データ',
      featureOpen: '現在営業中',
      featureHours: '営業時間情報あり',
      reason: `Google Maps Places API から「${cleanArea} × ${deptJa}」で検索された近隣医療機関です。`,
    },
    'en-US': {
      fallbackName: (n) => `Clinic Candidate ${n}`,
      hoursFallback: 'Please confirm consultation hours by phone or reception',
      phoneFallback: 'See listing details for phone',
      slotOpen: 'Open now (call to confirm earliest slot)',
      slotClosed: 'Currently closed (inquire for next available slot)',
      distance: `Near ${cleanArea}`,
      featureSource: 'Google Maps Live Data',
      featureOpen: 'Open Now',
      featureHours: 'Hours Listed',
      reason: `Nearby ${deptEn} clinic found via Google Maps around ${cleanArea}.`,
    },
    'cmn-Hans-CN': {
      fallbackName: (n) => `附近医疗机构 ${n}`,
      hoursFallback: '请向诊所窗口或致电确认诊疗时间',
      phoneFallback: '请在详情页查看电话号码',
      slotOpen: '当前在诊时间内（可致电确认最早预约时段）',
      slotClosed: '当前非接诊时段（可咨询下次接诊预约）',
      distance: `${cleanArea} 周边检索结果`,
      featureSource: 'Google Maps 实时数据',
      featureOpen: '正在营业',
      featureHours: '已获取营业时间',
      reason: `通过 Google Maps 检索到的「${cleanArea} × ${deptLocale}」附近医疗机构。`,
    },
    'yue-Hant-HK': {
      fallbackName: (n) => `附近診所候選 ${n}`,
      hoursFallback: '請向診所登記處或致電確認應診時間',
      phoneFallback: '請於詳情頁查看電話號碼',
      slotOpen: '而家應診中（可致電確認最早預約時段）',
      slotClosed: '非應診時間（可查詢下個時段預約）',
      distance: `${cleanArea} 附近搜尋結果`,
      featureSource: 'Google Maps 實時資料',
      featureOpen: '目前營業中',
      featureHours: '已附營業時間',
      reason: `透過 Google Maps 搜尋到「${cleanArea} × ${deptLocale}」附近醫療機構。`,
    },
    'ko-KR': {
      fallbackName: (n) => `인근 의료기관 ${n}`,
      hoursFallback: '진료 시간은 창구 또는 전화로 확인해 주세요',
      phoneFallback: '전화번호는 상세 정보 참조',
      slotOpen: '현재 진료 중 (전화로 최단 예약 가능 시간 확인 가능)',
      slotClosed: '현재 휴진 시간 (다음 진료 시간 예약 상담 가능)',
      distance: `${cleanArea} 주변 검색 결과`,
      featureSource: 'Google Maps 실시간 데이터',
      featureOpen: '현재 진료 중',
      featureHours: '진료시간 정보 있음',
      reason: `Google Maps에서 「${cleanArea} × ${deptLocale}」 조건으로 검색된 인근 의료기관입니다.`,
    },
    'fr-FR': {
      fallbackName: (n) => `Clinique à proximité ${n}`,
      hoursFallback: 'Veuillez vérifier les horaires par téléphone',
      phoneFallback: 'Voir la fiche pour le numéro',
      slotOpen: 'Ouvert actuellement (appelez pour le prochain créneau)',
      slotClosed: 'Fermé actuellement (demander le prochain créneau)',
      distance: `À proximité ${frCleanAreaPhrase}`,
      featureSource: 'Données Google Maps',
      featureOpen: 'Ouvert actuellement',
      featureHours: 'Horaires disponibles',
      reason: `Établissement (${deptLocale}) trouvé via Google Maps autour ${frCleanAreaPhrase}.`,
    },
  };
  const pCopy = placesCopyMap[locale];

  if (apiKey) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const deptQuery = input.department?.trim() || deptJa;
      const coords = extractCoordinatesFromArea(area);
      const isOverseasArea = detectClinicLanguageFromLocation({ area }).isOverseas;
      const textQuery = coords
        ? isOverseasArea
          ? `${deptEn} clinic`
          : `${deptQuery} クリニック`
        : isOverseasArea
        ? `${area} ${deptEn} clinic`
        : `${area} ${deptQuery} クリニック`;
      const requestBody: Record<string, unknown> = {
        textQuery,
        languageCode: placesLangCodeMap[locale],
        maxResultCount: 5,
      };
      if (coords) {
        requestBody.locationBias = {
          circle: {
            center: { latitude: coords.lat, longitude: coords.lng },
            radius: 1500.0,
          },
        };
      }

      const shouldFetchJaParallel = locale !== 'ja-JP' && !isOverseasArea;
      const primaryFetchPromise = fetchFn('https://places.googleapis.com/v1/places:searchText', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Goog-Api-Key': apiKey,
          'X-Goog-FieldMask':
            'places.id,places.displayName,places.formattedAddress,places.nationalPhoneNumber,places.regularOpeningHours,places.currentOpeningHours',
        },
        body: JSON.stringify(requestBody),
        signal: controller.signal,
      });

      const jaSearchPromise = shouldFetchJaParallel
        ? fetchFn('https://places.googleapis.com/v1/places:searchText', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'X-Goog-Api-Key': apiKey,
              'X-Goog-FieldMask': 'places.id,places.displayName,places.formattedAddress',
            },
            body: JSON.stringify({
              ...requestBody,
              languageCode: 'ja',
              maxResultCount: 10,
            }),
            signal: controller.signal,
          }).catch(() => null)
        : Promise.resolve(null);

      const [response, jaResponse] = await Promise.all([primaryFetchPromise, jaSearchPromise]);

      if (response.ok) {
        const payload = (await response.json()) as GooglePlacesTextSearchPayload;
        const rawPlaces = Array.isArray(payload.places) ? payload.places : [];
        if (rawPlaces.length > 0) {
          const jaPlacesById = new Map<string, { nameJa?: string; addressJa?: string }>();
          if (jaResponse && jaResponse.ok) {
            try {
              const jaPayload = (await jaResponse.json()) as GooglePlacesTextSearchPayload;
              const jaRawPlaces = Array.isArray(jaPayload.places) ? jaPayload.places : [];
              for (const jpItem of jaRawPlaces) {
                if (!jpItem.id) continue;
                const nameJaText = jpItem.displayName?.text?.trim();
                const addrJaText = jpItem.formattedAddress?.trim()
                  ? normalizeJapaneseDomesticAddress(jpItem.formattedAddress.trim())
                  : undefined;
                if (nameJaText || addrJaText) {
                  jaPlacesById.set(jpItem.id, {
                    nameJa: nameJaText || undefined,
                    addressJa: addrJaText || undefined,
                  });
                }
              }
            } catch {
              // ignore Japanese parallel payload parse errors
            }
          }

          const topRawPlaces = rawPlaces
            .filter((item) => Boolean(item.displayName?.text))
            .slice(0, 4);

          if (locale !== 'ja-JP') {
            const missingJaItems = topRawPlaces.filter((item) => {
              if (!item.id) return false;
              const isItemOverseas = detectClinicLanguageFromLocation({
                clinicName: item.displayName?.text,
                clinicAddress: item.formattedAddress,
                area,
              }).isOverseas;
              if (isItemOverseas) return false;
              const existing = jaPlacesById.get(item.id);
              return !existing?.nameJa || !existing?.addressJa;
            });

            if (missingJaItems.length > 0) {
              const detailController = new AbortController();
              const detailTimer = setTimeout(
                () => detailController.abort(),
                Math.min(1_500, timeoutMs),
              );
              try {
                await Promise.allSettled(
                  missingJaItems.map(async (item) => {
                    const rawId = item.id!;
                    const cleanId = rawId.replace(/^places\//, '');
                    const detailRes = await fetchFn(
                      `https://places.googleapis.com/v1/places/${encodeURIComponent(cleanId)}?languageCode=ja`,
                      {
                        method: 'GET',
                        headers: {
                          'X-Goog-Api-Key': apiKey,
                          'X-Goog-FieldMask': 'displayName,formattedAddress',
                        },
                        signal: detailController.signal,
                      },
                    );
                    if (!detailRes.ok) return;
                    const detail = (await detailRes.json()) as GooglePlacesApiItem;
                    const detailNameJa = detail.displayName?.text?.trim();
                    const detailAddrJa = detail.formattedAddress?.trim()
                      ? normalizeJapaneseDomesticAddress(detail.formattedAddress.trim())
                      : undefined;
                    if (detailNameJa || detailAddrJa) {
                      const prev = jaPlacesById.get(rawId);
                      jaPlacesById.set(rawId, {
                        nameJa: detailNameJa || prev?.nameJa,
                        addressJa: detailAddrJa || prev?.addressJa,
                      });
                    }
                  }),
                );
              } catch {
                // ignore detail lookup failure
              } finally {
                clearTimeout(detailTimer);
              }
            }
          }

          const mapped: ClinicCandidate[] = topRawPlaces.map((item, idx) => {
            const localizedName = item.displayName?.text?.trim() || pCopy.fallbackName(idx + 1);
            const rawLocalizedAddress = item.formattedAddress?.trim() || area;
            const localizedAddress = formatAddressFloorForLocale(rawLocalizedAddress, locale);
            const isDomesticClinic = !detectClinicLanguageFromLocation({
              clinicName: localizedName,
              clinicAddress: rawLocalizedAddress,
              area,
            }).isOverseas;
            const jaEntry = isDomesticClinic && item.id ? jaPlacesById.get(item.id) : undefined;
            const nameJa = isDomesticClinic
              ? normalizeJapaneseDomesticClinicName(jaEntry?.nameJa || localizedName)
              : localizedName;
            const addressJa = isDomesticClinic
              ? jaEntry?.addressJa || normalizeJapaneseDomesticAddress(rawLocalizedAddress)
              : rawLocalizedAddress;
            const weekdayLines =
              item.currentOpeningHours?.weekdayDescriptions ??
              item.regularOpeningHours?.weekdayDescriptions;
            const hoursText =
              weekdayLines && weekdayLines.length > 0
                ? formatTodayAndTomorrowHours({
                    weekdayDescriptions: weekdayLines,
                    locale,
                    baseDate,
                  })
                : pCopy.hoursFallback;
            const openNow = item.currentOpeningHours?.openNow ?? true;
            const supportedWeekdays = parseSupportedWeekdaysFromDescriptions(weekdayLines);

            return {
              id: item.id ? `gplaces-${item.id}` : `gplaces-${idx + 1}`,
              placeId: item.id,
              name: nameJa,
              nameEn: localizedName,
              isSandbox: false,
              departments: [input.department?.trim() || deptJa],
              departmentsEn: [deptLocale],
              address: addressJa,
              addressEn: localizedAddress,
              phone: item.nationalPhoneNumber?.trim() || pCopy.phoneFallback,
              openNow,
              earliestSlotLabel: openNow ? pCopy.slotOpen : pCopy.slotClosed,
              supportedWeekdays,
              mapQuery: addressJa,
              hours: hoursText,
              distanceNote: placesCopyMap['ja-JP'].distance,
              distanceNoteEn: pCopy.distance,
              features: [
                pCopy.featureSource,
                openNow ? pCopy.featureOpen : pCopy.featureHours,
              ],
              matchReason: placesCopyMap['ja-JP'].reason,
              matchReasonEn: pCopy.reason,
            };
          });

          if (mapped.length > 0) {
            const rankedReal = filterAndRankClinics(
              mapped,
              timeFilter,
              weekday,
              parsedSlots,
            );
            if (rankedReal.length > 0) {
              return {
                places: rankedReal,
                source: 'google_places',
                resolvedSlotLabel,
                appliedFilter: timeFilter,
                appliedWeekday: timeFilter === 'weekday' ? weekday : undefined,
              };
            }
            return {
              places: [SANDBOX_CLINIC],
              source: 'mock_fallback',
              resolvedSlotLabel,
              appliedFilter: timeFilter,
              appliedWeekday: timeFilter === 'weekday' ? weekday : undefined,
            };
          }
        }
      }
    } catch {
      // タイムアウト・通信エラー時は直下の内蔵モックへ自動フォールバック
    } finally {
      clearTimeout(timer);
    }
  }

  const mockCandidates = buildMockClinics({ deptChoice, area, locale, baseDate });
  const ranked = filterAndRankClinics(
    [SANDBOX_CLINIC, ...mockCandidates],
    timeFilter,
    weekday,
    parsedSlots,
  );

  return {
    places: ranked,
    source: 'mock_fallback',
    resolvedSlotLabel,
    appliedFilter: timeFilter,
    appliedWeekday: timeFilter === 'weekday' ? weekday : undefined,
  };
}

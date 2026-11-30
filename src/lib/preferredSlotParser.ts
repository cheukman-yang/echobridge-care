import type { ClinicCandidate } from './careTypes';
import {
  hasJapaneseKana,
  hasNonJapaneseTextForHospitalSpeech,
} from './medicalTranslationFallback';
import type { WeekdayCode, WeekdayTimeBand } from './placesService';
import type { SupportedLocale } from './userLanguage';

export interface ParsedPreferredSlot {
  raw: string;
  relativeDay: 'earliest' | 'today' | 'tomorrow' | 'day_after_tomorrow' | null;
  month: number | null;
  day: number | null;
  weekday: WeekdayCode | null;
  timeBand: WeekdayTimeBand | null;
  startMinutes: number | null;
  endMinutes: number | null;
  afterTime: boolean;
  approximate: boolean;
  normalizedJa: string;
}

const WEEKDAY_JA_MAP: Record<WeekdayCode, string> = {
  mon: '月',
  tue: '火',
  wed: '水',
  thu: '木',
  fri: '金',
  sat: '土',
  sun: '日',
};

const KANJI_WEEKDAY_MAP: Record<string, WeekdayCode> = {
  月: 'mon',
  火: 'tue',
  水: 'wed',
  木: 'thu',
  金: 'fri',
  土: 'sat',
  日: 'sun',
};

const WEEKDAY_PARSE_RULES: ReadonlyArray<{ code: WeekdayCode; pattern: RegExp }> = [
  { code: 'mon', pattern: /月曜(?:日)?|monday|\bmon\b|周一|星期一|월요일|\b월\b|lundi|\blun\b/iu },
  { code: 'tue', pattern: /火曜(?:日)?|tuesday|\btue\b|周二|星期二|화요일|\b화\b|mardi|\bmar\b/iu },
  { code: 'wed', pattern: /水曜(?:日)?|wednesday|\bwed\b|周三|星期三|수요일|\b수\b|mercredi|\bmer\b/iu },
  { code: 'thu', pattern: /木曜(?:日)?|thursday|\bthu\b|周四|星期四|목요일|\b목\b|jeudi|\bjeu\b/iu },
  { code: 'fri', pattern: /金曜(?:日)?|friday|\bfri\b|周五|星期五|금요일|\b금\b|vendredi|\bven\b/iu },
  { code: 'sat', pattern: /土曜(?:日)?|saturday|\bsat\b|周六|星期六|토요일|\b토\b|samedi|\bsam\b/iu },
  { code: 'sun', pattern: /日曜(?:日)?|sunday|\bsun\b|周日|周天|星期日|星期天|일요일|\b일\b|dimanche|\bdim\b/iu },
];

const JS_DAY_TO_WEEKDAY: readonly WeekdayCode[] = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];

function normalizeSlotDigits(text: string): string {
  return text
    .replace(/[０-９]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0xfee0))
    .replace(/：/g, ':')
    .replace(/　/g, ' ')
    .trim();
}

function formatMinutesHHmm(totalMinutes: number): string {
  const clamped = Math.max(0, Math.min(23 * 60 + 59, Math.round(totalMinutes)));
  const hh = String(Math.floor(clamped / 60)).padStart(2, '0');
  const mm = String(clamped % 60).padStart(2, '0');
  return `${hh}:${mm}`;
}

function to24Hour(hour: number, minute: number, isPmContext: boolean, isAmContext: boolean): number | null {
  if (!Number.isFinite(hour) || !Number.isFinite(minute)) return null;
  if (hour < 0 || hour > 23 || minute < 0 || minute > 59) return null;
  let resolvedHour = hour;
  if (isPmContext && resolvedHour >= 1 && resolvedHour <= 11) {
    resolvedHour += 12;
  } else if (isAmContext && resolvedHour === 12) {
    resolvedHour = 0;
  }
  return resolvedHour * 60 + minute;
}

/**
 * 自由手入力や選択済み希望日時（例: "15時以降", "明日11:30頃", "水曜の午後", "Today Afternoon (14:00–17:00)"）を
 * 相対日・曜日・時間帯・時刻（分）へ構造化パースする。
 */
export function parsePreferredSlot(rawInput: string): ParsedPreferredSlot {
  const normalized = normalizeSlotDigits(rawInput);
  if (!normalized) {
    return {
      raw: rawInput,
      relativeDay: null,
      month: null,
      day: null,
      weekday: null,
      timeBand: null,
      startMinutes: null,
      endMinutes: null,
      afterTime: false,
      approximate: false,
      normalizedJa: '',
    };
  }

  let relativeDay: ParsedPreferredSlot['relativeDay'] = null;
  if (/最短|今から一番早い|earliest|au plus tôt|au plus tot|最快|가장\s*빠른/iu.test(normalized)) {
    relativeDay = 'earliest';
  } else if (/明後日|あさって|后天|後日|모레|day\s+after\s+tomorrow|après-demain|apres-demain/iu.test(normalized)) {
    relativeDay = 'day_after_tomorrow';
  } else if (/明日|あした|あす|明天|聽日|내일|\btomorrow\b|demain/iu.test(normalized)) {
    relativeDay = 'tomorrow';
  } else if (/今日中?|本日|今天|오늘|\btoday\b|aujourd['’]?hui/iu.test(normalized)) {
    relativeDay = 'today';
  }

  let month: number | null = null;
  let day: number | null = null;
  const slashDateMatch = /(?:^|\s)(\d{1,2})\/(\d{1,2})(?=\s|[（(]|$)/u.exec(normalized);
  const kanjiDateMatch = /(\d{1,2})月(\d{1,2})[日号]?/u.exec(normalized);
  const hasFrenchDateHint = /\b(?:lun|mar|mer|jeu|ven|sam|dim)\b|matin|après-midi|apres-midi|\d{1,2}h\d{2}/iu.test(
    normalized,
  );
  if (slashDateMatch) {
    const first = Number.parseInt(slashDateMatch[1]!, 10);
    const second = Number.parseInt(slashDateMatch[2]!, 10);
    if (hasFrenchDateHint || first > 12) {
      day = first >= 1 && first <= 31 ? first : null;
      month = second >= 1 && second <= 12 ? second : null;
    } else {
      month = first >= 1 && first <= 12 ? first : null;
      day = second >= 1 && second <= 31 ? second : null;
    }
  } else if (kanjiDateMatch) {
    const m = Number.parseInt(kanjiDateMatch[1]!, 10);
    const d = Number.parseInt(kanjiDateMatch[2]!, 10);
    month = m >= 1 && m <= 12 ? m : null;
    day = d >= 1 && d <= 31 ? d : null;
  }

  let weekday: WeekdayCode | null = null;
  const parenKanjiWeekdayMatch = /[（(]\s*([月火水木金土日])\s*[)）]/u.exec(normalized);
  const chineseParenWeekdayMatch = /[（(]\s*[一二三四五六日天]\s*[)）]/u.exec(normalized);
  if (parenKanjiWeekdayMatch) {
    weekday = KANJI_WEEKDAY_MAP[parenKanjiWeekdayMatch[1]!] ?? null;
  } else if (chineseParenWeekdayMatch) {
    const chMap: Record<string, WeekdayCode> = {
      一: 'mon',
      二: 'tue',
      三: 'wed',
      四: 'thu',
      五: 'fri',
      六: 'sat',
      日: 'sun',
      天: 'sun',
    };
    const ch = chineseParenWeekdayMatch[0]!.replace(/[（()\s)）]/gu, '');
    weekday = chMap[ch] ?? null;
  } else {
    for (const rule of WEEKDAY_PARSE_RULES) {
      if (rule.pattern.test(normalized)) {
        weekday = rule.code;
        break;
      }
    }
  }

  const afterTime = /以降|から|以後|之后|之後|이후|\bafter\b|à\s*partir\s*de|a\s*partir\s*de|\bdès\b|\bdes\b/iu.test(
    normalized,
  );
  const approximate = /頃|ごろ|くらい|ぐらい|左右|前後|쯤|정\s*도|\baround\b|\babout\b|\bvers\b/iu.test(
    normalized,
  );

  const hasPmWord = /午後|夕方|evening|afternoon|\bpm\b|p\.m\.|下午|下晝|오후|après-midi|apres-midi/iu.test(
    normalized,
  );
  const hasAmWord = /午前|朝早|morning|\bam\b|a\.m\.|上午|오전|matin/iu.test(normalized);
  const hasAllDayWord = /終日|一日中|all\s*day|全天|全日|종일|toute\s+la\s+journée|toute\s+la\s+journee/iu.test(
    normalized,
  );

  let startMinutes: number | null = null;
  let endMinutes: number | null = null;

  // 1) Range: e.g. 9:30〜12:00, 14:00-17:00, 14h00–17h00
  const rangeMatch = normalized.match(
    /(\d{1,2})\s*[:hH時点시]\s*(\d{0,2})\s*(?:[~〜～\-–—−]|to|まで)\s*(\d{1,2})\s*[:hH時点시]\s*(\d{0,2})/iu,
  );
  if (rangeMatch) {
    const sh = Number.parseInt(rangeMatch[1]!, 10);
    const sm = rangeMatch[2] ? Number.parseInt(rangeMatch[2], 10) : 0;
    const eh = Number.parseInt(rangeMatch[3]!, 10);
    const em = rangeMatch[4] ? Number.parseInt(rangeMatch[4], 10) : 0;
    startMinutes = to24Hour(sh, sm, hasPmWord && sh < 12, hasAmWord);
    endMinutes = to24Hour(eh, em, (hasPmWord || (startMinutes !== null && eh < sh)) && eh < 12, hasAmWord);
  } else {
    // 2) Single clock time: 11:30, 15時, 15時半, 午後3時, 下午3点半, 3:30 pm, 14h30
    const singleMatch = normalized.match(
      /(?:午前|午後|上午|下午|朝早|下晝|오전|오후)?\s*(\d{1,2})\s*(?:[:hH](\d{2})|([時點点시])(?:(半)|(\d{1,2})\s*分?)?|\s*(am|pm|a\.m\.|p\.m\.))/iu,
    );
    if (singleMatch) {
      const hourRaw = Number.parseInt(singleMatch[1]!, 10);
      const minRaw = singleMatch[2]
        ? Number.parseInt(singleMatch[2], 10)
        : singleMatch[4]
        ? 30
        : singleMatch[5]
        ? Number.parseInt(singleMatch[5], 10)
        : 0;
      const suffixMeridiem = (singleMatch[6] ?? '').toLowerCase();
      const localPm = hasPmWord || suffixMeridiem.startsWith('p');
      const localAm = hasAmWord || suffixMeridiem.startsWith('a');
      startMinutes = to24Hour(hourRaw, minRaw, localPm, localAm);
    }
  }

  let timeBand: WeekdayTimeBand | null = null;
  if (hasAmWord && !hasPmWord) {
    timeBand = 'am';
  } else if (hasPmWord) {
    timeBand = 'pm';
  } else if (hasAllDayWord) {
    timeBand = 'all_day';
  } else if (startMinutes !== null) {
    timeBand = startMinutes < 750 ? 'am' : 'pm';
  }

  let normalizedJa = normalized;
  if (relativeDay === 'earliest') {
    normalizedJa = '最短（今から一番早い時間）';
  } else {
    const explicitDatePrefix =
      month !== null && day !== null
        ? `${month}/${day}${weekday ? `(${WEEKDAY_JA_MAP[weekday]})` : ''}`
        : '';

    const dayPrefix =
      explicitDatePrefix ||
      (relativeDay === 'day_after_tomorrow'
        ? '明後日'
        : relativeDay === 'tomorrow'
        ? '明日'
        : relativeDay === 'today'
        ? '今日'
        : weekday
        ? `${WEEKDAY_JA_MAP[weekday]}曜`
        : '');

    let timePart = '';
    if (startMinutes !== null && endMinutes !== null) {
      if (timeBand === 'am' && !explicitDatePrefix) {
        timePart = `${formatMinutesHHmm(startMinutes)}〜${formatMinutesHHmm(endMinutes)}`;
      } else if (timeBand === 'am' && explicitDatePrefix) {
        timePart = `午前(${formatMinutesHHmm(startMinutes)}〜${formatMinutesHHmm(endMinutes)})`;
      } else if (timeBand === 'pm' && explicitDatePrefix) {
        timePart = `午後(${formatMinutesHHmm(startMinutes)}〜${formatMinutesHHmm(endMinutes)})`;
      } else {
        timePart = `${formatMinutesHHmm(startMinutes)}〜${formatMinutesHHmm(endMinutes)}`;
      }
    } else if (startMinutes !== null) {
      const hhmm = formatMinutesHHmm(startMinutes);
      timePart = afterTime ? `${hhmm}以降` : approximate ? `${hhmm}頃` : hhmm;
    } else if (timeBand === 'am') {
      timePart = '午前(9:30〜12:00)';
    } else if (timeBand === 'pm') {
      timePart = '午後(14:00〜17:00)';
    } else if (timeBand === 'all_day') {
      timePart = '終日可';
    }

    if (dayPrefix && timePart) {
      if (startMinutes !== null && !endMinutes && (relativeDay === 'tomorrow' || relativeDay === 'today' || relativeDay === 'day_after_tomorrow')) {
        normalizedJa = `${dayPrefix}の${timePart}`;
      } else {
        normalizedJa = `${dayPrefix} ${timePart}`;
      }
    } else if (dayPrefix === '今日' && !timePart) {
      normalizedJa = '今日中（本日受診希望）';
    } else if (dayPrefix && !timePart) {
      normalizedJa = dayPrefix;
    } else if (timePart) {
      normalizedJa = timePart;
    }
  }

  return {
    raw: rawInput,
    relativeDay,
    month,
    day,
    weekday,
    timeBand,
    startMinutes,
    endMinutes,
    afterTime,
    approximate,
    normalizedJa,
  };
}

export function parsePreferredSlots(slots: readonly string[]): ParsedPreferredSlot[] {
  return slots
    .map((s) => s.trim())
    .filter(Boolean)
    .map((s) => parsePreferredSlot(s));
}

/**
 * クリニック営業時間文字列（例: "月〜土 9:00〜13:00 / 14:30〜18:30"）から診療時間帯を抽出する。
 */
export function parseClinicHoursWindows(hoursText: string): Array<{ start: number; end: number }> {
  const normalized = normalizeSlotDigits(hoursText);
  const regex = /(\d{1,2})\s*[:hH]\s*(\d{2})\s*[~〜～\-–—−]\s*(\d{1,2})\s*[:hH]\s*(\d{2})/gu;
  const windows: Array<{ start: number; end: number }> = [];
  for (const match of normalized.matchAll(regex)) {
    const sh = Number.parseInt(match[1]!, 10);
    const sm = Number.parseInt(match[2]!, 10);
    const eh = Number.parseInt(match[3]!, 10);
    const em = Number.parseInt(match[4]!, 10);
    if (sh <= 23 && sm <= 59 && eh <= 23 && em <= 59) {
      const start = sh * 60 + sm;
      const end = eh * 60 + em;
      if (end > start) {
        windows.push({ start, end });
      }
    }
  }
  return windows;
}

function getTokyoWeekdayCode(date: Date, dayOffset = 0): WeekdayCode {
  const jstMs = date.getTime() + 9 * 60 * 60 * 1000 + dayOffset * 24 * 60 * 60 * 1000;
  const jstDay = new Date(jstMs).getUTCDay();
  return JS_DAY_TO_WEEKDAY[jstDay] ?? 'mon';
}

export function resolveTargetWeekdayForSlot(
  parsed: ParsedPreferredSlot,
  now = new Date(),
): WeekdayCode | null {
  if (parsed.weekday) return parsed.weekday;
  if (parsed.relativeDay === 'today') return getTokyoWeekdayCode(now, 0);
  if (parsed.relativeDay === 'tomorrow') return getTokyoWeekdayCode(now, 1);
  if (parsed.relativeDay === 'day_after_tomorrow') return getTokyoWeekdayCode(now, 2);
  return null;
}

/**
 * パース済みの希望日時条件（曜日・相対日・時刻・午前/午後）を医療機関の診療曜日・営業時間と照合する。
 */
export function doesClinicMatchParsedSlot(
  clinic: ClinicCandidate,
  parsed: ParsedPreferredSlot,
  now = new Date(),
): boolean {
  if (clinic.isSandbox) return true;

  const targetWeekday = resolveTargetWeekdayForSlot(parsed, now);
  if (targetWeekday && clinic.supportedWeekdays && clinic.supportedWeekdays.length > 0) {
    if (!clinic.supportedWeekdays.includes(targetWeekday)) {
      return false;
    }
  }

  const hasTimeConstraint =
    parsed.startMinutes !== null || parsed.timeBand === 'am' || parsed.timeBand === 'pm';
  if (!hasTimeConstraint) {
    return true;
  }

  const windows = parseClinicHoursWindows(clinic.hours || '');
  if (windows.length === 0) {
    return true;
  }

  if (parsed.startMinutes !== null && parsed.endMinutes !== null) {
    return windows.some((w) => w.start < parsed.endMinutes! && w.end > parsed.startMinutes!);
  }

  if (parsed.startMinutes !== null) {
    if (parsed.afterTime) {
      return windows.some((w) => w.end > parsed.startMinutes!);
    }
    const tolerance = parsed.approximate ? 30 : 0;
    return windows.some(
      (w) => parsed.startMinutes! >= w.start - tolerance && parsed.startMinutes! <= w.end + tolerance,
    );
  }

  if (parsed.timeBand === 'am') {
    return windows.some((w) => w.start < 750 && w.end > 540);
  }
  if (parsed.timeBand === 'pm') {
    return windows.some((w) => w.start < 1080 && w.end > 810);
  }

  return true;
}

const WEEKDAY_LABELS_BY_LOCALE: Record<SupportedLocale, Record<WeekdayCode, string>> = {
  'ja-JP': { mon: '月曜', tue: '火曜', wed: '水曜', thu: '木曜', fri: '金曜', sat: '土曜', sun: '日曜' },
  'en-US': { mon: 'Mon', tue: 'Tue', wed: 'Wed', thu: 'Thu', fri: 'Fri', sat: 'Sat', sun: 'Sun' },
  'cmn-Hans-CN': { mon: '周一', tue: '周二', wed: '周三', thu: '周四', fri: '周五', sat: '周六', sun: '周日' },
  'yue-Hant-HK': {
    mon: '星期一',
    tue: '星期二',
    wed: '星期三',
    thu: '星期四',
    fri: '星期五',
    sat: '星期六',
    sun: '星期日',
  },
  'ko-KR': {
    mon: '월요일',
    tue: '화요일',
    wed: '수요일',
    thu: '목요일',
    fri: '금요일',
    sat: '토요일',
    sun: '일요일',
  },
  'fr-FR': {
    mon: 'Lun',
    tue: 'Mar',
    wed: 'Mer',
    thu: 'Jeu',
    fri: 'Ven',
    sat: 'Sam',
    sun: 'Dim',
  },
};

const WEEKDAY_SHORT_BY_LOCALE: Record<SupportedLocale, Record<WeekdayCode, string>> = {
  'ja-JP': { mon: '月', tue: '火', wed: '水', thu: '木', fri: '金', sat: '土', sun: '日' },
  'en-US': { mon: 'Mon', tue: 'Tue', wed: 'Wed', thu: 'Thu', fri: 'Fri', sat: 'Sat', sun: 'Sun' },
  'cmn-Hans-CN': { mon: '周一', tue: '周二', wed: '周三', thu: '周四', fri: '周五', sat: '周六', sun: '周日' },
  'yue-Hant-HK': { mon: '一', tue: '二', wed: '三', thu: '四', fri: '五', sat: '六', sun: '日' },
  'ko-KR': { mon: '월', tue: '화', wed: '수', thu: '목', fri: '금', sat: '토', sun: '일' },
  'fr-FR': { mon: 'lun.', tue: 'mar.', wed: 'mer.', thu: 'jeu.', fri: 'ven.', sat: 'sam.', sun: 'dim.' },
};

const RELATIVE_DAY_LABELS: Record<
  SupportedLocale,
  { today: string; tomorrow: string; dayAfter: string }
> = {
  'ja-JP': { today: '今日', tomorrow: '明日', dayAfter: '明後日' },
  'en-US': { today: 'Today', tomorrow: 'Tomorrow', dayAfter: 'Day after tomorrow' },
  'cmn-Hans-CN': { today: '今天', tomorrow: '明天', dayAfter: '后天' },
  'yue-Hant-HK': { today: '今日', tomorrow: '聽日', dayAfter: '後日' },
  'ko-KR': { today: '오늘', tomorrow: '내일', dayAfter: '모레' },
  'fr-FR': { today: 'Aujourd’hui', tomorrow: 'Demain', dayAfter: 'Après-demain' },
};

const EARLIEST_LABEL_BY_LOCALE: Record<SupportedLocale, string> = {
  'ja-JP': '最短（今から一番早い時間）',
  'en-US': 'Earliest available slot',
  'cmn-Hans-CN': '最快可约时间（从现在起最早时段）',
  'yue-Hant-HK': '最快可約時間（由而家起最早時段）',
  'ko-KR': '최단 시간 (지금부터 가장 빠른 시간)',
  'fr-FR': 'Au plus tôt (premier créneau disponible)',
};

const TODAY_ONLY_LABEL_BY_LOCALE: Record<SupportedLocale, string> = {
  'ja-JP': '今日中',
  'en-US': 'Within Today',
  'cmn-Hans-CN': '今天之内',
  'yue-Hant-HK': '今日之內',
  'ko-KR': '오늘 중',
  'fr-FR': 'Aujourd’hui',
};

function formatRangeForLocale(
  locale: SupportedLocale,
  startMin: number,
  endMin: number,
): string {
  const fmt = (m: number) => {
    const hh = String(Math.floor(m / 60));
    const hhPad = String(Math.floor(m / 60)).padStart(2, '0');
    const mm = String(m % 60).padStart(2, '0');
    return locale === 'fr-FR' ? `${hh}h${mm}` : `${hhPad}:${mm}`;
  };
  const sep = locale === 'en-US' || locale === 'fr-FR' ? '–' : locale === 'ko-KR' ? '~' : '〜';
  return `${fmt(startMin)}${sep}${fmt(endMin)}`;
}

function formatBandForLocale(
  locale: SupportedLocale,
  band: WeekdayTimeBand,
  startMin: number | null,
  endMin: number | null,
): string {
  const rangeStr =
    startMin !== null && endMin !== null
      ? formatRangeForLocale(locale, startMin, endMin)
      : band === 'am'
        ? locale === 'fr-FR'
          ? '9h30–12h00'
          : locale === 'en-US'
            ? '9:30–12:00'
            : locale === 'ko-KR'
              ? '9:30~12:00'
              : '9:30〜12:00'
        : band === 'pm'
          ? locale === 'fr-FR'
            ? '14h00–17h00'
            : locale === 'en-US'
              ? '14:00–17:00'
              : locale === 'ko-KR'
                ? '14:00~17:00'
                : '14:00〜17:00'
          : '';

  switch (locale) {
    case 'ja-JP':
      if (band === 'am') return `午前(${rangeStr})`;
      if (band === 'pm') return `午後(${rangeStr})`;
      return '終日可';
    case 'en-US':
      if (band === 'am') return `AM (${rangeStr})`;
      if (band === 'pm') return `PM (${rangeStr})`;
      return 'All day';
    case 'cmn-Hans-CN':
      if (band === 'am') return `上午(${rangeStr})`;
      if (band === 'pm') return `下午(${rangeStr})`;
      return '全天可';
    case 'yue-Hant-HK':
      if (band === 'am') return `朝早(${rangeStr})`;
      if (band === 'pm') return `下晝(${rangeStr})`;
      return '全日可';
    case 'ko-KR':
      if (band === 'am') return `오전(${rangeStr})`;
      if (band === 'pm') return `오후(${rangeStr})`;
      return '종일 가능';
    case 'fr-FR':
      if (band === 'am') return `Matin (${rangeStr})`;
      if (band === 'pm') return `Après-midi (${rangeStr})`;
      return 'Toute la journée';
  }
}

/**
 * 6言語どのUIロケールで選ばれた受診希望枠でも、指定された targetLocale の表記へ変換する。
 * `ja-JP` を指定した場合は純粋な日本語枠表記を返す（英語混入防止）。
 */
export function localizePreferredSlot(
  slot: string,
  targetLocale: SupportedLocale,
): string {
  const trimmed = slot.trim();
  if (!trimmed) return '';

  const parsed = parsePreferredSlot(trimmed);
  if (parsed.relativeDay === 'earliest') {
    return EARLIEST_LABEL_BY_LOCALE[targetLocale];
  }

  const hasParsedStructure =
    parsed.relativeDay !== null ||
    parsed.weekday !== null ||
    (parsed.month !== null && parsed.day !== null) ||
    parsed.timeBand !== null ||
    parsed.startMinutes !== null;

  if (targetLocale === 'ja-JP') {
    if (hasJapaneseKana(trimmed) && !hasNonJapaneseTextForHospitalSpeech(trimmed)) {
      return trimmed;
    }
    if (hasParsedStructure && parsed.normalizedJa && !hasNonJapaneseTextForHospitalSpeech(parsed.normalizedJa)) {
      return parsed.normalizedJa;
    }
    return EARLIEST_LABEL_BY_LOCALE['ja-JP'];
  }

  if (!hasParsedStructure) {
    // すでに日本語で手入力された時間帯等のうち解析不能なもの
    return hasJapaneseKana(trimmed) ? EARLIEST_LABEL_BY_LOCALE[targetLocale] : trimmed;
  }

  let datePart = '';
  if (parsed.month !== null && parsed.day !== null) {
    const wShort = parsed.weekday ? WEEKDAY_SHORT_BY_LOCALE[targetLocale][parsed.weekday] : '';
    const dateBase =
      targetLocale === 'fr-FR' ? `${parsed.day}/${parsed.month}` : `${parsed.month}/${parsed.day}`;
    datePart = wShort
      ? targetLocale === 'en-US' || targetLocale === 'fr-FR'
        ? `${dateBase} (${wShort})`
        : `${dateBase}(${wShort})`
      : dateBase;
  } else if (parsed.relativeDay === 'today') {
    if (!parsed.timeBand && parsed.startMinutes === null) {
      return TODAY_ONLY_LABEL_BY_LOCALE[targetLocale];
    }
    datePart = RELATIVE_DAY_LABELS[targetLocale].today;
  } else if (parsed.relativeDay === 'tomorrow') {
    datePart = RELATIVE_DAY_LABELS[targetLocale].tomorrow;
  } else if (parsed.relativeDay === 'day_after_tomorrow') {
    datePart = RELATIVE_DAY_LABELS[targetLocale].dayAfter;
  } else if (parsed.weekday) {
    datePart = WEEKDAY_LABELS_BY_LOCALE[targetLocale][parsed.weekday];
  }

  let timePart = '';
  if (parsed.timeBand) {
    timePart = formatBandForLocale(
      targetLocale,
      parsed.timeBand,
      parsed.startMinutes,
      parsed.endMinutes,
    );
  } else if (parsed.startMinutes !== null && parsed.endMinutes !== null) {
    timePart = formatRangeForLocale(targetLocale, parsed.startMinutes, parsed.endMinutes);
  } else if (parsed.startMinutes !== null) {
    timePart = formatMinutesHHmm(parsed.startMinutes);
  }

  return [datePart, timePart].filter(Boolean).join(' ').trim() || trimmed;
}

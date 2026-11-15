import { resolveClinicMapQuery } from './appointment';
import { SANDBOX_CLINIC } from './careTypes';
import type { ClinicCandidate, DepartmentChoice } from './careTypes';
import { DEPARTMENT_LABELS_5, getPhase1Copy } from './i18n';
import { normalizeToSupportedLocale } from './userLanguage';
import type { SupportedLocale } from './userLanguage';

export const PLACES_TIMEOUT_MS = 3_500;

export const WEEKDAY_CODES = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'] as const;
export type WeekdayCode = (typeof WEEKDAY_CODES)[number];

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

export function buildSlotLabelForTimeFilter(
  locale: SupportedLocale,
  timeFilter: TimeFilterMode,
  weekday: WeekdayCode = 'mon',
): string {
  const copy = getPhase1Copy(locale);
  if (timeFilter === 'earliest') {
    const map: Record<SupportedLocale, string> = {
      'ja-JP': '最短（今から一番早い時間）',
      'en-US': 'Earliest available slot from now',
      'cmn-Hans-CN': '最快可约时间（从现在起最早时段）',
      'yue-Hant-HK': '最快可約時間（由而家起最早時段）',
      'ko-KR': '최단 시간 (지금부터 가장 빠른 시간)',
    };
    return map[locale];
  }
  if (timeFilter === 'today') {
    const map: Record<SupportedLocale, string> = {
      'ja-JP': '今日中（本日受診希望）',
      'en-US': 'Within Today (Same-day visit)',
      'cmn-Hans-CN': '今天之内（希望当日就诊）',
      'yue-Hant-HK': '今日之內（希望即日睇症）',
      'ko-KR': '오늘 중 (당일 진료 희망)',
    };
    return map[locale];
  }

  const dayIdx = WEEKDAY_INDEX_MAP[weekday] ?? 0;
  const dayLabel = copy.weekdays[dayIdx] ?? copy.weekdays[0];
  const weekdayMap: Record<SupportedLocale, string> = {
    'ja-JP': `${dayLabel}曜日 希望`,
    'en-US': `Preferred day: ${dayLabel}`,
    'cmn-Hans-CN': `指定星期${dayLabel}`,
    'yue-Hant-HK': `指定星期${dayLabel}`,
    'ko-KR': `${dayLabel}요일 희망`,
  };
  return weekdayMap[locale];
}

function inferDepartmentChoice(
  departmentText: string,
  explicit?: DepartmentChoice,
): Exclude<DepartmentChoice, 'ai_auto'> {
  if (explicit && explicit !== 'ai_auto') return explicit;
  const text = departmentText.toLowerCase();
  if (/皮膚|皮疹|発疹|dermat|皮肤|皮膚科|피부/.test(text)) return 'dermatology';
  if (/耳鼻|咽頭|喉|のど|ent|otolaryng|耳鼻喉|이비인후/.test(text)) return 'ent';
  if (/小児|こども|子供|pediatr|儿科|兒科|소아/.test(text)) return 'pediatrics';
  return 'internal';
}

function buildMockClinics(params: {
  deptChoice: Exclude<DepartmentChoice, 'ai_auto'>;
  area: string;
  locale: SupportedLocale;
}): ClinicCandidate[] {
  const { deptChoice, area } = params;
  const rawArea = area.trim() || '東京駅周辺';
  const cleanStation = rawArea
    .replace(/(?:周辺|附近|周边|주변|Around\s+|Near\s+)/gi, '')
    .trim() || '東京駅';

  const deptJa = DEPARTMENT_LABELS_5[deptChoice]['ja-JP'];
  const deptEn = DEPARTMENT_LABELS_5[deptChoice]['en-US'];
  const baseMapQuery = resolveClinicMapQuery({ address: cleanStation });

  return [
    {
      id: `mock-clinic-${deptChoice}-central`,
      name: `${cleanStation}${deptJa}・総合クリニック（参考候補）`,
      nameEn: `${cleanStation} ${deptEn} & General Clinic (Reference)`,
      isSandbox: false,
      departments: [deptJa, '総合内科', '発熱・初診外来'],
      departmentsEn: [deptEn, 'General Internal Medicine', 'Walk-in / First Visit'],
      address: `${cleanStation}前 メディカルビル 2階`,
      addressEn: `${cleanStation} Front Medical Bldg. 2F`,
      phone: '03-0000-2101（デモ参考番号）',
      openNow: true,
      earliestSlotLabel: '本日 14:30〜 案内可能',
      supportedWeekdays: ['mon', 'tue', 'wed', 'thu', 'fri', 'sat'],
      mapQuery: baseMapQuery,
      hours: '月〜土 9:00〜13:00 / 14:30〜18:30（日祝休診）',
      distanceNote: `${cleanStation} 徒歩3分`,
      distanceNoteEn: `3 min walk from ${cleanStation}`,
      features: ['当日初診対応', '多言語タブレット受付', 'Web問診あり'],
      matchReason: `${deptJa}の当日・最短枠に対応しており、初診受付が可能です。`,
      matchReasonEn: `Accepts same-day and earliest ${deptEn} appointments for first-time patients.`,
    },
    {
      id: `mock-clinic-${deptChoice}-weekend`,
      name: `${cleanStation}インターナショナル${deptJa}クリニック（土日診療・参考候補）`,
      nameEn: `${cleanStation} International ${deptEn} Clinic (Open Weekends)`,
      isSandbox: false,
      departments: [deptJa, '内科', '多言語外来'],
      departmentsEn: [deptEn, 'Internal Medicine', 'Multilingual Care'],
      address: `${cleanStation}南口 セントラルタワー 4階`,
      addressEn: `${cleanStation} South Exit Central Tower 4F`,
      phone: '03-0000-8855（デモ参考番号）',
      openNow: true,
      earliestSlotLabel: '本日 16:00〜 / 土日も診療',
      supportedWeekdays: ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'],
      mapQuery: baseMapQuery,
      hours: '月〜日 10:00〜19:00（年中無休・土日診療）',
      distanceNote: `${cleanStation} 徒歩5分`,
      distanceNoteEn: `5 min walk from ${cleanStation}`,
      features: ['土日祝診療', '外国語・筆談対応', 'クレジット・電子マネー可'],
      matchReason: `平日だけでなく土曜・日曜も${deptJa}の受診予約が可能です。`,
      matchReasonEn: `Open 7 days a week including Saturdays & Sundays with multilingual reception support.`,
    },
    {
      id: `mock-clinic-${deptChoice}-weekday-morning`,
      name: `${cleanStation}東口${deptJa}医院（平日午前・参考候補）`,
      nameEn: `${cleanStation} East Exit ${deptEn} Office (Weekdays)`,
      isSandbox: false,
      departments: [deptJa],
      departmentsEn: [deptEn],
      address: `${cleanStation}東口 1-4-2`,
      addressEn: `1-4-2 East Exit, ${cleanStation}`,
      phone: '03-0000-3390（デモ参考番号）',
      openNow: false,
      earliestSlotLabel: '翌営業日 9:30〜 案内可能',
      supportedWeekdays: ['mon', 'tue', 'thu', 'fri'],
      mapQuery: baseMapQuery,
      hours: '月・火・木・金 9:00〜12:30 / 15:00〜17:30（水・土日休診）',
      distanceNote: `${cleanStation} 徒歩6分`,
      distanceNoteEn: `6 min walk from ${cleanStation}`,
      features: ['専門医在籍', '院内処方あり'],
      matchReason: `曜日指定（月・火・木・金）で落ち着いて${deptJa}を受診したい場合に適しています。`,
      matchReasonEn: `Ideal for scheduled weekday visits (Mon/Tue/Thu/Fri) with a specialist.`,
    },
  ];
}

function parseSupportedWeekdaysFromDescriptions(descriptions?: string[]): WeekdayCode[] {
  if (!descriptions || descriptions.length === 0) {
    return ['mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
  }
  const detected = new Set<WeekdayCode>();
  const rules: ReadonlyArray<{ code: WeekdayCode; pattern: RegExp }> = [
    { code: 'mon', pattern: /月曜|Monday/i },
    { code: 'tue', pattern: /火曜|Tuesday/i },
    { code: 'wed', pattern: /水曜|Wednesday/i },
    { code: 'thu', pattern: /木曜|Thursday/i },
    { code: 'fri', pattern: /金曜|Friday/i },
    { code: 'sat', pattern: /土曜|Saturday/i },
    { code: 'sun', pattern: /日曜|Sunday/i },
  ];

  for (const line of descriptions) {
    const isClosed = /定休日|休診|Closed/i.test(line);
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
): ClinicCandidate[] {
  const filtered = candidates.filter((clinic) => {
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

  if (timeFilter === 'earliest') {
    return [...filtered].sort((a, b) => {
      if (a.isSandbox !== b.isSandbox) return a.isSandbox ? -1 : 1;
      const aOpen = a.openNow ? 1 : 0;
      const bOpen = b.openNow ? 1 : 0;
      return bOpen - aOpen;
    });
  }

  return filtered;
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
  },
): Promise<SmartPlacesResponse> {
  const locale = normalizeToSupportedLocale(input.userLocale);
  const timeFilter: TimeFilterMode =
    input.timeFilter && TIME_FILTER_MODES.includes(input.timeFilter)
      ? input.timeFilter
      : 'earliest';
  const weekday: WeekdayCode =
    input.weekday && WEEKDAY_CODES.includes(input.weekday) ? input.weekday : 'mon';
  const deptChoice = inferDepartmentChoice(input.department ?? '', input.departmentChoice);
  const deptJa = DEPARTMENT_LABELS_5[deptChoice]['ja-JP'];
  const deptEn = DEPARTMENT_LABELS_5[deptChoice]['en-US'];
  const area = input.area?.trim() || '東京駅周辺';
  const resolvedSlotLabel = buildSlotLabelForTimeFilter(locale, timeFilter, weekday);

  const env = options?.env ?? process.env;
  const apiKey = (
    env.GOOGLE_MAPS_API_KEY ??
    env.PLACES_API_KEY ??
    env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY ??
    ''
  ).trim();
  const fetchFn = options?.fetchImpl ?? fetch;
  const timeoutMs = options?.timeoutMs ?? PLACES_TIMEOUT_MS;

  if (apiKey) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const textQuery = `${area} ${input.department?.trim() || deptJa} クリニック 病院`;
      const response = await fetchFn('https://places.googleapis.com/v1/places:searchText', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Goog-Api-Key': apiKey,
          'X-Goog-FieldMask':
            'places.id,places.displayName,places.formattedAddress,places.nationalPhoneNumber,places.regularOpeningHours,places.currentOpeningHours',
        },
        body: JSON.stringify({
          textQuery,
          languageCode: 'ja',
          maxResultCount: 5,
        }),
        signal: controller.signal,
      });

      if (response.ok) {
        const payload = (await response.json()) as GooglePlacesTextSearchPayload;
        const rawPlaces = Array.isArray(payload.places) ? payload.places : [];
        if (rawPlaces.length > 0) {
          const mapped: ClinicCandidate[] = rawPlaces
            .filter((item) => Boolean(item.displayName?.text))
            .slice(0, 4)
            .map((item, idx) => {
              const name = item.displayName?.text?.trim() || `医療機関候補 ${idx + 1}`;
              const address = item.formattedAddress?.trim() || area;
              const weekdayLines =
                item.currentOpeningHours?.weekdayDescriptions ??
                item.regularOpeningHours?.weekdayDescriptions;
              const hoursText =
                weekdayLines && weekdayLines.length > 0
                  ? weekdayLines.slice(0, 2).join(' / ')
                  : '診療時間は窓口またはお電話でご確認ください';
              const openNow = item.currentOpeningHours?.openNow ?? true;
              const supportedWeekdays = parseSupportedWeekdaysFromDescriptions(weekdayLines);

              return {
                id: item.id ? `gplaces-${item.id}` : `gplaces-${idx + 1}`,
                placeId: item.id,
                name,
                nameEn: name,
                isSandbox: false,
                departments: [input.department?.trim() || deptJa],
                departmentsEn: [deptEn],
                address,
                addressEn: address,
                phone: item.nationalPhoneNumber?.trim() || '電話番号は詳細ページ参照',
                openNow,
                earliestSlotLabel: openNow
                  ? '現在診療時間内（電話で最短枠を確認可能）'
                  : '診療時間外（次回診療枠の予約相談）',
                supportedWeekdays,
                mapQuery: address,
                hours: hoursText,
                distanceNote: `${area} エリア検索結果`,
                distanceNoteEn: `Near ${area}`,
                features: [
                  'Google Maps Places 実データ',
                  openNow ? '現在営業中' : '営業時間情報あり',
                ],
                matchReason: `Google Maps Places API から「${area} × ${deptJa}」で検索された近隣医療機関です。`,
                matchReasonEn: `Nearby ${deptEn} clinic found via Google Maps Places API around ${area}.`,
              };
            });

          if (mapped.length > 0) {
            const combined = filterAndRankClinics(
              [SANDBOX_CLINIC, ...mapped],
              timeFilter,
              weekday,
            );
            return {
              places: combined,
              source: 'google_places',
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

  const mockCandidates = buildMockClinics({ deptChoice, area, locale });
  const ranked = filterAndRankClinics(
    [SANDBOX_CLINIC, ...mockCandidates],
    timeFilter,
    weekday,
  );

  return {
    places: ranked,
    source: 'mock_fallback',
    resolvedSlotLabel,
    appliedFilter: timeFilter,
    appliedWeekday: timeFilter === 'weekday' ? weekday : undefined,
  };
}

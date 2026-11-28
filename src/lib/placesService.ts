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
      'fr-FR': 'Au plus tôt (premier créneau disponible)',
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
      'fr-FR': 'Aujourd’hui (consultation le jour même)',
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
    'fr-FR': `Jour souhaité : ${dayLabel}`,
  };
  return weekdayMap[locale];
}

function inferDepartmentChoice(
  departmentText: string,
  explicit?: DepartmentChoice,
): Exclude<DepartmentChoice, 'ai_auto'> {
  if (explicit && explicit !== 'ai_auto') return explicit;
  const text = departmentText.toLowerCase();
  if (/皮膚|皮疹|発疹|dermat|peau|皮肤|皮膚科|피부/.test(text)) return 'dermatology';
  if (/耳鼻|咽頭|喉|のど|ent|otolaryng|orl|gorge|耳鼻喉|이비인후/.test(text)) return 'ent';
  if (/小児|こども|子供|pediatr|pédiatr|儿科|兒科|소아/.test(text)) return 'pediatrics';
  return 'internal';
}

function buildMockClinics(params: {
  deptChoice: Exclude<DepartmentChoice, 'ai_auto'>;
  area: string;
  locale: SupportedLocale;
}): ClinicCandidate[] {
  const { deptChoice, area, locale } = params;
  const rawArea = area.trim() || '東京駅周辺';
  const cleanStation =
    rawArea
      .replace(/(?:周辺|附近|周边|주변|Around\s+|Near\s+|Près de\s+|Gare de\s+|Gare d’)/gi, '')
      .trim() || '東京駅';

  const deptJa = DEPARTMENT_LABELS_5[deptChoice]['ja-JP'];
  const deptLocale = DEPARTMENT_LABELS_5[deptChoice][locale === 'ja-JP' ? 'en-US' : locale];
  const baseMapQuery = resolveClinicMapQuery({ address: cleanStation });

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
      addrUser: `${cleanStation}前 医疗大厦 2F`,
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
      addrUser: `${cleanStation} 앞 메디컬빌딩 2층`,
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
      addrUser: `${cleanStation}南口 中央大厦 4F`,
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
      addrUser: `${cleanStation} 남쪽 출구 센트럴타워 4층`,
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
      name: `${cleanStation}${deptJa}・総合クリニック（参考候補）`,
      nameEn: c1.nameUser,
      isSandbox: false,
      departments: [deptJa, '総合内科', '発熱・初診外来'],
      departmentsEn: c1.deptsUser,
      address: `${cleanStation}前 メディカルビル 2階`,
      addressEn: c1.addrUser,
      phone: `03-0000-2101${phoneNote}`,
      openNow: true,
      earliestSlotLabel: c1.slot,
      supportedWeekdays: ['mon', 'tue', 'wed', 'thu', 'fri', 'sat'],
      mapQuery: baseMapQuery,
      hours: c1.hours,
      distanceNote: `${cleanStation} 徒歩3分`,
      distanceNoteEn: c1.distUser,
      features: c1.features,
      matchReason: `${deptJa}の当日・最短枠に対応しており、初診受付が可能です。`,
      matchReasonEn: c1.reasonUser,
    },
    {
      id: `mock-clinic-${deptChoice}-weekend`,
      name: `${cleanStation}インターナショナル${deptJa}クリニック（土日診療・参考候補）`,
      nameEn: c2.nameUser,
      isSandbox: false,
      departments: [deptJa, '内科', '多言語外来'],
      departmentsEn: c2.deptsUser,
      address: `${cleanStation}南口 セントラルタワー 4階`,
      addressEn: c2.addrUser,
      phone: `03-0000-8855${phoneNote}`,
      openNow: true,
      earliestSlotLabel: c2.slot,
      supportedWeekdays: ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'],
      mapQuery: baseMapQuery,
      hours: c2.hours,
      distanceNote: `${cleanStation} 徒歩5分`,
      distanceNoteEn: c2.distUser,
      features: c2.features,
      matchReason: `平日だけでなく土曜・日曜も${deptJa}の受診予約が可能です。`,
      matchReasonEn: c2.reasonUser,
    },
    {
      id: `mock-clinic-${deptChoice}-weekday-morning`,
      name: `${cleanStation}東口${deptJa}医院（平日午前・参考候補）`,
      nameEn: c3.nameUser,
      isSandbox: false,
      departments: [deptJa],
      departmentsEn: c3.deptsUser,
      address: `${cleanStation}東口 1-4-2`,
      addressEn: c3.addrUser,
      phone: `03-0000-3390${phoneNote}`,
      openNow: false,
      earliestSlotLabel: c3.slot,
      supportedWeekdays: ['mon', 'tue', 'thu', 'fri'],
      mapQuery: baseMapQuery,
      hours: c3.hours,
      distanceNote: `${cleanStation} 徒歩6分`,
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

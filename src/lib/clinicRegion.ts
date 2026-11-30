import type { SupportedLocale } from './userLanguage';

/**
 * 選択された医療機関の所在地に応じた、病院受付／医師の発話・表示言語ロケール。
 * 利用者（患者）のUI言語6種に加え、台湾医療機関向けの「台灣華語・繁体字標準中国語（zh-TW）」を含む。
 */
export type ClinicSpokenLocale =
  | 'ja-JP'
  | 'yue-Hant-HK'
  | 'zh-TW'
  | 'cmn-Hans-CN'
  | 'ko-KR'
  | 'fr-FR'
  | 'en-US';

export type ClinicRegionCategory =
  | 'japan'
  | 'hong_kong_macau'
  | 'taiwan'
  | 'china_mainland'
  | 'south_korea'
  | 'francophone'
  | 'other_overseas';

export interface ResolvedClinicLanguage {
  region: ClinicRegionCategory;
  isOverseas: boolean;
  clinicLocale: ClinicSpokenLocale;
  /** Cloud Text-to-Speech API へ渡す言語コード */
  ttsLanguageCode: 'ja-JP' | 'yue-HK' | 'cmn-TW' | 'cmn-CN' | 'ko-KR' | 'fr-FR' | 'en-US';
  /** Web Speech API (SpeechSynthesis) 用タグ */
  browserTtsTag: string;
  /** SpeechRecognition / Cloud STT へ渡すタグ */
  sttLanguageCode: 'ja-JP' | 'yue-Hant-HK' | 'cmn-Hant-TW' | 'cmn-Hans-CN' | 'ko-KR' | 'fr-FR' | 'en-US';
  flag: string;
  nativeName: string;
  japaneseName: string;
  shortBadge: string;
  promptGuidance: string;
}

const CLINIC_LANGUAGE_META: Record<ClinicSpokenLocale, ResolvedClinicLanguage> = {
  'ja-JP': {
    region: 'japan',
    isOverseas: false,
    clinicLocale: 'ja-JP',
    ttsLanguageCode: 'ja-JP',
    browserTtsTag: 'ja-JP',
    sttLanguageCode: 'ja-JP',
    flag: '🇯🇵',
    nativeName: '日本語',
    japaneseName: '日本語',
    shortBadge: '🇯🇵 日本語',
    promptGuidance: '必ず自然な日本語（ja-JP）の医療・受付敬語で出力してください。',
  },
  'yue-Hant-HK': {
    region: 'hong_kong_macau',
    isOverseas: true,
    clinicLocale: 'yue-Hant-HK',
    ttsLanguageCode: 'yue-HK',
    browserTtsTag: 'zh-HK',
    sttLanguageCode: 'yue-Hant-HK',
    flag: '🇭🇰',
    nativeName: '繁體中文（廣東話）',
    japaneseName: '広東語・繁体字',
    shortBadge: '🇭🇰 廣東話',
    promptGuidance:
      '必ず香港・マカオの自然な広東語口語・繁體字（例：「請問邊度唔舒服？」「探熱」「喉嚨痛」「覆診」「登記處」）で出力してください。英語や簡体字・普通話へフォールバックしないでください。',
  },
  'zh-TW': {
    region: 'taiwan',
    isOverseas: true,
    clinicLocale: 'zh-TW',
    ttsLanguageCode: 'cmn-TW',
    browserTtsTag: 'zh-TW',
    sttLanguageCode: 'cmn-Hant-TW',
    flag: '🇹🇼',
    nativeName: '繁體中文（台灣華語）',
    japaneseName: '繁体字中国語（標準中国語・台湾華語）',
    shortBadge: '🇹🇼 台灣華語',
    promptGuidance:
      '必ず台湾の標準中国語・繁体字（台灣華語・國語：例「您好」「發燒」「看診」「掛號」「量體溫」「回診」）で出力してください。広東語口語（「唔」「嘅」「喺」「尋晚」「聽日」「探熱」「睇醫生」「無錯」「有冇」「邊度」「呢個」「係呀」等）や簡体字は絶対に使わないでください。',
  },
  'cmn-Hans-CN': {
    region: 'china_mainland',
    isOverseas: true,
    clinicLocale: 'cmn-Hans-CN',
    ttsLanguageCode: 'cmn-CN',
    browserTtsTag: 'zh-CN',
    sttLanguageCode: 'cmn-Hans-CN',
    flag: '🇨🇳',
    nativeName: '简体中文（普通话）',
    japaneseName: '簡体字中国語（普通話）',
    shortBadge: '🇨🇳 普通话',
    promptGuidance:
      '必ず中国本土の自然な简体中文・普通话（例：「您好」「发烧」「挂号」「复诊」「请问哪里不舒服？」）で出力してください。繁体字や広東語、英語へフォールバックしないでください。',
  },
  'ko-KR': {
    region: 'south_korea',
    isOverseas: true,
    clinicLocale: 'ko-KR',
    ttsLanguageCode: 'ko-KR',
    browserTtsTag: 'ko-KR',
    sttLanguageCode: 'ko-KR',
    flag: '🇰🇷',
    nativeName: '한국어',
    japaneseName: '韓国語',
    shortBadge: '🇰🇷 한국어',
    promptGuidance:
      '必ず自然な韓国語（한국어）で出力してください。英語へフォールバックしないでください。',
  },
  'fr-FR': {
    region: 'francophone',
    isOverseas: true,
    clinicLocale: 'fr-FR',
    ttsLanguageCode: 'fr-FR',
    browserTtsTag: 'fr-FR',
    sttLanguageCode: 'fr-FR',
    flag: '🇫🇷',
    nativeName: 'Français',
    japaneseName: 'フランス語',
    shortBadge: '🇫🇷 FR',
    promptGuidance:
      '必ず自然なフランス語（Français）で出力してください。英語へフォールバックしないでください。',
  },
  'en-US': {
    region: 'other_overseas',
    isOverseas: true,
    clinicLocale: 'en-US',
    ttsLanguageCode: 'en-US',
    browserTtsTag: 'en-US',
    sttLanguageCode: 'en-US',
    flag: '🇺🇸',
    nativeName: 'English',
    japaneseName: '英語',
    shortBadge: '🇺🇸 EN',
    promptGuidance: 'Natural English (en-US) を使用してください。',
  },
};

export function normalizeClinicSpokenLocale(raw?: string | null): ClinicSpokenLocale {
  if (typeof raw !== 'string') return 'ja-JP';
  const trimmed = raw.trim().replace(/_/g, '-');
  const lower = trimmed.toLowerCase();
  if (!lower) return 'ja-JP';
  if (lower === 'ja' || lower.startsWith('ja-')) return 'ja-JP';
  if (
    lower === 'zh-tw' ||
    lower === 'zh-hant-tw' ||
    lower === 'cmn-tw' ||
    lower === 'cmn-hant-tw'
  ) {
    return 'zh-TW';
  }
  if (
    lower === 'yue' ||
    lower === 'yue-hk' ||
    lower === 'yue-hant-hk' ||
    lower === 'zh-hk' ||
    lower === 'zh-hant-hk' ||
    lower.startsWith('yue-')
  ) {
    return 'yue-Hant-HK';
  }
  if (lower.startsWith('cmn') || lower.startsWith('zh')) {
    return 'cmn-Hans-CN';
  }
  if (lower === 'ko' || lower.startsWith('ko-')) return 'ko-KR';
  if (lower === 'fr' || lower.startsWith('fr-')) return 'fr-FR';
  if (lower === 'en' || lower.startsWith('en-')) return 'en-US';
  return 'ja-JP';
}

export function getClinicLanguageMeta(locale: ClinicSpokenLocale): ResolvedClinicLanguage {
  return CLINIC_LANGUAGE_META[locale] ?? CLINIC_LANGUAGE_META['ja-JP'];
}

const TAIWAN_PATTERN =
  /\bTaiwan\b|台灣|臺灣|台湾|台北|臺北|新北|台中|臺中|台南|臺南|高雄|桃園|新竹|基隆|嘉義|花蓮|屏東|宜蘭|\b(?:Taipei|New\s+Taipei|Taichung|Tainan|Kaohsiung|Taoyuan|Hsinchu|Keelung)\b/i;

const HK_MACAU_PATTERN =
  /\b(?:Hong\s*Kong|Macau|Macao)\b|香港|マカオ|澳門|澳门|九龍|九龙|新界|尖沙咀|旺角|銅鑼灣|铜锣湾|中環|中环|灣仔|湾仔|\b(?:Kowloon|Tsim\s*Sha\s*Tsui|Mong\s*Kok|Causeway\s*Bay|Wan\s*Chai)\b/i;

const CHINA_MAINLAND_PATTERN =
  /\b(?:China|PRC)\b|中国(?!地方)|中國|北京|上海|広州|广[州东]|廣[州東]|深圳|深セン|成都|杭州|重慶|重庆|南京|武漢|武汉|西安|天津|蘇州|苏州|廈門|厦门|青島|青岛|大連|大连|\b(?:Beijing|Shanghai|Guangzhou|Shenzhen|Chengdu|Hangzhou|Chongqing|Nanjing|Wuhan|Xi['’]?an|Tianjin|Suzhou|Xiamen|Qingdao|Dalian)\b/i;

const KOREA_PATTERN =
  /\b(?:South\s*Korea|Korea|Republic\s+of\s+Korea)\b|韓国|韓國|대한민국|한국|서울|부산|인천|대구|대전|광주|울산|제주|강남|명동|홍대|ソウル|釜山|プサン|仁川|済州|明洞|カンナム|\b(?:Seoul|Busan|Incheon|Daegu|Daejeon|Gwangju|Jeju|Gangnam|Myeongdong|Hongdae)\b/i;

const FRANCOPHONE_PATTERN =
  /\b(?:France|Belgium|Belgique|Switzerland|Suisse|Québec|Quebec|Luxembourg|Monaco)\b|フランス|ベルギー|スイス|ケベック|パリ|リヨン|マルセイユ|ニース|ブリュッセル|ジュネーブ|ローザンヌ|モントリオール|ルクセンブルク|モナコ|\b(?:Paris|Lyon|Marseille|Toulouse|Nice|Bordeaux|Lille|Strasbourg|Brussels|Bruxelles|Geneva|Genève|Lausanne|Montréal|Montreal)\b/i;

const JAPAN_PATTERN =
  /\bJapan\b|日本|〒\s*\d{3}-\d{4}|(?:東京都|北海道|(?:京都|大阪)府|(?:青森|岩手|宮城|秋田|山形|福島|茨城|栃木|群馬|埼玉|千葉|神奈川|新潟|富山|石川|福井|山梨|長野|岐阜|静岡|愛知|三重|滋賀|兵庫|奈良|和歌山|鳥取|島根|岡山|広島|山口|徳島|香川|愛媛|高知|福岡|佐賀|長崎|熊本|大分|宮崎|鹿児島|沖縄)県)|(?:Shinjuku|Shibuya|Chiyoda|Minato-ku|Marunouchi|Ikebukuro|Shinagawa|Ueno|Ginza|Roppongi|Tokyo|Osaka|Kyoto|Yokohama|Nagoya|Sapporo|Fukuoka|Sendai|Kobe|Hiroshima|Naha|新宿|渋谷|丸の内|千代田|池袋|品川|上野|銀座|六本木|東京|大阪|京都|横浜|名古屋|札幌|福岡|神戸|仙台|那覇)/i;

const OTHER_OVERSEAS_PATTERN =
  /アメリカ|米国|ニューヨーク|ロサンゼルス|サンフランシスコ|シカゴ|シアトル|ボストン|ハワイ|ホノルル|グアム|イギリス|英国|ロンドン|マンチェスター|エジンバラ|オーストラリア|シドニー|メルボルン|ブリスベン|カナダ|トロント|バンクーバー|シンガポール|タイ|バンコク|ベトナム|ホーチミン|ハノイ|フィリピン|マニラ|セブ|マレーシア|クアラルンプール|インドネシア|バリ|ジャカルタ|インド|デリー|ムンバイ|ドイツ|ベルリン|ミュンヘン|フランクフルト|スペイン|マドリード|バルセロナ|イタリア|ローマ|ミラノ|オランダ|アムステルダム|ニュージーランド|オークランド|ドバイ|メキシコ|ブラジル|ポルトガル|リスボン|アイルランド|ダブリン|\b(?:USA|U\.S\.A\.|United\s+States|America|New\s+York|Los\s+Angeles|San\s+Francisco|Chicago|Seattle|Boston|Hawaii|Honolulu|Guam|UK|U\.K\.|United\s+Kingdom|England|Scotland|London|Manchester|Edinburgh|Australia|Sydney|Melbourne|Brisbane|Canada|Toronto|Vancouver|Singapore|Thailand|Bangkok|Vietnam|Ho\s+Chi\s+Minh|Hanoi|Philippines|Manila|Cebu|Malaysia|Kuala\s+Lumpur|Indonesia|Bali|Jakarta|India|Delhi|Mumbai|Germany|Deutschland|Berlin|Munich|München|Frankfurt|Spain|España|Madrid|Barcelona|Italy|Italia|Rome|Roma|Milan|Milano|Netherlands|Amsterdam|New\s+Zealand|Auckland|Dubai|UAE|Mexico|Brazil|Portugal|Lisbon|Ireland|Dublin)\b/i;

/**
 * 選択された医療機関の名称・住所・エリアから現地（病院側）の発話・読み上げ言語を自動判定する。
 * 日本の医療機関および模擬クリニック（Sandbox）は `ja-JP`、海外の指定国・地域は現地言語、
 * その他の海外地域は `en-US` とする。
 */
export function detectClinicLanguageFromLocation(input: {
  clinicName?: string | null;
  clinicAddress?: string | null;
  area?: string | null;
  isSandbox?: boolean;
}): ResolvedClinicLanguage {
  if (input.isSandbox) {
    return CLINIC_LANGUAGE_META['ja-JP'];
  }

  const haystack = [input.clinicAddress, input.clinicName, input.area]
    .filter((v): v is string => typeof v === 'string' && v.trim().length > 0)
    .join(' ')
    .trim();

  if (!haystack) {
    return CLINIC_LANGUAGE_META['ja-JP'];
  }

  if (TAIWAN_PATTERN.test(haystack)) {
    return CLINIC_LANGUAGE_META['zh-TW'];
  }
  if (HK_MACAU_PATTERN.test(haystack)) {
    return CLINIC_LANGUAGE_META['yue-Hant-HK'];
  }
  if (CHINA_MAINLAND_PATTERN.test(haystack)) {
    return CLINIC_LANGUAGE_META['cmn-Hans-CN'];
  }
  if (KOREA_PATTERN.test(haystack)) {
    return CLINIC_LANGUAGE_META['ko-KR'];
  }
  if (FRANCOPHONE_PATTERN.test(haystack)) {
    return CLINIC_LANGUAGE_META['fr-FR'];
  }
  if (JAPAN_PATTERN.test(haystack)) {
    return CLINIC_LANGUAGE_META['ja-JP'];
  }
  if (OTHER_OVERSEAS_PATTERN.test(haystack)) {
    return CLINIC_LANGUAGE_META['en-US'];
  }

  // 日本語かな（ひらがな・カタカナ）が含まれる場合は国内駅・住所名等とみなす
  if (/[\u3040-\u309F\u30A0-\u30FF]/.test(haystack)) {
    return CLINIC_LANGUAGE_META['ja-JP'];
  }

  // 日本語・日本地名マーカーを含まない欧文住所（例: "12 O'Connell St, Cork" 等）はその他海外（英語）とする
  if (/[A-Za-z]{2,}/.test(haystack) && (/,/.test(haystack) || /\b(?:St|Street|Ave|Avenue|Rd|Road|Blvd|Hospital|Medical\s+Center)\b/i.test(haystack))) {
    return CLINIC_LANGUAGE_META['en-US'];
  }

  return CLINIC_LANGUAGE_META['ja-JP'];
}

export function hasJapaneseScript(text: string): boolean {
  return /[\u3040-\u30ff\u4e00-\u9fff]/.test(text);
}

const TOKYO_23_WARDS: ReadonlyArray<readonly [string, string]> = [
  ['Shibuya', '渋谷区'],
  ['Shinjuku', '新宿区'],
  ['Chiyoda', '千代田区'],
  ['Minato', '港区'],
  ['Chuo', '中央区'],
  ['Toshima', '豊島区'],
  ['Shinagawa', '品川区'],
  ['Meguro', '目黒区'],
  ['Setagaya', '世田谷区'],
  ['Taito', '台東区'],
  ['Bunkyo', '文京区'],
  ['Sumida', '墨田区'],
  ['Koto', '江東区'],
  ['Ota', '大田区'],
  ['Nakano', '中野区'],
  ['Suginami', '杉並区'],
  ['Kita', '北区'],
  ['Arakawa', '荒川区'],
  ['Itabashi', '板橋区'],
  ['Nerima', '練馬区'],
  ['Adachi', '足立区'],
  ['Katsushika', '葛飾区'],
  ['Edogawa', '江戸川区'],
];

const ROMAJI_PREFECTURE_AND_CITY_REPLACEMENTS: ReadonlyArray<readonly [RegExp, string]> = [
  [/\bTokyo(?:\s+Metropolis)?\b/gi, '東京都'],
  [/\bOsaka(?:\s+Prefecture)?\b/gi, '大阪府'],
  [/\bKyoto(?:\s+Prefecture)?\b/gi, '京都府'],
  [/\bHokkaido\b/gi, '北海道'],
  [/\bKanagawa(?:\s+Prefecture)?\b/gi, '神奈川県'],
  [/\bSaitama(?:\s+Prefecture)?\b/gi, '埼玉県'],
  [/\bChiba(?:\s+Prefecture)?\b/gi, '千葉県'],
  [/\bAichi(?:\s+Prefecture)?\b/gi, '愛知県'],
  [/\bHyogo(?:\s+Prefecture)?\b/gi, '兵庫県'],
  [/\bFukuoka(?:\s+Prefecture)?\b/gi, '福岡県'],
  [/\bMiyagi(?:\s+Prefecture)?\b/gi, '宮城県'],
  [/\bHiroshima(?:\s+Prefecture)?\b/gi, '広島県'],
  [/\bOkinawa(?:\s+Prefecture)?\b/gi, '沖縄県'],
  [/\bYokohama(?:\s+City)?\b/gi, '横浜市'],
  [/\bNagoya(?:\s+City)?\b/gi, '名古屋市'],
  [/\bSapporo(?:\s+City)?\b/gi, '札幌市'],
  [/\bSendai(?:\s+City)?\b/gi, '仙台市'],
  [/\bKobe(?:\s+City)?\b/gi, '神戸市'],
  [/\bNaha(?:\s+City)?\b/gi, '那覇市'],
];

const ROMAJI_DISTRICT_AND_BUILDING_REPLACEMENTS: ReadonlyArray<readonly [RegExp, string]> = [
  [/\bFront\s+Medical\s+Bldg\.?/gi, '前 メディカルビル'],
  [/\bSouth\s+Exit\s+Central\s+Tower\b/gi, '南口 セントラルタワー'],
  [/\bEast\s+Exit\b/gi, '東口'],
  [/\bWest\s+Exit\b/gi, '西口'],
  [/\bSouth\s+Exit\b/gi, '南口'],
  [/\bNorth\s+Exit\b/gi, '北口'],
  [/\bMedical\s+(?:Plaza|Bldg\.?|Building)\b/gi, 'メディカルビル'],
  [/\bCentral\s+Tower\b/gi, 'セントラルタワー'],
  [/\bStation\b|\bSta\.(?=\s|$)/gi, '駅'],
  [/\bNishi-?Shinjuku\b/gi, '西新宿'],
  [/\bJinnan\b/gi, '神南'],
  [/\bDogenzaka\b/gi, '道玄坂'],
  [/\bUdagawacho\b/gi, '宇田川町'],
  [/\bSakuragaokacho\b/gi, '桜丘町'],
  [/\bEbisu\b/gi, '恵比寿'],
  [/\bHiroo\b/gi, '広尾'],
  [/\bMarunouchi\b/gi, '丸の内'],
  [/\bOtemachi\b/gi, '大手町'],
  [/\bYurakucho\b/gi, '有楽町'],
  [/\bGinza\b/gi, '銀座'],
  [/\bNihonbashi\b/gi, '日本橋'],
  [/\bRoppongi\b/gi, '六本木'],
  [/\bAzabu\b/gi, '麻布'],
  [/\bAkasaka\b/gi, '赤坂'],
  [/\bAoyama\b/gi, '青山'],
  [/\bOmotesando\b/gi, '表参道'],
  [/\bHarajuku\b/gi, '原宿'],
  [/\bKabukicho\b/gi, '歌舞伎町'],
  [/\bIkebukuro\b/gi, '池袋'],
  [/\bUeno\b/gi, '上野'],
  [/\bAsakusa\b/gi, '浅草'],
  [/\bAkihabara\b/gi, '秋葉原'],
  [/\bKichijoji\b/gi, '吉祥寺'],
  [/\bUmeda\b/gi, '梅田'],
  [/\bNamba\b/gi, '難波'],
  [/\bShinsaibashi\b/gi, '心斎橋'],
  [/\bHakata\b/gi, '博多'],
  [/\bTenjin\b/gi, '天神'],
  [/(\d+)\s*-ch[oō]me\b/gi, '$1丁目'],
  [/\b(\d+)F\b/gi, '$1階'],
];

/**
 * 英語・ローマ字表記の日本の住所に含まれる長音記号付き母音（例: `1-chōme`, `Chūō`, `Tōkyō`）や
 * 文字欠落により `1-ch me` のように壊れた表記を安全なASCIIローマ字へ正規化する。
 * （フランス語のアクセント付き文字 `é, è, ê, ç, à, ô` 等は壊さない）
 */
export function normalizeRomanizedAddressMacrons(raw: string | undefined | null): string {
  const trimmed = (raw ?? '').trim();
  if (!trimmed) return '';
  return trimmed
    .replace(/[āă]/gu, 'a')
    .replace(/[īĭ]/gu, 'i')
    .replace(/[ūŭ]/gu, 'u')
    .replace(/[ēĕ]/gu, 'e')
    .replace(/[ōŏ]/gu, 'o')
    .replace(/[ĀĂ]/gu, 'A')
    .replace(/[ĪĬ]/gu, 'I')
    .replace(/[ŪŬ]/gu, 'U')
    .replace(/[ĒĔ]/gu, 'E')
    .replace(/[ŌŎ]/gu, 'O')
    .replace(/(\d+)\s*[-−ー]\s*ch[\s\uFFFD_?]+me\b/gi, '$1-chome')
    .replace(/(\d+)\s*[-−ー]\s*chome\b/gi, '$1-chome');
}

const JAPANESE_PREFECTURE_SEG_RE =
  /^(?:東京都|北海道|(?:京都|大阪)府|(?:青森|岩手|宮城|秋田|山形|福島|茨城|栃木|群馬|埼玉|千葉|神奈川|新潟|富山|石川|福井|山梨|長野|岐阜|静岡|愛知|三重|滋賀|兵庫|奈良|和歌山|鳥取|島根|岡山|広島|山口|徳島|香川|愛媛|高知|福岡|佐賀|長崎|熊本|大分|宮崎|鹿児島|沖縄)県)$/;

function convertAddressSegmentToJapanese(segment: string, hasMultipleSegments: boolean): string {
  let out = segment.trim();
  if (!out) return '';

  // 複数セグメント（例: "Tokyo, Shibuya, Jinnan, ..."）内の単独区名は「〇〇区」へ補完する
  if (hasMultipleSegments) {
    for (const [enWard, jaWard] of TOKYO_23_WARDS) {
      const exactWardRe = new RegExp(`^${enWard}(?:-ku|\\s+City)?$`, 'i');
      if (exactWardRe.test(out)) {
        return jaWard;
      }
    }
  }

  for (const [enWard, jaWard] of TOKYO_23_WARDS) {
    out = out.replace(new RegExp(`\\b${enWard}(?:-ku|\\s+City)\\b`, 'gi'), jaWard);
  }
  for (const [re, ja] of ROMAJI_PREFECTURE_AND_CITY_REPLACEMENTS) {
    out = out.replace(re, ja);
  }
  for (const [re, ja] of ROMAJI_DISTRICT_AND_BUILDING_REPLACEMENTS) {
    out = out.replace(re, ja);
  }
  // 単独の区名が駅・大字・建物名などに付随する場合の残余置換（例: "Shibuya Front ..." -> "渋谷前 ..."）
  for (const [enWard, jaWard] of TOKYO_23_WARDS) {
    const shortName = jaWard.replace(/区$/, '');
    out = out.replace(new RegExp(`\\b${enWard}\\b`, 'gi'), shortName);
  }

  // "1-9-1 丸の内" や "1-4-2 東口" のような番地前置を日本語順（"丸の内1-9-1", "東口 1-4-2"）へ整える
  out = out.replace(/^(\d+(?:-\d+)+)\s+([\u3040-\u30ff\u4e00-\u9fff]+)$/u, (_, num: string, place: string) =>
    /^(?:東口|西口|南口|北口)$/.test(place) ? `${place} ${num}` : `${place}${num}`,
  );

  // 日本語文字間の不要スペース除去（建物階数前後のスペースは最小限に整理）
  out = out
    .replace(/([\u3040-\u30ff\u4e00-\u9fff])\s+(?=[\u3040-\u30ff\u4e00-\u9fff])/gu, '$1')
    .replace(/\s+/g, ' ')
    .trim();
  return out;
}

function getAddressSegmentOrderRank(seg: string): number {
  if (JAPANESE_PREFECTURE_SEG_RE.test(seg)) return 0;
  if (/(?:市|区)$/.test(seg) && !/(?:丁目|階)$/.test(seg)) return 1;
  if (/駅/.test(seg) && !/\d/.test(seg)) return 2;
  if (/(?:東口|西口|南口|北口)$/.test(seg) && !/\d/.test(seg)) return 3;
  if (/^[\u3040-\u30ff\u4e00-\u9fff]+$/u.test(seg) && !/(?:ビル|タワー|プラザ|階|番|号)$/.test(seg)) {
    return 4;
  }
  if (/^\d+階$/.test(seg) || /(?:ビル|タワー|プラザ)/.test(seg)) return 6;
  return 5;
}

/**
 * 日本国内クリニックの英語・ローマ字表記住所（例: "Japan, 〒150-0041 Tokyo, Shibuya, Jinnan, 1-chome-2-3"）を
 * 日本語発話・日本語受付提示カード向けの自然な日本語住所へ正規化する。
 */
export function normalizeJapaneseDomesticAddress(raw: string | undefined | null): string {
  const trimmed = normalizeRomanizedAddressMacrons(raw);
  if (!trimmed) return '';

  const withoutJaCountry = trimmed.replace(/^日本[、,\s]+/u, '').trim();
  if (
    hasJapaneseScript(withoutJaCountry) &&
    !/\b(?:Japan|Tokyo|Osaka|Kyoto|Shibuya|Shinjuku|Chiyoda|Minato|Yokohama|Nagoya|Sapporo|Fukuoka|Marunouchi)\b/i.test(
      withoutJaCountry,
    )
  ) {
    return withoutJaCountry;
  }

  if (/Marunouchi\s+Medical\s+Plaza/i.test(withoutJaCountry)) {
    return '東京都千代田区丸の内1-9-1 丸の内メディカルプラザ 3階';
  }

  let postalCode = '';
  let working = withoutJaCountry.replace(/〒\s*(\d{3}-\d{4})/g, (_, code: string) => {
    postalCode = `〒${code}`;
    return '';
  });
  working = working
    .replace(/(?:^|,)\s*Japan\s*(?=,|$)/gi, '')
    .replace(/\bJapan\b/gi, '')
    .replace(/^[,\s]+|[,\s]+$/g, '')
    .trim();

  const rawSegments = working
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  const converted = rawSegments
    .map((seg) => convertAddressSegmentToJapanese(seg, rawSegments.length > 1))
    .filter(Boolean);

  if (converted.length === 0) {
    return postalCode || withoutJaCountry;
  }

  const ordered = converted
    .map((seg, idx) => ({ seg, idx, rank: getAddressSegmentOrderRank(seg) }))
    .sort((a, b) => (a.rank !== b.rank ? a.rank - b.rank : a.idx - b.idx));

  let joined = '';
  for (let i = 0; i < ordered.length; i++) {
    const curr = ordered[i]!;
    if (i === 0) {
      joined = curr.seg;
      continue;
    }
    const prev = ordered[i - 1]!;
    const needsSpace =
      curr.rank >= 6 ||
      (/^(?:東口|西口|南口|北口)$/.test(prev.seg) && /^\d/.test(curr.seg)) ||
      (/[A-Za-z]$/.test(prev.seg) && /^[A-Za-z0-9]/.test(curr.seg));
    joined += needsSpace ? ` ${curr.seg}` : curr.seg;
  }

  joined = joined
    .replace(/丁目-(\d+)/g, '丁目$1')
    .replace(/\s+/g, ' ')
    .trim();

  return postalCode ? `${postalCode} ${joined}`.trim() : joined;
}

const CLINIC_NAME_JA_REPLACEMENTS: ReadonlyArray<readonly [RegExp, string]> = [
  [/\((?:Reference|Open Weekends|Weekdays)\)/gi, '（参考候補）'],
  [/\bGeneral\s+Internal\s+Medicine\b/gi, '総合内科'],
  [/\bInternal\s+Medicine\b/gi, '内科'],
  [/\bGeneral\s+Practice\b/gi, '総合診療科'],
  [/\bMedical\s+Center\b/gi, 'メディカルセンター'],
  [/\bEast\s+Exit\b/gi, '東口'],
  [/\bWest\s+Exit\b/gi, '西口'],
  [/\bSouth\s+Exit\b/gi, '南口'],
  [/\bNorth\s+Exit\b/gi, '北口'],
  [/\bShibuya\b/gi, '渋谷'],
  [/\bShinjuku\b/gi, '新宿'],
  [/\bTokyo\b/gi, '東京'],
  [/\bMarunouchi\b/gi, '丸の内'],
  [/\bChiyoda\b/gi, '千代田'],
  [/\bIkebukuro\b/gi, '池袋'],
  [/\bShinagawa\b/gi, '品川'],
  [/\bUeno\b/gi, '上野'],
  [/\bGinza\b/gi, '銀座'],
  [/\bRoppongi\b/gi, '六本木'],
  [/\bEbisu\b/gi, '恵比寿'],
  [/\bMeguro\b/gi, '目黒'],
  [/\bHarajuku\b/gi, '原宿'],
  [/\bOmotesando\b/gi, '表参道'],
  [/\bAkihabara\b/gi, '秋葉原'],
  [/\bAsakusa\b/gi, '浅草'],
  [/\bKichijoji\b/gi, '吉祥寺'],
  [/\bNakano\b/gi, '中野'],
  [/\bOsaka\b/gi, '大阪'],
  [/\bUmeda\b/gi, '梅田'],
  [/\bNamba\b/gi, '難波'],
  [/\bKyoto\b/gi, '京都'],
  [/\bYokohama\b/gi, '横浜'],
  [/\bNagoya\b/gi, '名古屋'],
  [/\bSapporo\b/gi, '札幌'],
  [/\bFukuoka\b/gi, '福岡'],
  [/\bHakata\b/gi, '博多'],
  [/\bSendai\b/gi, '仙台'],
  [/\bKobe\b/gi, '神戸'],
  [/\bHiroshima\b/gi, '広島'],
  [/\bNaha\b/gi, '那覇'],
  [/\bEkimae\b/gi, '駅前'],
  [/\bAnshin\b/gi, 'あんしん'],
  [/\bSakura\b/gi, 'さくら'],
  [/\bMinami\b/gi, 'みなみ'],
  [/\bHikari\b/gi, 'ひかり'],
  [/\bAoba\b/gi, 'あおば'],
  [/\bMidori\b/gi, 'みどり'],
  [/\bStation\b|\bSta\.(?=\s|$)/gi, '駅'],
  [/\bFront\b/gi, '前'],
  [/\bGeneral\b/gi, '総合'],
  [/\bOrthopedics\b/gi, '整形外科'],
  [/\bSurgery\b/gi, '外科'],
  [/\bENT\b/g, '耳鼻咽喉科'],
  [/\bDermatology\b/gi, '皮膚科'],
  [/\bPediatrics\b/gi, '小児科'],
  [/\bOphthalmology\b/gi, '眼科'],
  [/\bDental\b/gi, '歯科'],
  [/\bInternational\b/gi, 'インターナショナル'],
  [/\bMedical\b/gi, 'メディカル'],
  [/\bCenter\b/gi, 'センター'],
  [/\bCentral\b/gi, 'セントラル'],
  [/\bClinic\b/gi, 'クリニック'],
  [/\bHospital\b/gi, '病院'],
  [/\bOffice\b/gi, '医院'],
  [/\bArea\b/gi, '周辺'],
  [/\s*(?:&|\band\b)\s*/gi, '・'],
];

/**
 * 日本国内クリニックの英語・ローマ字表記名（例: "Shibuya Ekimae Anshin Clinic"）を
 * 日本語発話・日本語受付提示カード向けの日本語名称へ正規化する。
 * 既に日本語文字（ひらがな・カタカナ・漢字）を含む名称（例: "KARADA内科クリニック"）はそのまま保持する。
 */
export function normalizeJapaneseDomesticClinicName(raw: string | undefined | null): string {
  const cleaned = (raw ?? '').trim();
  if (!cleaned) return '';

  if (/EchoBridge Care/i.test(cleaned)) {
    return hasJapaneseScript(cleaned) ? cleaned : 'EchoBridge Care 模擬クリニック';
  }

  if (hasJapaneseScript(cleaned)) {
    return cleaned;
  }

  let mapped = cleaned;
  for (const [re, ja] of CLINIC_NAME_JA_REPLACEMENTS) {
    mapped = mapped.replace(re, ja);
  }
  return mapped
    .replace(/([\u3040-\u30ff\u4e00-\u9fff・（）])\s+(?=[\u3040-\u30ff\u4e00-\u9fff・（）])/gu, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

export function getItemsToBringSummary(
  userLocale: SupportedLocale,
  isOverseasClinic: boolean,
): string {
  if (!isOverseasClinic) {
    const domesticByLocale: Record<SupportedLocale, string> = {
      'ja-JP': '健康保険証（または資格確認書）・お薬手帳',
      'en-US':
        'Japanese Health Insurance Card (or Eligibility Certificate) and your Medication Notebook',
      'cmn-Hans-CN':
        '日本健康保险证（或资格确认书）、用药记录手册',
      'yue-Hant-HK':
        '日本健康保險證（或資格確認書）、用藥紀錄冊',
      'ko-KR':
        '일본 건강보험증(또는 자격확인서), 복용 약 수첩',
      'fr-FR':
        'Carte d’assurance maladie japonaise (ou attestation d’éligibilité) et carnet de médicaments',
    };
    return domesticByLocale[userLocale] ?? domesticByLocale['ja-JP'];
  }

  const overseasByLocale: Record<SupportedLocale, string> = {
    'ja-JP':
      'パスポート等の公的身分証・海外旅行保険証（または現地保険証）・服用中のお薬メモ',
    'en-US':
      'Official photo ID (such as your passport), travel insurance policy (or local health insurance card), and a list of current medications',
    'cmn-Hans-CN':
      '护照等官方身份证件、海外旅行保险单（或当地健康保险证）、正在服用的药物清单',
    'yue-Hant-HK':
      '護照等官方身分證明文件、旅遊保險單（或當地醫療保險證）、正在服用嘅藥物備忘',
    'ko-KR':
      '여권 등 공적 신분증, 해외여행자보험 증서(또는 현지 보험증), 복용 중인 약 메모',
    'fr-FR':
      'Pièce d’identité officielle (passeport), attestation d’assurance voyage (ou assurance locale) et liste des médicaments en cours',
  };
  return overseasByLocale[userLocale] ?? overseasByLocale['ja-JP'];
}

export interface VisitChecklistItem {
  id: string;
  clinicText: string;
  userText: string;
}

export function getItemsToBringChecklist(
  userLocale: SupportedLocale,
  clinicLocale: ClinicSpokenLocale,
  isOverseasClinic: boolean,
): VisitChecklistItem[] {
  if (!isOverseasClinic) {
    const domesticUserItems: Record<
      SupportedLocale,
      Array<{ id: string; userText: string; jaText: string }>
    > = {
      'ja-JP': [
        {
          id: 'insurance',
          jaText: '健康保険証（または資格確認書）',
          userText: '健康保険証（または資格確認書）',
        },
        {
          id: 'med_book',
          jaText: 'お薬手帳（または現在服用中のお薬・一覧メモ）',
          userText: 'お薬手帳（または現在服用中のお薬・一覧メモ）',
        },
        {
          id: 'payment',
          jaText: '現金（初診費用の目安）・クレジットカード',
          userText: '現金（初診費用の目安）・クレジットカード',
        },
        {
          id: 'id_card',
          jaText: '本人確認書類（在留カード・パスポート等 ※未加入時）',
          userText: '本人確認書類（在留カード・パスポート等 ※未加入時）',
        },
        {
          id: 'referral',
          jaText: '診察券・紹介状・医療証（お持ちの方のみ）',
          userText: '診察券・紹介状・医療証（お持ちの方のみ）',
        },
      ],
      'en-US': [
        {
          id: 'insurance',
          jaText: '健康保険証（または資格確認書）',
          userText: 'Japanese Health Insurance Card (or Eligibility Certificate)',
        },
        {
          id: 'med_book',
          jaText: 'お薬手帳（または現在服用中のお薬・一覧メモ）',
          userText: 'Medication Notebook (Okusuri Techō) or current medications',
        },
        {
          id: 'payment',
          jaText: '現金・クレジットカード',
          userText: 'Cash (JPY — some clinics are cash-only) & Credit Card',
        },
        {
          id: 'id_card',
          jaText: '本人確認書類（パスポート・在留カード）',
          userText: 'Passport or Residence Card (if uninsured / self-pay visitor)',
        },
        {
          id: 'referral',
          jaText: '診察券・紹介状（お持ちの方）',
          userText: 'Clinic Card / Referral Letter (if applicable)',
        },
      ],
      'cmn-Hans-CN': [
        {
          id: 'insurance',
          jaText: '健康保険証（または資格確認書）',
          userText: '日本健康保险证（或资格确认书）',
        },
        {
          id: 'med_book',
          jaText: 'お薬手帳（または現在服用中のお薬）',
          userText: '用药记录手册（お薬手帳）或正在服用的药物清单',
        },
        {
          id: 'payment',
          jaText: '現金・クレジットカード',
          userText: '日元现金（部分诊所仅收现金）及信用卡',
        },
        {
          id: 'id_card',
          jaText: '本人確認書類（在留カード・パスポート）',
          userText: '在留卡或护照原件（游客／未加保自费时携带）',
        },
        {
          id: 'referral',
          jaText: '診察券・紹介状（お持ちの方）',
          userText: '诊疗卡・转诊介绍信（如有）',
        },
      ],
      'yue-Hant-HK': [
        {
          id: 'insurance',
          jaText: '健康保険証（または資格確認書）',
          userText: '日本健康保險證（或資格確認書）',
        },
        {
          id: 'med_book',
          jaText: 'お薬手帳（または現在服用中のお薬）',
          userText: '用藥紀錄冊（お薬手帳）或食緊嘅藥物清單',
        },
        {
          id: 'payment',
          jaText: '現金・クレジットカード',
          userText: '日圓現金（部分診所只收現金）及信用卡',
        },
        {
          id: 'id_card',
          jaText: '本人確認書類（在留カード・パスポート）',
          userText: '在留卡或護照正本（旅客／無日本醫保時必帶）',
        },
        {
          id: 'referral',
          jaText: '診察券・紹介状（お持ちの方）',
          userText: '診症卡・轉介信（如有）',
        },
      ],
      'ko-KR': [
        {
          id: 'insurance',
          jaText: '健康保険証（または資格確認書）',
          userText: '일본 건강보험증(또는 자격확인서)',
        },
        {
          id: 'med_book',
          jaText: 'お薬手帳（または現在服用中のお薬）',
          userText: '약수첩(오쿠스리테초) 또는 복용 중인 약 목록',
        },
        {
          id: 'payment',
          jaText: '現金・クレジットカード',
          userText: '현금(일부 의원 현금 전용) 및 신용카드',
        },
        {
          id: 'id_card',
          jaText: '本人確認書類（在留カード・パスポート）',
          userText: '여권 원본 또는 재류카드 (미가입·여행객 시 지참)',
        },
        {
          id: 'referral',
          jaText: '診察券・紹介状（お持ちの方）',
          userText: '진찰권 · 진료의뢰서 (소지 시)',
        },
      ],
      'fr-FR': [
        {
          id: 'insurance',
          jaText: '健康保険証（または資格確認書）',
          userText: 'Carte d’assurance maladie japonaise (ou attestation d’éligibilité)',
        },
        {
          id: 'med_book',
          jaText: 'お薬手帳・現在服用中の薬',
          userText: 'Carnet de médicaments (Okusuri Techō) ou liste des traitements en cours',
        },
        {
          id: 'payment',
          jaText: '現金・クレジットカード',
          userText: 'Espèces en yens & Carte bancaire',
        },
        {
          id: 'id_card',
          jaText: '本人確認書類（パスポート・在留カード）',
          userText: 'Passeport ou Carte de résident (pour visiteurs / sans assurance JP)',
        },
        {
          id: 'referral',
          jaText: '診察券・紹介状（お持ちの方）',
          userText: 'Carte de patient / Lettre de recommandation (si applicable)',
        },
      ],
    };
    return domesticUserItems[userLocale].map((item) => ({
      id: item.id,
      clinicText: item.jaText,
      userText: item.userText,
    }));
  }

  const overseasChecklistByLocale: Record<
    ClinicSpokenLocale,
    Record<'id_card' | 'travel_insurance' | 'med_memo' | 'payment', string>
  > = {
    'ja-JP': {
      id_card: 'パスポート等の公的身分証（写真付き）',
      travel_insurance: '海外旅行保険証（または現地の健康保険証・補償証券）',
      med_memo: '服用中のお薬メモ・アレルギー情報（英文または現地語メモ）',
      payment: 'クレジットカード・現地通貨（キャッシュレス決裁等）',
    },
    'en-US': {
      id_card: 'Official photo ID (Passport or National ID)',
      travel_insurance: 'Travel insurance policy (or local health insurance card)',
      med_memo: 'List of current medications & known drug allergies',
      payment: 'Credit card & local currency for medical fees',
    },
    'zh-TW': {
      id_card: '護照等官方身分證件',
      travel_insurance: '海外旅遊醫療保險證明（或當地健保卡／保險單）',
      med_memo: '目前服用藥物紀錄清單與藥物過敏備忘',
      payment: '信用卡及當地貨幣（繳費付款用）',
    },
    'yue-Hant-HK': {
      id_card: '護照等官方身分證明文件',
      travel_insurance: '旅遊醫療保險單（或當地醫療保險證）',
      med_memo: '食緊嘅藥物備忘清單同埋藥物敏感資料',
      payment: '信用卡及當地貨幣（支付診金用）',
    },
    'cmn-Hans-CN': {
      id_card: '护照等官方有效身份证件',
      travel_insurance: '海外旅行保险单（或当地医疗保险卡）',
      med_memo: '正在服用的药物清单与药物过敏史备忘',
      payment: '信用卡及当地货币（用于缴纳诊费）',
    },
    'ko-KR': {
      id_card: '여권 등 사진이 부착된 공적 신분증',
      travel_insurance: '해외여행자보험 증서 (또는 현지 의료보험증)',
      med_memo: '복용 중인 약 메모 및 약물 알레르기 정보',
      payment: '신용카드 및 현지 통화 (진료비 결제 수단)',
    },
    'fr-FR': {
      id_card: 'Pièce d’identité officielle avec photo (Passeport)',
      travel_insurance: 'Attestation d’assurance voyage (ou carte d’assurance locale)',
      med_memo: 'Liste des médicaments en cours et allergies connues',
      payment: 'Carte bancaire et moyens de paiement locaux',
    },
  };

  const userItems = overseasChecklistByLocale[userLocale] ?? overseasChecklistByLocale['ja-JP'];
  const clinicItems = overseasChecklistByLocale[clinicLocale] ?? overseasChecklistByLocale['en-US'];

  return (['id_card', 'travel_insurance', 'med_memo', 'payment'] as const).map((id) => ({
    id,
    clinicText: clinicItems[id],
    userText: userItems[id],
  }));
}

export interface ClinicReceptionCardCopy {
  badgeLabel: string;
  headline: string;
  clinicLabel: string;
  addressLabel: string;
  deptAndTimeLabel: (dept: string, dateTime: string) => string;
  symptomsLabel: string;
  accessibilityNote: string;
}

export function getClinicReceptionCardCopy(
  clinicLocale: ClinicSpokenLocale,
): ClinicReceptionCardCopy {
  switch (clinicLocale) {
    case 'zh-TW':
      return {
        badgeLabel: '🏥 醫院櫃檯用（繁體中文・台灣華語）',
        headline: '您好，我要掛號／報到看診，已有預約（或希望初診掛號）。',
        clinicLabel: '・醫療機構：',
        addressLabel: '・地址：',
        deptAndTimeLabel: (d, dt) => `・希望科別：${d} ／ 時間：${dt}`,
        symptomsLabel: '・症狀說明：',
        accessibilityNote:
          '※患者正使用聽覺／發話及即時醫療翻譯輔助工具，煩請以畫面文字或放慢語速說明，謝謝您。',
      };
    case 'yue-Hant-HK':
      return {
        badgeLabel: '🏥 診所登記處用（繁體中文・廣東話）',
        headline: '你好，我想登記報到睇醫生，我已經預約（或希望掛號初診）。',
        clinicLabel: '・診所名稱：',
        addressLabel: '・地址：',
        deptAndTimeLabel: (d, dt) => `・希望專科：${d} ／ 時間：${dt}`,
        symptomsLabel: '・症狀備註：',
        accessibilityNote:
          '※患者正使用聽覺／言語及即時醫療翻譯輔助系統，請透過畫面文字或放慢少少同佢講，唔該晒。',
      };
    case 'cmn-Hans-CN':
      return {
        badgeLabel: '🏥 医院前台用（简体中文・普通话）',
        headline: '您好，我来办理挂号就诊，之前已预约（或希望初诊挂号）。',
        clinicLabel: '・医疗机构：',
        addressLabel: '・地址：',
        deptAndTimeLabel: (d, dt) => `・希望科室：${d} ／ 时间：${dt}`,
        symptomsLabel: '・症状说明：',
        accessibilityNote:
          '※患者正在使用听障/言语与实时医疗翻译辅助工具，请通过屏幕文字或放慢语速耐心沟通。',
      };
    case 'ko-KR':
      return {
        badgeLabel: '🏥 병원 접수처용 (한국어 / ko-KR)',
        headline: '안녕하세요, 진료 접수를 부탁드립니다. 예약(또는 초진)으로 방문했습니다.',
        clinicLabel: '・의료기관: ',
        addressLabel: '・주소: ',
        deptAndTimeLabel: (d, dt) => `・희망 진료과: ${d} ／ 일시: ${dt}`,
        symptomsLabel: '・증상 메모: ',
        accessibilityNote:
          '※ 청각·발화 및 실시간 의료 통역 보조 앱을 사용 중입니다. 화면의 문자 또는 천천히 안내해 주시면 감사하겠습니다.',
      };
    case 'fr-FR':
      return {
        badgeLabel: '🏥 Pour l’accueil de la clinique (Français)',
        headline: 'Bonjour, je viens pour mon enregistrement / ma consultation.',
        clinicLabel: '・Établissement : ',
        addressLabel: '・Adresse : ',
        deptAndTimeLabel: (d, dt) => `・Service : ${d} ／ Horaire : ${dt}`,
        symptomsLabel: '・Symptômes : ',
        accessibilityNote:
          '※ Le patient utilise une aide auditive/vocale et une traduction médicale en direct. Merci de communiquer par écrit ou lentement.',
      };
    case 'en-US':
      return {
        badgeLabel: '🏥 For Clinic Reception (English)',
        headline: 'Hello, I would like to check in for my appointment / visit.',
        clinicLabel: '・Clinic: ',
        addressLabel: '・Address: ',
        deptAndTimeLabel: (d, dt) => `・Department: ${d} · Time: ${dt}`,
        symptomsLabel: '・Symptoms: ',
        accessibilityNote:
          '※ Using hearing/speech and real-time medical translation support. Please use screen text or speak slowly.',
      };
    case 'ja-JP':
    default:
      return {
        badgeLabel: '🏥 病院窓口側（日本語 / ja-JP）',
        headline: '受付をお願いします。予約（受診希望）で参りました。',
        clinicLabel: '・医療機関：',
        addressLabel: '・住所：',
        deptAndTimeLabel: (d, dt) => `・希望診療科：${d} ／ 日時：${dt}`,
        symptomsLabel: '・症状メモ：',
        accessibilityNote:
          '※聴覚・発話または日本語会話のサポートアプリを使用しています。画面の文字またはゆっくりとしたご案内をお願いいたします。',
      };
  }
}

export function getClinicQuickCounterPhrase(
  clinicLocale: ClinicSpokenLocale,
  key: 'yes' | 'no' | 'written',
): string {
  const dict: Record<ClinicSpokenLocale, { yes: string; no: string; written: string }> = {
    'ja-JP': {
      yes: 'はい、そうです。',
      no: 'いいえ、違います（ありません）。',
      written: '耳や発話・言語にサポートが必要なため、筆談または画面の文字で案内をお願いします。',
    },
    'en-US': {
      yes: 'Yes, that is correct.',
      no: 'No, I do not / That is not applicable.',
      written: 'I need speech/hearing or language support. Please communicate via written notes or this screen.',
    },
    'zh-TW': {
      yes: '是的，沒錯。',
      no: '不是，我沒有（不適用）。',
      written: '因溝通與無障礙需求，請使用文字筆談或透過本畫面引導，謝謝您。',
    },
    'yue-Hant-HK': {
      yes: '係呀，無錯。',
      no: '唔係，我無。',
      written: '因聽障或語言支援需要，麻煩請用文字筆談或者螢幕畫面指示，唔該晒。',
    },
    'cmn-Hans-CN': {
      yes: '是的，没错。',
      no: '没有，不符合。',
      written: '因交流障碍需求，请使用文字笔谈或通过屏幕文字引导，谢谢。',
    },
    'ko-KR': {
      yes: '네, 맞습니다.',
      no: '아니요, 그렇지 않습니다 (없습니다).',
      written: '청각·발화 또는 언어 지원이 필요하므로 필담이나 화면 글자로 안내해 주시면 감사하겠습니다.',
    },
    'fr-FR': {
      yes: 'Oui, c’est exact.',
      no: 'Non, ce n’est pas le cas.',
      written: 'Pour des raisons d’accessibilité auditive/vocale, merci de me guider par écrit ou via cet écran.',
    },
  };
  return (dict[clinicLocale] ?? dict['ja-JP'])[key];
}

const PREFECTURE_LOCALE_ROWS: ReadonlyArray<{
  ja: string;
  en: string;
  cn: string;
  hk: string;
  ko: string;
}> = [
  { ja: '東京都', en: 'Tokyo', cn: '东京都', hk: '東京都', ko: '도쿄도' },
  { ja: '北海道', en: 'Hokkaido', cn: '北海道', hk: '北海道', ko: '홋카이도' },
  { ja: '大阪府', en: 'Osaka', cn: '大阪府', hk: '大阪府', ko: '오사카부' },
  { ja: '京都府', en: 'Kyoto', cn: '京都府', hk: '京都府', ko: '교토부' },
  { ja: '神奈川県', en: 'Kanagawa', cn: '神奈川县', hk: '神奈川縣', ko: '가나가와현' },
  { ja: '埼玉県', en: 'Saitama', cn: '埼玉县', hk: '埼玉縣', ko: '사이타마현' },
  { ja: '千葉県', en: 'Chiba', cn: '千叶县', hk: '千葉縣', ko: '지바현' },
  { ja: '愛知県', en: 'Aichi', cn: '爱知县', hk: '愛知縣', ko: '아이치현' },
  { ja: '兵庫県', en: 'Hyogo', cn: '兵库县', hk: '兵庫縣', ko: '효고현' },
  { ja: '福岡県', en: 'Fukuoka', cn: '福冈县', hk: '福岡縣', ko: '후쿠오카현' },
  { ja: '宮城県', en: 'Miyagi', cn: '宫城县', hk: '宮城縣', ko: '미야기현' },
  { ja: '広島県', en: 'Hiroshima', cn: '广岛县', hk: '廣島縣', ko: '히로시마현' },
  { ja: '沖縄県', en: 'Okinawa', cn: '冲绳县', hk: '沖繩縣', ko: '오키나와현' },
  { ja: '静岡県', en: 'Shizuoka', cn: '静冈县', hk: '靜岡縣', ko: '시즈오카현' },
  { ja: '茨城県', en: 'Ibaraki', cn: '茨城县', hk: '茨城縣', ko: '이바라키현' },
  { ja: '栃木県', en: 'Tochigi', cn: '栃木县', hk: '櫔木縣', ko: '도치기현' },
  { ja: '群馬県', en: 'Gunma', cn: '群马县', hk: '群馬縣', ko: '군마현' },
  { ja: '新潟県', en: 'Niigata', cn: '新泻县', hk: '新潟縣', ko: '니가타현' },
  { ja: '長野県', en: 'Nagano', cn: '长野县', hk: '長野縣', ko: '나가노현' },
  { ja: '石川県', en: 'Ishikawa', cn: '石川县', hk: '石川縣', ko: '이시카와현' },
  { ja: '熊本県', en: 'Kumamoto', cn: '熊本县', hk: '熊本縣', ko: '구마모토현' },
  { ja: '鹿児島県', en: 'Kagoshima', cn: '鹿儿岛县', hk: '鹿兒島縣', ko: '가고시마현' },
];

const WARD_AND_CITY_LOCALE_ROWS: ReadonlyArray<{
  ja: string;
  en: string;
  cn: string;
  hk: string;
  ko: string;
}> = [
  { ja: '千代田区', en: 'Chiyoda-ku', cn: '千代田区', hk: '千代田區', ko: '지요다구' },
  { ja: '中央区', en: 'Chuo-ku', cn: '中央区', hk: '中央區', ko: '주오구' },
  { ja: '港区', en: 'Minato-ku', cn: '港区', hk: '港區', ko: '미나토구' },
  { ja: '新宿区', en: 'Shinjuku-ku', cn: '新宿区', hk: '新宿區', ko: '신주쿠구' },
  { ja: '渋谷区', en: 'Shibuya-ku', cn: '涩谷区', hk: '澀谷區', ko: '시부야구' },
  { ja: '豊島区', en: 'Toshima-ku', cn: '丰岛区', hk: '豐島區', ko: '도시마구' },
  { ja: '品川区', en: 'Shinagawa-ku', cn: '品川区', hk: '品川區', ko: '시나가와구' },
  { ja: '目黒区', en: 'Meguro-ku', cn: '目黑区', hk: '目黑區', ko: '메구로구' },
  { ja: '世田谷区', en: 'Setagaya-ku', cn: '世田谷区', hk: '世田谷區', ko: '세타가야구' },
  { ja: '台東区', en: 'Taito-ku', cn: '台东区', hk: '台東區', ko: '다이토구' },
  { ja: '文京区', en: 'Bunkyo-ku', cn: '文京区', hk: '文京區', ko: '분쿄구' },
  { ja: '墨田区', en: 'Sumida-ku', cn: '墨田区', hk: '墨田區', ko: '스미다구' },
  { ja: '江東区', en: 'Koto-ku', cn: '江东区', hk: '江東區', ko: '고토구' },
  { ja: '大田区', en: 'Ota-ku', cn: '大田区', hk: '大田區', ko: '오타구' },
  { ja: '中野区', en: 'Nakano-ku', cn: '中野区', hk: '中野區', ko: '나카노구' },
  { ja: '杉並区', en: 'Suginami-ku', cn: '杉并区', hk: '杉並區', ko: '스기나미구' },
  { ja: '北区', en: 'Kita-ku', cn: '北区', hk: '北區', ko: '기타구' },
  { ja: '板橋区', en: 'Itabashi-ku', cn: '板桥区', hk: '板橋區', ko: '이타바시구' },
  { ja: '練馬区', en: 'Nerima-ku', cn: '练马区', hk: '練馬區', ko: '네리마구' },
  { ja: '足立区', en: 'Adachi-ku', cn: '足立区', hk: '足立區', ko: '아다치구' },
  { ja: '江戸川区', en: 'Edogawa-ku', cn: '江户川区', hk: '江戶川區', ko: '에도가와구' },
  { ja: '横浜市', en: 'Yokohama', cn: '横滨市', hk: '橫濱市', ko: '요코하마시' },
  { ja: '名古屋市', en: 'Nagoya', cn: '名古屋市', hk: '名古屋市', ko: '나고야시' },
  { ja: '札幌市', en: 'Sapporo', cn: '札幌市', hk: '札幌市', ko: '삿포로시' },
  { ja: '仙台市', en: 'Sendai', cn: '仙台市', hk: '仙台市', ko: '센다이시' },
  { ja: '神戸市', en: 'Kobe', cn: '神户市', hk: '神戶市', ko: '고베시' },
  { ja: '那覇市', en: 'Naha', cn: '那霸市', hk: '那霸市', ko: '나하시' },
  { ja: '大阪市', en: 'Osaka', cn: '大阪市', hk: '大阪市', ko: '오사카시' },
  { ja: '京都市', en: 'Kyoto', cn: '京都市', hk: '京都市', ko: '교토시' },
  { ja: '福岡市', en: 'Fukuoka', cn: '福冈市', hk: '福岡市', ko: '후쿠오카시' },
];

const DISTRICT_TOKEN_LOCALE_ROWS: ReadonlyArray<{
  ja: string;
  en: string;
  cn: string;
  hk: string;
  ko: string;
}> = [
  { ja: '西新宿', en: 'Nishi-Shinjuku', cn: '西新宿', hk: '西新宿', ko: '니시신주쿠' },
  { ja: '歌舞伎町', en: 'Kabukicho', cn: '歌舞伎町', hk: '歌舞伎町', ko: '가부키초' },
  { ja: '新宿', en: 'Shinjuku', cn: '新宿', hk: '新宿', ko: '신주쿠' },
  { ja: '神南', en: 'Jinnan', cn: '神南', hk: '神南', ko: '진난' },
  { ja: '道玄坂', en: 'Dogenzaka', cn: '道玄坂', hk: '道玄坂', ko: '도겐자카' },
  { ja: '宇田川町', en: 'Udagawacho', cn: '宇田川町', hk: '宇田川町', ko: '우다가와초' },
  { ja: '桜丘町', en: 'Sakuragaokacho', cn: '樱丘町', hk: '櫻丘町', ko: '사쿠라가오카초' },
  { ja: '渋谷', en: 'Shibuya', cn: '涩谷', hk: '澀谷', ko: '시부야' },
  { ja: '丸の内', en: 'Marunouchi', cn: '丸之内', hk: '丸之內', ko: '마루노우치' },
  { ja: '大手町', en: 'Otemachi', cn: '大手町', hk: '大手町', ko: '오테마치' },
  { ja: '有楽町', en: 'Yurakucho', cn: '有乐町', hk: '有樂町', ko: '유라쿠초' },
  { ja: '銀座', en: 'Ginza', cn: '银座', hk: '銀座', ko: '긴자' },
  { ja: '日本橋', en: 'Nihonbashi', cn: '日本桥', hk: '日本橋', ko: '니혼바시' },
  { ja: '六本木', en: 'Roppongi', cn: '六本木', hk: '六本木', ko: '롯폰기' },
  { ja: '麻布', en: 'Azabu', cn: '麻布', hk: '麻布', ko: '아자부' },
  { ja: '赤坂', en: 'Akasaka', cn: '赤坂', hk: '赤坂', ko: '아카사카' },
  { ja: '表参道', en: 'Omotesando', cn: '表参道', hk: '表參道', ko: '오모테산도' },
  { ja: '青山', en: 'Aoyama', cn: '青山', hk: '青山', ko: '아오야마' },
  { ja: '原宿', en: 'Harajuku', cn: '原宿', hk: '原宿', ko: '하라주쿠' },
  { ja: '恵比寿', en: 'Ebisu', cn: '惠比寿', hk: '惠比壽', ko: '에비스' },
  { ja: '広尾', en: 'Hiroo', cn: '广尾', hk: '廣尾', ko: '히로오' },
  { ja: '池袋', en: 'Ikebukuro', cn: '池袋', hk: '池袋', ko: '이케부쿠로' },
  { ja: '上野', en: 'Ueno', cn: '上野', hk: '上野', ko: '우에노' },
  { ja: '浅草', en: 'Asakusa', cn: '浅草', hk: '淺草', ko: '아사쿠사' },
  { ja: '秋葉原', en: 'Akihabara', cn: '秋叶原', hk: '秋葉原', ko: '아키하바라' },
  { ja: '吉祥寺', en: 'Kichijoji', cn: '吉祥寺', hk: '吉祥寺', ko: '기치조지' },
  { ja: '梅田', en: 'Umeda', cn: '梅田', hk: '梅田', ko: '우메다' },
  { ja: '難波', en: 'Namba', cn: '难波', hk: '難波', ko: '난바' },
  { ja: '心斎橋', en: 'Shinsaibashi', cn: '心斋桥', hk: '心齋橋', ko: '신사이바시' },
  { ja: '博多', en: 'Hakata', cn: '博多', hk: '博多', ko: '하카타' },
  { ja: '天神', en: 'Tenjin', cn: '天神', hk: '天神', ko: '덴진' },
  { ja: 'メディカルプラザ', en: 'Medical Plaza', cn: '医疗广场', hk: '醫療廣場', ko: '메디컬 플라자' },
  { ja: 'メディカルモール', en: 'Medical Mall', cn: '医疗广场', hk: '醫療廣場', ko: '메디컬 몰' },
  { ja: 'メディカルビル', en: 'Medical Bldg.', cn: '医疗大厦', hk: '醫療大樓', ko: '메디컬 빌딩' },
  { ja: 'セントラルタワー', en: 'Central Tower', cn: '中央大厦', hk: '中央大樓', ko: '센트럴 타워' },
  { ja: '東京駅前', en: 'Tokyo Station Front', cn: '东京站前', hk: '東京站前', ko: '도쿄역 앞' },
  { ja: '東京駅', en: 'Tokyo Station', cn: '东京站', hk: '東京站', ko: '도쿄역' },
  { ja: '東口', en: 'East Exit', cn: '东口', hk: '東口', ko: '동쪽 출구' },
  { ja: '西口', en: 'West Exit', cn: '西口', hk: '西口', ko: '서쪽 출구' },
  { ja: '南口', en: 'South Exit', cn: '南口', hk: '南口', ko: '남쪽 출구' },
  { ja: '北口', en: 'North Exit', cn: '北口', hk: '北口', ko: '북쪽 출구' },
  { ja: '駅前', en: 'Station Front', cn: '站前', hk: '站前', ko: '역 앞' },
  { ja: '駅', en: 'Station', cn: '站', hk: '站', ko: '역' },
  { ja: 'タワー', en: 'Tower', cn: '大厦', hk: '大廈', ko: '타워' },
  { ja: 'プラザ', en: 'Plaza', cn: '广场', hk: '廣場', ko: '플라자' },
  { ja: 'ビル', en: 'Bldg.', cn: '大厦', hk: '大廈', ko: '빌딩' },
];

const SANDBOX_ADDRESS_BY_LOCALE: Record<SupportedLocale, string> = {
  'ja-JP': '東京都千代田区丸の内1-9-1 メディカルモール3F（模擬・東京駅徒歩3分）',
  'en-US': '1-9-1 Marunouchi, Chiyoda-ku, Tokyo (Mock · 3 min walk from Tokyo Sta.)',
  'cmn-Hans-CN': '东京都千代田区丸之内1-9-1 医疗大厦3楼（模拟・东京站步行3分钟）',
  'yue-Hant-HK': '東京都千代田區丸之內1-9-1 醫療大樓3樓（模擬・東京站步行3分鐘）',
  'ko-KR': '도쿄도 지요다구 마루노우치 1-9-1 메디컬몰 3층 (모의·도쿄역 도보 3분)',
  'fr-FR': '1-9-1 Marunouchi, Chiyoda-ku, Tokyo (Démo · 3 min à pied de la gare de Tokyo)',
};

/**
 * Google Places API や保存済み予約由来の日本国内住所（例: `日本、〒160-0023 東京都新宿区西新宿1丁目7-3`）や
 * 英語住所（別言語から切替時）を、現在の UI 言語（6言語）に合わせてローカライズ・統一する。
 */
export function localizeJapaneseDomesticAddressForLocale(
  rawAddress: string | undefined | null,
  locale: SupportedLocale,
): string {
  const trimmed = normalizeRomanizedAddressMacrons(rawAddress);
  if (!trimmed) return '';

  const isSandboxAddr =
    /丸の内\s*1[-−ー]9[-−ー]1|1[-−ー]9[-−ー]1\s*Marunouchi|Marunouchi\s+Medical\s+Plaza|메디컬몰\s*3층|丸之[内內]\s*1[-−ー]9[-−ー]1/iu.test(
      trimmed,
    );
  if (isSandboxAddr) {
    return SANDBOX_ADDRESS_BY_LOCALE[locale];
  }

  if (locale === 'ja-JP') {
    return normalizeJapaneseDomesticAddress(trimmed);
  }

  const normalizedDigits = trimmed
    .replace(/[０-９]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0xfee0))
    .replace(/(\d)[−ー](\d)/g, '$1-$2');

  const looksLikeJapaneseDomestic =
    JAPAN_PATTERN.test(normalizedDigits) ||
    /^(?:日本|日本国)[、,\s]/u.test(normalizedDigits) ||
    /〒\s*\d{3}-\d{4}/.test(normalizedDigits);

  // 海外住所（米国・韓国・中国・台湾・フランス等）はそのまま返す
  if (!looksLikeJapaneseDomestic) {
    return trimmed;
  }

  // いったん日本語基準形に揃えてから対象ロケールへ統一変換する（別外国語→他外国語切替も破綻しない）
  const canonicalJa = normalizeJapaneseDomesticAddress(normalizedDigits);

  if (locale === 'en-US' || locale === 'fr-FR') {
    const hasLeftoverKanaOrJaMarker =
      /^(?:日本[、,\s])|〒\s*\d|[\u3040-\u30ff]|都|道|府|県|区|市|町|村|丁目|番|号|階/.test(
        normalizedDigits,
      );
    if (!hasLeftoverKanaOrJaMarker) {
      return normalizeRomanizedAddressMacrons(normalizedDigits);
    }

    let postalCode = '';
    let working = canonicalJa
      .replace(/^日本[、,\s]+/u, '')
      .replace(/〒\s*(\d{3}-\d{4})/g, (_, code: string) => {
        postalCode = code;
        return '';
      })
      .trim();

    let prefectureEn = '';
    for (const row of PREFECTURE_LOCALE_ROWS) {
      if (working.includes(row.ja)) {
        prefectureEn = row.en;
        working = working.replace(row.ja, ' ');
        break;
      }
    }

    let wardEn = '';
    for (const row of WARD_AND_CITY_LOCALE_ROWS) {
      if (working.includes(row.ja)) {
        wardEn = row.en;
        working = working.replace(row.ja, ' ');
        break;
      }
    }

    for (const row of DISTRICT_TOKEN_LOCALE_ROWS) {
      working = working.replace(new RegExp(row.ja, 'gu'), ` ${row.en} `);
    }

    working = working
      .replace(/(\d+)\s*丁目\s*(\d+)\s*[-−]\s*(\d+)/g, '$1-$2-$3')
      .replace(/(\d+)\s*丁目/g, '$1-chome')
      .replace(/(\d+)\s*番地?/g, '$1-')
      .replace(/(\d+)\s*号/g, '$1')
      .replace(/(\d+)\s*階/g, ' $1F')
      .replace(/([A-Za-z-]+)(\d+(?:-\d+)*)/g, '$2 $1')
      .replace(/\s+/g, ' ')
      .trim();

    // 変換できなかった日本語文字（未登録町名やビル名の漢字・かな等）を残さないよう整理（フランス語等のアクセント文字は保持）
    if (/[\u3040-\u30ff\u4e00-\u9fff]/.test(working)) {
      working = working
        .replace(/[\u3000-\u30ff\u4e00-\u9fff\uff00-\uffef〒]/gu, ' ')
        .replace(/\s+/g, ' ')
        .replace(/^[,\-\s]+|[,\-\s]+$/g, '')
        .trim();
    }

    const countryName = locale === 'fr-FR' ? 'Japon' : 'Japan';
    const parts = [
      working,
      wardEn,
      prefectureEn ? `${prefectureEn}${postalCode ? ` ${postalCode}` : ''}` : postalCode,
      countryName,
    ].filter(Boolean);
    return parts.join(', ').replace(/,\s*,/g, ',').trim();
  }

  // cmn-Hans-CN / yue-Hant-HK / ko-KR
  let postalCode = '';
  let out = canonicalJa
    .replace(/^日本[、,\s]+/u, '')
    .replace(/〒\s*(\d{3}-\d{4})/g, (_, code: string) => {
      postalCode = code;
      return '';
    })
    .trim();

  const key: 'cn' | 'hk' | 'ko' =
    locale === 'cmn-Hans-CN' ? 'cn' : locale === 'yue-Hant-HK' ? 'hk' : 'ko';

  for (const row of PREFECTURE_LOCALE_ROWS) {
    out = out.replace(new RegExp(row.ja, 'gu'), row[key]);
  }
  for (const row of WARD_AND_CITY_LOCALE_ROWS) {
    out = out.replace(new RegExp(row.ja, 'gu'), row[key]);
  }
  for (const row of DISTRICT_TOKEN_LOCALE_ROWS) {
    out = out.replace(new RegExp(row.ja, 'gu'), row[key]);
  }

  if (key === 'ko') {
    out = out
      .replace(/(\d+)\s*丁目/g, '$1초메 ')
      .replace(/(\d+)\s*階/g, ' $1층')
      .replace(/(\d+)F\b/gi, ' $1층')
      .replace(/[\u3040-\u30ff]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
    const countryPrefix = '일본';
    const body = out ? `${countryPrefix} ${out}` : countryPrefix;
    return postalCode ? `${body} (우편번호 ${postalCode})` : body;
  }

  // cmn-Hans-CN / yue-Hant-HK
  out = out
    .replace(/(\d+)\s*丁目/g, '$1丁目')
    .replace(/(\d+)\s*階/g, key === 'cn' ? ' $1楼' : ' $1樓')
    .replace(/(\d+)F\b/gi, key === 'cn' ? ' $1楼' : ' $1樓')
    .replace(/[\u3040-\u30ff]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  const countryPrefix = '日本';
  const body = out ? `${countryPrefix}${out}` : countryPrefix;
  if (!postalCode) return body;
  return key === 'cn' ? `${body}（邮编 ${postalCode}）` : `${body}（郵編 ${postalCode}）`;
}

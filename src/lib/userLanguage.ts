/**
 * 患者（ユーザー）の使用言語設定（6言語プリセット対応 ＋ 既存 'ja' | 'en' 後方互換）。
 *
 * 厳密ロケールコード（6言語）：
 * 1. 'ja-JP'（日本語）
 * 2. 'en-US'（English）
 * 3. 'cmn-Hans-CN'（简体中文・普通话）— 大陸簡体字・普通話のSTT/TTS・医療語彙
 * 4. 'yue-Hant-HK'（繁體中文・廣東話）— 香港繁体字・広東語のSTT/TTS・医療語彙
 * 5. 'ko-KR'（한국어）
 * 6. 'fr-FR'（Français）
 */
export const SUPPORTED_LOCALES = [
  'ja-JP',
  'en-US',
  'cmn-Hans-CN',
  'yue-Hant-HK',
  'ko-KR',
  'fr-FR',
] as const;

export type SupportedLocale = (typeof SUPPORTED_LOCALES)[number];

/** 病院窓口側（国内医療機関）の基準言語。受付提示カード等の上段に常時表示する。 */
export const HOSPITAL_LOCALE: SupportedLocale = 'ja-JP';

export const DEFAULT_USER_LOCALE: SupportedLocale = 'ja-JP';

export const USER_LANGUAGES = ['ja', 'en'] as const;

export type UserLanguage = (typeof USER_LANGUAGES)[number];

export const DEFAULT_USER_LANGUAGE: UserLanguage = 'ja';

export const USER_LANGUAGE_STORAGE_KEY = 'echobridge.care.userLanguage.v1';
export const USER_LOCALE_STORAGE_KEY = 'echobridge.care.userLocale.v1';

export function isSupportedLocale(value: unknown): value is SupportedLocale {
  return typeof value === 'string' && (SUPPORTED_LOCALES as readonly string[]).includes(value);
}

export function isUserLanguage(value: unknown): value is UserLanguage {
  return typeof value === 'string' && (USER_LANGUAGES as readonly string[]).includes(value);
}

export function localeToLegacyLanguage(locale: SupportedLocale): UserLanguage {
  return locale === 'ja-JP' ? 'ja' : 'en';
}

export function legacyLanguageToLocale(language: UserLanguage): SupportedLocale {
  return language === 'en' ? 'en-US' : 'ja-JP';
}

/** 任意の文字列（'ja', 'en', 'zh-CN', 'cmn-CN', 'yue-HK', 'yue-Hant-HK', 'fr' 等）を厳密な6言語ロケールへ正規化する。 */
export function normalizeToSupportedLocale(value: unknown): SupportedLocale {
  if (isSupportedLocale(value)) return value;
  if (typeof value === 'string') {
    const lower = value.trim().replace(/_/g, '-').toLowerCase();
    if (lower === 'ja' || lower.startsWith('ja-')) return 'ja-JP';
    if (lower === 'en' || lower.startsWith('en-')) return 'en-US';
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
  }
  return DEFAULT_USER_LOCALE;
}

export type CloudTtsLanguageCode =
  | 'ja-JP'
  | 'en-US'
  | 'cmn-CN'
  | 'cmn-TW'
  | 'yue-HK'
  | 'ko-KR'
  | 'fr-FR';

export type CloudSttLanguageCode =
  | 'ja-JP'
  | 'en-US'
  | 'cmn-Hans-CN'
  | 'yue-Hant-HK'
  | 'ko-KR'
  | 'fr-FR';

const CLOUD_TTS_CODE_BY_LOCALE: Record<SupportedLocale, CloudTtsLanguageCode> = {
  'ja-JP': 'ja-JP',
  'en-US': 'en-US',
  'cmn-Hans-CN': 'cmn-CN',
  'yue-Hant-HK': 'yue-HK',
  'ko-KR': 'ko-KR',
  'fr-FR': 'fr-FR',
};

/** 任意の言語コード／エイリアス（台湾標準中国語 zh-TW/cmn-TW 含む）を Cloud Text-to-Speech 用の正規コードへ変換する（ブラウザ安全な純関数）。 */
export function normalizeCloudTtsLanguageCode(raw?: string | null): CloudTtsLanguageCode {
  if (typeof raw === 'string') {
    const normalized = raw.trim().replace(/_/g, '-');
    if (/^(?:zh|cmn)(?:-(?:hant|tw))?-tw$/i.test(normalized) || /^(?:zh|cmn)-hant-tw$/i.test(normalized)) {
      return 'cmn-TW';
    }
  }
  return CLOUD_TTS_CODE_BY_LOCALE[normalizeToSupportedLocale(raw)];
}

/** 任意の6言語コード／エイリアスを Cloud Speech-to-Text 用の正規コードへ変換する（ブラウザ安全な純関数）。 */
export function normalizeCloudSttLanguageCode(raw?: string | null): CloudSttLanguageCode {
  return normalizeToSupportedLocale(raw);
}

const listeners = new Set<() => void>();
let memoryLanguage: UserLanguage | null = null;
let memoryLocale: SupportedLocale | null = null;

export function loadUserLocale(): SupportedLocale {
  if (memoryLocale !== null) return memoryLocale;
  if (typeof window === 'undefined') return DEFAULT_USER_LOCALE;
  try {
    const rawLocale = window.localStorage?.getItem(USER_LOCALE_STORAGE_KEY);
    if (isSupportedLocale(rawLocale)) return rawLocale;
    const rawLang = window.localStorage?.getItem(USER_LANGUAGE_STORAGE_KEY);
    if (isUserLanguage(rawLang)) return legacyLanguageToLocale(rawLang);
    return DEFAULT_USER_LOCALE;
  } catch {
    return DEFAULT_USER_LOCALE;
  }
}

export function getServerUserLocale(): SupportedLocale {
  return DEFAULT_USER_LOCALE;
}

export function loadUserLanguage(): UserLanguage {
  if (memoryLanguage !== null) return memoryLanguage;
  if (typeof window === 'undefined') return DEFAULT_USER_LANGUAGE;
  try {
    const raw = window.localStorage?.getItem(USER_LANGUAGE_STORAGE_KEY);
    if (isUserLanguage(raw)) return raw;
    const rawLocale = window.localStorage?.getItem(USER_LOCALE_STORAGE_KEY);
    if (isSupportedLocale(rawLocale)) return localeToLegacyLanguage(rawLocale);
    return DEFAULT_USER_LANGUAGE;
  } catch {
    return DEFAULT_USER_LANGUAGE;
  }
}

export function getServerUserLanguage(): UserLanguage {
  return DEFAULT_USER_LANGUAGE;
}

export function saveUserLocale(locale: SupportedLocale): void {
  const legacy = localeToLegacyLanguage(locale);
  memoryLocale = locale;
  memoryLanguage = legacy;
  if (typeof window !== 'undefined') {
    try {
      window.localStorage?.setItem(USER_LOCALE_STORAGE_KEY, locale);
      window.localStorage?.setItem(USER_LANGUAGE_STORAGE_KEY, legacy);
      memoryLocale = null;
      memoryLanguage = null;
    } catch {
      // プライベートブラウジング等で localStorage が使えない場合はメモリに保持する。
    }
  }
  listeners.forEach((listener) => listener());
}

export function saveUserLanguage(language: UserLanguage): void {
  const mappedLocale = legacyLanguageToLocale(language);
  memoryLanguage = language;
  memoryLocale = mappedLocale;
  if (typeof window !== 'undefined') {
    try {
      window.localStorage?.setItem(USER_LANGUAGE_STORAGE_KEY, language);
      window.localStorage?.setItem(USER_LOCALE_STORAGE_KEY, mappedLocale);
      memoryLanguage = null;
      memoryLocale = null;
    } catch {
      // プライベートブラウジング等で localStorage が使えない場合はメモリに保持する。
    }
  }
  listeners.forEach((listener) => listener());
}

export function clearUserLanguage(): void {
  memoryLanguage = null;
  memoryLocale = null;
  if (typeof window !== 'undefined') {
    try {
      window.localStorage?.removeItem(USER_LANGUAGE_STORAGE_KEY);
      window.localStorage?.removeItem(USER_LOCALE_STORAGE_KEY);
    } catch {
      // ignore
    }
  }
  listeners.forEach((listener) => listener());
}

export function subscribeUserLanguage(listener: () => void): () => void {
  listeners.add(listener);
  if (typeof window === 'undefined') {
    return () => {
      listeners.delete(listener);
    };
  }
  const onStorage = (event: StorageEvent) => {
    if (
      event.key === USER_LANGUAGE_STORAGE_KEY ||
      event.key === USER_LOCALE_STORAGE_KEY ||
      event.key === null
    ) {
      listener();
    }
  };
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', onStorage);
  };
}

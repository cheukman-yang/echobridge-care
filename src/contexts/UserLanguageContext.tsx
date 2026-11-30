"use client";

import { createContext, useContext, useEffect, useMemo, useSyncExternalStore } from 'react';
import type { ReactNode } from 'react';
import {
  getServerUserLanguage,
  getServerUserLocale,
  loadUserLanguage,
  loadUserLocale,
  saveUserLanguage,
  saveUserLocale,
  subscribeUserLanguage,
} from '@/lib/userLanguage';
import type { SupportedLocale, UserLanguage } from '@/lib/userLanguage';

interface UserLanguageContextValue {
  userLanguage: UserLanguage;
  setUserLanguage: (language: UserLanguage) => void;
  userLocale: SupportedLocale;
  setUserLocale: (locale: SupportedLocale) => void;
}

const UserLanguageContext = createContext<UserLanguageContextValue | null>(null);

export function UserLanguageProvider({ children }: { children: ReactNode }) {
  const userLanguage = useSyncExternalStore(
    subscribeUserLanguage,
    loadUserLanguage,
    getServerUserLanguage,
  );
  const userLocale = useSyncExternalStore(
    subscribeUserLanguage,
    loadUserLocale,
    getServerUserLocale,
  );

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const htmlLang =
      userLocale === 'cmn-Hans-CN'
        ? 'zh-CN'
        : userLocale === 'yue-Hant-HK'
          ? 'zh-HK'
          : userLocale;
    document.documentElement.lang = htmlLang;
  }, [userLocale]);

  const value = useMemo<UserLanguageContextValue>(
    () => ({
      userLanguage,
      setUserLanguage: saveUserLanguage,
      userLocale,
      setUserLocale: saveUserLocale,
    }),
    [userLanguage, userLocale],
  );

  return <UserLanguageContext.Provider value={value}>{children}</UserLanguageContext.Provider>;
}

/**
 * 患者の使用言語（5言語 `SupportedLocale` および後方互換 `'ja' | 'en'`）を取得・更新するフック。
 * Provider の外（コンポーネント単体テストなど）でも同じストアを購読して動作する。
 */
export function useUserLanguage(): UserLanguageContextValue {
  const ctx = useContext(UserLanguageContext);
  const storeLanguage = useSyncExternalStore(
    subscribeUserLanguage,
    loadUserLanguage,
    getServerUserLanguage,
  );
  const storeLocale = useSyncExternalStore(
    subscribeUserLanguage,
    loadUserLocale,
    getServerUserLocale,
  );
  if (ctx) return ctx;
  return {
    userLanguage: storeLanguage,
    setUserLanguage: saveUserLanguage,
    userLocale: storeLocale,
    setUserLocale: saveUserLocale,
  };
}

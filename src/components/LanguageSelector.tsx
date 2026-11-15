"use client";

import { useUserLanguage } from '@/contexts/UserLanguageContext';
import { LOCALE_PRESETS, getLocalePreset } from '@/lib/i18n';
import { cx } from './ui';

interface LanguageSelectorProps {
  className?: string;
  compact?: boolean;
}

/**
 * 5言語プリセット（ja-JP / en-US / cmn-Hans-CN / yue-Hant-HK / ko-KR）をワンタップで切り替えるセグメントスイッチ。
 * 普通話（簡体字）と広東語（繁体字）を厳密に分離して提供する。
 */
export function LanguageSelector({ className, compact = false }: LanguageSelectorProps) {
  const { userLocale, setUserLocale } = useUserLanguage();
  const activePreset = getLocalePreset(userLocale);

  return (
    <div
      role="group"
      aria-labelledby="user-language-label"
      data-testid="language-selector-5"
      className={cx(
        'rounded-xl border border-line bg-surface p-3.5',
        compact && 'p-3',
        className,
      )}
    >
      <p id="user-language-label" className="text-[14px] font-bold text-ink">
        あなたの言語 / Select Your Language
      </p>
      <div className="mt-2 grid grid-cols-2 gap-1.5 rounded-lg bg-subtle p-1 sm:grid-cols-3">
        {LOCALE_PRESETS.map((preset) => {
          const active = userLocale === preset.code;
          return (
            <button
              key={preset.code}
              type="button"
              data-testid={`lang-option-${preset.code}`}
              aria-pressed={active}
              onClick={() => setUserLocale(preset.code)}
              className={cx(
                'min-h-10 rounded-md px-2.5 py-2 text-[13px] font-bold transition-colors duration-150',
                active
                  ? 'border border-voice bg-voice text-on-voice shadow-xs'
                  : 'text-ink hover:bg-surface/80',
              )}
            >
              {preset.selectorLabel}
            </button>
          );
        })}
      </div>
      {!compact && (
        <p className="mt-2 text-[12px] leading-relaxed text-ink-2" data-testid="language-medical-note">
          {activePreset.medicalNotes}
        </p>
      )}
    </div>
  );
}

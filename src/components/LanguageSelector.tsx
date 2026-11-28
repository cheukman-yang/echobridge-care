"use client";

import { useUserLanguage } from '@/contexts/UserLanguageContext';
import { markGuideLanguageSelected } from '@/lib/guideStore';
import { triggerHaptic } from '@/lib/haptics';
import { LOCALE_PRESETS, getLocalePreset } from '@/lib/i18n';
import { cx } from './ui';

interface LanguageSelectorProps {
  className?: string;
  compact?: boolean;
}

/**
 * 6言語プリセット（ja-JP / en-US / cmn-Hans-CN / yue-Hant-HK / ko-KR / fr-FR）を
 * 3列×2行（モバイル2列×3行）で余白なく綺麗に揃えてワンタップ切替するカード。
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
        'rounded-2xl border border-line-strong bg-surface p-3.5 shadow-2xs',
        compact && 'p-3',
        className,
      )}
    >
      <p id="user-language-label" className="text-[14px] font-bold text-ink">
        あなたの言語 / Select Your Language
      </p>
      <div className="mt-2 grid grid-cols-2 gap-1.5 rounded-xl bg-subtle p-1 sm:grid-cols-3">
        {LOCALE_PRESETS.map((preset) => {
          const active = userLocale === preset.code;
          return (
            <button
              key={preset.code}
              type="button"
              data-testid={`lang-option-${preset.code}`}
              aria-pressed={active}
              onClick={() => {
                triggerHaptic('tap');
                markGuideLanguageSelected();
                setUserLocale(preset.code);
              }}
              className={cx(
                'min-h-10 rounded-lg px-2.5 py-2 text-[13px] font-bold transition-colors duration-150',
                active
                  ? 'border border-voice bg-voice text-on-voice shadow-xs'
                  : 'text-ink hover:bg-surface/85',
              )}
            >
              {preset.selectorLabel}
            </button>
          );
        })}
      </div>
      {!compact && (
        <p
          className="mt-2 text-[12px] leading-relaxed text-ink-2"
          data-testid="language-medical-note"
        >
          {activePreset.medicalNotes}
        </p>
      )}
    </div>
  );
}

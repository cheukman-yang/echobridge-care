"use client";

import { ShieldCheck } from 'lucide-react';
import { useUserLanguage } from '@/contexts/UserLanguageContext';
import { getSharedUiCopy } from '@/lib/multilingual6Copy';
import type { SupportedLocale } from '@/lib/userLanguage';
import { cx } from './ui';

interface LocalStorageBadgeProps {
  compact?: boolean;
  className?: string;
  localeOverride?: SupportedLocale;
}

/**
 * センシティブな医療対話ログをクラウドに永続保存せず、端末の localStorage のみに保存することを示すバッジ。
 */
export function LocalStorageBadge({
  compact = false,
  className,
  localeOverride,
}: LocalStorageBadgeProps) {
  const { userLocale } = useUserLanguage();
  const sharedCopy = getSharedUiCopy(localeOverride ?? userLocale);

  if (compact) {
    return (
      <span
        data-testid="local-storage-badge"
        title={sharedCopy.localCompactTitle}
        className={cx(
          'inline-flex items-center gap-1 rounded-full border border-voice/40 bg-voice-soft px-2.5 py-1 text-[11px] font-bold text-voice-strong whitespace-nowrap select-none',
          className,
        )}
      >
        <ShieldCheck className="size-3.5 shrink-0" aria-hidden />
        <span>{sharedCopy.localCompactLabel}</span>
      </span>
    );
  }

  return (
    <div
      data-testid="local-storage-badge"
      className={cx(
        'flex items-start gap-2.5 rounded-xl border border-voice/35 bg-voice-soft px-3.5 py-2.5 text-[13px] leading-relaxed text-ink select-none',
        className,
      )}
    >
      <ShieldCheck className="mt-0.5 size-4 shrink-0 text-voice-strong" aria-hidden />
      <div className="min-w-0">
        <p className="font-bold text-voice-strong">{sharedCopy.localFullTitle}</p>
        <p className="text-[12px] text-ink-2">{sharedCopy.localFullBody}</p>
      </div>
    </div>
  );
}

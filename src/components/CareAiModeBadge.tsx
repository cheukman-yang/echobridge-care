"use client";

import { Bot, Sparkles } from 'lucide-react';
import { useUserLanguage } from '@/contexts/UserLanguageContext';
import { isMockAi } from '@/lib/aiMeta';
import type { AiMeta } from '@/lib/aiMeta';
import { getSharedUiCopy } from '@/lib/multilingual6Copy';
import type { SupportedLocale } from '@/lib/userLanguage';
import { cx } from './ui';

interface CareAiModeBadgeProps {
  ai: AiMeta | null | undefined;
  checking?: boolean;
  compact?: boolean;
  className?: string;
  languageOverride?: 'ja' | 'en';
  localeOverride?: SupportedLocale;
}

/**
 * `/api/clinic-search`・`/api/sandbox-reception`・`/api/consult` の応答ソース（gemini / fallback）を
 * 画面上部のステータス付近にコンパクトに表示する動作モードバッジ。
 */
export function CareAiModeBadge({
  ai,
  checking = false,
  compact = false,
  className,
  languageOverride,
  localeOverride,
}: CareAiModeBadgeProps) {
  const { userLocale } = useUserLanguage();
  if (!ai && !checking) return null;

  const effectiveLocale: SupportedLocale =
    localeOverride ??
    (languageOverride === 'ja'
      ? 'ja-JP'
      : languageOverride === 'en'
      ? userLocale === 'ja-JP'
        ? 'en-US'
        : userLocale
      : userLocale);
  const sharedCopy = getSharedUiCopy(effectiveLocale);

  if (checking && !ai) {
    return (
      <span
        data-testid="care-ai-mode-badge"
        data-ai-source="checking"
        className={cx(
          'inline-flex items-center gap-1 rounded-full border border-line bg-subtle font-bold text-ink-2 whitespace-nowrap select-none',
          compact ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-[12px]',
          className,
        )}
      >
        <Sparkles className="size-3 shrink-0 text-voice animate-pulse" aria-hidden />
        <span>{sharedCopy.aiChecking}</span>
      </span>
    );
  }

  const isLiveGemini = ai?.source === 'gemini' && !isMockAi(ai);

  return (
    <span
      data-testid="care-ai-mode-badge"
      data-ai-source={isLiveGemini ? 'gemini' : 'fallback'}
      className={cx(
        'inline-flex items-center gap-1 rounded-full border font-bold whitespace-nowrap select-none',
        compact ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-[12px]',
        isLiveGemini
          ? 'border-voice/50 bg-voice-soft text-voice-strong'
          : 'border-line-strong bg-subtle text-ink-2',
        className,
      )}
    >
      {isLiveGemini ? (
        <Sparkles className="size-3 shrink-0 text-voice" aria-hidden />
      ) : (
        <Bot className="size-3 shrink-0 text-ink-2" aria-hidden />
      )}
      <span>{isLiveGemini ? sharedCopy.aiGeminiActive : sharedCopy.aiLocalDemo}</span>
    </span>
  );
}

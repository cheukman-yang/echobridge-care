"use client";

import { useSyncExternalStore } from 'react';
import { ArrowDown, ArrowUp, Sparkles, X } from 'lucide-react';
import { useUserLanguage } from '@/contexts/UserLanguageContext';
import {
  getServerGuideVisibleSnapshot,
  isGuideVisibleSnapshot,
  setGuideVisible,
  subscribeGuideStore,
} from '@/lib/guideStore';
import { getGuideCoachCopy } from '@/lib/multilingual6Copy';
import { cx } from './ui';

interface FloatingGuideBadgeProps {
  text: string;
  /** 矢印の向き（'down' = 下にあるターゲットを指す, 'up' = 上にあるターゲットを指す） */
  arrow?: 'down' | 'up';
  className?: string;
  testId?: string;
}

/**
 * 初回利用時（およびヘッダー「? ガイド」ON時）に、現在のステップで触るべき箇所を指し示す
 * 半透明ダークバッジ＋穏やかに上下浮動する矢印コーチマーク（6言語対応・光過敏配慮）。
 */
export function FloatingGuideBadge({
  text,
  arrow = 'down',
  className,
  testId = 'floating-guide-badge',
}: FloatingGuideBadgeProps) {
  const { userLocale } = useUserLanguage();
  const guideCopy = getGuideCoachCopy(userLocale);
  const isVisible = useSyncExternalStore(
    subscribeGuideStore,
    isGuideVisibleSnapshot,
    getServerGuideVisibleSnapshot,
  );

  if (!isVisible) return null;

  const ArrowIcon = arrow === 'up' ? ArrowUp : ArrowDown;

  return (
    <div
      data-testid={testId}
      role="status"
      aria-live="polite"
      className={cx(
        'eb-float-arrow inline-flex max-w-full items-center gap-2 rounded-full border border-teal-400/50 bg-neutral-900/90 px-3 py-1 text-[12px] font-bold text-white shadow-md backdrop-blur-xs',
        className,
      )}
    >
      <Sparkles className="size-3.5 shrink-0 text-teal-300" aria-hidden />
      <span className="min-w-0 truncate">{text}</span>
      <ArrowIcon className="size-3.5 shrink-0 text-teal-300" aria-hidden />
      <button
        type="button"
        data-testid={`${testId}-dismiss`}
        aria-label={guideCopy.dismissLabel}
        onClick={(event) => {
          event.stopPropagation();
          setGuideVisible(false);
        }}
        className="ml-0.5 inline-flex size-5 shrink-0 items-center justify-center rounded-full text-white/75 transition-colors hover:bg-white/15 hover:text-white"
      >
        <X className="size-3" aria-hidden />
      </button>
    </div>
  );
}

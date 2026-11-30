"use client";

import { useSyncExternalStore } from 'react';
import { ArrowDown, ArrowUp, X } from 'lucide-react';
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
 * 各画面でユーザーが最初に取るべきアクションの直上に 1 箇所だけ表示する
 * コンパクトな吹き出しポップアップ（控えめな上下バウンス・下向き矢印・閉じる × ボタン付き）。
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
        'eb-float-arrow inline-flex max-w-full items-center gap-1.5 rounded-2xl border border-teal-400/55 bg-neutral-900/92 px-3 py-1 text-[12px] font-bold text-white shadow-md backdrop-blur-xs select-none',
        className,
      )}
    >
      <span className="min-w-0 whitespace-normal leading-snug">{text}</span>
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

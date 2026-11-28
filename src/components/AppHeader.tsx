"use client";

import { useSyncExternalStore } from 'react';
import type { ReactNode } from 'react';
import { HelpCircle } from 'lucide-react';
import { useUserLanguage } from '@/contexts/UserLanguageContext';
import {
  getServerGuideVisibleSnapshot,
  isGuideVisibleSnapshot,
  markGuideLanguageSelected,
  subscribeGuideStore,
  toggleGuideVisible,
} from '@/lib/guideStore';
import { triggerHaptic } from '@/lib/haptics';
import { LOCALE_PRESETS } from '@/lib/i18n';
import { getGuideCoachCopy } from '@/lib/multilingual6Copy';
import { cx } from './ui';

export type CallStatusTone = 'idle' | 'waiting' | 'live' | 'warning' | 'ended';

const DOT_TONES: Record<CallStatusTone, string> = {
  idle: 'bg-line-strong',
  waiting: 'bg-caution-line',
  live: 'bg-voice',
  warning: 'bg-danger',
  ended: 'bg-line-strong',
};

interface CallStatusProps {
  tone: CallStatusTone;
  label: string;
  detail?: string;
}

/** 今の通話の段階を、点と言葉で示す。色だけに頼らない。 */
export function CallStatus({ tone, label, detail }: CallStatusProps) {
  return (
    <p className="flex min-w-0 items-center gap-2 text-sm">
      <span
        aria-hidden
        className={cx(
          'size-2.5 shrink-0 rounded-full',
          DOT_TONES[tone],
          tone === 'live' && 'eb-live-dot',
        )}
      />
      <span className="min-w-0 truncate font-bold text-ink">{label}</span>
      {detail && <span className="min-w-0 truncate text-ink-2 max-sm:hidden">{detail}</span>}
    </p>
  );
}

interface AppHeaderProps {
  /** 通話の状態。狭い画面では2行目に回る。 */
  status?: ReactNode;
  actions?: ReactNode;
  /** 通話中は狭い画面で製品名を隠し、状態と操作に場所を譲る。 */
  compactOnMobile?: boolean;
  /** 対面診察中など、上部の余白を最小限に圧縮して会話タイムラインを広く取る。 */
  slim?: boolean;
  /** 上部ヘッダーに6言語ワンタップ切替バーを表示する（ランディング初期画面では重複防止のため false）。 */
  showLocaleSwitcher?: boolean;
  /** 「? ガイド」ボタンを表示する（省略時は showLocaleSwitcher と連動）。 */
  showGuideToggle?: boolean;
}

export function AppHeader({
  status,
  actions,
  compactOnMobile = false,
  slim = false,
  showLocaleSwitcher = false,
  showGuideToggle,
}: AppHeaderProps) {
  const { userLocale, setUserLocale } = useUserLanguage();
  const guideCopy = getGuideCoachCopy(userLocale);
  const guideVisible = useSyncExternalStore(
    subscribeGuideStore,
    isGuideVisibleSnapshot,
    getServerGuideVisibleSnapshot,
  );
  const effectiveShowGuide = showGuideToggle ?? showLocaleSwitcher;

  return (
    <header className="border-b border-line bg-surface pt-[env(safe-area-inset-top)]">
      <div
        className={cx(
          'mx-auto flex max-w-[1440px] flex-wrap items-center gap-x-3 gap-y-1.5 lg:px-6 tiny:min-h-0 tiny:py-0.5',
          slim ? 'min-h-9 px-3 py-1' : 'min-h-13 px-3.5 py-2',
        )}
      >
        <p
          className={cx(
            'shrink-0 font-bold tracking-normal text-ink',
            slim ? 'text-[14px]' : 'text-[16px]',
            compactOnMobile && 'max-sm:hidden',
          )}
        >
          EchoBridge Care
        </p>
        {status && (
          <div
            className={cx(
              'min-w-0',
              compactOnMobile
                ? 'flex-1 sm:flex-none'
                : 'order-last w-full sm:order-none sm:w-auto',
            )}
          >
            {status}
          </div>
        )}
        <div className="ml-auto flex min-w-0 max-w-full flex-wrap items-center justify-end gap-1.5">
          {showLocaleSwitcher && (
            <div
              role="group"
              aria-label="Header 6-language quick switcher"
              data-testid="header-locale-switcher"
              className="flex max-w-full flex-wrap items-center gap-0.5 rounded-xl border border-line bg-subtle px-1 py-0.5"
            >
              {LOCALE_PRESETS.map((preset) => {
                const active = userLocale === preset.code;
                return (
                  <button
                    key={preset.code}
                    type="button"
                    data-testid={`header-locale-${preset.code}`}
                    aria-pressed={active}
                    aria-label={`ヘッダー言語切替: ${preset.code} (${preset.nativeName})`}
                    onClick={() => {
                      triggerHaptic('tap');
                      markGuideLanguageSelected();
                      setUserLocale(preset.code);
                    }}
                    className={cx(
                      'rounded-lg px-1.5 py-0.5 text-[11px] font-bold whitespace-nowrap transition-colors',
                      active
                        ? 'bg-voice text-on-voice shadow-2xs'
                        : 'text-ink-2 hover:bg-surface hover:text-ink',
                    )}
                  >
                    {preset.headerShortLabel}
                  </button>
                );
              })}
            </div>
          )}

          {effectiveShowGuide && (
            <button
              type="button"
              data-testid="header-guide-toggle-button"
              aria-pressed={guideVisible}
              onClick={() => {
                triggerHaptic('tap');
                toggleGuideVisible();
              }}
              className={cx(
                'inline-flex min-h-7 shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-bold whitespace-nowrap transition-colors',
                guideVisible
                  ? 'border-voice/60 bg-voice-soft text-voice-strong'
                  : 'border-line-strong bg-canvas text-ink-2 hover:border-voice hover:text-ink',
              )}
            >
              <HelpCircle className="size-3 shrink-0" aria-hidden />
              <span>{guideCopy.headerGuideBtn}</span>
            </button>
          )}
          {actions}
        </div>
      </div>
    </header>
  );
}

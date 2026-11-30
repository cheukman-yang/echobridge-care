"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import type { ReactNode } from 'react';
import Link from 'next/link';
import { Globe, HelpCircle, RotateCcw } from 'lucide-react';
import { useUserLanguage } from '@/contexts/UserLanguageContext';
import type { AiMeta } from '@/lib/aiMeta';
import { stopCareSpeech, stopOutgoingRingtone } from '@/lib/careSpeech';
import {
  getServerGuideVisibleSnapshot,
  isGuideVisibleSnapshot,
  markGuideLanguageSelected,
  setGuideVisible,
  subscribeGuideStore,
} from '@/lib/guideStore';
import { triggerHaptic } from '@/lib/haptics';
import { requestConsultReset, requestHomeHubReset } from '@/lib/homeReset';
import { LOCALE_PRESETS, getLocalePreset } from '@/lib/i18n';
import { getGuideCoachCopy, getSharedUiCopy } from '@/lib/multilingual6Copy';
import type { SupportedLocale } from '@/lib/userLanguage';
import { CareAiModeBadge } from './CareAiModeBadge';
import { UsageGuideModal } from './UsageGuideModal';
import { cx } from './ui';

export type CallStatusTone = 'idle' | 'waiting' | 'live' | 'warning' | 'ended';

const DOT_TONES: Record<CallStatusTone, string> = {
  idle: 'bg-line-strong',
  waiting: 'bg-caution-line',
  live: 'bg-voice',
  warning: 'bg-danger',
  ended: 'bg-line-strong',
};

const DEFAULT_FALLBACK_AI_META: AiMeta = { source: 'fallback', reason: 'not_configured' };
let cachedProbedAiMeta: AiMeta | null = null;
let inFlightAiStatusPromise: Promise<AiMeta | null> | null = null;
let enableProbeInTests = false;

export function resetAiStatusProbeCacheForTests(): void {
  cachedProbedAiMeta = null;
  inFlightAiStatusPromise = null;
}

export function setAiStatusProbeEnabledForTests(enabled: boolean): void {
  enableProbeInTests = enabled;
}

interface CallStatusProps {
  tone: CallStatusTone;
  label: string;
  detail?: string;
}

/** 今の通話の段階を、点と言葉で示す。色だけに頼らない。 */
export function CallStatus({ tone, label, detail }: CallStatusProps) {
  return (
    <p className="flex min-w-0 items-center gap-2 text-sm select-none">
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
  /** 通話の状態。 */
  status?: ReactNode;
  actions?: ReactNode;
  /** 通話中・診察中など、上部の余白をコンパクトにする。 */
  compactOnMobile?: boolean;
  /** 対面診察中など、上部の余白を最小限に圧縮して会話タイムラインを広く取る。 */
  slim?: boolean;
  /** 上部ヘッダーに6言語切替ドロップダウンを表示する（全画面統一表示のためデフォルト true）。 */
  showLocaleSwitcher?: boolean;
  /** 「ガイド」ボタンを表示する（全画面統一表示のためデフォルト true）。 */
  showGuideToggle?: boolean;
  /** 最新の AI 接続状態メタ情報（未指定時は /api/ai-status を軽量確認して表示）。 */
  aiMeta?: AiMeta | null;
  /** AI バッジ・利用ガイドモーダルの言語オーバーライド（海外医師モード時の ja-JP 維持等）。 */
  aiLocaleOverride?: SupportedLocale;
  /** `/consult` 等の別ルートから「リセット（トップへ）」でトップページへ戻す場合のリンク先。 */
  resetHref?: string;
  /** 同ページ内リセット時（例：Step 1〜4 -> Hub）に実行する追加リセットハンドラ。 */
  onReset?: () => void;
}

export function AppHeader({
  status,
  actions,
  compactOnMobile = false,
  slim = false,
  showLocaleSwitcher = true,
  showGuideToggle = true,
  aiMeta,
  aiLocaleOverride,
  resetHref,
  onReset,
}: AppHeaderProps) {
  const { userLocale, setUserLocale } = useUserLanguage();
  const effectiveDisplayLocale = aiLocaleOverride ?? userLocale;
  const activePreset = getLocalePreset(userLocale);
  const guideCopy = getGuideCoachCopy(effectiveDisplayLocale);
  const sharedCopy = getSharedUiCopy(effectiveDisplayLocale);
  const guideVisible = useSyncExternalStore(
    subscribeGuideStore,
    isGuideVisibleSnapshot,
    getServerGuideVisibleSnapshot,
  );
  const effectiveShowGuide = showGuideToggle;
  const canProbeRuntime =
    (process.env.NODE_ENV !== 'test' || enableProbeInTests) && typeof fetch === 'function';
  const [probedAiMeta, setProbedAiMeta] = useState<AiMeta | null>(() => cachedProbedAiMeta);
  const [probeSettled, setProbeSettled] = useState<boolean>(() =>
    Boolean(aiMeta || cachedProbedAiMeta || !canProbeRuntime),
  );
  const [isGuideModalOpen, setIsGuideModalOpen] = useState(false);
  const [isLocaleMenuOpen, setIsLocaleMenuOpen] = useState(false);
  const [dropdownPos, setDropdownPos] = useState<{
    top: number;
    left: number;
    width: number;
  } | null>(null);
  const localeDropdownRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!canProbeRuntime) return;
    if (aiMeta?.source === 'gemini') {
      cachedProbedAiMeta = aiMeta;
      setProbedAiMeta(aiMeta);
      setProbeSettled(true);
      return;
    }
    if (cachedProbedAiMeta) {
      setProbedAiMeta(cachedProbedAiMeta);
      setProbeSettled(true);
      return;
    }
    let cancelled = false;
    if (!inFlightAiStatusPromise) {
      inFlightAiStatusPromise = fetch('/api/ai-status')
        .then((res) => (res.ok ? res.json() : null))
        .then((data: { configured?: unknown; model?: unknown } | null): AiMeta | null => {
          if (!data || typeof data.configured !== 'boolean') return null;
          const resolved: AiMeta = data.configured
            ? {
                source: 'gemini',
                model:
                  typeof data.model === 'string' && data.model.trim()
                    ? data.model.trim()
                    : 'gemini-3.5-flash-lite',
              }
            : DEFAULT_FALLBACK_AI_META;
          cachedProbedAiMeta = resolved;
          return resolved;
        })
        .catch(() => null)
        .finally(() => {
          inFlightAiStatusPromise = null;
        });
    }
    void inFlightAiStatusPromise.then((resolved) => {
      if (cancelled) return;
      if (resolved) setProbedAiMeta(resolved);
      setProbeSettled(true);
    });
    return () => {
      cancelled = true;
    };
  }, [aiMeta, canProbeRuntime]);

  const resolvedAiMeta: AiMeta | null =
    aiMeta && (aiMeta.source === 'gemini' || probedAiMeta?.source !== 'gemini')
      ? aiMeta
      : (probedAiMeta ?? aiMeta ?? null);
  const isCheckingAi = !resolvedAiMeta && !probeSettled;
  const effectiveAiMeta: AiMeta | null = isCheckingAi
    ? null
    : (resolvedAiMeta ?? DEFAULT_FALLBACK_AI_META);

  const handleGlobalResetClick = () => {
    triggerHaptic('tap');
    stopOutgoingRingtone();
    stopCareSpeech();
    requestConsultReset();
    requestHomeHubReset();
    onReset?.();
  };

  const measureDropdownPos = (): { top: number; left: number; width: number } | null => {
    const rect = triggerRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0) return null;
    const width = Math.min(208, Math.max(160, window.innerWidth - 16));
    const left = Math.max(8, Math.min(rect.right - width, window.innerWidth - width - 8));
    const top = Math.min(rect.bottom + 4, Math.max(8, window.innerHeight - 280));
    return { top, left, width };
  };

  useEffect(() => {
    if (!isLocaleMenuOpen) return;
    const updatePos = () => {
      setDropdownPos(measureDropdownPos());
    };
    const handlePointerDown = (event: MouseEvent) => {
      if (
        localeDropdownRef.current &&
        !localeDropdownRef.current.contains(event.target as Node)
      ) {
        setIsLocaleMenuOpen(false);
        setDropdownPos(null);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsLocaleMenuOpen(false);
        setDropdownPos(null);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    window.addEventListener('resize', updatePos);
    window.addEventListener('scroll', updatePos, true);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('resize', updatePos);
      window.removeEventListener('scroll', updatePos, true);
    };
  }, [isLocaleMenuOpen]);

  const resetControlClass =
    'inline-flex min-h-7 shrink-0 items-center gap-1 rounded-md border border-line bg-canvas px-2 py-0.5 text-[11px] font-medium text-ink-2 whitespace-nowrap select-none transition-colors hover:border-line-strong hover:bg-subtle hover:text-ink';

  return (
    <>
      <header className="shrink-0 border-b border-line bg-surface pt-[env(safe-area-inset-top)] select-none">
        <div
          className={cx(
            'mx-auto flex max-w-[1440px] flex-col lg:px-6 tiny:min-h-0 tiny:py-0.5',
            slim ? 'gap-1 px-3 py-1' : 'gap-1.5 px-3.5 py-1.5',
          )}
        >
          {/* 最上段：アプリタイトル ＋ 右端にコンパクトな「リセット（トップへ）」ボタン */}
          <div className="flex items-center justify-between gap-2">
            <p
              className={cx(
                'min-w-0 truncate font-bold tracking-normal text-ink select-none',
                slim || compactOnMobile ? 'text-[13px] sm:text-[14px]' : 'text-[15px]',
              )}
            >
              EchoBridge Care
            </p>
            {resetHref ? (
              <Link
                href={resetHref}
                onClick={handleGlobalResetClick}
                data-testid="header-reset-button"
                className={resetControlClass}
              >
                <RotateCcw className="size-3 shrink-0" aria-hidden />
                <span>{sharedCopy.headerResetTopBtn}</span>
              </Link>
            ) : (
              <button
                type="button"
                onClick={handleGlobalResetClick}
                data-testid="header-reset-button"
                className={resetControlClass}
              >
                <RotateCcw className="size-3 shrink-0" aria-hidden />
                <span>{sharedCopy.headerResetTopBtn}</span>
              </button>
            )}
          </div>

          {/* 2段目（全ページ統一）：AI状態バッジ・ステータス ＋ 言語選択・ガイド・追加操作 */}
          <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
            <div className="flex min-w-0 max-w-full flex-wrap items-center gap-1.5">
              <CareAiModeBadge
                ai={effectiveAiMeta}
                checking={isCheckingAi}
                compact
                localeOverride={effectiveDisplayLocale}
              />
              {status && <div className="min-w-0 max-w-full">{status}</div>}
            </div>

            <div className="ml-auto flex min-w-0 max-w-full flex-wrap items-center justify-end gap-1.5">
              {showLocaleSwitcher && (
                <div
                  ref={localeDropdownRef}
                  data-testid="header-locale-switcher"
                  className="relative"
                >
                  <button
                    ref={triggerRef}
                    type="button"
                    data-testid="header-locale-dropdown-trigger"
                    aria-haspopup="listbox"
                    aria-expanded={isLocaleMenuOpen}
                    aria-label={`Language: ${activePreset.nativeName}`}
                    onClick={() => {
                      triggerHaptic('tap');
                      setIsLocaleMenuOpen((prev) => {
                        const next = !prev;
                        setDropdownPos(next ? measureDropdownPos() : null);
                        return next;
                      });
                    }}
                    className={cx(
                      'inline-flex min-h-8 items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-bold whitespace-nowrap select-none transition-colors sm:px-2.5 sm:text-[12px]',
                      isLocaleMenuOpen
                        ? 'border-voice bg-voice-soft text-voice-strong'
                        : 'border-line-strong bg-canvas text-ink hover:border-voice',
                    )}
                  >
                    <Globe className="size-3.5 shrink-0 text-voice-strong" aria-hidden />
                    <span>{activePreset.nativeName}</span>
                  </button>

                  {isLocaleMenuOpen && (
                    <div
                      role="listbox"
                      aria-label="Select Language"
                      data-testid="header-locale-dropdown-menu"
                      style={
                        dropdownPos
                          ? {
                              top: dropdownPos.top,
                              left: dropdownPos.left,
                              width: dropdownPos.width,
                            }
                          : undefined
                      }
                      className={
                        dropdownPos
                          ? 'fixed z-50 rounded-xl border border-line-strong bg-surface p-1 shadow-lg'
                          : 'absolute left-0 top-full z-50 mt-1 w-48 max-w-[calc(100vw-1rem)] rounded-xl border border-line-strong bg-surface p-1 shadow-lg sm:left-auto sm:right-0'
                      }
                    >
                      {LOCALE_PRESETS.map((preset) => {
                        const active = userLocale === preset.code;
                        return (
                          <button
                            key={preset.code}
                            type="button"
                            role="option"
                            aria-selected={active}
                            data-testid={`header-locale-${preset.code}`}
                            aria-label={`ヘッダー言語切替: ${preset.code} (${preset.nativeName})`}
                            onClick={() => {
                              triggerHaptic('tap');
                              markGuideLanguageSelected();
                              setUserLocale(preset.code);
                              setIsLocaleMenuOpen(false);
                              setDropdownPos(null);
                            }}
                            className={cx(
                              'flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-[12px] font-bold select-none transition-colors',
                              active
                                ? 'bg-voice text-on-voice'
                                : 'text-ink hover:bg-subtle',
                            )}
                          >
                            <span>{preset.nativeName}</span>
                            <span
                              className={cx(
                                'text-[10px] font-medium',
                                active ? 'text-white/90' : 'text-ink-2',
                              )}
                            >
                              {preset.code.split('-')[0].toUpperCase()}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {effectiveShowGuide && (
                <button
                  type="button"
                  data-testid="header-guide-toggle-button"
                  aria-pressed={isGuideModalOpen || guideVisible}
                  onClick={() => {
                    triggerHaptic('tap');
                    setGuideVisible(true);
                    setIsGuideModalOpen(true);
                  }}
                  className={cx(
                    'inline-flex min-h-8 shrink-0 items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-bold whitespace-nowrap select-none transition-colors',
                    isGuideModalOpen
                      ? 'border-voice bg-voice text-on-voice'
                      : guideVisible
                      ? 'border-voice/60 bg-voice-soft text-voice-strong'
                      : 'border-line-strong bg-canvas text-ink-2 hover:border-voice hover:text-ink',
                  )}
                >
                  <HelpCircle className="size-3.5 shrink-0" aria-hidden />
                  <span>{guideCopy.headerGuideBtn}</span>
                </button>
              )}
              {actions}
            </div>
          </div>
        </div>
      </header>

      <UsageGuideModal
        open={isGuideModalOpen}
        onClose={() => setIsGuideModalOpen(false)}
        localeOverride={effectiveDisplayLocale}
      />
    </>
  );
}

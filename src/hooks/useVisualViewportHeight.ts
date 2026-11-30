"use client";

import { useCallback, useEffect, useState } from 'react';
import type { CSSProperties } from 'react';

const NON_TEXT_INPUT_TYPES = new Set([
  'button',
  'checkbox',
  'file',
  'hidden',
  'image',
  'radio',
  'range',
  'reset',
  'submit',
]);

let pendingRaf1: number | null = null;
let pendingRaf2: number | null = null;
let pendingTimers: ReturnType<typeof setTimeout>[] = [];
let pendingFocusRaf: number | null = null;
let pendingFocusTimers: ReturnType<typeof setTimeout>[] = [];

/**
 * ソフトウェアキーボードを開き得る編集可能要素かを判定する。
 */
export function isEditableElement(target: EventTarget | null): target is HTMLElement {
  if (!target || typeof target !== 'object') return false;
  const el = target as HTMLElement;
  if (typeof el.tagName !== 'string') return false;
  const tag = el.tagName.toUpperCase();
  if (tag === 'TEXTAREA' || tag === 'SELECT') return true;
  if (tag === 'INPUT') {
    const inputType = ((el as HTMLInputElement).type || 'text').toLowerCase();
    return !NON_TEXT_INPUT_TYPES.has(inputType);
  }
  return Boolean(el.isContentEditable);
}

/**
 * 保留中の iOS ビューポート復元アニメーションフレーム・タイマーをすべて取り消す。
 */
export function cancelPendingIosViewportRestore(): void {
  if (pendingRaf1 !== null && typeof cancelAnimationFrame === 'function') {
    cancelAnimationFrame(pendingRaf1);
  }
  pendingRaf1 = null;

  if (pendingRaf2 !== null && typeof cancelAnimationFrame === 'function') {
    cancelAnimationFrame(pendingRaf2);
  }
  pendingRaf2 = null;

  for (const timer of pendingTimers) {
    clearTimeout(timer);
  }
  pendingTimers = [];
}

/**
 * 保留中のフォーカス追従スクロール（rAF / タイマー）をすべて取り消す。
 */
export function cancelPendingFocusScroll(): void {
  if (pendingFocusRaf !== null && typeof cancelAnimationFrame === 'function') {
    cancelAnimationFrame(pendingFocusRaf);
  }
  pendingFocusRaf = null;

  for (const timer of pendingFocusTimers) {
    clearTimeout(timer);
  }
  pendingFocusTimers = [];
}

/**
 * フォーカス中／ソフトウェアキーボード表示中のみ、入力欄を画面中央へスクロールできるよう
 * ページ・モーダル下部に一時的な余白（--eb-kb-pad）を確保する。
 */
export function setKeyboardBottomPadding(padPx?: number): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const resolvedPad =
    padPx && padPx > 0
      ? Math.round(padPx)
      : Math.max(Math.round((window.innerHeight || 667) * 0.45), 280);
  document.documentElement.dataset.ebKbPad = 'active';
  document.documentElement.style.setProperty('--eb-kb-pad', `${resolvedPad}px`);
}

/**
 * フォーカスされた <input> / <textarea> がソフトウェアキーボードに隠れないよう、
 * 画面中央（キーボード上側）へ自動でスクロール追従させる。
 */
export function scrollFocusedEditableIntoView(
  target: HTMLElement,
  options?: { force?: boolean },
): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  cancelPendingFocusScroll();

  const doScroll = () => {
    if (!target.isConnected || document.activeElement !== target) return;

    const isInDockScreen = Boolean(target.closest('.eb-viewport-dock-screen'));
    const vv = window.visualViewport;
    const visibleH = vv && vv.height > 0 ? vv.height : window.innerHeight || 0;
    const rect = target.getBoundingClientRect();

    if (!isInDockScreen) {
      if (
        options?.force ||
        rect.bottom > visibleH - 20 ||
        rect.top < 16 ||
        rect.top > visibleH * 0.65
      ) {
        try {
          target.scrollIntoView?.({ behavior: 'smooth', block: 'center' });
        } catch {
          // ignore in jsdom
        }
      }
      return;
    }

    if (rect.bottom > visibleH - 8 || rect.top < 8) {
      try {
        target.scrollIntoView?.({ behavior: 'smooth', block: 'center' });
      } catch {
        // ignore in jsdom
      }
    }
    if (vv && vv.offsetTop > 0) {
      try {
        window.scrollTo(0, 0);
      } catch {
        // ignore in jsdom
      }
    }
  };

  if (typeof requestAnimationFrame === 'function') {
    pendingFocusRaf = requestAnimationFrame(() => {
      pendingFocusRaf = null;
      doScroll();
    });
  } else {
    doScroll();
  }

  for (const delayMs of [150, 320]) {
    const timer = setTimeout(() => {
      doScroll();
    }, delayMs);
    pendingFocusTimers.push(timer);
  }
}

/**
 * キーボード非表示時の全画面高さ（--eb-full-vh）を visualViewport / innerHeight に同期する。
 */
export function syncFullViewportHeightVar(): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const innerH = window.innerHeight || 0;
  const vv = window.visualViewport;
  const vvH = vv?.height || 0;

  if (!vv || innerH - vvH <= 100) {
    const fullH = Math.round(vvH > 0 ? vvH : innerH);
    if (fullH > 0) {
      document.documentElement.style.setProperty('--eb-full-vh', `${fullH}px`);
    }
  }
}

function resetScrollTop(): void {
  try {
    window.scrollTo(0, 0);
  } catch {
    // ignore in jsdom
  }
  if (document.documentElement) {
    document.documentElement.scrollTop = 0;
  }
  if (document.body) {
    document.body.scrollTop = 0;
  }
}

function applyImmediateReset(skipScroll: boolean): void {
  const root = document.documentElement;
  if (!root) return;

  cancelPendingFocusScroll();
  delete root.dataset.ebKeyboard;
  delete root.dataset.ebKbPad;
  root.style.removeProperty('--eb-vvh');
  root.style.removeProperty('--eb-kb-pad');

  const vv = window.visualViewport;
  const innerH = window.innerHeight || 0;
  const vvH = vv?.height || 0;
  const fullH = Math.round(vv && vvH > 0 && innerH - vvH <= 100 ? vvH : innerH);
  if (fullH > 0) {
    root.style.setProperty('--eb-full-vh', `${fullH}px`);
  }

  if (!skipScroll) {
    resetScrollTop();
  }

  const shell = document.querySelector<HTMLElement>('[data-testid="mobile-app-shell"]');
  const dock = document.querySelector<HTMLElement>('.eb-viewport-dock-screen');
  if (shell) void shell.offsetHeight;
  if (dock) void dock.offsetHeight;
  void root.offsetHeight;
}

/**
 * iOS Safari でソフトウェアキーボードを閉じた直後に残る下部空白・スクロールずれを
 * 即時リセット＋次フレーム再描画＋アニメーション完了確認の多段処理で解消する。
 */
export function restoreIosViewportLayout(options?: { deferScroll?: boolean }): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  cancelPendingIosViewportRestore();
  applyImmediateReset(Boolean(options?.deferScroll));

  if (typeof requestAnimationFrame === 'function') {
    pendingRaf1 = requestAnimationFrame(() => {
      pendingRaf1 = null;
      if (isEditableElement(document.activeElement)) return;

      applyImmediateReset(false);

      const shell = document.querySelector<HTMLElement>('[data-testid="mobile-app-shell"]');
      const ih = Math.round(window.innerHeight || 0);
      if (shell && ih > 0) {
        shell.style.minHeight = `${ih}px`;
        void shell.offsetHeight;
      }

      pendingRaf2 = requestAnimationFrame(() => {
        pendingRaf2 = null;
        if (shell) {
          shell.style.minHeight = '';
          void shell.offsetHeight;
        }
        if (!isEditableElement(document.activeElement)) {
          resetScrollTop();
        }
      });
    });
  }

  for (const delayMs of [80, 250]) {
    const timer = setTimeout(() => {
      if (isEditableElement(document.activeElement)) return;
      applyImmediateReset(false);
    }, delayMs);
    pendingTimers.push(timer);
  }
}

/**
 * iOS Chrome / Safari において仮想キーボード表示状態を検知し、
 * 送信後やフォーカス解除でキーボードが閉じた直後に下部余白・スクロールずれを残さないためのフック。
 */
export function useVisualViewportHeight(active: boolean): {
  viewportStyle: CSSProperties | undefined;
  isKeyboardOpen: boolean;
  resetViewportScroll: () => void;
} {
  const [isKeyboardOpen, setIsKeyboardOpen] = useState(false);

  const resetViewportScroll = useCallback(() => {
    restoreIosViewportLayout();
    setIsKeyboardOpen(false);
  }, []);

  useEffect(() => {
    if (!active || typeof window === 'undefined') {
      setIsKeyboardOpen(false);
      return;
    }

    const vv = window.visualViewport;
    if (!vv) {
      return;
    }

    const syncViewport = () => {
      const innerH = window.innerHeight || 0;
      const vvH = vv.height || 0;
      if (vvH <= 0 || innerH <= 0) return;

      const keyboardVisible = innerH - vvH > 100 && isEditableElement(document.activeElement);
      setIsKeyboardOpen(keyboardVisible);
    };

    syncViewport();
    vv.addEventListener('resize', syncViewport);
    return () => {
      vv.removeEventListener('resize', syncViewport);
    };
  }, [active]);

  return {
    viewportStyle: undefined,
    isKeyboardOpen: active && isKeyboardOpen,
    resetViewportScroll,
  };
}

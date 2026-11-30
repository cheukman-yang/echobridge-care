"use client";

import { useEffect, useRef } from 'react';
import {
  cancelPendingFocusScroll,
  cancelPendingIosViewportRestore,
  isEditableElement,
  restoreIosViewportLayout,
  scrollFocusedEditableIntoView,
  setKeyboardBottomPadding,
  syncFullViewportHeightVar,
} from '@/hooks/useVisualViewportHeight';

/**
 * アプリ全体の任意の <input> / <textarea> / <select> における
 * iOS Safari ソフトウェアキーボード収納時の下部空白・ビューポートずれを一括復元するグローバルガード。
 */
export function IosViewportGuard(): null {
  const wasKeyboardOpenRef = useRef(false);
  const hadEditableFocusRef = useRef(false);
  const lastFocusOutAtRef = useRef(0);
  const pointerDownInteractiveRef = useRef(false);
  const pointerResetTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof document === 'undefined') return;

    syncFullViewportHeightVar();

    const clearPointerInteractive = () => {
      if (pointerResetTimerRef.current) {
        clearTimeout(pointerResetTimerRef.current);
        pointerResetTimerRef.current = null;
      }
      pointerDownInteractiveRef.current = false;
    };

    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as Element | null;
      const isInteractive =
        Boolean(target && typeof target.closest === 'function') &&
        Boolean(target!.closest('button, a, label, summary, [role="button"]'));
      if (!isInteractive) {
        clearPointerInteractive();
        return;
      }

      if (pointerResetTimerRef.current) {
        clearTimeout(pointerResetTimerRef.current);
      }
      pointerDownInteractiveRef.current = true;
      pointerResetTimerRef.current = setTimeout(() => {
        pointerDownInteractiveRef.current = false;
        pointerResetTimerRef.current = null;
      }, 400);
    };

    const syncVisualViewport = () => {
      const vv = window.visualViewport;
      if (!vv) return;

      const innerH = Math.round(window.innerHeight || 0);
      const vvH = Math.round(vv.height || 0);
      if (innerH <= 0 || vvH <= 0) return;

      const activeEditable = isEditableElement(document.activeElement);
      const heightDelta = innerH - vvH;

      if (activeEditable && heightDelta > 100) {
        wasKeyboardOpenRef.current = true;
        document.documentElement.dataset.ebKeyboard = 'open';
        document.documentElement.style.setProperty('--eb-vvh', `${vvH}px`);
        setKeyboardBottomPadding(heightDelta + 96);
        if (vv.offsetTop > 0 && document.querySelector('.eb-viewport-dock-screen')) {
          try {
            window.scrollTo(0, 0);
          } catch {
            // ignore in jsdom
          }
        }
        if (isEditableElement(document.activeElement)) {
          scrollFocusedEditableIntoView(document.activeElement, { force: false });
        }
        return;
      }

      cancelPendingFocusScroll();
      delete document.documentElement.dataset.ebKeyboard;
      delete document.documentElement.dataset.ebKbPad;
      document.documentElement.style.removeProperty('--eb-vvh');
      document.documentElement.style.removeProperty('--eb-kb-pad');

      if (heightDelta <= 100) {
        document.documentElement.style.setProperty('--eb-full-vh', `${vvH}px`);
      }

      const cameFromKeyboard =
        wasKeyboardOpenRef.current ||
        hadEditableFocusRef.current ||
        Date.now() - lastFocusOutAtRef.current < 1000 ||
        vv.offsetTop > 0;

      if (cameFromKeyboard && (!activeEditable || heightDelta <= 100)) {
        if (heightDelta <= 100) {
          wasKeyboardOpenRef.current = false;
          hadEditableFocusRef.current = false;
        }
        restoreIosViewportLayout();
      }
    };

    const handleFocusIn = (event: FocusEvent) => {
      if (!isEditableElement(event.target)) return;
      cancelPendingIosViewportRestore();
      hadEditableFocusRef.current = true;
      if (!event.target.closest('.eb-viewport-dock-screen')) {
        setKeyboardBottomPadding();
      }
      syncVisualViewport();
      scrollFocusedEditableIntoView(event.target, { force: true });
    };

    const handleFocusOut = (event: FocusEvent) => {
      if (!isEditableElement(event.target)) return;
      if (isEditableElement(event.relatedTarget)) return;

      cancelPendingFocusScroll();
      delete document.documentElement.dataset.ebKbPad;
      document.documentElement.style.removeProperty('--eb-kb-pad');
      lastFocusOutAtRef.current = Date.now();
      restoreIosViewportLayout({ deferScroll: pointerDownInteractiveRef.current });
    };

    const handleVisualViewportScroll = () => {
      const vv = window.visualViewport;
      if (!vv || vv.offsetTop <= 0) return;

      const hasDockScreen = Boolean(document.querySelector('.eb-viewport-dock-screen'));
      const recentlyBlurred =
        !isEditableElement(document.activeElement) &&
        (wasKeyboardOpenRef.current || Date.now() - lastFocusOutAtRef.current < 1000);

      if (hasDockScreen || recentlyBlurred) {
        try {
          window.scrollTo(0, 0);
        } catch {
          // ignore in jsdom
        }
      }
    };

    const handleWindowResize = () => {
      if (document.documentElement.dataset.ebKeyboard !== 'open') {
        syncFullViewportHeightVar();
      }
    };

    const handleOrientationChange = () => {
      restoreIosViewportLayout();
    };

    document.addEventListener('pointerdown', handlePointerDown, true);
    document.addEventListener('pointerup', clearPointerInteractive, true);
    document.addEventListener('pointercancel', clearPointerInteractive, true);
    document.addEventListener('focusin', handleFocusIn, true);
    document.addEventListener('focusout', handleFocusOut, true);
    window.visualViewport?.addEventListener('resize', syncVisualViewport);
    window.visualViewport?.addEventListener('scroll', handleVisualViewportScroll);
    window.addEventListener('resize', handleWindowResize);
    window.addEventListener('orientationchange', handleOrientationChange);

    return () => {
      document.removeEventListener('pointerdown', handlePointerDown, true);
      document.removeEventListener('pointerup', clearPointerInteractive, true);
      document.removeEventListener('pointercancel', clearPointerInteractive, true);
      document.removeEventListener('focusin', handleFocusIn, true);
      document.removeEventListener('focusout', handleFocusOut, true);
      window.visualViewport?.removeEventListener('resize', syncVisualViewport);
      window.visualViewport?.removeEventListener('scroll', handleVisualViewportScroll);
      window.removeEventListener('resize', handleWindowResize);
      window.removeEventListener('orientationchange', handleOrientationChange);
      clearPointerInteractive();
      cancelPendingFocusScroll();
      cancelPendingIosViewportRestore();
    };
  }, []);

  return null;
}

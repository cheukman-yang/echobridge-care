"use client";

import { useEffect } from 'react';
import { AlertCircle, X } from 'lucide-react';

interface ValidationToastProps {
  message: string | null;
  onDismiss: () => void;
  testId?: string;
}

/**
 * 必須項目が未入力のまま「次へ」等を押した際に画面上部へ表示する高視認性トースト通知。
 */
export function ValidationToast({
  message,
  onDismiss,
  testId = 'validation-toast',
}: ValidationToastProps) {
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => {
      onDismiss();
    }, 5000);
    return () => clearTimeout(timer);
  }, [message, onDismiss]);

  if (!message) return null;

  return (
    <div
      role="alert"
      aria-live="assertive"
      data-testid={testId}
      className="fixed top-4 right-4 left-4 z-50 mx-auto flex max-w-md items-start gap-2.5 rounded-xl border-2 border-danger bg-danger px-4 py-3 text-white shadow-lg"
    >
      <AlertCircle className="mt-0.5 size-5 shrink-0" aria-hidden />
      <p className="min-w-0 flex-1 text-[13px] font-bold leading-snug">{message}</p>
      <button
        type="button"
        data-testid={`${testId}-dismiss`}
        aria-label="Close"
        onClick={onDismiss}
        className="rounded-md p-0.5 text-white/90 hover:bg-white/20 hover:text-white"
      >
        <X className="size-4" aria-hidden />
      </button>
    </div>
  );
}

/**
 * 最初の未入力フィールドまでスムーズにスクロールし、フォーカスを当てるヘルパー。
 */
export function focusAndScrollToElement(el: HTMLElement | null): void {
  if (!el) return;
  try {
    if (typeof el.scrollIntoView === 'function') {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  } catch {
    // ignore in test DOM
  }
  try {
    if (typeof el.focus === 'function') {
      el.focus({ preventScroll: true });
    }
  } catch {
    // ignore focus errors
  }
}

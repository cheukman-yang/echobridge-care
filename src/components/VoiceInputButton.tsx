"use client";

import type { PointerEventHandler } from 'react';
import { LoaderCircle, Mic, Square } from 'lucide-react';
import type { VoiceInputStatus } from '@/hooks/useCareVoiceInput';
import { getVoiceInputUiCopy } from '@/lib/multilingual6Copy';
import type { SupportedLocale } from '@/lib/userLanguage';
import { buttonClass, cx } from './ui';

interface VoiceInputButtonProps {
  status: VoiceInputStatus;
  uiLocale: SupportedLocale;
  disabled?: boolean;
  compact?: boolean;
  className?: string;
  testId?: string;
  onPointerDown?: PointerEventHandler<HTMLButtonElement>;
  onPointerUp?: PointerEventHandler<HTMLButtonElement>;
  onPointerCancel?: PointerEventHandler<HTMLButtonElement>;
  onClick?: () => void;
}

/**
 * タップ切替・600ms以上長押し（Push-to-Talk）対応のアクセシブルな音声入力ボタン。
 */
export function VoiceInputButton({
  status,
  uiLocale,
  disabled = false,
  compact = false,
  className,
  testId,
  onPointerDown,
  onPointerUp,
  onPointerCancel,
  onClick,
}: VoiceInputButtonProps) {
  const copy = getVoiceInputUiCopy(uiLocale);
  const isRecording = status === 'recording';
  const isTranscribing = status === 'transcribing';

  const label = isTranscribing
    ? copy.transcribingLabel
    : isRecording
    ? copy.stopLabel
    : copy.startLabel;

  const ariaLabel = isTranscribing
    ? copy.ariaTranscribing
    : isRecording
    ? copy.ariaStop
    : copy.ariaStart;

  return (
    <button
      type="button"
      data-testid={testId}
      data-voice-status={status}
      disabled={disabled || isTranscribing}
      aria-pressed={isRecording}
      aria-busy={isTranscribing}
      aria-label={ariaLabel}
      onPointerDown={onPointerDown}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerCancel}
      onClick={onClick}
      className={buttonClass(
        isRecording ? 'danger' : 'secondary',
        'md',
        cx(
          'touch-none select-none whitespace-nowrap transition-all',
          compact ? 'min-h-9 px-2 text-[12px]' : 'min-h-9 px-3 text-[12px]',
          isRecording && 'ring-2 ring-danger/40',
          className,
        ),
      )}
    >
      {isTranscribing ? (
        <LoaderCircle className="size-3.5 shrink-0 animate-spin" aria-hidden />
      ) : isRecording ? (
        <span className="inline-flex items-center gap-1" aria-hidden>
          <span className="size-2 rounded-full bg-white animate-pulse" />
          <Square className="size-3 shrink-0" />
        </span>
      ) : (
        <Mic className="size-3.5 shrink-0" aria-hidden />
      )}
      <span>{label}</span>
    </button>
  );
}

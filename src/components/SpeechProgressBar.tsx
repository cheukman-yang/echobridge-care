"use client";

import { Volume2 } from 'lucide-react';
import { cx } from './ui';

interface SpeechProgressBarProps {
  label: string;
  progress: number;
  testId?: string;
  barTestId?: string;
  className?: string;
}

/**
 * TTS 音声再生の進行度（0%〜100%）を視覚的に示すコンパクトな進捗バー。
 */
export function SpeechProgressBar({
  label,
  progress,
  testId = 'speech-progress-container',
  barTestId = 'speech-progress-bar',
  className,
}: SpeechProgressBarProps) {
  const clamped = Math.max(0, Math.min(100, Math.round(progress)));

  return (
    <div
      data-testid={testId}
      className={cx(
        'space-y-1 rounded-lg border border-voice/30 bg-voice-soft/65 px-2.5 py-1.5',
        className,
      )}
    >
      <div className="flex items-center justify-between gap-2 text-[11px] font-bold text-voice-strong">
        <span className="flex min-w-0 items-center gap-1.5">
          <Volume2 className="size-3.5 shrink-0 animate-pulse text-voice" aria-hidden />
          <span className="truncate">{label}</span>
        </span>
        <span className="shrink-0 tabular-nums">{clamped}%</span>
      </div>
      <div
        role="progressbar"
        data-testid={barTestId}
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={clamped}
        className="h-1.5 w-full overflow-hidden rounded-full bg-surface"
      >
        <div
          className="h-full rounded-full bg-voice transition-[width] duration-100 ease-linear"
          style={{ width: `${clamped}%` }}
        />
      </div>
    </div>
  );
}

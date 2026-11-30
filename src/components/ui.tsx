import type { ReactNode } from 'react';
import { AlertTriangle, Info } from 'lucide-react';

/** 偽の値を除いてクラス名をつなぐ。 */
export function cx(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(' ');
}

export type ButtonVariant = 'primary' | 'accent' | 'guidePulse' | 'secondary' | 'danger' | 'quiet';
type ButtonSize = 'sm' | 'md' | 'lg';

export const ACTION_CUE_CLASS = 'animate-action-cue';

/** 今まさに押すべきCTAボタンに穏やかなリング光彩クラスを付与する（激しい点滅なし）。 */
export function actionCueClass(active: boolean): string {
  return active ? ACTION_CUE_CLASS : '';
}

/** 現在操作すべきステップカードに穏やかなスポットライト光彩枠を付与し、完了/待機カードは控えめにする。 */
export function spotlightCardClass(state: 'active' | 'muted' | 'default'): string {
  if (state === 'active') return 'eb-spotlight-active ring-2 ring-teal-400/25';
  if (state === 'muted') return 'eb-spotlight-muted bg-surface/90';
  return '';
}

const BUTTON_BASE =
  'inline-flex items-center justify-center rounded-lg font-bold select-none transition-all duration-150 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-teal-400/50 disabled:cursor-not-allowed';

const BUTTON_VARIANTS: Record<ButtonVariant, string> = {
  primary:
    'bg-voice text-on-voice shadow-sm ring-2 ring-teal-500/20 hover:bg-voice-strong hover:shadow hover:ring-4 hover:ring-teal-300/45 active:scale-[0.99] disabled:bg-subtle disabled:text-ink-2 disabled:shadow-none disabled:ring-0',
  accent:
    'border-2 border-voice bg-voice-soft text-voice-strong shadow-xs hover:bg-voice hover:text-on-voice hover:ring-3 hover:ring-teal-300/50 active:scale-[0.99] disabled:border-line disabled:bg-surface disabled:text-ink-2 disabled:shadow-none',
  guidePulse:
    'border-2 border-emerald-300 bg-emerald-600 text-white shadow-md hover:bg-emerald-700 active:scale-[0.99] ring-4 ring-emerald-300/80 ring-offset-1 ring-offset-surface animate-action-cue eb-guide-pulse disabled:border-line disabled:bg-subtle disabled:text-ink-2 disabled:shadow-none disabled:ring-0',
  secondary:
    'border border-line-strong bg-surface text-ink hover:border-voice/50 hover:bg-subtle disabled:border-line disabled:text-ink-2 disabled:hover:bg-surface',
  danger:
    'bg-danger text-white shadow-xs hover:bg-danger-strong disabled:bg-subtle disabled:text-ink-2 disabled:shadow-none',
  quiet: 'text-voice hover:bg-voice-soft disabled:text-ink-2 disabled:hover:bg-transparent',
};

// どちらも44px以上。指の大きさと、手の動きに制約がある人の押しやすさに合わせる。
const BUTTON_SIZES: Record<ButtonSize, string> = {
  sm: 'min-h-9 gap-1.5 px-2 py-1 text-xs',
  md: 'min-h-11 gap-2 px-4 text-[15px]',
  lg: 'min-h-13 gap-2 px-6 text-base',
};

export function buttonClass(
  variant: ButtonVariant = 'secondary',
  size: ButtonSize = 'md',
  extra?: string,
): string {
  return cx(BUTTON_BASE, BUTTON_VARIANTS[variant], BUTTON_SIZES[size], extra);
}

type NoticeTone = 'caution' | 'danger' | 'neutral';

const NOTICE_TONES: Record<NoticeTone, string> = {
  caution: 'border-caution-line bg-caution-soft text-caution',
  danger: 'border-danger/40 bg-danger-soft text-danger-strong',
  neutral: 'border-line bg-surface text-ink-2',
};

interface NoticeProps {
  tone?: NoticeTone;
  title?: ReactNode;
  children?: ReactNode;
  role?: 'alert' | 'status';
  live?: boolean;
  testId?: string;
  className?: string;
}

/** 注意や失敗を、操作の近くで伝える枠。理由と次にできることを書く。 */
export function Notice({
  tone = 'caution',
  title,
  children,
  role,
  live,
  testId,
  className,
}: NoticeProps) {
  const Icon = tone === 'neutral' ? Info : AlertTriangle;
  return (
    <div
      role={role}
      aria-live={live ? 'polite' : undefined}
      data-testid={testId}
      className={cx(
        'flex items-start gap-2.5 rounded-lg border px-3.5 py-2.5 text-sm leading-relaxed select-none',
        NOTICE_TONES[tone],
        className,
      )}
    >
      <Icon className="mt-0.5 size-4 shrink-0" aria-hidden />
      <div className="min-w-0 text-pretty">
        {title && <p className="font-bold">{title}</p>}
        {children}
      </div>
    </div>
  );
}

/** 見出しと補足を持つ区切り。画面の中の段落の役割を示す。 */
export function SectionHeading({
  id,
  children,
  hint,
}: {
  id?: string;
  children: ReactNode;
  hint?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 select-none">
      <h2 id={id} className="text-[15px] font-bold text-ink select-none">
        {children}
      </h2>
      {hint && <p className="text-[13px] text-ink-2 select-none">{hint}</p>}
    </div>
  );
}

/** フォーム項目の「必須 / 任意」を統一スタイルで明示するバッジ。 */
export function FieldBadge({
  required,
  label,
}: {
  required: boolean;
  label: string;
}) {
  return (
    <span
      className={cx(
        'inline-flex shrink-0 items-center rounded-md px-1.5 py-0.5 text-[11px] font-bold leading-none select-none',
        required
          ? 'border border-danger/35 bg-danger-soft text-danger'
          : 'border border-line-strong bg-subtle text-ink-2',
      )}
    >
      {label}
    </span>
  );
}

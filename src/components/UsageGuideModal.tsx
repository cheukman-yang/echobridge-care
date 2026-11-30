"use client";

import { useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { ArrowRight, BookOpen, ShieldCheck, X } from 'lucide-react';
import { useUserLanguage } from '@/contexts/UserLanguageContext';
import { CONSULT_PATH } from '@/lib/careTypes';
import { triggerHaptic } from '@/lib/haptics';
import { requestConsultReset, requestHomeWizardJump } from '@/lib/homeReset';
import { getUsageGuideModalCopy } from '@/lib/multilingual6Copy';
import type { UsageGuideJumpTarget } from '@/lib/multilingual6Copy';
import type { SupportedLocale } from '@/lib/userLanguage';
import { buttonClass } from './ui';

interface UsageGuideModalProps {
  open: boolean;
  onClose: () => void;
  localeOverride?: SupportedLocale;
}

export function UsageGuideModal({ open, onClose, localeOverride }: UsageGuideModalProps) {
  const { userLocale } = useUserLanguage();
  const copy = getUsageGuideModalCopy(localeOverride ?? userLocale);
  const router = useRouter();
  const pathname = usePathname();

  const handleJumpToStep = (target: UsageGuideJumpTarget) => {
    triggerHaptic('step');
    onClose();
    if (target === 'consult') {
      requestConsultReset();
      if (pathname !== CONSULT_PATH) {
        router.push(CONSULT_PATH);
      }
      return;
    }
    const stepNum = target === 'step0' ? 0 : target === 'step1' ? 1 : 3;
    requestHomeWizardJump(stepNum);
    if (pathname !== '/') {
      router.push(`/?step=${stepNum}`);
    }
  };

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="usage-guide-modal-title"
      data-testid="usage-guide-modal"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          triggerHaptic('tap');
          onClose();
        }
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-3 backdrop-blur-[1px] select-none"
    >
      <div className="flex max-h-[86svh] w-full max-w-md flex-col overflow-hidden rounded-2xl border border-line-strong bg-surface shadow-2xl">
        <div className="flex items-start justify-between gap-2 border-b border-line bg-voice-soft/55 px-4 py-3">
          <div className="min-w-0 space-y-0.5">
            <p className="inline-flex items-center gap-1.5 text-[11px] font-bold text-voice-strong">
              <BookOpen className="size-3.5 shrink-0" aria-hidden />
              <span>EchoBridge Care Guide</span>
            </p>
            <h2
              id="usage-guide-modal-title"
              className="text-[16px] font-bold leading-snug text-ink"
            >
              {copy.modalTitle}
            </h2>
            <p className="text-[12px] leading-snug text-ink-2">{copy.modalSubtitle}</p>
          </div>
          <button
            type="button"
            data-testid="usage-guide-modal-close"
            aria-label={copy.closeBtn}
            onClick={() => {
              triggerHaptic('tap');
              onClose();
            }}
            className="inline-flex size-8 shrink-0 items-center justify-center rounded-full border border-line-strong bg-surface text-ink hover:border-voice hover:bg-subtle"
          >
            <X className="size-4" aria-hidden />
          </button>
        </div>

        <div className="min-h-0 flex-1 space-y-2.5 overflow-y-auto px-4 py-3.5">
          {copy.steps.map((step) => (
            <section
              key={step.stepLabel}
              className="space-y-1.5 rounded-xl border border-line bg-canvas p-3"
            >
              <div className="flex items-center gap-2">
                <span className="inline-flex shrink-0 items-center rounded-full bg-voice px-2 py-0.5 text-[11px] font-bold text-on-voice">
                  {step.stepLabel}
                </span>
                <h3 className="text-[13px] font-bold leading-snug text-ink">{step.title}</h3>
              </div>
              <p className="text-[12px] leading-relaxed text-ink-2">{step.description}</p>
              <button
                type="button"
                data-testid={`usage-guide-jump-${step.jumpTarget}`}
                onClick={() => handleJumpToStep(step.jumpTarget)}
                className={buttonClass(
                  'secondary',
                  'md',
                  'mt-1 min-h-8 w-full justify-between border-voice/40 px-3 py-1.5 text-[12px] text-voice-strong hover:border-voice hover:bg-voice-soft',
                )}
              >
                <span>{step.actionBtnLabel}</span>
                <ArrowRight className="size-3.5 shrink-0" aria-hidden />
              </button>
            </section>
          ))}

          <div className="flex items-start gap-2 rounded-xl border border-voice/35 bg-voice-soft/60 px-3 py-2 text-[11px] leading-relaxed text-voice-strong">
            <ShieldCheck className="mt-0.5 size-4 shrink-0" aria-hidden />
            <span>{copy.privacyNote}</span>
          </div>
        </div>

        <div className="border-t border-line bg-surface px-4 py-2.5">
          <button
            type="button"
            data-testid="usage-guide-modal-bottom-close"
            onClick={() => {
              triggerHaptic('tap');
              onClose();
            }}
            className={buttonClass('primary', 'md', 'min-h-10 w-full text-[13px]')}
          >
            {copy.closeBtn}
          </button>
        </div>
      </div>
    </div>
  );
}

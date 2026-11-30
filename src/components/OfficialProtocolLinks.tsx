"use client";

import { ExternalLink, FileText } from 'lucide-react';
import { useUserLanguage } from '@/contexts/UserLanguageContext';
import { getPhase1Copy } from '@/lib/i18n';
import {
  FDMA_GUIDE_PDF_HREF,
  FDMA_OFFICIAL_PAGE_URL,
  FDMA_PHONE_PDF_HREF,
} from '@/lib/triage/types';

interface OfficialProtocolLinksProps {
  testIdPrefix?: string;
  compact?: boolean;
}

/**
 * 総務省消防庁『緊急度判定プロトコル Ver.3（家庭自己判断／電話相談）』の
 * 同梱公式PDF（public/protocols/）および消防庁公式ページへの参照リンク群。
 */
export function OfficialProtocolLinks({
  testIdPrefix = 'official-protocol',
  compact = false,
}: OfficialProtocolLinksProps) {
  const { userLocale } = useUserLanguage();
  const copy = getPhase1Copy(userLocale);

  const linkClass =
    'inline-flex items-center gap-1.5 rounded-lg border border-line-strong bg-canvas px-2.5 py-1.5 text-[11px] font-bold text-voice-strong transition-colors hover:border-voice hover:bg-voice-soft';

  return (
    <div className="space-y-1.5 border-t border-line pt-2" data-testid={`${testIdPrefix}-links`}>
      {!compact && (
        <p className="text-[11px] font-bold text-ink-2">{copy.sourceReferencesHeading}</p>
      )}
      <div className="flex flex-wrap gap-1.5">
        <a
          href={FDMA_GUIDE_PDF_HREF}
          target="_blank"
          rel="noopener noreferrer"
          data-testid={`${testIdPrefix}-pdf-guide`}
          className={linkClass}
        >
          <FileText className="size-3.5 shrink-0" aria-hidden />
          <span>{copy.sourcePdfGuideLabel}</span>
        </a>
        <a
          href={FDMA_PHONE_PDF_HREF}
          target="_blank"
          rel="noopener noreferrer"
          data-testid={`${testIdPrefix}-pdf-phone`}
          className={linkClass}
        >
          <FileText className="size-3.5 shrink-0" aria-hidden />
          <span>{copy.sourcePdfPhoneLabel}</span>
        </a>
        <a
          href={FDMA_OFFICIAL_PAGE_URL}
          target="_blank"
          rel="noopener noreferrer"
          data-testid={`${testIdPrefix}-official-page`}
          className={linkClass}
        >
          <ExternalLink className="size-3.5 shrink-0" aria-hidden />
          <span>{copy.sourceOfficialPageLabel}</span>
        </a>
      </div>
    </div>
  );
}

import { addDays, isValidDate } from '../appointment';
import type { SandboxTurn } from '../careTypes';
import type { SupportedLocale } from '../userLanguage';

export interface ReminderRequestPayload {
  patientEmail: string;
  ccEmail?: string;
  userLocale: SupportedLocale;
  clinicName: string;
  clinicNameEn?: string;
  clinicAddress: string;
  clinicPhone?: string;
  appointmentDate: string | null;
  appointmentTime: string | null;
  departmentLabel?: string;
  symptomsSummary: string;
  originLocation?: string;
  turns: SandboxTurn[];
  appBaseUrl?: string;
}

export interface EmailPreviewData {
  from: string;
  to: string;
  cc?: string;
  subject: string;
  appointmentDateTimeLabel: string;
  clinicName: string;
  clinicAddress: string;
  mapsDirectionsUrl: string;
  step5DirectUrl: string;
  bilingualSummary: {
    ja: string;
    user: string;
    userLocale: SupportedLocale;
  };
  checklistItems: Array<{
    id: string;
    ja: string;
    user: string;
  }>;
  transcriptLines: Array<{
    speakerJa: string;
    speakerUser: string;
    textJa: string;
    textUser?: string;
  }>;
  plainTextBody: string;
  htmlBody: string;
}

export interface SendReminderResult {
  deliveryMode: 'gmail_api' | 'preview_fallback';
  messageId: string;
  sentAt: string;
  preview: EmailPreviewData;
  fallbackReason?: string;
}

export interface ComputedReminderSchedule {
  scheduledAtIso: string;
  scheduledEpochSeconds: number;
  isImmediateFallback: boolean;
  preDayDateJst: string | null;
  displayLabelJa: string;
  displayLabelEn: string;
}

export interface ScheduledReminderJob {
  jobId: string;
  taskName: string;
  scheduleSource: 'cloud_tasks' | 'in_memory_fallback';
  status: 'scheduled' | 'executed';
  schedule: ComputedReminderSchedule;
  payload: ReminderRequestPayload;
  createdAt: string;
  executedAt?: string;
}

/**
 * 予約日の「前日 18:00 (JST / +09:00)」の送信予定時刻を算出する。
 * - 当日予約・直前予約などで既に前日18:00を過ぎている場合（または日付未定の場合）は
 *   現在時刻の「1分後」へ自動フォールバックする。
 */
export function computeReminderScheduleTime(
  appointmentDate: string | null | undefined,
  now: Date = new Date(),
): ComputedReminderSchedule {
  const nowMs = now.getTime();
  const oneMinuteLaterMs = nowMs + 60_000;

  if (appointmentDate && isValidDate(appointmentDate)) {
    const prevDateJst = addDays(appointmentDate, -1);
    const targetIsoJst = `${prevDateJst}T18:00:00+09:00`;
    const targetMs = Date.parse(targetIsoJst);

    if (Number.isFinite(targetMs) && targetMs > nowMs) {
      return {
        scheduledAtIso: new Date(targetMs).toISOString(),
        scheduledEpochSeconds: Math.floor(targetMs / 1000),
        isImmediateFallback: false,
        preDayDateJst: prevDateJst,
        displayLabelJa: `${prevDateJst} 18:00 JST（受診前日 18:00 に自動送信予定）`,
        displayLabelEn: `${prevDateJst} 18:00 JST (Auto-send at 6:00 PM day before visit)`,
      };
    }
  }

  return {
    scheduledAtIso: new Date(oneMinuteLaterMs).toISOString(),
    scheduledEpochSeconds: Math.floor(oneMinuteLaterMs / 1000),
    isImmediateFallback: true,
    preDayDateJst: null,
    displayLabelJa: '1分後に自動送信予定（当日・直前予約のため即時フォロー枠）',
    displayLabelEn: 'Auto-send in 1 minute (same-day / last-minute booking)',
  };
}

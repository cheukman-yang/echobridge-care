import { NextResponse } from 'next/server';
import { z } from 'zod';
import { sendReminderEmail } from '@/lib/gmail/sendReminder';
import {
  getScheduledReminderJob,
  markScheduledReminderExecuted,
} from '@/lib/reminders/cloudTasks';
import { normalizeToSupportedLocale } from '@/lib/userLanguage';

const ExecutePayloadSchema = z.object({
  jobId: z.string().max(120).optional(),
  payload: z
    .object({
      patientEmail: z.string().trim().email(),
      ccEmail: z.string().trim().email().optional(),
      userLocale: z.string().max(30).optional().default('ja-JP'),
      clinicName: z.string().min(1).max(200),
      clinicNameEn: z.string().max(200).optional(),
      clinicAddress: z.string().max(300).optional().default(''),
      clinicPhone: z.string().max(60).optional(),
      appointmentDate: z.string().max(40).nullable().optional().default(null),
      appointmentTime: z.string().max(40).nullable().optional().default(null),
      departmentLabel: z.string().max(120).optional(),
      symptomsSummary: z.string().max(1200).optional().default(''),
      originLocation: z.string().max(200).optional(),
      turns: z
        .array(
          z.object({
            id: z.string(),
            sender: z.enum(['patient', 'receptionist']),
            textJa: z.string(),
            textEn: z.string().optional(),
            origin: z
              .enum(['greeting', 'suggestion', 'polished', 'quick_phrase', 'typed'])
              .optional(),
          }),
        )
        .optional()
        .default([]),
      appBaseUrl: z.string().max(300).optional(),
    })
    .optional(),
});

export async function POST(request: Request) {
  try {
    const expectedSecret = process.env.REMINDER_WORKER_SECRET?.trim() ?? '';
    if (expectedSecret) {
      const providedSecret =
        request.headers.get('x-echobridge-worker-secret')?.trim() ?? '';
      if (providedSecret !== expectedSecret) {
        return NextResponse.json(
          { error: 'unauthorized_worker_request' },
          { status: 401 },
        );
      }
    }

    const raw = (await request.json()) as unknown;
    const parsed = ExecutePayloadSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'invalid_execute_payload', issues: parsed.error.issues },
        { status: 400 },
      );
    }

    const storedJob = parsed.data.jobId
      ? getScheduledReminderJob(parsed.data.jobId)
      : null;

    const targetPayload = parsed.data.payload
      ? {
          ...parsed.data.payload,
          userLocale: normalizeToSupportedLocale(parsed.data.payload.userLocale),
        }
      : storedJob?.payload ?? null;

    if (!targetPayload) {
      return NextResponse.json(
        { error: 'reminder_job_payload_missing' },
        { status: 404 },
      );
    }

    const result = await sendReminderEmail(targetPayload);
    if (parsed.data.jobId) {
      markScheduledReminderExecuted(parsed.data.jobId);
    }

    return NextResponse.json(
      {
        status: 'executed',
        jobId: parsed.data.jobId ?? null,
        result,
      },
      { status: 200 },
    );
  } catch {
    return NextResponse.json(
      { error: 'reminder_execute_failed' },
      { status: 500 },
    );
  }
}

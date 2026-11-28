import { NextResponse } from 'next/server';
import { z } from 'zod';
import { sendReminderEmail } from '@/lib/gmail/sendReminder';
import { schedulePreDayReminderTask } from '@/lib/reminders/cloudTasks';
import { normalizeToSupportedLocale } from '@/lib/userLanguage';

const TurnSchema = z.object({
  id: z.string().max(120),
  sender: z.enum(['patient', 'receptionist']),
  textJa: z.string().max(1500),
  textEn: z.string().max(1500).optional(),
  origin: z
    .enum(['greeting', 'suggestion', 'polished', 'quick_phrase', 'typed'])
    .optional(),
});

const ReminderScheduleSchema = z.object({
  patientEmail: z.string().trim().email(),
  ccEmail: z
    .string()
    .trim()
    .email()
    .optional()
    .or(z.literal(''))
    .transform((val) => (val ? val : undefined)),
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
  turns: z.array(TurnSchema).max(60).optional().default([]),
  sendNow: z.boolean().optional().default(false),
});

export async function POST(request: Request) {
  try {
    const raw = (await request.json()) as unknown;
    const parsed = ReminderScheduleSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'invalid_reminder_schedule_request', issues: parsed.error.issues },
        { status: 400 },
      );
    }

    const origin = new URL(request.url).origin;
    const payload = {
      patientEmail: parsed.data.patientEmail,
      ccEmail: parsed.data.ccEmail,
      userLocale: normalizeToSupportedLocale(parsed.data.userLocale),
      clinicName: parsed.data.clinicName,
      clinicNameEn: parsed.data.clinicNameEn,
      clinicAddress: parsed.data.clinicAddress,
      clinicPhone: parsed.data.clinicPhone,
      appointmentDate: parsed.data.appointmentDate,
      appointmentTime: parsed.data.appointmentTime,
      departmentLabel: parsed.data.departmentLabel,
      symptomsSummary: parsed.data.symptomsSummary,
      originLocation: parsed.data.originLocation,
      turns: parsed.data.turns,
      appBaseUrl: origin,
    };

    const scheduled = await schedulePreDayReminderTask(payload, {
      workerBaseUrl: origin,
    });

    // 審査員用「今すぐテスト送信」(`sendNow: true`) が指定された場合は即時メール送信（またはプレビュー生成）も同時実行
    const immediateDelivery = parsed.data.sendNow
      ? await sendReminderEmail(payload)
      : null;

    return NextResponse.json(
      {
        scheduled,
        immediateDelivery,
      },
      { status: 200 },
    );
  } catch {
    return NextResponse.json(
      { error: 'reminder_schedule_failed' },
      { status: 500 },
    );
  }
}

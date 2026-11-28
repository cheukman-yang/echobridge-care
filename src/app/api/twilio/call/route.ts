import { NextResponse } from 'next/server';
import { z } from 'zod';
import {
  TwilioWhitelistBlockedError,
  completeTwilioSession,
  getTwilioSession,
  initiateTwilioCallSession,
  queuePatientReplyToSession,
  resolveTwilioAvailability,
} from '@/lib/twilio/service';
import { TWILIO_CALL_MODES } from '@/lib/twilio/types';

const CallPostSchema = z.object({
  mode: z.enum(TWILIO_CALL_MODES).optional(),
  userLocale: z.string().max(30).optional().default('ja-JP'),
  symptomsSummary: z.string().max(1000).optional().default(''),
  preferredSlot: z.string().max(200).optional().default(''),
  clinicName: z.string().max(200).optional().default(''),
  targetPhone: z.string().max(40).optional().default(''),
});

const CallPatchSchema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('reply'),
    sessionId: z.string().min(1).max(120),
    patientText: z.string().min(1).max(600),
    alreadyJapanese: z.boolean().optional(),
  }),
  z.object({
    action: z.literal('complete'),
    sessionId: z.string().min(1).max(120),
  }),
]);

export async function GET(request: Request) {
  const url = new URL(request.url);
  const sessionId = url.searchParams.get('sessionId')?.trim() ?? '';
  if (sessionId) {
    const session = getTwilioSession(sessionId);
    if (!session) {
      return NextResponse.json(
        { error: 'session_not_found' },
        { status: 404 },
      );
    }
    return NextResponse.json({ session }, { status: 200 });
  }

  const availability = resolveTwilioAvailability();
  return NextResponse.json({ availability }, { status: 200 });
}

export async function POST(request: Request) {
  try {
    const raw = (await request.json()) as unknown;
    const parsed = CallPostSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'invalid_twilio_call_request', issues: parsed.error.issues },
        { status: 400 },
      );
    }

    const origin = new URL(request.url).origin;
    const session = await initiateTwilioCallSession({
      ...parsed.data,
      webhookBaseUrl: origin,
    });
    return NextResponse.json({ session }, { status: 200 });
  } catch (err) {
    if (err instanceof TwilioWhitelistBlockedError) {
      return NextResponse.json(
        {
          error: err.code,
          message: err.message,
        },
        { status: 403 },
      );
    }
    return NextResponse.json(
      { error: 'twilio_call_initiation_failed' },
      { status: 500 },
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const raw = (await request.json()) as unknown;
    const parsed = CallPatchSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'invalid_twilio_patch_request', issues: parsed.error.issues },
        { status: 400 },
      );
    }

    if (parsed.data.action === 'complete') {
      const completed = completeTwilioSession(parsed.data.sessionId);
      if (!completed) {
        return NextResponse.json({ error: 'session_not_found' }, { status: 404 });
      }
      return NextResponse.json({ session: completed }, { status: 200 });
    }

    const updated = await queuePatientReplyToSession({
      sessionId: parsed.data.sessionId,
      patientText: parsed.data.patientText,
      alreadyJapanese: parsed.data.alreadyJapanese,
    });
    if (!updated) {
      return NextResponse.json({ error: 'session_not_found' }, { status: 404 });
    }
    return NextResponse.json({ session: updated }, { status: 200 });
  } catch {
    return NextResponse.json(
      { error: 'twilio_session_update_failed' },
      { status: 500 },
    );
  }
}

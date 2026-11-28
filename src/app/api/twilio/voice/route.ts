import { handlePatientVoiceWebhook } from '@/lib/twilio/service';

async function extractWebhookFields(request: Request): Promise<{
  speechResult: string | null;
  callSid: string | null;
}> {
  const contentType = request.headers.get('content-type') ?? '';
  if (contentType.includes('application/json')) {
    const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
    return {
      speechResult: typeof body.SpeechResult === 'string' ? body.SpeechResult : null,
      callSid: typeof body.CallSid === 'string' ? body.CallSid : null,
    };
  }

  const text = await request.text().catch(() => '');
  const params = new URLSearchParams(text);
  return {
    speechResult: params.get('SpeechResult'),
    callSid: params.get('CallSid'),
  };
}

async function respondWithTwiml(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const sessionId = url.searchParams.get('sessionId')?.trim() ?? '';
  const { speechResult, callSid } =
    request.method === 'POST'
      ? await extractWebhookFields(request)
      : {
          speechResult: url.searchParams.get('SpeechResult'),
          callSid: url.searchParams.get('CallSid'),
        };

  const twiml = await handlePatientVoiceWebhook({
    sessionId,
    speechResult,
    callSid,
    actionBaseUrl: url.origin,
  });

  return new Response(twiml, {
    status: 200,
    headers: {
      'Content-Type': 'text/xml; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

export async function POST(request: Request) {
  return respondWithTwiml(request);
}

export async function GET(request: Request) {
  return respondWithTwiml(request);
}

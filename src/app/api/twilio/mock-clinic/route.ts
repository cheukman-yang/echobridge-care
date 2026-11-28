import { handleMockClinicWebhook } from '@/lib/twilio/service';

async function extractMockClinicFields(request: Request): Promise<{
  callSid: string;
  speechResult: string | null;
}> {
  const contentType = request.headers.get('content-type') ?? '';
  if (contentType.includes('application/json')) {
    const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
    return {
      callSid: typeof body.CallSid === 'string' ? body.CallSid : 'mock-call-json',
      speechResult: typeof body.SpeechResult === 'string' ? body.SpeechResult : null,
    };
  }

  const text = await request.text().catch(() => '');
  const params = new URLSearchParams(text);
  return {
    callSid: params.get('CallSid') ?? 'mock-call-form',
    speechResult: params.get('SpeechResult'),
  };
}

async function respondMockClinicTwiml(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const { callSid, speechResult } =
    request.method === 'POST'
      ? await extractMockClinicFields(request)
      : {
          callSid: url.searchParams.get('CallSid') ?? 'mock-call-get',
          speechResult: url.searchParams.get('SpeechResult'),
        };

  const twiml = await handleMockClinicWebhook({
    callSid,
    speechResult,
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
  return respondMockClinicTwiml(request);
}

export async function GET(request: Request) {
  return respondMockClinicTwiml(request);
}

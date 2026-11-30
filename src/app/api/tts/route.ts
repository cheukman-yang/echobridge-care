import { NextResponse } from 'next/server';
import { z } from 'zod';
import { synthesizeCloudTts } from '../../../lib/speech/cloudTts';

const RequestSchema = z.object({
  text: z.string().trim().min(1).max(600),
  languageCode: z.string().trim().optional(),
  lang: z.string().trim().optional(),
  voice: z.enum(['female', 'male']).default('female'),
});

export async function POST(request: Request) {
  try {
    const json: unknown = await request.json();
    const parsed = RequestSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json({ available: false, reason: 'invalid_request' }, { status: 400 });
    }

    const result = await synthesizeCloudTts({
      text: parsed.data.text,
      languageCode: parsed.data.languageCode ?? parsed.data.lang,
      voice: parsed.data.voice,
    });

    return NextResponse.json(result);
  } catch {
    return NextResponse.json({ available: false, reason: 'error' }, { status: 400 });
  }
}

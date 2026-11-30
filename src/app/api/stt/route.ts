import { NextResponse } from 'next/server';
import { z } from 'zod';
import {
  normalizeCloudSttLanguageCode,
  transcribeCloudStt,
} from '../../../lib/speech/cloudStt';

const JsonRequestSchema = z.object({
  audioBase64: z.string().trim().min(1),
  mimeType: z.string().trim().optional(),
  languageCode: z.string().trim().optional(),
  lang: z.string().trim().optional(),
  sampleRateHertz: z.number().int().min(8000).max(48000).optional(),
});

function parseBase64AudioPayload(raw: string): Uint8Array {
  const cleaned = raw.replace(/^data:[^;]+;base64,/i, '').trim();
  return new Uint8Array(Buffer.from(cleaned, 'base64'));
}

export async function POST(request: Request) {
  try {
    const contentType = request.headers.get('content-type') ?? '';
    let audioBytes: Uint8Array;
    let mimeType: string | undefined;
    let rawLang: string | undefined;
    let sampleRateHertz: number | undefined;

    if (contentType.includes('multipart/form-data')) {
      const formData = await request.formData();
      const audioEntry = formData.get('audio');
      if (
        !audioEntry ||
        typeof audioEntry !== 'object' ||
        typeof (audioEntry as Blob).arrayBuffer !== 'function'
      ) {
        return NextResponse.json(
          {
            ok: false,
            available: false,
            transcript: '',
            languageCode: normalizeCloudSttLanguageCode(null),
            reason: 'invalid_request',
          },
          { status: 400 },
        );
      }
      audioBytes = new Uint8Array(await audioEntry.arrayBuffer());
      mimeType = audioEntry.type || undefined;
      const langField = formData.get('languageCode') ?? formData.get('lang');
      rawLang = typeof langField === 'string' ? langField : undefined;
      const rateField = formData.get('sampleRateHertz');
      if (typeof rateField === 'string' && rateField.trim()) {
        const parsedRate = Number(rateField);
        if (Number.isFinite(parsedRate) && parsedRate >= 8000 && parsedRate <= 48000) {
          sampleRateHertz = Math.round(parsedRate);
        }
      }
    } else {
      const json: unknown = await request.json();
      const parsed = JsonRequestSchema.safeParse(json);
      if (!parsed.success) {
        return NextResponse.json(
          {
            ok: false,
            available: false,
            transcript: '',
            languageCode: normalizeCloudSttLanguageCode(null),
            reason: 'invalid_request',
          },
          { status: 400 },
        );
      }
      audioBytes = parseBase64AudioPayload(parsed.data.audioBase64);
      mimeType = parsed.data.mimeType;
      rawLang = parsed.data.languageCode ?? parsed.data.lang;
      sampleRateHertz = parsed.data.sampleRateHertz;
    }

    const result = await transcribeCloudStt({
      audioBytes,
      mimeType,
      languageCode: rawLang,
      sampleRateHertz,
    });

    if (result.reason === 'audio_too_large') {
      return NextResponse.json(result, { status: 413 });
    }

    return NextResponse.json(result);
  } catch {
    return NextResponse.json(
      {
        ok: false,
        available: false,
        transcript: '',
        languageCode: normalizeCloudSttLanguageCode(null),
        reason: 'error',
      },
      { status: 400 },
    );
  }
}

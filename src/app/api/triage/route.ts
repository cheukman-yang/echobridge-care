import { NextResponse } from 'next/server';
import { z } from 'zod';
import { evaluateSymptomTriage } from '@/lib/triage/engine';

const TriagePostSchema = z
  .object({
    symptomsText: z.string().max(1200).optional().default(''),
    quickTags: z.array(z.string().max(60)).max(10).optional().default([]),
    userLocale: z.string().max(30).optional().default('ja-JP'),
    // 約4MB相当までのbase64画像1枚を許可
    imageBase64: z.string().max(6_000_000).optional(),
    imageMimeType: z.string().max(80).optional(),
    imageFileName: z.string().max(160).optional(),
    qaHistory: z
      .array(
        z.object({
          question: z.string().max(300),
          answer: z.string().max(300),
        }),
      )
      .max(5)
      .optional()
      .default([]),
  })
  .refine(
    (data) =>
      Boolean(data.symptomsText.trim()) ||
      data.quickTags.some((t) => Boolean(t.trim())) ||
      Boolean(data.imageBase64?.trim()),
    {
      message: 'At least one symptom input (text, quickTag, or image) is required.',
    },
  );

export async function POST(request: Request) {
  try {
    const raw = (await request.json()) as unknown;
    const parsed = TriagePostSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'invalid_triage_request', issues: parsed.error.issues },
        { status: 400 },
      );
    }

    const result = await evaluateSymptomTriage(parsed.data);
    return NextResponse.json(result, { status: 200 });
  } catch {
    return NextResponse.json(
      { error: 'triage_processing_failed' },
      { status: 500 },
    );
  }
}

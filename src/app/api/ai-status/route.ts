import { NextResponse, connection } from 'next/server';
import { createGeminiRunnerFromEnv } from '../../../../server/geminiClient';

export async function GET() {
  await connection();
  const runner = createGeminiRunnerFromEnv(process.env);
  return NextResponse.json(
    {
      configured: runner.status.configured,
      backend: runner.status.backend,
      model: runner.status.model,
    },
    {
      headers: { 'Cache-Control': 'no-store' },
    },
  );
}

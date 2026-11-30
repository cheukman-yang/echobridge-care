import { NextResponse } from 'next/server';
import { z } from 'zod';
import {
  TIME_FILTER_MODES,
  WEEKDAY_CODES,
  WEEKDAY_TIME_BANDS,
  searchSmartClinics,
} from '@/lib/placesService';

const PlacesRequestSchema = z.object({
  department: z.string().max(120).optional(),
  departmentChoice: z
    .enum([
      'ai_auto',
      'internal',
      'orthopedics',
      'surgery',
      'ent',
      'dermatology',
      'pediatrics',
      'ophthalmology',
    ])
    .optional(),
  area: z.string().max(120).optional(),
  userLocale: z.string().max(32).optional(),
  timeFilter: z.enum(TIME_FILTER_MODES).optional(),
  weekday: z.enum(WEEKDAY_CODES).optional(),
  timeBand: z.enum(WEEKDAY_TIME_BANDS).optional(),
  preferredSlots: z.array(z.string().max(120)).max(3).optional(),
});

export async function POST(request: Request) {
  try {
    const json: unknown = await request.json();
    const parsed = PlacesRequestSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'invalid_places_request', issues: parsed.error.issues },
        { status: 400 },
      );
    }
    const result = await searchSmartClinics(parsed.data);
    return NextResponse.json(result);
  } catch {
    return NextResponse.json({ error: 'places_server_error' }, { status: 500 });
  }
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const parsed = PlacesRequestSchema.safeParse({
    department: searchParams.get('department') ?? undefined,
    departmentChoice: searchParams.get('departmentChoice') ?? undefined,
    area: searchParams.get('area') ?? undefined,
    userLocale: searchParams.get('userLocale') ?? undefined,
    timeFilter: searchParams.get('timeFilter') ?? undefined,
    weekday: searchParams.get('weekday') ?? undefined,
    timeBand: searchParams.get('timeBand') ?? undefined,
  });
  if (!parsed.success) {
    return NextResponse.json({ error: 'invalid_places_query' }, { status: 400 });
  }
  const result = await searchSmartClinics(parsed.data);
  return NextResponse.json(result);
}

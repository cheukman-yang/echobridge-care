import { NextResponse } from 'next/server';
import { z } from 'zod';
import { normalizeClinicSpokenLocale } from '@/lib/clinicRegion';
import { normalizeToSupportedLocale } from '@/lib/userLanguage';
import { getServerCareAiService } from '../../../../../server/careAiService';

const SandboxTurnSchema = z.object({
  id: z.string().max(80),
  sender: z.enum(['patient', 'receptionist']),
  textJa: z.string().max(500),
  textEn: z.string().max(600).optional(),
  origin: z.enum(['greeting', 'suggestion', 'polished', 'typed', 'quick_phrase']).optional(),
});

const SupportedLocaleSchema = z
  .enum([
    'ja-JP',
    'en-US',
    'cmn-Hans-CN',
    'cmn-CN',
    'zh-CN',
    'yue-Hant-HK',
    'yue-HK',
    'zh-HK',
    'ko-KR',
    'fr-FR',
  ])
  .transform((value) => normalizeToSupportedLocale(value))
  .optional();

const ClinicLocaleSchema = z
  .enum([
    'ja-JP',
    'en-US',
    'cmn-Hans-CN',
    'cmn-CN',
    'zh-CN',
    'zh-TW',
    'cmn-TW',
    'cmn-Hant-TW',
    'zh-Hant-TW',
    'yue-Hant-HK',
    'yue-HK',
    'zh-HK',
    'ko-KR',
    'fr-FR',
  ])
  .transform((value) => normalizeClinicSpokenLocale(value))
  .optional();

const RequestSchema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('turn'),
    intent: z.string().max(500).default(''),
    clinicName: z.string().max(160).optional(),
    clinicNameEn: z.string().max(160).optional(),
    clinicAddress: z.string().max(240).optional(),
    clinicAddressEn: z.string().max(240).optional(),
    clinicLocale: ClinicLocaleSchema,
    isOverseasClinic: z.boolean().optional(),
    preferredSlots: z.array(z.string().max(120)).max(3).optional(),
    history: z.array(SandboxTurnSchema).max(40).default([]),
    userLanguage: z.enum(['ja', 'en']).default('ja'),
    userLocale: SupportedLocaleSchema,
  }),
  z.object({
    action: z.literal('polish'),
    text: z.string().trim().min(1).max(400),
    userLanguage: z.enum(['ja', 'en']).default('ja'),
    userLocale: SupportedLocaleSchema,
    clinicLocale: ClinicLocaleSchema,
    clinicName: z.string().max(160).optional(),
    clinicAddress: z.string().max(240).optional(),
  }),
  z.object({
    action: z.literal('summary'),
    intent: z.string().max(500).default(''),
    departmentLabel: z.string().max(80).optional(),
    clinicName: z.string().max(160).optional(),
    clinicAddress: z.string().max(240).optional(),
    clinicLocale: ClinicLocaleSchema,
    isOverseasClinic: z.boolean().optional(),
    history: z.array(SandboxTurnSchema).max(60).default([]),
    userLocale: SupportedLocaleSchema,
  }),
]);

export async function POST(request: Request) {
  try {
    const json: unknown = await request.json();
    const parsed = RequestSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json({ error: 'invalid_request' }, { status: 400 });
    }
    const service = getServerCareAiService();
    const data = parsed.data;

    if (data.action === 'turn') {
      const response = await service.generateSandboxReceptionTurn({
        intent: data.intent,
        clinicName: data.clinicName,
        clinicNameEn: data.clinicNameEn,
        clinicAddress: data.clinicAddress,
        clinicAddressEn: data.clinicAddressEn,
        clinicLocale: data.clinicLocale,
        isOverseasClinic: data.isOverseasClinic,
        preferredSlots: data.preferredSlots,
        history: data.history,
        userLanguage: data.userLanguage,
        userLocale: data.userLocale,
      });
      return NextResponse.json(response);
    }

    if (data.action === 'polish') {
      const targetClinicLocale = data.clinicLocale ?? 'ja-JP';
      const isOverseasTarget = targetClinicLocale !== 'ja-JP';
      const polished = await service.polishPatientConsultInput({
        text: data.text,
        userLanguage: data.userLanguage,
        userLocale: data.userLocale,
        patientLocale: data.userLocale,
        doctorLanguage: isOverseasTarget ? 'en' : 'ja',
        doctorLocale: targetClinicLocale,
        history: [],
      });
      return NextResponse.json(polished);
    }

    const summary = await service.extractSandboxAppointment({
      intent: data.intent,
      departmentLabel: data.departmentLabel,
      clinicName: data.clinicName,
      clinicAddress: data.clinicAddress,
      clinicLocale: data.clinicLocale,
      isOverseasClinic: data.isOverseasClinic,
      history: data.history,
      userLocale: data.userLocale,
    });
    return NextResponse.json(summary);
  } catch {
    return NextResponse.json({ error: 'server_error' }, { status: 500 });
  }
}

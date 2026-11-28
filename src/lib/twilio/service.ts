import { getServerCareAiService } from '../../../server/careAiService';
import type { CareAiService } from '../../../server/careAiService';
import { buildGreeting } from '../callProtocol';
import type { SuggestionItem } from '../callProtocol';
import type { SandboxTurn } from '../careTypes';
import { localeToLegacyLanguage, normalizeToSupportedLocale } from '../userLanguage';
import {
  TWILIO_CALL_MODES,
  TWILIO_MAX_CALL_DURATION_SEC,
} from './types';
import type {
  TwilioCallMode,
  TwilioCallSessionState,
  TwilioModeAvailability,
} from './types';

export class TwilioWhitelistBlockedError extends Error {
  readonly statusCode = 403;
  readonly code = 'phone_not_whitelisted';
  constructor(message = 'Target phone number is not in ALLOWED_TEST_PHONES.') {
    super(message);
    this.name = 'TwilioWhitelistBlockedError';
  }
}

const sessionStore = new Map<string, TwilioCallSessionState>();
const mockClinicHistoryStore = new Map<string, SandboxTurn[]>();

export function clearTwilioSessionsForTests(): void {
  sessionStore.clear();
  mockClinicHistoryStore.clear();
}

export function getTwilioSession(sessionId: string): TwilioCallSessionState | null {
  return sessionStore.get(sessionId) ?? null;
}

/**
 * 電話番号を E.164 相当の正規化形式へ揃える（日本の 090/080/070/03 等は +81 に変換）。
 */
export function normalizePhoneForComparison(raw: string): string {
  const stripped = raw.replace(/[\s\-()（）ー]/g, '').trim();
  if (!stripped) return '';
  if (stripped.startsWith('+')) {
    return `+${stripped.slice(1).replace(/\D/g, '')}`;
  }
  const digits = stripped.replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('0') && digits.length >= 10) {
    return `+81${digits.slice(1)}`;
  }
  return `+${digits}`;
}

export function parseAllowedTestPhones(
  env: Record<string, string | undefined> = process.env,
): string[] {
  const raw = env.ALLOWED_TEST_PHONES ?? '';
  return raw
    .split(',')
    .map((entry) => normalizePhoneForComparison(entry))
    .filter(Boolean);
}

export function maskPhoneNumber(phone: string): string {
  if (phone.length <= 6) return '***';
  return `${phone.slice(0, 5)}****${phone.slice(-4)}`;
}

export function isPhoneWhitelisted(
  candidatePhone: string,
  env: Record<string, string | undefined> = process.env,
): boolean {
  const normalizedCandidate = normalizePhoneForComparison(candidatePhone);
  if (!normalizedCandidate) return false;
  const allowed = parseAllowedTestPhones(env);
  return allowed.includes(normalizedCandidate);
}

export function resolveTwilioAvailability(
  env: Record<string, string | undefined> = process.env,
): TwilioModeAvailability {
  const accountSid = env.TWILIO_ACCOUNT_SID?.trim() ?? '';
  const authToken = env.TWILIO_AUTH_TOKEN?.trim() ?? '';
  const fromPhone = env.TWILIO_PHONE_NUMBER?.trim() ?? '';
  const mockClinicPhone = env.TWILIO_MOCK_CLINIC_NUMBER?.trim() ?? '';
  const allowedList = parseAllowedTestPhones(env);

  const configured = Boolean(accountSid && authToken && fromPhone);
  const hasMockClinicNumber = Boolean(mockClinicPhone);

  let defaultMode: TwilioCallMode = 'local_simulated';
  if (configured && hasMockClinicNumber) {
    defaultMode = 'ai_clinic_pstn';
  } else if (configured && allowedList.length > 0) {
    defaultMode = 'whitelist_pstn';
  }

  return {
    configured,
    defaultMode,
    hasMockClinicNumber,
    whitelistCount: allowedList.length,
    maskedWhitelistPreview: allowedList.map(maskPhoneNumber),
  };
}

export function escapeXml(unsafe: string): string {
  return unsafe
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function hasJapaneseCharacters(text: string): boolean {
  return /[\u3040-\u30ff\u3400-\u9fff]/.test(text);
}

async function ensureJapaneseMedicalUtterance(
  rawText: string,
  userLanguage: 'ja' | 'en',
  careService?: CareAiService,
): Promise<{ japaneseText: string; englishText?: string }> {
  const trimmed = rawText.trim();
  if (!trimmed) {
    return {
      japaneseText: '初診の受診予約をお願いしたいです。',
      englishText: 'I would like to book a first-visit appointment.',
    };
  }
  if (userLanguage === 'ja' && hasJapaneseCharacters(trimmed)) {
    return { japaneseText: trimmed };
  }
  try {
    const svc = careService ?? getServerCareAiService();
    const polished = await svc.polishPatientConsultInput({
      text: trimmed,
      userLanguage,
      history: [],
    });
    return {
      japaneseText: polished.japaneseMedicalText,
      englishText: polished.englishText || trimmed,
    };
  } catch {
    return {
      japaneseText: hasJapaneseCharacters(trimmed)
        ? trimmed
        : '発熱と体調不良のため、初診の受診予約をお願いしたいです。',
      englishText: trimmed,
    };
  }
}

export interface InitiateTwilioCallInput {
  mode?: TwilioCallMode;
  userLocale?: string;
  symptomsSummary: string;
  preferredSlot?: string;
  clinicName?: string;
  targetPhone?: string;
  webhookBaseUrl?: string;
}

/**
 * 発信トリガー処理：
 * - `whitelist_pstn` 選択時は `ALLOWED_TEST_PHONES` に未登録の番号をサーバー側で厳格に 403 ブロックする。
 * - `TWILIO_ACCOUNT_SID` / `TWILIO_AUTH_TOKEN` 未設定時はエラーにせず `local_simulated` へ自動フォールバックする。
 * - 実発信時は課金暴走防止のため必ず `TimeLimit: '240'`（最大4分）を付与して Twilio Calls API を呼び出す。
 */
export async function initiateTwilioCallSession(
  input: InitiateTwilioCallInput,
  options?: {
    env?: Record<string, string | undefined>;
    fetchImpl?: typeof fetch;
    careService?: CareAiService;
  },
): Promise<TwilioCallSessionState> {
  const env = options?.env ?? process.env;
  const fetchFn = options?.fetchImpl ?? fetch;
  const availability = resolveTwilioAvailability(env);

  const requestedMode: TwilioCallMode =
    input.mode && TWILIO_CALL_MODES.includes(input.mode)
      ? input.mode
      : availability.defaultMode;

  // ホワイトリスト実発信モードでは、認証設定の有無に関わらず未許可番号へのリクエストを最優先で厳格ブロック
  if (requestedMode === 'whitelist_pstn') {
    if (!isPhoneWhitelisted(input.targetPhone ?? '', env)) {
      throw new TwilioWhitelistBlockedError(
        '指定された電話番号は ALLOWED_TEST_PHONES に登録されていないため発信をブロックしました。',
      );
    }
  }

  const locale = normalizeToSupportedLocale(input.userLocale);
  const legacyLang = localeToLegacyLanguage(locale);
  const sessionId = `tws-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const nowIso = new Date().toISOString();
  const preferredSlot = input.preferredSlot?.trim() || '最短（今から一番早い時間）';
  const clinicName = input.clinicName?.trim() || 'EchoBridge Care 模擬クリニック';

  const openingBase = input.symptomsSummary.trim()
    ? `${input.symptomsSummary.trim()}（希望日時：${preferredSlot}）`
    : `初診予約の相談（希望日時：${preferredSlot}）`;

  const translatedOpening = await ensureJapaneseMedicalUtterance(
    openingBase,
    legacyLang,
    options?.careService,
  );
  const openingGreetingJa = buildGreeting(translatedOpening.japaneseText, 'medical');

  const initialTurn: SandboxTurn = {
    id: `tw-turn-1`,
    sender: 'patient',
    textJa: openingGreetingJa,
    textEn:
      locale !== 'ja-JP'
        ? translatedOpening.englishText || input.symptomsSummary.trim()
        : undefined,
    origin: 'greeting',
  };

  let effectiveMode: TwilioCallMode = requestedMode;
  let fallbackApplied = false;
  let fallbackReason: string | undefined;

  if (effectiveMode !== 'local_simulated' && !availability.configured) {
    effectiveMode = 'local_simulated';
    fallbackApplied = true;
    fallbackReason = 'twilio_credentials_not_configured';
  } else if (effectiveMode === 'ai_clinic_pstn' && !availability.hasMockClinicNumber) {
    effectiveMode = 'local_simulated';
    fallbackApplied = true;
    fallbackReason = 'mock_clinic_number_not_configured';
  }

  if (effectiveMode === 'local_simulated') {
    const svc = options?.careService ?? getServerCareAiService();
    const botReply = await svc.generateSandboxReceptionTurn({
      intent: openingBase,
      history: [initialTurn],
      userLanguage: legacyLang,
    });
    const botTurn: SandboxTurn = {
      id: 'tw-turn-2',
      sender: 'receptionist',
      textJa: botReply.receptionistJa,
      textEn: botReply.receptionistEn,
    };

    const localSession: TwilioCallSessionState = {
      sessionId,
      callSid: null,
      mode: 'local_simulated',
      fallbackApplied,
      fallbackReason,
      status: 'in_progress',
      userLocale: locale,
      userLanguage: legacyLang,
      symptomsSummary: input.symptomsSummary.trim(),
      preferredSlot,
      clinicName,
      targetPhone: 'local://simulated-clinic',
      turns: [initialTurn, botTurn],
      suggestions: botReply.suggestions,
      isReservationConfirmed: botReply.isReservationConfirmed,
      pendingPatientUtteranceJa: null,
      timeLimitSec: TWILIO_MAX_CALL_DURATION_SEC,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    sessionStore.set(sessionId, localSession);
    return localSession;
  }

  // PSTN 実発信（ai_clinic_pstn または 検証済み whitelist_pstn）
  const accountSid = env.TWILIO_ACCOUNT_SID!.trim();
  const authToken = env.TWILIO_AUTH_TOKEN!.trim();
  const fromPhone = normalizePhoneForComparison(env.TWILIO_PHONE_NUMBER!.trim());
  const toPhone =
    effectiveMode === 'ai_clinic_pstn'
      ? normalizePhoneForComparison(env.TWILIO_MOCK_CLINIC_NUMBER!.trim())
      : normalizePhoneForComparison(input.targetPhone!.trim());

  const baseUrl = (
    env.TWILIO_WEBHOOK_BASE_URL ??
    env.PUBLIC_BASE_URL ??
    input.webhookBaseUrl ??
    'http://localhost:3000'
  )
    .trim()
    .replace(/\/+$/, '');

  const voiceWebhookUrl = `${baseUrl}/api/twilio/voice?sessionId=${encodeURIComponent(sessionId)}`;

  const formParams = new URLSearchParams({
    To: toPhone,
    From: fromPhone,
    Url: voiceWebhookUrl,
    Method: 'POST',
    TimeLimit: String(TWILIO_MAX_CALL_DURATION_SEC),
  });

  const basicAuth = Buffer.from(`${accountSid}:${authToken}`).toString('base64');
  const twilioUrl = `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(
    accountSid,
  )}/Calls.json`;

  const response = await fetchFn(twilioUrl, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${basicAuth}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: formParams.toString(),
  });

  if (!response.ok) {
    // Twilio API エラー時も安全に local_simulated へフォールバック可能にする
    const svc = options?.careService ?? getServerCareAiService();
    const botReply = await svc.generateSandboxReceptionTurn({
      intent: openingBase,
      history: [initialTurn],
      userLanguage: legacyLang,
    });
    const fallbackSession: TwilioCallSessionState = {
      sessionId,
      callSid: null,
      mode: 'local_simulated',
      fallbackApplied: true,
      fallbackReason: `twilio_api_http_${response.status}`,
      status: 'in_progress',
      userLocale: locale,
      userLanguage: legacyLang,
      symptomsSummary: input.symptomsSummary.trim(),
      preferredSlot,
      clinicName,
      targetPhone: maskPhoneNumber(toPhone),
      turns: [
        initialTurn,
        {
          id: 'tw-turn-2',
          sender: 'receptionist',
          textJa: botReply.receptionistJa,
          textEn: botReply.receptionistEn,
        },
      ],
      suggestions: botReply.suggestions,
      isReservationConfirmed: botReply.isReservationConfirmed,
      pendingPatientUtteranceJa: null,
      timeLimitSec: TWILIO_MAX_CALL_DURATION_SEC,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    sessionStore.set(sessionId, fallbackSession);
    return fallbackSession;
  }

  const callJson = (await response.json()) as { sid?: string };
  const pstnSession: TwilioCallSessionState = {
    sessionId,
    callSid: callJson.sid ?? `CA-${sessionId}`,
    mode: effectiveMode,
    fallbackApplied: false,
    status: 'ringing',
    userLocale: locale,
    userLanguage: legacyLang,
    symptomsSummary: input.symptomsSummary.trim(),
    preferredSlot,
    clinicName,
    targetPhone: maskPhoneNumber(toPhone),
    turns: [initialTurn],
    suggestions: [],
    isReservationConfirmed: false,
    pendingPatientUtteranceJa: openingGreetingJa,
    pendingPatientUtteranceUser: initialTurn.textEn,
    timeLimitSec: TWILIO_MAX_CALL_DURATION_SEC,
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  sessionStore.set(sessionId, pstnSession);
  return pstnSession;
}

/**
 * 患者画面でタップした3択返答または自由入力テキストを日本語へ変換し、
 * 通話セッションの次の発話キュー（または local_simulated 対話）へ反映する。
 */
export async function queuePatientReplyToSession(
  input: {
    sessionId: string;
    patientText: string;
    alreadyJapanese?: boolean;
  },
  options?: { careService?: CareAiService },
): Promise<TwilioCallSessionState | null> {
  const session = sessionStore.get(input.sessionId);
  if (!session) return null;

  const svc = options?.careService ?? getServerCareAiService();
  let textJa = input.patientText.trim();
  let textEn: string | undefined =
    session.userLocale !== 'ja-JP' ? input.patientText.trim() : undefined;

  if (!input.alreadyJapanese && !hasJapaneseCharacters(textJa)) {
    const translated = await ensureJapaneseMedicalUtterance(
      textJa,
      session.userLanguage,
      svc,
    );
    textJa = translated.japaneseText;
    textEn = translated.englishText ?? input.patientText.trim();
  }

  const newPatientTurn: SandboxTurn = {
    id: `tw-turn-${session.turns.length + 1}`,
    sender: 'patient',
    textJa,
    textEn,
    origin: 'suggestion',
  };

  session.turns = [...session.turns, newPatientTurn];
  session.suggestions = [];
  session.updatedAt = new Date().toISOString();

  if (session.mode === 'local_simulated') {
    const reply = await svc.generateSandboxReceptionTurn({
      intent: `${session.symptomsSummary} (${session.preferredSlot})`,
      history: session.turns,
      userLanguage: session.userLanguage,
    });
    session.turns = [
      ...session.turns,
      {
        id: `tw-turn-${session.turns.length + 1}`,
        sender: 'receptionist',
        textJa: reply.receptionistJa,
        textEn: reply.receptionistEn,
      },
    ];
    session.suggestions = reply.suggestions;
    if (reply.isReservationConfirmed) {
      session.isReservationConfirmed = true;
    }
    session.updatedAt = new Date().toISOString();
    return session;
  }

  // PSTN 実通話モード：次の /api/twilio/voice ポーリング周期で <Say language="ja-JP"> されるようキューに格納
  session.pendingPatientUtteranceJa = textJa;
  session.pendingPatientUtteranceUser = textEn;
  return session;
}

export function completeTwilioSession(sessionId: string): TwilioCallSessionState | null {
  const session = sessionStore.get(sessionId);
  if (!session) return null;
  session.status = 'completed';
  session.pendingPatientUtteranceJa = null;
  session.updatedAt = new Date().toISOString();
  return session;
}

function buildFallbackSuggestionsForSpeech(
  speechJa: string,
  isEn: boolean,
): { receptionistEn: string; suggestions: SuggestionItem[]; confirmed: boolean } {
  const confirmed = /完了|お取りいたし|お待ちしており|確定/.test(speechJa);
  if (confirmed) {
    return {
      receptionistEn: `Appointment confirmed by clinic reception: "${speechJa}"`,
      confirmed: true,
      suggestions: isEn
        ? [
            {
              text: 'ありがとうございます。当日よろしくお願いいたします。',
              displayText: 'Thank you very much. See you on the day.',
              tag: 'Thanks',
            },
            {
              text: '持ち物を確認して伺います。失礼いたします。',
              displayText: 'I will bring the required items. Goodbye.',
              tag: 'Close',
            },
            {
              text: '丁寧にご案内いただきありがとうございます。',
              displayText: 'Thank you for your kind guidance.',
              tag: 'Gratitude',
            },
          ]
        : [
            {
              text: 'ありがとうございます。当日よろしくお願いいたします。',
              displayText: 'ありがとうございます。当日よろしくお願いいたします。',
              tag: 'お礼',
            },
            {
              text: '持ち物を確認して伺います。失礼いたします。',
              displayText: '持ち物を確認して伺います。失礼いたします。',
              tag: '終了',
            },
            {
              text: '丁寧にご対応いただきありがとうございます。',
              displayText: '丁寧にご対応いただきありがとうございます。',
              tag: '感謝',
            },
          ],
    };
  }

  return {
    receptionistEn: `(Hospital Reception in Japanese): "${speechJa}"`,
    confirmed: false,
    suggestions: isEn
      ? [
          {
            text: 'はい、その日時でお願いいたします。',
            displayText: 'Yes, that date and time works for me, please.',
            tag: 'Accept slot',
          },
          {
            text: '初診のため診察券はまだありません。保険証を持参します。',
            displayText: 'This is my first visit (no clinic card yet). I will bring my ID/insurance.',
            tag: 'First visit',
          },
          {
            text: '恐れ入りますが、もう一度ゆっくりお話しいただけますか？',
            displayText: 'Could you please repeat that slowly?',
            tag: 'Repeat',
          },
        ]
      : [
          {
            text: 'はい、その日時でお願いいたします。',
            displayText: 'はい、その日時でお願いいたします。',
            tag: '日時承諾',
          },
          {
            text: '初診のため診察券はまだありません。保険証を持参します。',
            displayText: '初診のため診察券はまだありません。保険証を持参します。',
            tag: '初診回答',
          },
          {
            text: '恐れ入りますが、もう一度ゆっくりお話しいただけますか？',
            displayText: '恐れ入りますが、もう一度ゆっくりお話しいただけますか？',
            tag: '聞き返し',
          },
        ],
  };
}

/**
 * 患者側制御 Webhook (`/api/twilio/voice`)：
 * - `<Gather input="speech" language="ja-JP">` から届いた病院側の音声文字起こし (`SpeechResult`) をセッションへ保存し、3択返答候補を生成。
 * - 患者が選択・入力した日本語テキストがあれば `<Say language="ja-JP">` で相手電話口へ読み上げ、続けて `<Gather>` で相手返答を待機。
 */
export async function handlePatientVoiceWebhook(params: {
  sessionId: string;
  speechResult?: string | null;
  callSid?: string | null;
  actionBaseUrl?: string;
}): Promise<string> {
  const session = sessionStore.get(params.sessionId);
  const actionUrl = `${(params.actionBaseUrl ?? '').replace(/\/+$/, '')}/api/twilio/voice?sessionId=${encodeURIComponent(
    params.sessionId,
  )}`;

  if (!session || session.status === 'completed') {
    return [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<Response>',
      '  <Say language="ja-JP">お電話ありがとうございました。失礼いたします。</Say>',
      '  <Hangup/>',
      '</Response>',
    ].join('\n');
  }

  if (params.callSid && !session.callSid) {
    session.callSid = params.callSid;
  }
  session.status = 'in_progress';

  const spokenHospitalText = params.speechResult?.trim() ?? '';
  if (spokenHospitalText) {
    const analyzed = buildFallbackSuggestionsForSpeech(
      spokenHospitalText,
      session.userLanguage === 'en',
    );
    session.turns = [
      ...session.turns,
      {
        id: `tw-turn-${session.turns.length + 1}`,
        sender: 'receptionist',
        textJa: spokenHospitalText,
        textEn: analyzed.receptionistEn,
      },
    ];
    session.suggestions = analyzed.suggestions;
    if (analyzed.confirmed) {
      session.isReservationConfirmed = true;
    }
    session.updatedAt = new Date().toISOString();
  }

  if (session.pendingPatientUtteranceJa) {
    const textToSpeak = session.pendingPatientUtteranceJa;
    session.pendingPatientUtteranceJa = null;
    session.updatedAt = new Date().toISOString();

    return [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<Response>',
      `  <Say language="ja-JP">${escapeXml(textToSpeak)}</Say>`,
      `  <Gather input="speech" language="ja-JP" speechTimeout="auto" timeout="8" action="${escapeXml(
        actionUrl,
      )}" method="POST"/>`,
      `  <Redirect method="POST">${escapeXml(`${actionUrl}&wait=1`)}</Redirect>`,
      '</Response>',
    ].join('\n');
  }

  // 患者が画面上で3択返答をタップするまで通話を維持しつつ相手の追加発話も拾えるように待機
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<Response>',
    `  <Gather input="speech" language="ja-JP" speechTimeout="auto" timeout="5" action="${escapeXml(
      actionUrl,
    )}" method="POST"/>`,
    `  <Redirect method="POST">${escapeXml(`${actionUrl}&wait=1`)}</Redirect>`,
    '</Response>',
  ].join('\n');
}

/**
 * AI模擬クリニック自動応答 Webhook (`/api/twilio/mock-clinic`)：
 * 模擬クリニック番号への着信を受け、Gemini API による自然な日本語クリニック受付ボット
 * （空き時間案内・診察券有無確認・予約確定）として `<Say language="ja-JP">` と `<Gather input="speech" language="ja-JP">` で応答する。
 */
export async function handleMockClinicWebhook(
  params: {
    callSid: string;
    speechResult?: string | null;
    actionBaseUrl?: string;
  },
  options?: { careService?: CareAiService },
): Promise<string> {
  const callKey = params.callSid.trim() || 'default-mock-call';
  const prevHistory = mockClinicHistoryStore.get(callKey) ?? [];
  const actionUrl = `${(params.actionBaseUrl ?? '').replace(/\/+$/, '')}/api/twilio/mock-clinic`;

  const callerSpeech = params.speechResult?.trim() ?? '';

  // 初回着信時（患者側の発話をまず待ち受ける挨拶）
  if (prevHistory.length === 0 && !callerSpeech) {
    const greeting =
      'お電話ありがとうございます。EchoBridge Care 模擬クリニック受付でございます。本日はご受診のご予約でしょうか？症状とご希望の日時をお聞かせください。';
    mockClinicHistoryStore.set(callKey, [
      { id: 'mc-1', sender: 'receptionist', textJa: greeting },
    ]);
    return [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<Response>',
      `  <Say language="ja-JP">${escapeXml(greeting)}</Say>`,
      `  <Gather input="speech" language="ja-JP" speechTimeout="auto" timeout="8" action="${escapeXml(
        actionUrl,
      )}" method="POST"/>`,
      '</Response>',
    ].join('\n');
  }

  const nextHistory: SandboxTurn[] = callerSpeech
    ? [
        ...prevHistory,
        {
          id: `mc-${prevHistory.length + 1}`,
          sender: 'patient',
          textJa: callerSpeech,
        },
      ]
    : prevHistory;

  const svc = options?.careService ?? getServerCareAiService();
  const aiTurn = await svc.generateSandboxReceptionTurn({
    intent: callerSpeech || '初診予約の相談',
    history: nextHistory,
    userLanguage: 'ja',
  });

  const updatedHistory: SandboxTurn[] = [
    ...nextHistory,
    {
      id: `mc-${nextHistory.length + 1}`,
      sender: 'receptionist',
      textJa: aiTurn.receptionistJa,
    },
  ];
  mockClinicHistoryStore.set(callKey, updatedHistory);

  if (aiTurn.isReservationConfirmed && updatedHistory.length >= 6) {
    mockClinicHistoryStore.delete(callKey);
    return [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<Response>',
      `  <Say language="ja-JP">${escapeXml(aiTurn.receptionistJa)}</Say>`,
      '  <Hangup/>',
      '</Response>',
    ].join('\n');
  }

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<Response>',
    `  <Say language="ja-JP">${escapeXml(aiTurn.receptionistJa)}</Say>`,
    `  <Gather input="speech" language="ja-JP" speechTimeout="auto" timeout="8" action="${escapeXml(
      actionUrl,
    )}" method="POST"/>`,
    '</Response>',
  ].join('\n');
}

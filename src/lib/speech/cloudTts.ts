import textToSpeech from '@google-cloud/text-to-speech';
import {
  normalizeCloudTtsLanguageCode,
  type CloudTtsLanguageCode,
} from '../userLanguage';

export { normalizeCloudTtsLanguageCode, type CloudTtsLanguageCode };

export type CloudTtsVoiceGender = 'female' | 'male';

export interface CloudTtsClientLike {
  synthesizeSpeech(
    request: {
      input: { text: string };
      voice: {
        languageCode: string;
        name?: string;
        ssmlGender?: 'FEMALE' | 'MALE' | 'NEUTRAL';
      };
      audioConfig: { audioEncoding: 'MP3'; speakingRate?: number };
    },
    options?: { timeout?: number; maxRetries?: number },
  ): Promise<[{ audioContent?: Uint8Array | Buffer | string | null }, ...unknown[]]>;
}

export interface CloudTtsResult {
  available: boolean;
  audio?: string;
  audioContent?: string;
  mimeType?: 'audio/mpeg';
  languageCode?: CloudTtsLanguageCode;
  voiceName?: string;
  reason?: 'not_configured' | 'disabled' | 'timeout' | 'unavailable' | 'error';
}

export const CLOUD_TTS_VOICE_MAP: Record<
  CloudTtsLanguageCode,
  Record<CloudTtsVoiceGender, string>
> = {
  'ja-JP': {
    female: 'ja-JP-Chirp3-HD-Aoede',
    male: 'ja-JP-Chirp3-HD-Charon',
  },
  'en-US': {
    female: 'en-US-Neural2-F',
    male: 'en-US-Neural2-D',
  },
  'cmn-CN': {
    female: 'cmn-CN-Wavenet-D',
    male: 'cmn-CN-Wavenet-B',
  },
  'cmn-TW': {
    female: 'cmn-TW-Wavenet-A',
    male: 'cmn-TW-Wavenet-B',
  },
  'yue-HK': {
    female: 'yue-HK-Standard-C',
    male: 'yue-HK-Standard-B',
  },
  'ko-KR': {
    female: 'ko-KR-Neural2-A',
    male: 'ko-KR-Neural2-C',
  },
  'fr-FR': {
    female: 'fr-FR-Neural2-A',
    male: 'fr-FR-Neural2-B',
  },
};

export function resolveTtsVoiceName(
  languageCode: CloudTtsLanguageCode,
  voice: CloudTtsVoiceGender,
  env: NodeJS.ProcessEnv = process.env,
): string {
  if (languageCode === 'ja-JP') {
    if (voice === 'female' && env.TTS_VOICE_FEMALE?.trim()) {
      return env.TTS_VOICE_FEMALE.trim();
    }
    if (voice === 'male' && env.TTS_VOICE_MALE?.trim()) {
      return env.TTS_VOICE_MALE.trim();
    }
  }
  return CLOUD_TTS_VOICE_MAP[languageCode][voice];
}

export function hasCloudTtsCredentials(env: NodeJS.ProcessEnv = process.env): boolean {
  if (/^(0|false|off|no)$/i.test(env.TTS_ENABLED ?? '')) {
    return false;
  }
  return Boolean(
    env.GOOGLE_APPLICATION_CREDENTIALS?.trim() ||
      env.GOOGLE_CLOUD_PROJECT?.trim() ||
      env.K_SERVICE?.trim() ||
      env.TTS_API_ENDPOINT?.trim(),
  );
}

let cachedDefaultTtsClient: CloudTtsClientLike | null = null;
let cachedEndpoint: string | undefined;

function getDefaultTtsClient(env: NodeJS.ProcessEnv): CloudTtsClientLike {
  const endpoint = env.TTS_API_ENDPOINT?.trim() || undefined;
  if (cachedDefaultTtsClient && cachedEndpoint === endpoint) {
    return cachedDefaultTtsClient;
  }
  const client = new textToSpeech.TextToSpeechClient(
    endpoint ? { apiEndpoint: endpoint } : {},
  );
  cachedDefaultTtsClient = client as unknown as CloudTtsClientLike;
  cachedEndpoint = endpoint;
  return cachedDefaultTtsClient;
}

function getGrpcErrorCode(error: unknown): number | undefined {
  const code = (error as { code?: unknown } | null)?.code;
  return typeof code === 'number' ? code : undefined;
}

function shouldRetryWithoutVoiceName(error: unknown): boolean {
  const code = getGrpcErrorCode(error);
  if (code === 3 || code === 5) return true;
  const message = error instanceof Error ? error.message.toLowerCase() : '';
  return message.includes('voice') || message.includes('not found') || message.includes('unsupported');
}

function isUnavailableError(error: unknown): boolean {
  const code = getGrpcErrorCode(error);
  return code === 7 || code === 16;
}

function toBase64Audio(content: Uint8Array | Buffer | string | null | undefined): string {
  if (!content) return '';
  if (typeof content === 'string') return content;
  return Buffer.from(content).toString('base64');
}

async function runWithTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  let timer: NodeJS.Timeout | undefined;
  try {
    const timedOut = new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new Error('tts_timeout')), timeoutMs);
      timer.unref?.();
    });
    // Late rejections after timeout must not crash Node as unhandledRejection.
    promise.catch(() => {});
    return await Promise.race([promise, timedOut]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

function logTtsEvent(
  severity: 'INFO' | 'WARNING',
  message: string,
  fields: Record<string, unknown>,
): void {
  const line = JSON.stringify({ severity, message, ...fields });
  if (severity === 'INFO') console.log(line);
  else console.warn(line);
}

/**
 * Synthesizes text into base64 MP3 via Google Cloud Text-to-Speech across all 6 locales.
 * Never logs raw user text.
 */
export async function synthesizeCloudTts(
  params: {
    text: string;
    languageCode?: string | null;
    voice?: CloudTtsVoiceGender;
  },
  deps: {
    env?: NodeJS.ProcessEnv;
    client?: CloudTtsClientLike;
  } = {},
): Promise<CloudTtsResult> {
  const env = deps.env ?? process.env;
  if (/^(0|false|off|no)$/i.test(env.TTS_ENABLED ?? '')) {
    return { available: false, reason: 'disabled' };
  }
  if (!deps.client && !hasCloudTtsCredentials(env)) {
    return { available: false, reason: 'not_configured' };
  }

  const text = params.text.trim();
  if (!text) {
    return { available: false, reason: 'error' };
  }

  const languageCode = normalizeCloudTtsLanguageCode(params.languageCode);
  const gender: CloudTtsVoiceGender = params.voice === 'male' ? 'male' : 'female';
  const ssmlGender = gender === 'male' ? 'MALE' : 'FEMALE';
  const preferredVoiceName = resolveTtsVoiceName(languageCode, gender, env);
  const parsedRate = Number(env.TTS_SPEAKING_RATE);
  const speakingRate = parsedRate >= 0.25 && parsedRate <= 2 ? parsedRate : 1;
  const timeoutMs = Math.min(10_000, 4_000 + text.length * 30);

  let client: CloudTtsClientLike;
  try {
    client = deps.client ?? getDefaultTtsClient(env);
  } catch {
    return { available: false, reason: 'not_configured' };
  }

  const startedAt = Date.now();
  const attemptSynthesize = async (
    targetLang: CloudTtsLanguageCode,
    voiceName?: string,
  ) => {
    const [response] = await runWithTimeout(
      client.synthesizeSpeech(
        {
          input: { text },
          voice: voiceName
            ? { languageCode: targetLang, name: voiceName, ssmlGender }
            : { languageCode: targetLang, ssmlGender },
          audioConfig: { audioEncoding: 'MP3', speakingRate },
        },
        { timeout: timeoutMs, maxRetries: 0 },
      ),
      timeoutMs,
    );
    return toBase64Audio(response.audioContent);
  };

  let usedVoiceName = preferredVoiceName;
  let usedLanguageCode: CloudTtsLanguageCode = languageCode;
  try {
    let base64 = '';
    try {
      base64 = await attemptSynthesize(languageCode, preferredVoiceName);
    } catch (firstError) {
      if (!shouldRetryWithoutVoiceName(firstError)) {
        throw firstError;
      }
      // Retry letting Google Cloud select a default voice for the target language.
      try {
        usedVoiceName = `${languageCode}:default`;
        base64 = await attemptSynthesize(languageCode, undefined);
      } catch (secondError) {
        if (languageCode === 'cmn-TW' && shouldRetryWithoutVoiceName(secondError)) {
          // 台灣華語 failsafe: fall back to Standard Mandarin (cmn-CN), NEVER Cantonese (yue-HK)
          usedLanguageCode = 'cmn-CN';
          usedVoiceName = resolveTtsVoiceName('cmn-CN', gender, env);
          base64 = await attemptSynthesize('cmn-CN', usedVoiceName);
        } else {
          throw secondError;
        }
      }
    }

    if (!base64) {
      logTtsEvent('WARNING', 'care_tts_empty', {
        languageCode: usedLanguageCode,
        chars: text.length,
        voiceName: usedVoiceName,
      });
      return { available: false, reason: 'error' };
    }

    logTtsEvent('INFO', 'care_tts_synthesized', {
      languageCode: usedLanguageCode,
      chars: text.length,
      ms: Date.now() - startedAt,
      voiceName: usedVoiceName,
    });

    return {
      available: true,
      audio: base64,
      audioContent: base64,
      mimeType: 'audio/mpeg',
      languageCode: usedLanguageCode,
      voiceName: usedVoiceName,
    };
  } catch (error) {
    const isTimeout = error instanceof Error && error.message === 'tts_timeout';
    const unavailable = isUnavailableError(error);
    const reason = isTimeout ? 'timeout' : unavailable ? 'unavailable' : 'error';
    logTtsEvent('WARNING', 'care_tts_failed', {
      reason,
      code: getGrpcErrorCode(error),
      languageCode,
      chars: text.length,
      voiceName: usedVoiceName,
    });
    return { available: false, reason };
  }
}

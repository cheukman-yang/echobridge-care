import speech from '@google-cloud/speech';
import {
  normalizeCloudSttLanguageCode,
  type CloudSttLanguageCode,
} from '../userLanguage';

export { normalizeCloudSttLanguageCode, type CloudSttLanguageCode };

export type SupportedSttEncoding = 'WEBM_OPUS' | 'OGG_OPUS' | 'LINEAR16' | 'MP3' | 'FLAC';

export const MAX_STT_AUDIO_BYTES = 10 * 1024 * 1024;
const MIN_STT_AUDIO_BYTES = 16;
const STT_RECOGNIZE_TIMEOUT_MS = 15_000;
const VALID_OPUS_SAMPLE_RATES = new Set([8000, 12000, 16000, 24000, 48000]);

export interface CloudSttClientLike {
  recognize(
    request: {
      audio: { content: string };
      config: {
        encoding: SupportedSttEncoding;
        sampleRateHertz?: number;
        languageCode: CloudSttLanguageCode;
        enableAutomaticPunctuation?: boolean;
      };
    },
    options?: { timeout?: number; maxRetries?: number },
  ): Promise<
    [
      {
        results?: Array<{
          alternatives?: Array<{ transcript?: string | null }> | null;
        }> | null;
      },
      ...unknown[],
    ]
  >;
}

export interface CloudSttResult {
  ok: boolean;
  available: boolean;
  transcript: string;
  languageCode: CloudSttLanguageCode;
  encoding?: SupportedSttEncoding;
  reason?:
    | 'not_configured'
    | 'disabled'
    | 'empty_audio'
    | 'audio_too_large'
    | 'timeout'
    | 'unavailable'
    | 'error';
}

function hasWavHeader(bytes: Uint8Array): boolean {
  if (bytes.length < 12) return false;
  return (
    bytes[0] === 0x52 && // R
    bytes[1] === 0x49 && // I
    bytes[2] === 0x46 && // F
    bytes[3] === 0x46 && // F
    bytes[8] === 0x57 && // W
    bytes[9] === 0x41 && // A
    bytes[10] === 0x56 && // V
    bytes[11] === 0x45 // E
  );
}

function readWavSampleRate(bytes: Uint8Array): number | undefined {
  if (bytes.length < 28) return undefined;
  const rate =
    (bytes[24] | (bytes[25] << 8) | (bytes[26] << 16) | (bytes[27] << 24)) >>> 0;
  return rate >= 8000 && rate <= 48000 ? rate : undefined;
}

export function detectAudioEncodingAndRate(
  bytes: Uint8Array,
  mimeType?: string,
  requestedSampleRate?: number,
): { encoding: SupportedSttEncoding; sampleRateHertz?: number } {
  const mime = (mimeType ?? '').toLowerCase();

  if (
    hasWavHeader(bytes) ||
    mime.includes('wav') ||
    mime.includes('linear16') ||
    mime.includes('pcm')
  ) {
    const headerRate = hasWavHeader(bytes) ? readWavSampleRate(bytes) : undefined;
    const validRequested =
      requestedSampleRate && requestedSampleRate >= 8000 && requestedSampleRate <= 48000
        ? requestedSampleRate
        : undefined;
    return {
      encoding: 'LINEAR16',
      sampleRateHertz: headerRate ?? validRequested ?? 16000,
    };
  }

  if (mime.includes('ogg')) {
    return {
      encoding: 'OGG_OPUS',
      sampleRateHertz:
        requestedSampleRate && VALID_OPUS_SAMPLE_RATES.has(requestedSampleRate)
          ? requestedSampleRate
          : 48000,
    };
  }

  if (mime.includes('mp3') || mime.includes('mpeg')) {
    return {
      encoding: 'MP3',
      ...(requestedSampleRate ? { sampleRateHertz: requestedSampleRate } : {}),
    };
  }

  if (mime.includes('flac')) {
    return {
      encoding: 'FLAC',
      ...(requestedSampleRate ? { sampleRateHertz: requestedSampleRate } : {}),
    };
  }

  return {
    encoding: 'WEBM_OPUS',
    sampleRateHertz:
      requestedSampleRate && VALID_OPUS_SAMPLE_RATES.has(requestedSampleRate)
        ? requestedSampleRate
        : 48000,
  };
}

export function hasCloudSttCredentials(env: NodeJS.ProcessEnv = process.env): boolean {
  if (/^(0|false|off|no)$/i.test(env.STT_ENABLED ?? '')) {
    return false;
  }
  return Boolean(
    env.GOOGLE_APPLICATION_CREDENTIALS?.trim() ||
      env.GOOGLE_CLOUD_PROJECT?.trim() ||
      env.K_SERVICE?.trim() ||
      env.STT_API_ENDPOINT?.trim(),
  );
}

let cachedDefaultSttClient: CloudSttClientLike | null = null;
let cachedSttEndpoint: string | undefined;

function getDefaultSttClient(env: NodeJS.ProcessEnv): CloudSttClientLike {
  const endpoint = env.STT_API_ENDPOINT?.trim() || undefined;
  if (cachedDefaultSttClient && cachedSttEndpoint === endpoint) {
    return cachedDefaultSttClient;
  }
  const client = new speech.SpeechClient(
    endpoint ? { apiEndpoint: endpoint } : {},
  );
  cachedDefaultSttClient = client as unknown as CloudSttClientLike;
  cachedSttEndpoint = endpoint;
  return cachedDefaultSttClient;
}

function getGrpcErrorCode(error: unknown): number | undefined {
  const code = (error as { code?: unknown } | null)?.code;
  return typeof code === 'number' ? code : undefined;
}

function shouldRetryWithoutSampleRate(error: unknown): boolean {
  if (getGrpcErrorCode(error) !== 3) return false;
  const msg = error instanceof Error ? error.message.toLowerCase() : '';
  return (
    msg.includes('sample_rate_hertz') ||
    msg.includes('sample rate') ||
    msg.includes('header')
  );
}

function isUnavailableError(error: unknown): boolean {
  const code = getGrpcErrorCode(error);
  return code === 7 || code === 16;
}

async function runWithTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  let timer: NodeJS.Timeout | undefined;
  try {
    const timedOut = new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new Error('stt_timeout')), timeoutMs);
      timer.unref?.();
    });
    promise.catch(() => {});
    return await Promise.race([promise, timedOut]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

function joinTranscripts(
  segments: readonly string[],
  languageCode: CloudSttLanguageCode,
): string {
  const nonEmpty = segments.map((s) => s.trim()).filter(Boolean);
  if (nonEmpty.length === 0) return '';
  if (
    languageCode === 'ja-JP' ||
    languageCode === 'cmn-Hans-CN' ||
    languageCode === 'yue-Hant-HK'
  ) {
    return nonEmpty.join('').trim();
  }
  return nonEmpty.join(' ').trim();
}

function logSttEvent(
  severity: 'INFO' | 'WARNING',
  message: string,
  fields: Record<string, unknown>,
): void {
  const line = JSON.stringify({ severity, message, ...fields });
  if (severity === 'INFO') console.log(line);
  else console.warn(line);
}

/**
 * Transcribes browser-recorded audio via Google Cloud Speech-to-Text across all 6 locales.
 * Never logs raw audio or transcript text.
 */
export async function transcribeCloudStt(
  params: {
    audioBytes: Uint8Array;
    mimeType?: string;
    languageCode?: string | null;
    sampleRateHertz?: number;
  },
  deps: {
    env?: NodeJS.ProcessEnv;
    client?: CloudSttClientLike;
  } = {},
): Promise<CloudSttResult> {
  const env = deps.env ?? process.env;
  const languageCode = normalizeCloudSttLanguageCode(params.languageCode);

  if (params.audioBytes.byteLength < MIN_STT_AUDIO_BYTES) {
    return {
      ok: false,
      available: true,
      transcript: '',
      languageCode,
      reason: 'empty_audio',
    };
  }

  if (params.audioBytes.byteLength > MAX_STT_AUDIO_BYTES) {
    return {
      ok: false,
      available: true,
      transcript: '',
      languageCode,
      reason: 'audio_too_large',
    };
  }

  if (/^(0|false|off|no)$/i.test(env.STT_ENABLED ?? '')) {
    return {
      ok: false,
      available: false,
      transcript: '',
      languageCode,
      reason: 'disabled',
    };
  }

  if (!deps.client && !hasCloudSttCredentials(env)) {
    return {
      ok: false,
      available: false,
      transcript: '',
      languageCode,
      reason: 'not_configured',
    };
  }

  let client: CloudSttClientLike;
  try {
    client = deps.client ?? getDefaultSttClient(env);
  } catch {
    return {
      ok: false,
      available: false,
      transcript: '',
      languageCode,
      reason: 'not_configured',
    };
  }

  const { encoding, sampleRateHertz } = detectAudioEncodingAndRate(
    params.audioBytes,
    params.mimeType,
    params.sampleRateHertz,
  );
  const contentBase64 = Buffer.from(params.audioBytes).toString('base64');
  const startedAt = Date.now();

  const callRecognize = async (includeSampleRate: boolean) => {
    const [response] = await runWithTimeout(
      client.recognize(
        {
          audio: { content: contentBase64 },
          config: {
            encoding,
            ...(includeSampleRate && sampleRateHertz ? { sampleRateHertz } : {}),
            languageCode,
            enableAutomaticPunctuation: true,
          },
        },
        { timeout: STT_RECOGNIZE_TIMEOUT_MS, maxRetries: 0 },
      ),
      STT_RECOGNIZE_TIMEOUT_MS,
    );
    return response;
  };

  try {
    let response;
    try {
      response = await callRecognize(Boolean(sampleRateHertz));
    } catch (firstError) {
      if (!sampleRateHertz || !shouldRetryWithoutSampleRate(firstError)) {
        throw firstError;
      }
      // Retry without explicit sampleRateHertz so Cloud STT reads container metadata.
      response = await callRecognize(false);
    }

    const segments = (response.results ?? [])
      .map((item) => item.alternatives?.[0]?.transcript ?? '')
      .filter(Boolean);
    const transcript = joinTranscripts(segments, languageCode);

    logSttEvent('INFO', 'care_stt_transcribed', {
      languageCode,
      encoding,
      bytes: params.audioBytes.byteLength,
      transcriptLength: transcript.length,
      ms: Date.now() - startedAt,
    });

    return {
      ok: true,
      available: true,
      transcript,
      languageCode,
      encoding,
    };
  } catch (error) {
    const isTimeout = error instanceof Error && error.message === 'stt_timeout';
    const unavailable = isUnavailableError(error);
    const reason = isTimeout ? 'timeout' : unavailable ? 'unavailable' : 'error';
    logSttEvent('WARNING', 'care_stt_failed', {
      reason,
      code: getGrpcErrorCode(error),
      languageCode,
      encoding,
      bytes: params.audioBytes.byteLength,
    });
    return {
      ok: false,
      available: !unavailable,
      transcript: '',
      languageCode,
      encoding,
      reason,
    };
  }
}

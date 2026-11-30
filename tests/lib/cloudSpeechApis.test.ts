import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { POST as postCareTts } from '@/app/api/care/tts/route';
import { POST as postStt } from '@/app/api/stt/route';
import { POST as postTts } from '@/app/api/tts/route';
import { appendVoiceTranscript, encodeMonoWavFromFloat32 } from '@/lib/careSpeech';
import {
  MAX_STT_AUDIO_BYTES,
  detectAudioEncodingAndRate,
  normalizeCloudSttLanguageCode,
  transcribeCloudStt,
} from '@/lib/speech/cloudStt';
import type { CloudSttClientLike } from '@/lib/speech/cloudStt';
import {
  normalizeCloudTtsLanguageCode,
  synthesizeCloudTts,
} from '@/lib/speech/cloudTts';
import type { CloudTtsClientLike } from '@/lib/speech/cloudTts';

describe('Google Cloud TTS & STT 6言語対応・APIルート・WAV変換テスト', () => {
  beforeEach(() => {
    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'warn').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('全6言語コードを Cloud TTS 言語コード・音声プリセットへ正確に正規化し、MP3 Base64 を生成できる', async () => {
    expect(normalizeCloudTtsLanguageCode('ja-JP')).toBe('ja-JP');
    expect(normalizeCloudTtsLanguageCode('en-US')).toBe('en-US');
    expect(normalizeCloudTtsLanguageCode('cmn-Hans-CN')).toBe('cmn-CN');
    expect(normalizeCloudTtsLanguageCode('zh-CN')).toBe('cmn-CN');
    expect(normalizeCloudTtsLanguageCode('yue-Hant-HK')).toBe('yue-HK');
    expect(normalizeCloudTtsLanguageCode('zh-HK')).toBe('yue-HK');
    expect(normalizeCloudTtsLanguageCode('ko-KR')).toBe('ko-KR');
    expect(normalizeCloudTtsLanguageCode('fr-FR')).toBe('fr-FR');

    const requests: Parameters<CloudTtsClientLike['synthesizeSpeech']>[0][] = [];
    const client: CloudTtsClientLike = {
      synthesizeSpeech: vi.fn(async (req) => {
        requests.push(req);
        return [{ audioContent: Uint8Array.from([1, 2, 3, 4]) }] as [{ audioContent: Uint8Array }];
      }) as unknown as CloudTtsClientLike['synthesizeSpeech'],
    };

    const cases: Array<{ inputLang: string; expectedLang: string; expectedVoice: string }> = [
      { inputLang: 'ja-JP', expectedLang: 'ja-JP', expectedVoice: 'ja-JP-Chirp3-HD-Aoede' },
      { inputLang: 'en-US', expectedLang: 'en-US', expectedVoice: 'en-US-Neural2-F' },
      { inputLang: 'cmn-Hans-CN', expectedLang: 'cmn-CN', expectedVoice: 'cmn-CN-Wavenet-D' },
      { inputLang: 'yue-Hant-HK', expectedLang: 'yue-HK', expectedVoice: 'yue-HK-Standard-C' },
      { inputLang: 'ko-KR', expectedLang: 'ko-KR', expectedVoice: 'ko-KR-Neural2-A' },
      { inputLang: 'fr-FR', expectedLang: 'fr-FR', expectedVoice: 'fr-FR-Neural2-A' },
    ];

    for (const c of cases) {
      const res = await synthesizeCloudTts(
        { text: 'テスト発話', languageCode: c.inputLang, voice: 'female' },
        { client, env: { NODE_ENV: 'test', GOOGLE_CLOUD_PROJECT: 'echobridge-care-2026' } },
      );
      expect(res.available).toBe(true);
      expect(res.languageCode).toBe(c.expectedLang);
      expect(res.voiceName).toBe(c.expectedVoice);
      expect(res.mimeType).toBe('audio/mpeg');
      expect(res.audio).toBe(Buffer.from([1, 2, 3, 4]).toString('base64'));
    }

    expect(requests.map((r) => r.voice.languageCode)).toEqual([
      'ja-JP',
      'en-US',
      'cmn-CN',
      'yue-HK',
      'ko-KR',
      'fr-FR',
    ]);
  });

  it('TTS ボイス名指定で INVALID_ARGUMENT が返った場合、ボイス名省略で自動リトライして成功できる', async () => {
    let attempt = 0;
    const client: CloudTtsClientLike = {
      synthesizeSpeech: vi.fn(async (req) => {
        attempt += 1;
        if (attempt === 1 && req.voice.name) {
          throw Object.assign(new Error('Voice does not exist'), { code: 3 });
        }
        return [{ audioContent: Buffer.from('mp3-fallback-ok') }] as [{ audioContent: Buffer }];
      }) as unknown as CloudTtsClientLike['synthesizeSpeech'],
    };

    const res = await synthesizeCloudTts(
      { text: '早晨，我想睇醫生', languageCode: 'yue-HK', voice: 'male' },
      { client, env: { NODE_ENV: 'test', GOOGLE_CLOUD_PROJECT: 'echobridge-care-2026' } },
    );

    expect(attempt).toBe(2);
    expect(res.available).toBe(true);
    expect(res.voiceName).toBe('yue-HK:default');
    expect(res.audio).toBe(Buffer.from('mp3-fallback-ok').toString('base64'));
  });

  it('TTS 認証未設定時は即座に available:false を返し、/api/tts と /api/care/tts がバリデーションを行う', async () => {
    const res = await synthesizeCloudTts(
      { text: 'こんにちは', languageCode: 'ja-JP' },
      { env: { NODE_ENV: 'test' } },
    );
    expect(res).toEqual({ available: false, reason: 'not_configured' });

    const invalidResp = await postTts(
      new Request('http://localhost/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: '   ' }),
      }),
    );
    expect(invalidResp.status).toBe(400);

    const prevProject = process.env.GOOGLE_CLOUD_PROJECT;
    const prevCreds = process.env.GOOGLE_APPLICATION_CREDENTIALS;
    const prevKService = process.env.K_SERVICE;
    delete process.env.GOOGLE_CLOUD_PROJECT;
    delete process.env.GOOGLE_APPLICATION_CREDENTIALS;
    delete process.env.K_SERVICE;
    try {
      const okResp = await postCareTts(
        new Request('http://localhost/api/care/tts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text: 'Bonjour', languageCode: 'fr-FR' }),
        }),
      );
      expect(okResp.status).toBe(200);
      const body = (await okResp.json()) as { available: boolean };
      expect(body.available).toBe(false);
    } finally {
      if (prevProject !== undefined) process.env.GOOGLE_CLOUD_PROJECT = prevProject;
      if (prevCreds !== undefined) process.env.GOOGLE_APPLICATION_CREDENTIALS = prevCreds;
      if (prevKService !== undefined) process.env.K_SERVICE = prevKService;
    }
  });

  it('全6言語の Cloud STT 文字起こし・エンコーディング判定・sampleRate自動リトライ・サイズ上限を検証できる', async () => {
    expect(normalizeCloudSttLanguageCode('ja-JP')).toBe('ja-JP');
    expect(normalizeCloudSttLanguageCode('en-US')).toBe('en-US');
    expect(normalizeCloudSttLanguageCode('cmn-CN')).toBe('cmn-Hans-CN');
    expect(normalizeCloudSttLanguageCode('cmn-Hans-CN')).toBe('cmn-Hans-CN');
    expect(normalizeCloudSttLanguageCode('yue-HK')).toBe('yue-Hant-HK');
    expect(normalizeCloudSttLanguageCode('yue-Hant-HK')).toBe('yue-Hant-HK');
    expect(normalizeCloudSttLanguageCode('ko-KR')).toBe('ko-KR');
    expect(normalizeCloudSttLanguageCode('fr-FR')).toBe('fr-FR');

    // WebM/Opus 判定
    expect(detectAudioEncodingAndRate(new Uint8Array(64), 'audio/webm;codecs=opus')).toEqual({
      encoding: 'WEBM_OPUS',
      sampleRateHertz: 48000,
    });

    // encodeMonoWavFromFloat32 が正しい 16kHz RIFF/WAVE ヘッダを出力すること
    const wavBlob = encodeMonoWavFromFloat32(new Float32Array([0, 0.25, -0.25, 0.1]), 48000);
    const wavBytes = new Uint8Array(await wavBlob.arrayBuffer());
    expect(detectAudioEncodingAndRate(wavBytes, wavBlob.type)).toEqual({
      encoding: 'LINEAR16',
      sampleRateHertz: 16000,
    });

    // sampleRateHertz 不一致で INVALID_ARGUMENT の場合、省略して自動リトライできること
    let attempts = 0;
    const client: CloudSttClientLike = {
      recognize: vi.fn(async (req) => {
        attempts += 1;
        if (attempts === 1 && req.config.sampleRateHertz) {
          throw Object.assign(new Error('Invalid sample_rate_hertz in header'), { code: 3 });
        }
        return [
          {
            results: [{ alternatives: [{ transcript: '今朝' }] }, { alternatives: [{ transcript: 'から熱があります。' }] }],
          },
        ] as [{ results: Array<{ alternatives: Array<{ transcript: string }> }> }];
      }) as unknown as CloudSttClientLike['recognize'],
    };

    const sttRes = await transcribeCloudStt(
      {
        audioBytes: new Uint8Array(128).fill(1),
        mimeType: 'audio/webm',
        languageCode: 'ja-JP',
      },
      { client, env: { NODE_ENV: 'test', GOOGLE_CLOUD_PROJECT: 'echobridge-care-2026' } },
    );
    expect(attempts).toBe(2);
    expect(sttRes).toEqual({
      ok: true,
      available: true,
      transcript: '今朝から熱があります。',
      languageCode: 'ja-JP',
      encoding: 'WEBM_OPUS',
    });

    // 空音声 & サイズ上限超過のガード
    const emptyRes = await transcribeCloudStt(
      { audioBytes: new Uint8Array(4), languageCode: 'en-US' },
      { client },
    );
    expect(emptyRes.ok).toBe(false);
    expect(emptyRes.reason).toBe('empty_audio');

    const tooLargeRes = await transcribeCloudStt(
      { audioBytes: new Uint8Array(MAX_STT_AUDIO_BYTES + 1), languageCode: 'ko-KR' },
      { client },
    );
    expect(tooLargeRes.ok).toBe(false);
    expect(tooLargeRes.reason).toBe('audio_too_large');
  });

  it('/api/stt が multipart/form-data と JSON(Base64) を処理し、未設定時・不正入力時に適切に応答する', async () => {
    const badReq = await postStt(
      new Request('http://localhost/api/stt', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ languageCode: 'ja-JP' }),
      }),
    );
    expect(badReq.status).toBe(400);

    const form = new FormData();
    form.append('audio', new Blob([new Uint8Array(64).fill(7)], { type: 'audio/webm' }), 'rec.webm');
    form.append('languageCode', 'yue-Hant-HK');

    const prevProject = process.env.GOOGLE_CLOUD_PROJECT;
    const prevCreds = process.env.GOOGLE_APPLICATION_CREDENTIALS;
    const prevKService = process.env.K_SERVICE;
    delete process.env.GOOGLE_CLOUD_PROJECT;
    delete process.env.GOOGLE_APPLICATION_CREDENTIALS;
    delete process.env.K_SERVICE;
    try {
      const formResp = await postStt(
        new Request('http://localhost/api/stt', {
          method: 'POST',
          body: form,
        }),
      );
      expect(formResp.status).toBe(200);
      const data = (await formResp.json()) as {
        ok: boolean;
        available: boolean;
        languageCode: string;
        reason?: string;
      };
      expect(data).toEqual({
        ok: false,
        available: false,
        transcript: '',
        languageCode: 'yue-Hant-HK',
        reason: 'not_configured',
      });
    } finally {
      if (prevProject !== undefined) process.env.GOOGLE_CLOUD_PROJECT = prevProject;
      if (prevCreds !== undefined) process.env.GOOGLE_APPLICATION_CREDENTIALS = prevCreds;
      if (prevKService !== undefined) process.env.K_SERVICE = prevKService;
    }
  });

  it('appendVoiceTranscript は自動送信用の変換ではなく入力欄への追記と最大文字数制限を正しく行う', () => {
    expect(appendVoiceTranscript('', '  喉が痛いです  ', 500)).toBe('喉が痛いです');
    expect(appendVoiceTranscript('昨日の夜から', '喉が痛いです', 500)).toBe('昨日の夜から 喉が痛いです');
    expect(appendVoiceTranscript('熱があります。', '咳も出ます。', 500)).toBe('熱があります。咳も出ます。');
    expect(appendVoiceTranscript('I have a fever', 'and sore throat', 500)).toBe(
      'I have a fever and sore throat',
    );
    expect(appendVoiceTranscript('abcdef', 'ghijkl', 8)).toBe('abcdef g');
  });
});

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { POST as executeReminderPost } from '@/app/api/reminders/execute/route';
import { POST as scheduleReminderPost } from '@/app/api/reminders/schedule/route';
import {
  GET as twilioCallGet,
  PATCH as twilioCallPatch,
  POST as twilioCallPost,
} from '@/app/api/twilio/call/route';
import { POST as twilioMockClinicPost } from '@/app/api/twilio/mock-clinic/route';
import { POST as twilioVoicePost } from '@/app/api/twilio/voice/route';
import {
  buildReminderEmailPreview,
  sendReminderEmail,
} from '@/lib/gmail/sendReminder';
import {
  clearScheduledRemindersForTests,
  schedulePreDayReminderTask,
} from '@/lib/reminders/cloudTasks';
import type { CloudTasksLikeClient } from '@/lib/reminders/cloudTasks';
import { computeReminderScheduleTime } from '@/lib/reminders/types';
import {
  TwilioWhitelistBlockedError,
  clearTwilioSessionsForTests,
  initiateTwilioCallSession,
  isPhoneWhitelisted,
  normalizePhoneForComparison,
  resolveTwilioAvailability,
} from '@/lib/twilio/service';
import { TWILIO_MAX_CALL_DURATION_SEC } from '@/lib/twilio/types';

describe('Phase 2 Backend: Twilio Voice 3モード連携・Gmail API 2言語リマインド＆家族CC・Cloud Tasks 前日18:00スケジューラ', () => {
  beforeEach(() => {
    clearTwilioSessionsForTests();
    clearScheduledRemindersForTests();
  });

  it('Twilio 3モード自動判定：環境変数に応じて ai_clinic_pstn / whitelist_pstn / local_simulated を正確に解決する', () => {
    // 1) 未設定時は local_simulated
    const unconfigured = resolveTwilioAvailability({});
    expect(unconfigured.configured).toBe(false);
    expect(unconfigured.defaultMode).toBe('local_simulated');

    // 2) AI模擬クリニック番号あり時は ai_clinic_pstn
    const aiClinicEnv = resolveTwilioAvailability({
      TWILIO_ACCOUNT_SID: 'AC_TEST_123',
      TWILIO_AUTH_TOKEN: 'auth_secret',
      TWILIO_PHONE_NUMBER: '+815011112222',
      TWILIO_MOCK_CLINIC_NUMBER: '+815033334444',
    });
    expect(aiClinicEnv.configured).toBe(true);
    expect(aiClinicEnv.hasMockClinicNumber).toBe(true);
    expect(aiClinicEnv.defaultMode).toBe('ai_clinic_pstn');

    // 3) 模擬クリニック番号なし＋ホワイトリスト登録あり時は whitelist_pstn
    const whitelistEnv = resolveTwilioAvailability({
      TWILIO_ACCOUNT_SID: 'AC_TEST_123',
      TWILIO_AUTH_TOKEN: 'auth_secret',
      TWILIO_PHONE_NUMBER: '+815011112222',
      ALLOWED_TEST_PHONES: '090-1234-5678, +818098765432',
    });
    expect(whitelistEnv.defaultMode).toBe('whitelist_pstn');
    expect(whitelistEnv.whitelistCount).toBe(2);
    expect(normalizePhoneForComparison('090-1234-5678')).toBe('+819012345678');
    expect(
      isPhoneWhitelisted('+81 90-1234-5678', {
        ALLOWED_TEST_PHONES: '09012345678',
      }),
    ).toBe(true);
    expect(
      isPhoneWhitelisted('090-0000-9999', {
        ALLOWED_TEST_PHONES: '09012345678',
      }),
    ).toBe(false);
  });

  it('whitelist_pstn モードでは ALLOWED_TEST_PHONES 未登録番号への発信をサーバー側で厳格に 403 ブロックする', async () => {
    await expect(
      initiateTwilioCallSession(
        {
          mode: 'whitelist_pstn',
          targetPhone: '090-9999-8888',
          symptomsSummary: '発熱と咳',
        },
        {
          env: {
            TWILIO_ACCOUNT_SID: 'AC_TEST_123',
            TWILIO_AUTH_TOKEN: 'auth_secret',
            TWILIO_PHONE_NUMBER: '+815011112222',
            ALLOWED_TEST_PHONES: '+819012345678',
          },
        },
      ),
    ).rejects.toBeInstanceOf(TwilioWhitelistBlockedError);

    // API ルート経由でも 403 を返すこと
    const prevAllowed = process.env.ALLOWED_TEST_PHONES;
    process.env.ALLOWED_TEST_PHONES = '+819012345678';
    try {
      const req = new Request('http://localhost:3000/api/twilio/call', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'whitelist_pstn',
          targetPhone: '+819099990000',
          symptomsSummary: 'Fever since last night',
          userLocale: 'en-US',
        }),
      });
      const res = await twilioCallPost(req);
      expect(res.status).toBe(403);
      const body = (await res.json()) as { error: string };
      expect(body.error).toBe('phone_not_whitelisted');
    } finally {
      if (prevAllowed === undefined) {
        delete process.env.ALLOWED_TEST_PHONES;
      } else {
        process.env.ALLOWED_TEST_PHONES = prevAllowed;
      }
    }
  });

  it('PSTN 実発信時は必ず TimeLimit=240（最大4分自動切断）を付与して Twilio Calls API を呼び出し、未設定時はエラーなく local_simulated へ自動フォールバックする', async () => {
    // A) 未設定時の安全な自動フォールバック
    const fallbackSession = await initiateTwilioCallSession(
      {
        mode: 'ai_clinic_pstn',
        userLocale: 'en-US',
        symptomsSummary: '38C fever and sore throat',
        preferredSlot: 'Today PM',
      },
      { env: {} },
    );
    expect(fallbackSession.mode).toBe('local_simulated');
    expect(fallbackSession.fallbackApplied).toBe(true);
    expect(fallbackSession.turns.length).toBeGreaterThanOrEqual(2);
    expect(fallbackSession.suggestions.length).toBe(3);

    // B) Twilio 設定時の PSTN 発信パラメータ検証（TimeLimit=240）
    let capturedUrl = '';
    let capturedFormBody = '';
    const fakeFetch = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      capturedUrl = String(input);
      capturedFormBody = String(init?.body ?? '');
      return new Response(JSON.stringify({ sid: 'CA_MOCK_999' }), {
        status: 201,
        headers: { 'Content-Type': 'application/json' },
      });
    });

    const pstnSession = await initiateTwilioCallSession(
      {
        mode: 'ai_clinic_pstn',
        userLocale: 'yue-Hant-HK',
        symptomsSummary: '尋晚開始發燒38度同喉嚨痛',
        preferredSlot: '今日下晝',
        clinicName: '新宿国際クリニック',
        webhookBaseUrl: 'https://care.echobridge.example',
      },
      {
        env: {
          TWILIO_ACCOUNT_SID: 'AC_LIVE_TEST',
          TWILIO_AUTH_TOKEN: 'token_xyz',
          TWILIO_PHONE_NUMBER: '+815011112222',
          TWILIO_MOCK_CLINIC_NUMBER: '+815033334444',
        },
        fetchImpl: fakeFetch as unknown as typeof fetch,
      },
    );

    expect(pstnSession.mode).toBe('ai_clinic_pstn');
    expect(pstnSession.callSid).toBe('CA_MOCK_999');
    expect(pstnSession.timeLimitSec).toBe(240);
    expect(capturedUrl).toContain('/Accounts/AC_LIVE_TEST/Calls.json');

    const parsedParams = new URLSearchParams(capturedFormBody);
    expect(parsedParams.get('TimeLimit')).toBe(String(TWILIO_MAX_CALL_DURATION_SEC));
    expect(parsedParams.get('To')).toBe('+815033334444');
    expect(parsedParams.get('From')).toBe('+815011112222');
    expect(parsedParams.get('Url')).toContain(
      `https://care.echobridge.example/api/twilio/voice?sessionId=${encodeURIComponent(
        pstnSession.sessionId,
      )}`,
    );
  });

  it('TwiML Webhooks（/api/twilio/voice と /api/twilio/mock-clinic）：<Say language="ja-JP"> と <Gather input="speech" language="ja-JP"> でリアルタイム対話を同期する', async () => {
    const fakeFetch = vi.fn(
      async () =>
        new Response(JSON.stringify({ sid: 'CA_WEBHOOK_1' }), { status: 201 }),
    );
    const session = await initiateTwilioCallSession(
      {
        mode: 'ai_clinic_pstn',
        userLocale: 'en-US',
        symptomsSummary: 'Fever and headache',
      },
      {
        env: {
          TWILIO_ACCOUNT_SID: 'AC_WEBHOOK',
          TWILIO_AUTH_TOKEN: 'secret',
          TWILIO_PHONE_NUMBER: '+815011112222',
          TWILIO_MOCK_CLINIC_NUMBER: '+815033334444',
        },
        fetchImpl: fakeFetch as unknown as typeof fetch,
      },
    );

    // 1) 初回 /api/twilio/voice 呼び出し：患者の初回用件を <Say language="ja-JP"> し <Gather> で病院応答を待つ
    const voiceReq1 = new Request(
      `http://localhost:3000/api/twilio/voice?sessionId=${session.sessionId}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ CallSid: 'CA_WEBHOOK_1' }).toString(),
      },
    );
    const voiceRes1 = await twilioVoicePost(voiceReq1);
    expect(voiceRes1.headers.get('content-type')).toContain('text/xml');
    const xml1 = await voiceRes1.text();
    expect(xml1).toContain('<Say language="ja-JP">');
    expect(xml1).toContain('<Gather input="speech" language="ja-JP"');

    // 2) 病院側からの音声応答 SpeechResult が届くとセッションに蓄積され、3択返答候補が生成される
    const voiceReq2 = new Request(
      `http://localhost:3000/api/twilio/voice?sessionId=${session.sessionId}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          CallSid: 'CA_WEBHOOK_1',
          SpeechResult: '明日の午前10時半に空きがございますがいかがでしょうか？',
        }).toString(),
      },
    );
    await twilioVoicePost(voiceReq2);

    const pollRes = await twilioCallGet(
      new Request(`http://localhost:3000/api/twilio/call?sessionId=${session.sessionId}`),
    );
    const pollJson = (await pollRes.json()) as {
      session: { turns: Array<{ textJa: string }>; suggestions: unknown[] };
    };
    expect(
      pollJson.session.turns.some((t) => t.textJa.includes('明日の午前10時半')),
    ).toBe(true);
    expect(pollJson.session.suggestions.length).toBe(3);

    // 3) 患者が3択返答を PATCH 送信すると次の /api/twilio/voice で読み上げられる
    const patchRes = await twilioCallPatch(
      new Request('http://localhost:3000/api/twilio/call', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'reply',
          sessionId: session.sessionId,
          patientText: 'はい、明日の午前10時半でお願いいたします。',
          alreadyJapanese: true,
        }),
      }),
    );
    expect(patchRes.status).toBe(200);

    const voiceRes3 = await twilioVoicePost(
      new Request(
        `http://localhost:3000/api/twilio/voice?sessionId=${session.sessionId}`,
        { method: 'POST' },
      ),
    );
    const xml3 = await voiceRes3.text();
    expect(xml3).toContain('明日の午前10時半でお願いいたします');

    // 4) AI模擬クリニック自動応答 Webhook (/api/twilio/mock-clinic) も有効な TwiML を返す
    const mockClinicRes = await twilioMockClinicPost(
      new Request('http://localhost:3000/api/twilio/mock-clinic', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ CallSid: 'CA_INBOUND_MOCK_1' }).toString(),
      }),
    );
    const mockXml = await mockClinicRes.text();
    expect(mockXml).toContain('<Say language="ja-JP">');
    expect(mockXml).toContain('模擬クリニック受付でございます');
    expect(mockXml).toContain('<Gather input="speech" language="ja-JP"');
  });

  it('Gmail API リマインド送信（sendReminder.ts）：OAuth2 リフレッシュトークンで EchoBridge Care 名義・CC共有・2言語通話ログ・持ち物・Step 5直リンクを送信し、窓口カードUIは含めない', async () => {
    const samplePayload = {
      patientEmail: 'patient@example.com',
      ccEmail: 'family@example.com',
      userLocale: 'yue-Hant-HK' as const,
      clinicName: '新宿国際内科クリニック',
      clinicNameEn: 'Shinjuku International Internal Medicine Clinic',
      clinicAddress: '東京都新宿区新宿3-1-1',
      clinicPhone: '03-0000-1111',
      appointmentDate: '2026-12-20',
      appointmentTime: '10:30',
      departmentLabel: '内科',
      symptomsSummary: '38度の発熱と喉の痛み',
      originLocation: '新宿駅',
      turns: [
        {
          id: 't1',
          sender: 'patient' as const,
          textJa: '初診の予約をお願いいたします。',
          textEn: '我想預約初診。',
        },
        {
          id: 't2',
          sender: 'receptionist' as const,
          textJa: '12月20日10時30分でご予約を承りました。保険証をお持ちください。',
          textEn: '已為你預約12月20日10點半，請帶備保險證。',
        },
      ],
      appBaseUrl: 'https://echobridge-care.example.app',
    };

    // 1) プレビュー内容と役割分担の検証
    const preview = buildReminderEmailPreview(
      samplePayload,
      'care-bot@echobridge.example',
    );
    expect(preview.from).toContain('EchoBridge Care');
    expect(preview.to).toBe('patient@example.com');
    expect(preview.cc).toBe('family@example.com');
    expect(preview.mapsDirectionsUrl).toContain('google.com/maps/dir/');
    expect(preview.step5DirectUrl).toBe('https://echobridge-care.example.app/?step5=1');
    expect(preview.checklistItems.length).toBeGreaterThanOrEqual(4);
    expect(preview.transcriptLines.length).toBe(2);
    expect(preview.htmlBody).toContain('https://echobridge-care.example.app/?step5=1');
    // 窓口提示用の大文字カードUIはメールに含めないこと
    expect(preview.htmlBody).not.toContain('reception-presentation-card');

    // 2) 未設定時はエラーなく preview_fallback を返すこと
    const unconfiguredResult = await sendReminderEmail(samplePayload, { env: {} });
    expect(unconfiguredResult.deliveryMode).toBe('preview_fallback');
    expect(unconfiguredResult.preview.step5DirectUrl).toBe(
      'https://echobridge-care.example.app/?step5=1',
    );

    // 3) Gmail OAuth2 設定時はトークンリフレッシュ後に Gmail API messages/send を実行すること
    const apiCalls: Array<{ url: string; body: string }> = [];
    const fakeGmailFetch = vi.fn(
      async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        const body = String(init?.body ?? '');
        apiCalls.push({ url, body });

        if (url.includes('oauth2.googleapis.com/token')) {
          return new Response(
            JSON.stringify({ access_token: 'ya29.fake_access_token' }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          );
        }
        return new Response(JSON.stringify({ id: 'gmail_msg_12345' }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      },
    );

    const sentResult = await sendReminderEmail(samplePayload, {
      env: {
        GMAIL_CLIENT_ID: 'gid_123',
        GMAIL_CLIENT_SECRET: 'gsec_456',
        GMAIL_REFRESH_TOKEN: 'gref_789',
        GMAIL_SENDER_EMAIL: 'care-bot@echobridge.example',
      },
      fetchImpl: fakeGmailFetch as unknown as typeof fetch,
    });

    expect(sentResult.deliveryMode).toBe('gmail_api');
    expect(sentResult.messageId).toBe('gmail_msg_12345');
    expect(apiCalls.length).toBe(2);
    expect(apiCalls[0].url).toContain('oauth2.googleapis.com/token');
    expect(apiCalls[1].url).toContain(
      'gmail.googleapis.com/gmail/v1/users/me/messages/send',
    );

    const parsedSendBody = JSON.parse(apiCalls[1].body) as { raw: string };
    const decodedMime = Buffer.from(
      parsedSendBody.raw.replace(/-/g, '+').replace(/_/g, '/'),
      'base64',
    ).toString('utf8');
    expect(decodedMime).toContain('From: "EchoBridge Care" <care-bot@echobridge.example>');
    expect(decodedMime).toContain('To: patient@example.com');
    expect(decodedMime).toContain('Cc: family@example.com');
  });

  it('Cloud Tasks スケジュール算出と登録：予約前日 18:00 JST（直前・当日予約は1分後）を正確に指定してキュー登録し、worker execute エンドポイントで送信する', async () => {
    const fixedNow = new Date('2026-12-10T10:00:00+09:00');

    // A) 未来の予約日（2026-12-15） -> 前日 2026-12-14 18:00:00+09:00
    const futureSchedule = computeReminderScheduleTime('2026-12-15', fixedNow);
    expect(futureSchedule.isImmediateFallback).toBe(false);
    expect(futureSchedule.preDayDateJst).toBe('2026-12-14');
    expect(futureSchedule.scheduledEpochSeconds).toBe(
      Math.floor(Date.parse('2026-12-14T18:00:00+09:00') / 1000),
    );

    // B) 当日予約（2026-12-10：前日18:00は既に過去） -> 1分後（+60秒）へ自動フォールバック
    const sameDaySchedule = computeReminderScheduleTime('2026-12-10', fixedNow);
    expect(sameDaySchedule.isImmediateFallback).toBe(true);
    expect(sameDaySchedule.scheduledEpochSeconds).toBe(
      Math.floor((fixedNow.getTime() + 60_000) / 1000),
    );

    // C) CloudTasksClient モック注入で createTask 呼び出しパラメータを検証
    const createTaskSpy = vi.fn<CloudTasksLikeClient['createTask']>(
      async () => [{ name: 'projects/p1/locations/asia-northeast1/queues/q1/tasks/t99' }],
    );
    const fakeTasksClient: CloudTasksLikeClient = {
      queuePath: (p, l, q) => `projects/${p}/locations/${l}/queues/${q}`,
      createTask: createTaskSpy,
    };

    const cloudJob = await schedulePreDayReminderTask(
      {
        patientEmail: 'patient@example.com',
        ccEmail: 'caregiver@example.com',
        userLocale: 'ko-KR',
        clinicName: '丸の内クリニック',
        clinicAddress: '東京都千代田区丸の内1-9-1',
        appointmentDate: '2026-12-15',
        appointmentTime: '14:00',
        symptomsSummary: '열과 인후통',
        turns: [],
      },
      {
        env: {
          CLOUD_TASKS_PROJECT_ID: 'echobridge-prod',
          CLOUD_TASKS_LOCATION: 'asia-northeast1',
          CLOUD_TASKS_QUEUE: 'care-reminders',
        },
        now: fixedNow,
        workerBaseUrl: 'https://echobridge-care.example.app',
        tasksClient: fakeTasksClient,
      },
    );

    expect(cloudJob.scheduleSource).toBe('cloud_tasks');
    expect(createTaskSpy).toHaveBeenCalledTimes(1);
    const firstArg = createTaskSpy.mock.calls[0]?.[0];
    expect(firstArg?.parent).toBe(
      'projects/echobridge-prod/locations/asia-northeast1/queues/care-reminders',
    );
    expect(firstArg?.task.httpRequest.url).toBe(
      'https://echobridge-care.example.app/api/reminders/execute',
    );
    expect(firstArg?.task.scheduleTime.seconds).toBe(
      futureSchedule.scheduledEpochSeconds,
    );

    // D) /api/reminders/schedule（sendNow: true）＆ /api/reminders/execute API 統合検証
    const scheduleRes = await scheduleReminderPost(
      new Request('http://localhost:3000/api/reminders/schedule', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          patientEmail: 'judge@example.com',
          ccEmail: 'family@example.com',
          userLocale: 'en-US',
          clinicName: 'EchoBridge Care Mock Clinic',
          clinicAddress: '1-9-1 Marunouchi, Chiyoda-ku, Tokyo',
          appointmentDate: '2026-12-20',
          appointmentTime: '10:30',
          symptomsSummary: 'Fever and sore throat',
          turns: [
            {
              id: '1',
              sender: 'patient',
              textJa: '初診予約をお願いします。',
              textEn: 'I would like to book a first visit.',
            },
          ],
          sendNow: true,
        }),
      }),
    );
    expect(scheduleRes.status).toBe(200);
    const scheduleJson = (await scheduleRes.json()) as {
      scheduled: { jobId: string };
      immediateDelivery: { deliveryMode: string; preview: { step5DirectUrl: string } };
    };
    expect(scheduleJson.scheduled.jobId).toBeTruthy();
    expect(scheduleJson.immediateDelivery.deliveryMode).toBe('preview_fallback');
    expect(scheduleJson.immediateDelivery.preview.step5DirectUrl).toContain('/?step5=1');

    const execRes = await executeReminderPost(
      new Request('http://localhost:3000/api/reminders/execute', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ jobId: scheduleJson.scheduled.jobId }),
      }),
    );
    expect(execRes.status).toBe(200);
    const execJson = (await execRes.json()) as { status: string };
    expect(execJson.status).toBe('executed');
  });
});

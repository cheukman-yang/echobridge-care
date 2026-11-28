import { buildMapsDirectionsUrl, formatDateJa, isValidDate } from '../appointment';
import { getLocalePreset, getPhase1Copy } from '../i18n';
import type {
  EmailPreviewData,
  ReminderRequestPayload,
  SendReminderResult,
} from '../reminders/types';
import { normalizeToSupportedLocale } from '../userLanguage';
import type { SupportedLocale } from '../userLanguage';

interface ReminderLocaleLabels {
  subjectPrefix: string;
  introHeading: string;
  introNote: string;
  sectionBooking: string;
  sectionSummary: string;
  sectionChecklist: string;
  sectionTranscript: string;
  sectionStep5Link: string;
  step5ButtonLabel: string;
  step5LinkHint: string;
  mapsButtonLabel: string;
  speakerClinic: string;
  speakerPatient: string;
}

const EMAIL_LOCALE_LABELS: Record<SupportedLocale, ReminderLocaleLabels> = {
  'ja-JP': {
    subjectPrefix: '【前日リマインド】受診予約のご確認と通話記録',
    introHeading: '明日のご受診リマインド（ご家族・介助者共有対応）',
    introNote:
      'EchoBridge Care で完了したお電話予約の記録・持ち物チェック・病院への経路案内をお届けします。来院時はメール末尾のリンクから「当日受診モード（Step 5）」を開いてください。',
    sectionBooking: '1. 確定した予約日時・クリニック・経路案内',
    sectionSummary: '2. AI受診予約サマリー（日本語 / 選択言語）',
    sectionChecklist: '3. 来院前の持ち物チェックリスト',
    sectionTranscript: '4. 予約通話の2言語対話ログ（証拠記録）',
    sectionStep5Link: '5. 来院当日のワンタップ起動リンク（Step 5）',
    step5ButtonLabel: '当日受診モード（Step 5）をアプリで開く',
    step5LinkHint:
      '※窓口での筆談・大文字提示カードや診察室の180度対面モードは上記リンクからワンタップで開けます。',
    mapsButtonLabel: 'Google Maps で病院への経路案内を開く',
    speakerClinic: '病院受付 (ja-JP)',
    speakerPatient: '患者側発話',
  },
  'en-US': {
    subjectPrefix: '[Pre-Visit Reminder] Clinic Appointment & Bilingual Call Record',
    introHeading: 'Pre-Visit Reminder & Family/Caregiver Summary',
    introNote:
      'Here is your confirmed clinic booking, bilingual call record, checklist, and route directions from EchoBridge Care.',
    sectionBooking: '1. Confirmed Appointment, Clinic & Route Directions',
    sectionSummary: '2. AI Booking Summary (Japanese ja-JP + English)',
    sectionChecklist: '3. Pre-Visit Items Checklist',
    sectionTranscript: '4. Bilingual Call Transcript Record',
    sectionStep5Link: '5. 1-Tap Direct Link to Same-Day Visit Mode (Step 5)',
    step5ButtonLabel: 'Open Same-Day Visit Mode (Step 5) in App',
    step5LinkHint:
      'Open the link above when you arrive at the clinic for reception tools and 180° consultation mode.',
    mapsButtonLabel: 'Open Route Directions in Google Maps',
    speakerClinic: 'Clinic Reception (ja-JP)',
    speakerPatient: 'Patient',
  },
  'cmn-Hans-CN': {
    subjectPrefix: '【就诊前日提醒】医院预约确认与双语通话记录',
    introHeading: '明日就诊提醒（支持家属・陪护人员CC共享）',
    introNote:
      '以下是您通过 EchoBridge Care 完成的电话预约详情、双语通话记录、携带物品清单及路线导航。',
    sectionBooking: '1. 已确认预约时间・医院信息・路线导航',
    sectionSummary: '2. AI预约摘要（日语 ja-JP ＋ 简体中文）',
    sectionChecklist: '3. 就诊前携带物品清单',
    sectionTranscript: '4. 预约通话双语对话记录（凭证保存）',
    sectionStep5Link: '5. 就诊当日一键打开“当日就诊模式（Step 5）”',
    step5ButtonLabel: '在应用中打开当日就诊模式（Step 5）',
    step5LinkHint: '到达医院后请点击上方链接打开前台辅助与诊室180度面对面翻译模式。',
    mapsButtonLabel: '在 Google Maps 中打开去医院的路线导航',
    speakerClinic: '医院前台 (ja-JP)',
    speakerPatient: '患者发言',
  },
  'yue-Hant-HK': {
    subjectPrefix: '【應診前一日提醒】診所預約確認及雙語通話紀錄',
    introHeading: '聽日睇醫生提醒（支援屋企人・照顧者CC共享）',
    introNote:
      '以下係你透過 EchoBridge Care 完成嘅電話預約詳情、日粵雙語通話紀錄、帶齊物品清單同路線導航。',
    sectionBooking: '1. 已確認預約時間・診所資料・路線導航',
    sectionSummary: '2. AI預約摘要（日文 ja-JP ＋ 繁體廣東話）',
    sectionChecklist: '3. 出門口前帶齊物品清單',
    sectionTranscript: '4. 預約通話雙語對話紀錄（憑證保存）',
    sectionStep5Link: '5. 應診當日一撳打開「即日睇醫生模式（Step 5）」',
    step5ButtonLabel: '喺應用程式打開即日睇醫生模式（Step 5）',
    step5LinkHint: '到達診所後請撳上面條Link打開登記處輔助同診症室180度面對面翻譯。',
    mapsButtonLabel: '喺 Google Maps 打開去診所嘅路線導航',
    speakerClinic: '診所接待處 (ja-JP)',
    speakerPatient: '病人發言',
  },
  'ko-KR': {
    subjectPrefix: '[진료 전날 알림] 병원 예약 확인 및 2개국어 통화 기록',
    introHeading: '내일 진료 리마인드 (가족·보호자 CC 공유 지원)',
    introNote:
      'EchoBridge Care를 통해 완료된 전화 예약 내역, 2개국어 통화 기록, 준비물 체크리스트 및 길찾기 안내입니다.',
    sectionBooking: '1. 확정된 예약 일시 · 병원 정보 · 길찾기 안내',
    sectionSummary: '2. AI 예약 요약 (일본어 ja-JP + 한국어)',
    sectionChecklist: '3. 내원 전 준비물 체크리스트',
    sectionTranscript: '4. 예약 통화 2개국어 대화 기록 (증빙 보관)',
    sectionStep5Link: '5. 진료 당일 원탭 실행 링크 — 당일 진료 모드 (Step 5)',
    step5ButtonLabel: '앱에서 당일 진료 모드 (Step 5) 바로 열기',
    step5LinkHint: '병원 도착 시 위 링크를 눌러 창구 소통 도구 및 180도 대면 진료 모드를 여세요.',
    mapsButtonLabel: 'Google Maps에서 병원 길찾기 열기',
    speakerClinic: '병원 접수처 (ja-JP)',
    speakerPatient: '환자 발화',
  },
  'fr-FR': {
    subjectPrefix: '[Rappel de consultation] Confirmation de rendez-vous & Transcription bilingue',
    introHeading: 'Rappel de rendez-vous la veille (Copie CC famille / proche)',
    introNote:
      'Voici le récapitulatif de votre rendez-vous médical réservé via EchoBridge Care, la transcription bilingue de l’appel, la liste des effets à apporter et l’itinéraire.',
    sectionBooking: '1. Horaire confirmé · Clinique · Itinéraire',
    sectionSummary: '2. Résumé IA du rendez-vous (Japonais ja-JP + Français)',
    sectionChecklist: '3. Liste des documents et effets à apporter',
    sectionTranscript: '4. Transcription bilingue de l’appel de réservation',
    sectionStep5Link: '5. Lien direct en 1 clic — Mode Visite le jour même (Step 5)',
    step5ButtonLabel: 'Ouvrir le Mode Visite le jour même (Step 5) dans l’application',
    step5LinkHint:
      'À votre arrivée à la clinique, ouvrez le lien ci-dessus pour afficher la carte d’accueil et la consultation face-à-face à 180°.',
    mapsButtonLabel: 'Ouvrir l’itinéraire dans Google Maps',
    speakerClinic: 'Réception de la clinique (ja-JP)',
    speakerPatient: 'Patient',
  },
};

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function toBase64Url(input: string): string {
  return Buffer.from(input, 'utf8')
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

function encodeMimeHeaderUtf8(value: string): string {
  return `=?UTF-8?B?${Buffer.from(value, 'utf8').toString('base64')}?=`;
}

export function buildReminderEmailPreview(
  payload: ReminderRequestPayload,
  senderEmail = 'noreply-care@echobridge.example',
): EmailPreviewData {
  const locale = normalizeToSupportedLocale(payload.userLocale);
  const labels = EMAIL_LOCALE_LABELS[locale];
  const preset = getLocalePreset(locale);
  const phase1Copy = getPhase1Copy(locale);

  const formattedDateJa =
    payload.appointmentDate && isValidDate(payload.appointmentDate)
      ? `${payload.appointmentDate}（${formatDateJa(payload.appointmentDate)}）`
      : payload.appointmentDate || '日程調整済み（通話ログ参照）';
  const appointmentDateTimeLabel = [formattedDateJa, payload.appointmentTime]
    .filter(Boolean)
    .join(' ');

  const destinationQuery =
    payload.clinicAddress.trim() || payload.clinicName.trim() || '東京駅';
  const mapsDirectionsUrl =
    buildMapsDirectionsUrl(destinationQuery, payload.originLocation) ??
    `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(destinationQuery)}`;

  const cleanBaseUrl = (payload.appBaseUrl || 'http://localhost:3000')
    .trim()
    .replace(/\/+$/, '');
  const step5DirectUrl = `${cleanBaseUrl}/?step5=1`;

  const deptText = payload.departmentLabel?.trim() || '内科 / General';
  const symptomsText = payload.symptomsSummary.trim() || '初診受診の相談';

  const summaryJa = `${payload.clinicName}（${deptText}）にて ${appointmentDateTimeLabel} の受診予約を確認しました。事前伝達メモ：${symptomsText}`;
  const summaryUser =
    locale === 'ja-JP'
      ? summaryJa
      : `[${preset.nativeName}] ${
          payload.clinicNameEn || payload.clinicName
        } (${deptText}) — ${
          payload.appointmentDate || 'Confirmed'
        } ${payload.appointmentTime || ''}. Note: ${symptomsText}`.trim();

  const transcriptLines = payload.turns.map((turn) => ({
    speakerJa: turn.sender === 'receptionist' ? '病院受付 (ja-JP)' : '患者発話 (ja-JP)',
    speakerUser:
      turn.sender === 'receptionist' ? labels.speakerClinic : labels.speakerPatient,
    textJa: turn.textJa,
    textUser: turn.textEn,
  }));

  const subject = `${labels.subjectPrefix} - ${payload.clinicName}`;
  const fromHeaderDisplay = `EchoBridge Care <${senderEmail}>`;
  const cleanCc = payload.ccEmail?.trim() ? payload.ccEmail.trim() : undefined;

  const plainLines: string[] = [
    `EchoBridge Care — ${labels.introHeading}`,
    labels.introNote,
    '',
    `========================================`,
    labels.sectionBooking,
    `========================================`,
    `- 日時 / Date & Time: ${appointmentDateTimeLabel}`,
    `- 医療機関 / Clinic: ${payload.clinicName}${
      payload.clinicNameEn ? ` (${payload.clinicNameEn})` : ''
    }`,
    `- 住所 / Address: ${payload.clinicAddress}`,
    ...(payload.clinicPhone ? [`- 電話 / Phone: ${payload.clinicPhone}`] : []),
    `- ${labels.mapsButtonLabel}: ${mapsDirectionsUrl}`,
    '',
    `========================================`,
    labels.sectionSummary,
    `========================================`,
    `[日本語 / ja-JP] ${summaryJa}`,
    ...(locale !== 'ja-JP'
      ? [`[${preset.headerShortLabel} / ${locale}] ${summaryUser}`]
      : []),
    '',
    `========================================`,
    labels.sectionChecklist,
    `========================================`,
    ...phase1Copy.checklistItems.map((item) =>
      locale === 'ja-JP' ? `[ ] ${item.ja}` : `[ ] ${item.user} / ${item.ja}`,
    ),
    '',
    `========================================`,
    labels.sectionTranscript,
    `========================================`,
    ...(transcriptLines.length > 0
      ? transcriptLines.flatMap((line, idx) => [
          `${idx + 1}. ${line.speakerUser}: ${line.textJa}`,
          ...(line.textUser
            ? [`   (${preset.headerShortLabel}) ${line.textUser}`]
            : []),
        ])
      : ['（通話記録なし / No transcript recorded）']),
    '',
    `========================================`,
    labels.sectionStep5Link,
    `========================================`,
    `${labels.step5ButtonLabel}: ${step5DirectUrl}`,
    labels.step5LinkHint,
  ];

  const plainTextBody = plainLines.join('\n');

  const checklistHtml = phase1Copy.checklistItems
    .map(
      (item) =>
        `<li style="margin-bottom:6px;"><strong>${escapeHtml(
          locale === 'ja-JP' ? item.ja : item.user,
        )}</strong>${
          locale !== 'ja-JP'
            ? `<br/><span style="color:#475569;font-size:12px;">🇯🇵 ${escapeHtml(item.ja)}</span>`
            : ''
        }</li>`,
    )
    .join('');

  const transcriptHtml =
    transcriptLines.length > 0
      ? transcriptLines
          .map(
            (line) =>
              `<div style="padding:8px 10px;margin-bottom:8px;border-left:3px solid #0d9488;background:#f8fafc;">
                <div style="font-size:12px;font-weight:700;color:#0f766e;">${escapeHtml(
                  line.speakerUser,
                )}</div>
                <div style="font-size:14px;color:#0f172a;margin-top:2px;">🇯🇵 ${escapeHtml(
                  line.textJa,
                )}</div>
                ${
                  line.textUser
                    ? `<div style="font-size:13px;color:#334155;margin-top:2px;">🌐 ${escapeHtml(
                        line.textUser,
                      )}</div>`
                    : ''
                }
              </div>`,
          )
          .join('')
      : `<p style="font-size:13px;color:#64748b;">（通話記録なし）</p>`;

  // 注意：窓口提示用の大文字カードUIはメールに含めず、リマインド・家族共有・2言語通話ログ記録・Step 5直リンクに特化
  const htmlBody = `<!DOCTYPE html>
<html lang="${escapeHtml(locale)}">
<body style="margin:0;padding:16px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;color:#0f172a;background:#f8fafc;line-height:1.6;">
  <div style="max-width:600px;margin:0 auto;background:#ffffff;border:1px solid #cbd5e1;border-radius:12px;padding:20px;">
    <p style="margin:0 0 4px;font-size:12px;font-weight:700;color:#0f766e;">EchoBridge Care</p>
    <h1 style="margin:0 0 8px;font-size:18px;color:#0f172a;">${escapeHtml(labels.introHeading)}</h1>
    <p style="margin:0 0 16px;font-size:13px;color:#334155;">${escapeHtml(labels.introNote)}</p>

    <h2 style="font-size:15px;border-bottom:1px solid #e2e8f0;padding-bottom:4px;">${escapeHtml(
      labels.sectionBooking,
    )}</h2>
    <ul style="padding-left:18px;font-size:14px;">
      <li><strong>予約日時:</strong> ${escapeHtml(appointmentDateTimeLabel)}</li>
      <li><strong>クリニック:</strong> ${escapeHtml(payload.clinicName)}</li>
      <li><strong>住所:</strong> ${escapeHtml(payload.clinicAddress)}</li>
    </ul>
    <p style="margin:10px 0 18px;">
      <a href="${escapeHtml(
        mapsDirectionsUrl,
      )}" style="display:inline-block;padding:10px 14px;background:#0f766e;color:#ffffff;text-decoration:none;border-radius:8px;font-weight:700;font-size:13px;">
        🗺️ ${escapeHtml(labels.mapsButtonLabel)}
      </a>
    </p>

    <h2 style="font-size:15px;border-bottom:1px solid #e2e8f0;padding-bottom:4px;">${escapeHtml(
      labels.sectionSummary,
    )}</h2>
    <p style="font-size:13px;margin:6px 0;"><strong>🇯🇵 日本語 (ja-JP):</strong> ${escapeHtml(
      summaryJa,
    )}</p>
    ${
      locale !== 'ja-JP'
        ? `<p style="font-size:13px;margin:6px 0;"><strong>🌐 ${escapeHtml(
            preset.nativeName,
          )}:</strong> ${escapeHtml(summaryUser)}</p>`
        : ''
    }

    <h2 style="font-size:15px;border-bottom:1px solid #e2e8f0;padding-bottom:4px;margin-top:18px;">${escapeHtml(
      labels.sectionChecklist,
    )}</h2>
    <ul style="padding-left:18px;font-size:13px;">
      ${checklistHtml}
    </ul>

    <h2 style="font-size:15px;border-bottom:1px solid #e2e8f0;padding-bottom:4px;margin-top:18px;">${escapeHtml(
      labels.sectionTranscript,
    )}</h2>
    ${transcriptHtml}

    <h2 style="font-size:15px;border-bottom:1px solid #e2e8f0;padding-bottom:4px;margin-top:18px;">${escapeHtml(
      labels.sectionStep5Link,
    )}</h2>
    <p style="margin:10px 0;">
      <a href="${escapeHtml(
        step5DirectUrl,
      )}" style="display:inline-block;padding:11px 16px;background:#115e59;color:#ffffff;text-decoration:none;border-radius:8px;font-weight:700;font-size:14px;">
        🏥 ${escapeHtml(labels.step5ButtonLabel)}
      </a>
    </p>
    <p style="font-size:12px;color:#475569;margin:6px 0 0;">${escapeHtml(labels.step5LinkHint)}</p>
  </div>
</body>
</html>`;

  return {
    from: fromHeaderDisplay,
    to: payload.patientEmail.trim(),
    cc: cleanCc,
    subject,
    appointmentDateTimeLabel,
    clinicName: payload.clinicName,
    clinicAddress: payload.clinicAddress,
    mapsDirectionsUrl,
    step5DirectUrl,
    bilingualSummary: {
      ja: summaryJa,
      user: summaryUser,
      userLocale: locale,
    },
    checklistItems: phase1Copy.checklistItems.map((item) => ({ ...item })),
    transcriptLines,
    plainTextBody,
    htmlBody,
  };
}

function buildRawMimeMessage(preview: EmailPreviewData, senderEmail: string): string {
  const boundary = `ebcare_${Date.now().toString(36)}`;
  const headers = [
    `From: "EchoBridge Care" <${senderEmail}>`,
    `To: ${preview.to}`,
    ...(preview.cc ? [`Cc: ${preview.cc}`] : []),
    `Subject: ${encodeMimeHeaderUtf8(preview.subject)}`,
    'MIME-Version: 1.0',
    `Content-Type: multipart/alternative; boundary="${boundary}"`,
  ];

  const plainBase64 = Buffer.from(preview.plainTextBody, 'utf8').toString('base64');
  const htmlBase64 = Buffer.from(preview.htmlBody, 'utf8').toString('base64');

  return [
    ...headers,
    '',
    `--${boundary}`,
    'Content-Type: text/plain; charset="UTF-8"',
    'Content-Transfer-Encoding: base64',
    '',
    plainBase64,
    `--${boundary}`,
    'Content-Type: text/html; charset="UTF-8"',
    'Content-Transfer-Encoding: base64',
    '',
    htmlBase64,
    `--${boundary}--`,
    '',
  ].join('\r\n');
}

/**
 * Gmail API (OAuth2 リフレッシュトークン方式) による受診前日リマインド＆家族CCメール送信。
 * 認証環境変数が未設定またはトークン取得失敗時はエラーにせず、`preview_fallback` を返して
 * フロントエンド側で「送信メールプレビューモーダル」を表示できるようにする。
 */
export async function sendReminderEmail(
  payload: ReminderRequestPayload,
  options?: {
    env?: Record<string, string | undefined>;
    fetchImpl?: typeof fetch;
  },
): Promise<SendReminderResult> {
  const env = options?.env ?? process.env;
  const fetchFn = options?.fetchImpl ?? fetch;

  const clientId = env.GMAIL_CLIENT_ID?.trim() ?? '';
  const clientSecret = env.GMAIL_CLIENT_SECRET?.trim() ?? '';
  const refreshToken = env.GMAIL_REFRESH_TOKEN?.trim() ?? '';
  const senderEmail =
    env.GMAIL_SENDER_EMAIL?.trim() || 'noreply-care@echobridge.example';

  const preview = buildReminderEmailPreview(payload, senderEmail);
  const sentAt = new Date().toISOString();

  if (!clientId || !clientSecret || !refreshToken || !env.GMAIL_SENDER_EMAIL?.trim()) {
    return {
      deliveryMode: 'preview_fallback',
      messageId: `preview-local-${Date.now()}`,
      sentAt,
      preview,
      fallbackReason: 'gmail_credentials_not_configured',
    };
  }

  try {
    const tokenRes = await fetchFn('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: clientId,
        client_secret: clientSecret,
        refresh_token: refreshToken,
        grant_type: 'refresh_token',
      }).toString(),
    });

    if (!tokenRes.ok) {
      return {
        deliveryMode: 'preview_fallback',
        messageId: `preview-oauth-fallback-${Date.now()}`,
        sentAt,
        preview,
        fallbackReason: `gmail_oauth_http_${tokenRes.status}`,
      };
    }

    const tokenJson = (await tokenRes.json()) as { access_token?: string };
    if (!tokenJson.access_token) {
      return {
        deliveryMode: 'preview_fallback',
        messageId: `preview-token-missing-${Date.now()}`,
        sentAt,
        preview,
        fallbackReason: 'gmail_access_token_missing',
      };
    }

    const rawMime = buildRawMimeMessage(preview, senderEmail);
    const sendRes = await fetchFn(
      'https://gmail.googleapis.com/gmail/v1/users/me/messages/send',
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${tokenJson.access_token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          raw: toBase64Url(rawMime),
        }),
      },
    );

    if (!sendRes.ok) {
      return {
        deliveryMode: 'preview_fallback',
        messageId: `preview-send-fallback-${Date.now()}`,
        sentAt,
        preview,
        fallbackReason: `gmail_send_http_${sendRes.status}`,
      };
    }

    const sendJson = (await sendRes.json()) as { id?: string };
    return {
      deliveryMode: 'gmail_api',
      messageId: sendJson.id ?? `gmail-${Date.now()}`,
      sentAt,
      preview,
    };
  } catch {
    return {
      deliveryMode: 'preview_fallback',
      messageId: `preview-network-fallback-${Date.now()}`,
      sentAt,
      preview,
      fallbackReason: 'gmail_network_error',
    };
  }
}

import {
  formatJapanesePreferredTimesSentence,
  stripTrailingPreferredTimes,
} from './i18n';
import type { SupportedLocale, UserLanguage } from './userLanguage';

/** AIブラッシュアップ対象の入力欄種別。 */
export type DraftPolishField = 'symptoms' | 'intent' | 'consult_memo';

export interface DraftPolishInput {
  text: string;
  field: DraftPolishField;
  userLanguage: UserLanguage;
  userLocale?: SupportedLocale;
  departmentLabel?: string;
  preferredSlots?: string[];
}

function normalizeColloquialJa(raw: string): string {
  return raw
    .normalize('NFKC')
    .replace(/\r?\n+/g, '、')
    .replace(/きのう/g, '昨日')
    .replace(/おととい/g, '一昨日')
    .replace(/けさ/g, '今朝')
    .replace(/ゆうべ/g, '昨夜')
    .replace(/(?:のど|喉)が?痛(?:い|くて)|(?:のど|喉)の痛み/g, '咽頭痛（喉の痛み）')
    .replace(/(?:あたま|頭)が?痛(?:い|くて)/g, '頭痛')
    .replace(/(?:おなか|お腹)が?痛(?:い|くて)/g, '腹痛')
    .replace(/(?:みみ|耳)が?痛(?:い|くて)/g, '耳の痛み')
    .replace(/熱が?\s*(\d{2}(?:\.\d)?)\s*(?:度|℃)/g, '$1度の発熱')
    .replace(/(\d{2}(?:\.\d)?)\s*(?:度|℃)の熱/g, '$1度の発熱')
    .replace(/(?:昨日|昨夜|今朝|一昨日)から熱と/g, (m) => m.replace('熱と', '発熱と'))
    .replace(/アレルギー(?:は)?(?:なし|ないです)/g, '薬物・食物アレルギーはございません')
    .replace(/今日(?:み|診)てもらいたい(?:です)?/g, '本日の受診を希望しております')
    .replace(/(?:み|診)てもらいたい(?:です)?/g, '受診を希望しております')
    .replace(/、{2,}/g, '、')
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizeColloquialEn(raw: string): string {
  const compact = raw
    .replace(/\r?\n+/g, ', ')
    .replace(/\bw\/\b/gi, 'with')
    .replace(/\btemp\b/gi, 'temperature')
    .replace(/\b(?:my\s+)?throat hurts\b/gi, 'a sore throat')
    .replace(/\b(?:my\s+)?stomach hurts\b/gi, 'abdominal pain')
    .replace(/\b(?:my\s+)?head hurts\b/gi, 'a headache')
    .replace(/\bno allergies\b/gi, 'no known drug or food allergies')
    .replace(/(\d{2}(?:\.\d)?)\s*(?:c|deg|degrees)\b/gi, '$1°C')
    .replace(/\bfever\s+(\d{2}(?:\.\d)?(?:°C)?)/gi, 'a $1 fever')
    .replace(/\s+/g, ' ')
    .trim();
  if (!compact) return '';
  return compact.charAt(0).toUpperCase() + compact.slice(1);
}

/**
 * Gemini API 未設定時・タイムアウト時でも即座に自然な医療表現へ整形するローカルフォールバック。
 * ユーザーが入力していない症状や事実を創作せず、丁寧で伝わりやすい文章へ整える。
 */
export function polishDraftLocally(input: DraftPolishInput): string {
  const raw = stripTrailingPreferredTimes(input.text.trim());
  if (!raw) return '';

  const slots = (input.preferredSlots ?? []).map((s) => s.trim()).filter(Boolean).slice(0, 3);
  const dept = input.departmentLabel?.trim() ?? '';
  const locale = input.userLocale;

  if (locale === 'cmn-Hans-CN') {
    const clean = raw.replace(/[。．.!！?？、,\s]+$/, '');
    if (input.field === 'intent') {
      const slotPart =
        slots.length > 0
          ? `。希望就诊时间：${slots.map((s, idx) => `第${idx + 1}志愿：${s}`).join('、')}。`
          : '。';
      const deptPart = dept ? `${dept}` : '初诊';
      if (/预约/.test(clean)) return `${clean}${slotPart}`;
      return `您好，因出现以下症状希望预约${deptPart}：${clean}${slotPart}`;
    }
    if (input.field === 'consult_memo') {
      return `主要症状与经过：${clean}。麻烦医生今天为我诊察。`;
    }
    return /就诊|预约|看诊/.test(clean) ? `${clean}。` : `${clean}，希望预约医生就诊咨询。`;
  }

  if (locale === 'yue-Hant-HK') {
    const clean = raw.replace(/[。．.!！?？、,\s]+$/, '');
    if (input.field === 'intent') {
      const slotPart =
        slots.length > 0
          ? `。希望應診時間：${slots.map((s, idx) => `第${idx + 1}選擇：${s}`).join('、')}。`
          : '。';
      const deptPart = dept ? `${dept}` : '初診';
      if (/預約/.test(clean)) return `${clean}${slotPart}`;
      return `你好，因為有以下症狀想預約睇${deptPart}：${clean}${slotPart}`;
    }
    if (input.field === 'consult_memo') {
      return `主要症狀及經過：${clean}。唔該醫生今日幫我檢查。`;
    }
    return /求診|預約|睇醫生/.test(clean) ? `${clean}。` : `${clean}，希望預約醫生求診。`;
  }

  if (locale === 'ko-KR') {
    const clean = raw.replace(/[。．.!！?？、,\s]+$/, '');
    if (input.field === 'intent') {
      const slotPart =
        slots.length > 0
          ? ` 희망 진료 일시: ${slots.map((s, idx) => `${idx + 1}순위 ${s}`).join(', ')}.`
          : '';
      const deptPart = dept ? `${dept} ` : '';
      if (/예약/.test(clean)) return `${clean}.${slotPart}`.trim();
      return `다음 증상으로 ${deptPart}초진 예약을 부탁드립니다: ${clean}.${slotPart}`.trim();
    }
    if (input.field === 'consult_memo') {
      return `주요 증상 및 경과: ${clean}. 오늘 진찰 잘 부탁드립니다.`;
    }
    return /진료|예약|상담/.test(clean) ? `${clean}.` : `${clean} 증상이 있어 진료 상담을 희망합니다.`;
  }

  if (locale === 'fr-FR') {
    const clean = raw.replace(/[.!?,;\s]+$/, '');
    if (input.field === 'intent') {
      const slotPart =
        slots.length > 0
          ? ` Créneaux souhaités : ${slots.map((s, idx) => `(${idx + 1}) ${s}`).join(', ')}.`
          : '';
      const deptPart = dept ? ` (${dept})` : '';
      if (/rendez-vous|réserver/i.test(clean)) return `${clean}.${slotPart}`.trim();
      return `Je souhaiterais prendre un premier rendez-vous${deptPart} pour les symptômes suivants : ${clean}.${slotPart}`.trim();
    }
    if (input.field === 'consult_memo') {
      return `Symptômes et évolution : ${clean}. Merci pour votre consultation aujourd’hui.`;
    }
    return /rendez-vous|consulter/i.test(clean)
      ? `${clean}.`
      : `Je présente les symptômes suivants : ${clean}, et je souhaiterais consulter un médecin.`;
  }

  if (input.userLanguage === 'en') {
    const baseEn = normalizeColloquialEn(raw).replace(/[.!?,;\s]+$/, '');
    if (input.field === 'intent') {
      const hasBookingPhrase = /\b(appointment|book|schedule|visit|calling)\b/i.test(baseEn);
      const slotPart =
        slots.length > 0 && !slots.some((slot) => baseEn.includes(slot))
          ? ` Preferred times: ${slots.map((s, idx) => `(${idx + 1}) ${s}`).join(', ')}.`
          : '';
      if (hasBookingPhrase) {
        return `${baseEn.replace(/\bi want to\b/gi, 'I would like to')}.${slotPart}`.trim();
      }
      const deptPart = dept ? `${dept} ` : '';
      return `I would like to request a first-visit ${deptPart}appointment regarding the following symptoms: ${baseEn}.${slotPart}`.trim();
    }

    if (input.field === 'consult_memo') {
      if (/\b(please|appreciate|thank you|today)\b/i.test(baseEn)) {
        return `${baseEn}. Please let me know what you recommend.`;
      }
      return `Symptoms & course: ${baseEn}. Thank you for examining me today.`;
    }

    // symptoms (Step 1)
    if (/\b(would like|looking for|request|appointment|consult)\b/i.test(baseEn)) {
      return `${baseEn.replace(/\blooking for\b/gi, 'I would like to request')}.`;
    }
    return `I have been experiencing ${baseEn.charAt(0).toLowerCase() + baseEn.slice(1)}, and I would like to consult a doctor.`;
  }

  // Japanese ('ja')
  const baseJa = normalizeColloquialJa(raw).replace(/[。．.!！?？、,\s]+$/, '');

  if (input.field === 'intent') {
    const slotSuffix =
      slots.length > 0 && !slots.some((slot) => baseJa.includes(slot))
        ? `。${formatJapanesePreferredTimesSentence(slots)}`
        : '';

    if (/初診予約したい|予約したい|予約を取りたい/.test(baseJa)) {
      const refined = baseJa
        .replace(/初診予約したい(?:です)?/g, '初診の予約をお願いしたくご連絡いたしました')
        .replace(/予約(?:を)?取りたい(?:です)?/g, '予約をお願いしたくご連絡いたしました')
        .replace(/予約したい(?:です)?/g, '予約をお願いしたくご連絡いたしました');
      return `${refined}${slotSuffix}`;
    }

    if (/予約をお願い|受診をお願い|相談をお願い/.test(baseJa)) {
      const refined = baseJa
        .replace(/お願いしたいです$/, 'お願いいたしたく存じます')
        .replace(/取りたいです$/, 'お願いしたいです');
      return `${refined}${slotSuffix}`;
    }

    const deptPhrase = dept && !baseJa.includes(dept) ? `${dept}での` : '';
    const clause = /(?:です|ます|あります|ございます)$/.test(baseJa)
      ? `${baseJa}。そのため、${deptPhrase}初診の予約をお願いしたくご連絡いたしました`
      : `${baseJa}の症状があるため、${deptPhrase}初診の予約をお願いしたくご連絡いたしました`;
    return `${clause}${slotSuffix}`;
  }

  if (input.field === 'consult_memo') {
    if (/お願いいたし|お願いします/.test(baseJa)) {
      return `${baseJa}。`;
    }
    if (/(?:です|ます|あります|ございます)$/.test(baseJa)) {
      return `${baseJa.replace(/あります$/, 'ございます')}。本日は診察をお願いいたします。`;
    }
    return `${baseJa}の症状がございます。本日は診察をお願いいたします。`;
  }

  // symptoms (Step 1)
  if (/受診|診察|予約|相談|希望/.test(baseJa)) {
    const refined = baseJa
      .replace(/取りたいです$/, '希望しております')
      .replace(/相談したいです$/, 'ご相談を希望しております');
    return `${refined}。`;
  }

  if (/(?:です|ます|あります|ございます)$/.test(baseJa)) {
    return `${baseJa}。受診のご相談を希望しております。`;
  }
  return `${baseJa}の症状があり、受診を希望しております。`;
}

/**
 * `/api/polish-draft` を呼び出し、通信エラーやオフライン時は即座にローカル医療表現整形へフォールバックする。
 */
export async function requestDraftPolish(input: DraftPolishInput): Promise<{
  polishedText: string;
  aiSource: 'gemini' | 'fallback';
}> {
  const trimmed = input.text.trim();
  if (!trimmed) {
    return { polishedText: '', aiSource: 'fallback' };
  }
  try {
    const res = await fetch('/api/polish-draft', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    });
    if (!res.ok) throw new Error('polish_draft_failed');
    const data = (await res.json()) as {
      polishedText?: string;
      ai?: { source?: 'gemini' | 'fallback' };
    };
    const resolved = data.polishedText?.trim();
    if (!resolved) throw new Error('empty_polished_text');
    return {
      polishedText: resolved,
      aiSource: data.ai?.source === 'gemini' ? 'gemini' : 'fallback',
    };
  } catch {
    return {
      polishedText: polishDraftLocally(input),
      aiSource: 'fallback',
    };
  }
}

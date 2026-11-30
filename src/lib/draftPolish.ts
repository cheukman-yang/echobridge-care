import {
  formatJapanesePreferredTimesSentence,
  stripTrailingPreferredTimes,
} from './i18n';
import type { SupportedLocale, UserLanguage } from './userLanguage';

/** AIブラッシュアップ対象の入力欄種別。 */
export type DraftPolishField = 'symptoms' | 'intent' | 'consult_memo' | 'chat_reply';

export type PreferredTimingIntent = 'today_or_earliest' | 'specific_schedule' | 'unspecified';

export interface DraftPolishInput {
  text: string;
  field: DraftPolishField;
  userLanguage: UserLanguage;
  userLocale?: SupportedLocale;
  departmentLabel?: string;
  preferredSlots?: string[];
}

const TODAY_OR_EARLIEST_SLOT_RE =
  /最短|今日中|本日中|今日の(?:午前|午後|夕方)|本日の?(?:受診|診察|予約|ご来院)?|\b(?:today|asap|earliest)\b|今天(?:之内|可以|可约|上午|下午)?|最快|今日(?:之內|上晝|下晝|睇|求診)?|오늘\s*(?:중|오전|오후)?|최단|가장\s*빠른|aujourd[’']hui|au\s+plus\s+tôt/iu;

const SPECIFIC_FUTURE_SCHEDULE_RE =
  /(?:月|火|水|木|金|土|日)曜(?:日)?|来週|再来週|明日|あした|明後日|あさって|\d{1,2}\s*[月/]\s*\d{1,2}\s*日?|\b(?:mon(?:day)?|tue(?:sday)?|wed(?:nesday)?|thu(?:rsday)?|fri(?:day)?|sat(?:urday)?|sun(?:day)?|tomorrow|day\s+after\s+tomorrow|next\s+week)\b|(?:星期[一二三四五六日天]|周[一二三四五六日末]|明天|后天|下周|\d{1,2}月\d{1,2}[日号])|(?:禮拜[一二三四五六日]|聽日|後日|下星期)|(?:월|화|수|목|금|토|일)요일|\b(?:월|화|수|목|금|토|일)\s*(?:오전|오후|종일)|내일|모레|다음\s*주|\b(?:lun(?:di)?|mar(?:di)?|mer(?:credi)?|jeu(?:di)?|ven(?:dredi)?|sam(?:edi)?|dim(?:anche)?|demain|après-demain|semaine\s+prochaine)\b/iu;

const TODAY_VISIT_REQUEST_IN_TEXT_RE =
  /最短|今日中|本日中|本日(?:の|に|で)?(?:受診|診察|予約|ご来院)|今日(?:に|で)?(?:受診|診察|予約|みてもらい|診てもらい)|(?<!from\s)(?<!since\s)\btoday\b(?=\s*(?:\?|$|\.|,|for|at|am|pm))|\b(?:earliest|asap|right away|as soon as possible)\b|今天(?:之内|可以)?(?:就诊|看诊|预约)|最快|今日(?:之內|可唔可以)?(?:睇醫生|睇症|求診|預約)|오늘\s*(?:중|진료|방문|예약)|최단|가장\s*빠른|(?:consulter|rendez-vous|visite)[^\n.!?]*aujourd[’']hui|au\s+plus\s+tôt/iu;

const JA_SYMPTOM_WORD_RE =
  /熱|発熱|痛|咳|咽|のど|喉|鼻|痰|吐|嘔吐|下痢|腹|頭|耳|皮膚|発疹|かゆ|湿疹|めまい|だる|倦怠|息|胸|症状|薬|アレルギ|風邪|体調|悪寒|寒気|\d{2}(?:\.\d)?\s*(?:度|℃)/u;

/**
 * 希望日時候補・入力テキストから「当日／最短希望」か「特定曜日・後日指定」かを判定する。
 * 「今朝から」「今日から」などの症状発症時期は当日受診希望と誤認しない。
 */
export function classifyPreferredTimingIntent(
  text: string,
  preferredSlots?: readonly string[],
): PreferredTimingIntent {
  const slots = (preferredSlots ?? []).map((s) => s.trim()).filter(Boolean);
  if (slots.length > 0) {
    const hasSpecificInSlots = slots.some((s) => SPECIFIC_FUTURE_SCHEDULE_RE.test(s));
    const hasTodayInSlots = slots.some((s) => TODAY_OR_EARLIEST_SLOT_RE.test(s));
    if (hasSpecificInSlots && !hasTodayInSlots) {
      return 'specific_schedule';
    }
    if (hasTodayInSlots && !hasSpecificInSlots) {
      return SPECIFIC_FUTURE_SCHEDULE_RE.test(text) ? 'specific_schedule' : 'today_or_earliest';
    }
    if (hasSpecificInSlots && hasTodayInSlots) {
      return 'unspecified';
    }
  }

  const trimmed = text.trim();
  const hasSpecific = SPECIFIC_FUTURE_SCHEDULE_RE.test(trimmed);
  const hasExplicitTodayOrEarliest = TODAY_VISIT_REQUEST_IN_TEXT_RE.test(trimmed);
  if (hasSpecific && !/最短|今日中|本日中/u.test(trimmed)) {
    return 'specific_schedule';
  }
  if (!hasSpecific && hasExplicitTodayOrEarliest) {
    return 'today_or_earliest';
  }
  if (hasSpecific && hasExplicitTodayOrEarliest) {
    return 'unspecified';
  }
  return 'unspecified';
}

/**
 * 特定曜日・後日（月曜日、明日など）の希望時に、矛盾する「本日受診」「今日受診」句のみを除去・整形する。
 * 「今朝から熱」「今日から咳」等の症状発症表現は保持する。
 */
export function stripContradictoryTodayVisitClauses(
  text: string,
  locale: SupportedLocale = 'ja-JP',
): string {
  let out = text.trim();
  if (!out) return '';

  if (locale === 'ja-JP') {
    out = out
      .replace(/[。．.\s]*本日(?:中に|の)?受診(?:すること)?は可能でしょうか[。？?]?/gu, '')
      .replace(/[。．.\s]*本日中のご受診は可能でしょうか[。？?]?/gu, '')
      .replace(/本日の(?:受診|診察|ご予約|予約|ご来院)(?:を希望(?:いたします|しております|します))?/gu, (m) =>
        m.includes('希望') ? '受診を希望しております' : '受診',
      )
      .replace(/本日(?:中)?(?:に|で)?(受診|診察|予約|ご来院)/gu, '$1')
      .replace(
        /今日(?:中)?(?:に|で)?(受診できる|受診したい|診てもらいたい|みてもらいたい|予約したい|診察(?:してほしい|を受けたい))/gu,
        '$1',
      )
      .replace(/、{2,}/gu, '、')
      .replace(/。{2,}/gu, '。')
      .replace(/^(?:ですが|けれど(?:も)?)[、,\s]*/u, '');
    return out.trim();
  }

  if (locale === 'en-US') {
    return out
      .replace(/\s*Would it be possible to (?:be seen|visit|come in) today\??/giu, '')
      .replace(/\b(appointment|visit|be seen|come in|consult(?: a doctor)?)\s+(?:for\s+)?today\b/giu, '$1')
      .replace(/\btoday['’]?s appointment\b/giu, 'an appointment')
      .replace(/\s{2,}/g, ' ')
      .replace(/\s+([.,!?])/g, '$1')
      .trim();
  }

  if (locale === 'cmn-Hans-CN') {
    return out
      .replace(/[。？?\s]*请问今天可以(?:就诊|看诊|预约)吗[？?]?/gu, '')
      .replace(/今天(?:之内)?(?:可以|可否|想要|想)?(?=(?:就诊|看诊|预约))/gu, '')
      .replace(/\s{2,}/g, ' ')
      .trim();
  }

  if (locale === 'yue-Hant-HK') {
    return out
      .replace(/[。？?\s]*請問今日可唔可以(?:睇醫生|求診|預約)[？?]?/gu, '')
      .replace(/今日(?:之內)?(?:可唔可以|可以|想)?(?=(?:睇醫生|睇症|求診|預約))/gu, '')
      .replace(/\s{2,}/g, ' ')
      .trim();
  }

  if (locale === 'ko-KR') {
    return out
      .replace(/[.\s?]*오늘\s*(?:중\s*)?(?:진료|방문|예약)(?:이|을)?\s*가능할까요[?]?/gu, '')
      .replace(/오늘\s*(?:중\s*)?(?=(?:진료|방문|예약))/gu, '')
      .replace(/\s{2,}/g, ' ')
      .trim();
  }

  return out
    .replace(/\s*Serait-il possible de consulter aujourd[’']hui\s*\??/giu, '')
    .replace(/\b(consulter|rendez-vous|visite)\s+aujourd[’']hui\b/giu, '$1')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

export function hasContradictoryTodayPhrase(
  text: string,
  locale: SupportedLocale = 'ja-JP',
): boolean {
  if (locale === 'ja-JP') {
    return /本日(?:受診|中の?|の?(?:受診|診察|予約|ご来院))|今日(?:中)?(?:に|で)?(?:受診|診察|予約|みてもらい|診てもらい)/u.test(
      text,
    );
  }
  if (locale === 'en-US') {
    return /\b(?:be seen|visit|come in|consult(?: a doctor)?|appointment)\s+(?:for\s+)?today\b|to visit today/iu.test(
      text,
    );
  }
  if (locale === 'cmn-Hans-CN') {
    return /今天(?:之内)?(?:可以|可否)?(?:就诊|看诊|预约)/u.test(text);
  }
  if (locale === 'yue-Hant-HK') {
    return /今日(?:之內)?(?:可唔可以|可以)?(?:睇醫生|睇症|求診|預約)/u.test(text);
  }
  if (locale === 'ko-KR') {
    return /오늘\s*(?:중\s*)?(?:진료|방문|예약)/u.test(text);
  }
  return /(?:consulter|rendez-vous|visite)[^\n.!?]*aujourd[’']hui/iu.test(text);
}

function normalizeColloquialJa(raw: string, allowTodayVisitConversion = true): string {
  const replaced = raw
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
    .replace(/アレルギー(?:は)?(?:なし|ないです)/g, '薬物・食物アレルギーはございません');

  return (
    allowTodayVisitConversion
      ? replaced.replace(/今日(?:み|診)てもらいたい(?:です)?/g, '本日の受診を希望しております')
      : replaced.replace(/今日(?:み|診)てもらいたい(?:です)?/g, '受診を希望しております')
  )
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
 * 会話中の短い返答（「ありがとう」「わかりました」「はい」「大丈夫です」など）を
 * 無関係な予約・症状テンプレートへすり替えず、元の意味のまま自然な敬語へ整える。
 */
export function polishShortConversationalReply(
  raw: string,
  locale: SupportedLocale,
): string | null {
  const normalized = raw
    .normalize('NFKC')
    .trim()
    .replace(/[。．.!！?？、,\s]+$/g, '');
  if (!normalized) return null;
  const lower = normalized.toLowerCase();

  if (locale === 'ja-JP') {
    if (/^(?:ありがと|ありがとう|ありがとうございます|ありがとうございまし?た?|どうもありがと(?:う)?|感謝|お礼)$/u.test(normalized)) {
      return 'ありがとうございます。';
    }
    if (/^(?:わかりました|分かりました|わかった|了解|りょうかい|ok|おっけー|承知(?:しました|いたしました)?)$/iu.test(normalized)) {
      return '承知いたしました。';
    }
    if (/^(?:はい|うん|ええ|そうです|はいそうです|その通りです)$/u.test(normalized)) {
      return 'はい、承知いたしました。';
    }
    if (/^(?:いいえ|いえ|ちがいます|違います|ない|ないです|ありません|なし|特にな[いし])$/u.test(normalized)) {
      return 'いいえ、ございません。';
    }
    if (/^(?:おねがい|お願い|お願いします|お願いいたします|よろしく|よろしくお願いします|よろしくお願いいたします)$/u.test(normalized)) {
      return 'よろしくお願いいたします。';
    }
    if (/^(?:すみません|すいません|ごめん|ごめんなさい|失礼しました|申し訳ありません)$/u.test(normalized)) {
      return '恐れ入ります。';
    }
    if (/^(?:ちょっと待って|少し待って|待ってください|少々お待ちください)$/u.test(normalized)) {
      return '少々お待ちいただけますでしょうか。';
    }
    if (/^(?:大丈夫|大丈夫です|問題ない|問題ないです|問題ありません|平気です)$/u.test(normalized)) {
      return '大丈夫です。ありがとうございます。';
    }
    return null;
  }

  if (locale === 'en-US') {
    if (/^(?:thanks|thank you|thank you very much|thx|ty)$/i.test(lower)) {
      return 'Thank you very much.';
    }
    if (/^(?:ok|okay|got it|understood|i see|sounds good|alright)$/i.test(lower)) {
      return 'Understood, thank you.';
    }
    if (/^(?:yes|yeah|yep|sure|correct)$/i.test(lower)) {
      return 'Yes, that is correct.';
    }
    if (/^(?:no|nope|none|nothing|not really)$/i.test(lower)) {
      return 'No, thank you.';
    }
    if (/^(?:sorry|excuse me|pardon)$/i.test(lower)) {
      return 'Excuse me, thank you for waiting.';
    }
    if (/^(?:please|thank you please)$/i.test(lower)) {
      return 'Please go ahead, thank you.';
    }
    return null;
  }

  if (locale === 'cmn-Hans-CN') {
    if (/^(?:谢谢|感谢|多谢|谢谢您|非常感谢)$/u.test(normalized)) return '非常感谢。';
    if (/^(?:好的|好|明白|明白了|知道|知道了|了解|收到|ok)$/iu.test(normalized)) return '好的，我明白了。';
    if (/^(?:是|是的|对|对的|没错)$/u.test(normalized)) return '是的，没错。';
    if (/^(?:不|不是|没有|没|不需要)$/u.test(normalized)) return '没有，不需要。';
    if (/^(?:不好意思|抱歉|对不起)$/u.test(normalized)) return '不好意思，劳驾您了。';
    return null;
  }

  if (locale === 'yue-Hant-HK') {
    if (/^(?:唔該|多謝|唔該晒|多謝晒|感謝)$/u.test(normalized)) return '唔該晒，多謝你。';
    if (/^(?:好|好呀|好嘅|明白|知道了|知道|收到|ok)$/iu.test(normalized)) return '好嘅，我明白。';
    if (/^(?:係|係呀|啱|無錯)$/u.test(normalized)) return '係呀，無錯。';
    if (/^(?:唔係|無|冇|唔使)$/u.test(normalized)) return '唔係／無呀，唔該晒。';
    if (/^(?:唔好意思|對唔住|抱歉)$/u.test(normalized)) return '唔好意思，麻煩晒你。';
    return null;
  }

  if (locale === 'ko-KR') {
    if (/^(?:고마워|고마워요|고맙습니다|감사|감사합니다|감사해요)$/u.test(normalized)) return '감사합니다.';
    if (/^(?:네|예|알겠어|알겠어요|알겠습니다|오케이|ok)$/iu.test(normalized)) return '알겠습니다.';
    if (/^(?:아니|아니요|아니오|없어요|없습니다|없음)$/u.test(normalized)) return '아니요, 없습니다.';
    if (/^(?:죄송|죄송해요|죄송합니다|미안|미안해요)$/u.test(normalized)) return '죄송합니다.';
    return null;
  }

  if (locale === 'fr-FR') {
    if (/^(?:merci|merci beaucoup|merci bien)$/i.test(lower)) return 'Merci beaucoup.';
    if (/^(?:ok|d['’]accord|compris|entendu|très bien)$/i.test(lower)) return 'D’accord, c’est bien compris.';
    if (/^(?:oui|oui c['’]est ça)$/i.test(lower)) return 'Oui, tout à fait.';
    if (/^(?:non|aucun|rien)$/i.test(lower)) return 'Non, merci.';
    if (/^(?:pardon|désolé|désolée|excusez-moi)$/i.test(lower)) return 'Veuillez m’excuser.';
    return null;
  }

  return null;
}

/**
 * AI整形結果が元の意味（「ありがとう」など）を無関係な予約・診察開始テンプレートへ
 * すり替えていないかを検査するガード関数。
 */
export function isHallucinatedBookingTemplate(original: string, polished: string): boolean {
  const origTrim = original.trim();
  const polTrim = polished.trim();
  if (!origTrim || !polTrim) return false;
  const origHasBookingOrSymptom =
    /予約|受診|初診|診察|症状|発熱|熱|痛み|痛い|咳|喉|腹|薬|アレルギー|日時|午前|午後|明日|今日|\b(?:book|appointment|symptom|fever|pain|visit|consult|today|tomorrow)\b|预约|就诊|症状|發燒|預約|診症|예약|진료|증상|rendez-vous|symptôme/iu.test(
      origTrim,
    );
  if (origHasBookingOrSymptom) return false;

  return /お世話になっております|受診希望の連絡をいたしました|初診の予約をお願い|本日は診察をお願いいたします|の症状がございます|I would like to (?:book|request) a first-visit|would like to schedule/iu.test(
    polTrim,
  );
}

/**
 * Gemini API 未設定時・タイムアウト時でも即座に自然な医療表現へ整形するローカルフォールバック。
 * ユーザーが入力していない症状や事実を創作せず、丁寧で伝わりやすい文章へ整える。
 */
export function polishDraftLocally(input: DraftPolishInput): string {
  const effectiveLocale: SupportedLocale =
    input.userLocale ?? (input.userLanguage === 'en' ? 'en-US' : 'ja-JP');
  const slots = (input.preferredSlots ?? []).map((s) => s.trim()).filter(Boolean).slice(0, 3);
  const timingIntent = classifyPreferredTimingIntent(input.text, slots);
  const strippedTrailing = stripTrailingPreferredTimes(input.text.trim());
  const raw =
    input.field === 'intent' && timingIntent === 'specific_schedule'
      ? stripContradictoryTodayVisitClauses(strippedTrailing, effectiveLocale)
      : strippedTrailing;
  if (!raw) return '';

  // 会話中の短い返答（「ありがとう」「わかりました」等）はどの入力欄であっても元の意味のまま敬語に整える
  const conversationalMatch = polishShortConversationalReply(raw, effectiveLocale);
  if (conversationalMatch) {
    return conversationalMatch;
  }

  // 通話中・診察中の患者チャット返答（chat_reply）は、元の意味を一切変えずに自然な丁寧語へ整える
  if (input.field === 'chat_reply') {
    if (effectiveLocale === 'en-US' || (input.userLanguage === 'en' && !input.userLocale)) {
      const normalizedEn = normalizeColloquialEn(raw).replace(/[.!?\s]+$/, '');
      return /[.?!]$/.test(raw) ? `${normalizedEn}${raw.slice(-1)}` : `${normalizedEn}.`;
    }
    if (effectiveLocale === 'fr-FR') {
      const trimmed = raw.replace(/\s+/g, ' ').trim();
      const cap = trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
      return /[.?!]$/.test(cap) ? cap : `${cap}.`;
    }
    if (effectiveLocale === 'ko-KR') {
      const trimmed = raw.replace(/\s+/g, ' ').trim();
      return /[.?!]$/.test(trimmed) ? trimmed : `${trimmed}.`;
    }
    if (effectiveLocale === 'cmn-Hans-CN' || effectiveLocale === 'yue-Hant-HK') {
      const trimmed = raw.replace(/\s+/g, ' ').trim();
      return /[。．.!?！？]$/.test(trimmed) ? trimmed : `${trimmed}。`;
    }
    // ja-JP chat_reply: preserve exact meaning in polite Japanese without injecting booking/exam templates
    const baseReply = normalizeColloquialJa(raw, false).replace(/[。．.!！?？、,\s]+$/, '');
    if (!baseReply) return raw;
    if (/[？?]$/.test(raw)) {
      return `${baseReply}か？`.replace(/かか？$/, 'か？');
    }
    if (/(?:ます|です|ございます|いたします|おります|ください|でしょうか)$/.test(baseReply)) {
      return `${baseReply}。`;
    }
    if (/たい$/.test(baseReply)) {
      return `${baseReply}です。`;
    }
    if (/ない$/.test(baseReply)) {
      return `${baseReply}です。`;
    }
    return `${baseReply}。`;
  }

  const dept = input.departmentLabel?.trim() ?? '';

  if (effectiveLocale === 'cmn-Hans-CN') {
    const clean = raw.replace(/[。．.!！?？、,\s]+$/, '');
    if (input.field === 'intent') {
      const slotPart =
        slots.length > 0 && !slots.some((slot) => clean.includes(slot))
          ? `。希望就诊时间：${slots.map((s, idx) => `第${idx + 1}志愿：${s}`).join('、')}`
          : '';
      const askEnding =
        timingIntent === 'today_or_earliest'
          ? '请问今天可以就诊吗？'
          : timingIntent === 'specific_schedule'
          ? '请问可以预约吗？'
          : '';
      const cleanBody = clean.replace(/[。．.\s]*请问(?:今天)?可以(?:就诊|看诊|预约)吗[？?]?$/u, '');
      const deptPart = dept ? `${dept}` : '初诊';
      const core = /预约/.test(cleanBody)
        ? `${cleanBody}${slotPart}`
        : `您好，因出现以下症状希望预约${deptPart}：${cleanBody}${slotPart}`;
      const normalized = `${core.replace(/[。．.]+$/, '')}。`;
      return askEnding ? `${normalized}${askEnding}` : normalized;
    }
    if (input.field === 'consult_memo') {
      return `主要症状与经过：${clean}。麻烦医生今天为我诊察。`;
    }
    return /就诊|预约|看诊/.test(clean) ? `${clean}。` : `${clean}，希望预约医生就诊咨询。`;
  }

  if (effectiveLocale === 'yue-Hant-HK') {
    const clean = raw.replace(/[。．.!！?？、,\s]+$/, '');
    if (input.field === 'intent') {
      const slotPart =
        slots.length > 0 && !slots.some((slot) => clean.includes(slot))
          ? `。希望應診時間：${slots.map((s, idx) => `第${idx + 1}選擇：${s}`).join('、')}`
          : '';
      const askEnding =
        timingIntent === 'today_or_earliest'
          ? '請問今日可唔可以睇醫生？'
          : timingIntent === 'specific_schedule'
          ? '請問可唔可以預約？'
          : '';
      const cleanBody = clean.replace(/[。．.\s]*請問(?:今日)?可唔可以(?:睇醫生|求診|預約)[？?]?$/u, '');
      const deptPart = dept ? `${dept}` : '初診';
      const core = /預約/.test(cleanBody)
        ? `${cleanBody}${slotPart}`
        : `你好，因為有以下症狀想預約睇${deptPart}：${cleanBody}${slotPart}`;
      const normalized = `${core.replace(/[。．.]+$/, '')}。`;
      return askEnding ? `${normalized}${askEnding}` : normalized;
    }
    if (input.field === 'consult_memo') {
      return `主要症狀及經過：${clean}。唔該醫生今日幫我檢查。`;
    }
    return /求診|預約|睇醫生/.test(clean) ? `${clean}。` : `${clean}，希望預約醫生求診。`;
  }

  if (effectiveLocale === 'ko-KR') {
    const clean = raw.replace(/[。．.!！?？、,\s]+$/, '');
    if (input.field === 'intent') {
      const slotPart =
        slots.length > 0 && !slots.some((slot) => clean.includes(slot))
          ? ` 희망 진료 일시: ${slots.map((s, idx) => `${idx + 1}순위 ${s}`).join(', ')}.`
          : '';
      const askEnding =
        timingIntent === 'today_or_earliest'
          ? ' 오늘 진료 예약이 가능할까요?'
          : timingIntent === 'specific_schedule'
          ? ' 예약이 가능할까요?'
          : '';
      const cleanBody = clean.replace(
        /[.\s?]*오늘?\s*(?:진료|방문|예약)(?:이|을)?\s*가능할까요[?]?$/u,
        '',
      );
      const deptPart = dept ? `${dept} ` : '';
      const core = /예약/.test(cleanBody)
        ? `${cleanBody}.${slotPart}`.trim()
        : `다음 증상으로 ${deptPart}초진 예약을 부탁드립니다: ${cleanBody}.${slotPart}`.trim();
      return `${core}${askEnding}`.trim();
    }
    if (input.field === 'consult_memo') {
      return `주요 증상 및 경과: ${clean}. 오늘 진찰 잘 부탁드립니다.`;
    }
    return /진료|예약|상담/.test(clean) ? `${clean}.` : `${clean} 증상이 있어 진료 상담을 희망합니다.`;
  }

  if (effectiveLocale === 'fr-FR') {
    const clean = raw.replace(/[.!?,;\s]+$/, '');
    if (input.field === 'intent') {
      const slotPart =
        slots.length > 0 && !slots.some((slot) => clean.includes(slot))
          ? ` Créneaux souhaités : ${slots.map((s, idx) => `${idx === 0 ? '1er' : `${idx + 1}e`} choix : ${s}`).join(', ')}.`
          : '';
      const askEnding =
        timingIntent === 'today_or_earliest'
          ? ' Serait-il possible de consulter aujourd’hui ?'
          : timingIntent === 'specific_schedule'
          ? ' Serait-il possible de prendre rendez-vous ?'
          : '';
      const deptPart = dept ? ` (${dept})` : '';
      const core = /rendez-vous|réserver/i.test(clean)
        ? `${clean}.${slotPart}`.trim()
        : `Je souhaiterais prendre un premier rendez-vous${deptPart} pour les symptômes suivants : ${clean}.${slotPart}`.trim();
      return `${core}${askEnding}`.trim();
    }
    if (input.field === 'consult_memo') {
      return `Symptômes et évolution : ${clean}. Merci pour votre consultation aujourd’hui.`;
    }
    return /rendez-vous|consulter/i.test(clean)
      ? `${clean}.`
      : `Je présente les symptômes suivants : ${clean}, et je souhaiterais consulter un médecin.`;
  }

  if (effectiveLocale === 'en-US' || input.userLanguage === 'en') {
    const baseEn = normalizeColloquialEn(raw).replace(/[.!?,;\s]+$/, '');
    if (input.field === 'intent') {
      const hasBookingPhrase = /\b(appointment|book|schedule|visit|calling)\b/i.test(baseEn);
      const slotPart =
        slots.length > 0 && !slots.some((slot) => baseEn.includes(slot))
          ? ` Preferred times: ${slots.map((s, idx) => `#${idx + 1} ${s}`).join(', ')}.`
          : '';
      const askEnding =
        timingIntent === 'today_or_earliest'
          ? ' Would it be possible to be seen today?'
          : timingIntent === 'specific_schedule'
          ? ' Would it be possible to book an appointment?'
          : '';
      if (hasBookingPhrase) {
        return `${baseEn.replace(/\bi want to\b/gi, 'I would like to')}.${slotPart}${askEnding}`.trim();
      }
      const isScheduleOnlyEn =
        timingIntent === 'specific_schedule' &&
        SPECIFIC_FUTURE_SCHEDULE_RE.test(baseEn) &&
        !/\b(fever|pain|ache|cough|throat|rash|nausea|dizzy|symptom|allergy|cold)\b/i.test(baseEn);
      if (isScheduleOnlyEn && slots.length === 0) {
        const cleanScheduleEn = baseEn
          .replace(/\b(?:preferred|please|request(?:ed)?)\b/gi, '')
          .replace(/\s+/g, ' ')
          .trim();
        return `I would like to book an appointment for ${cleanScheduleEn || baseEn}. Would it be possible to schedule this?`;
      }
      const deptPart = dept ? `${dept} ` : '';
      return `I would like to request a first-visit ${deptPart}appointment regarding the following symptoms: ${baseEn}.${slotPart}${askEnding}`.trim();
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
  const baseJa = normalizeColloquialJa(raw, timingIntent !== 'specific_schedule').replace(
    /[。．.!！?？、,\s]+$/,
    '',
  );

  if (input.field === 'intent') {
    const cleanSlotText = (s: string) => s.replace(/\s*希望$/u, '').trim();
    const buildJaScheduleSuffix = (): string => {
      if (slots.length === 0) {
        if (timingIntent === 'today_or_earliest') {
          return '。本日受診することは可能でしょうか。';
        }
        if (timingIntent === 'specific_schedule') {
          return '。ご予約は可能でしょうか。';
        }
        return '。';
      }
      if (timingIntent === 'today_or_earliest') {
        const timesSentence = baseJa.includes(slots[0]!)
          ? ''
          : `。${formatJapanesePreferredTimesSentence(slots)}`;
        const askToday = baseJa.includes('本日受診することは可能でしょうか')
          ? ''
          : '本日受診することは可能でしょうか。';
        return `${timesSentence}${timesSentence ? '' : '。'}${askToday}`.replace(/。{2,}/gu, '。');
      }
      if (timingIntent === 'specific_schedule') {
        if (slots.length === 1) {
          const singleSlot = cleanSlotText(slots[0]!);
          if (baseJa.includes(singleSlot)) {
            return baseJa.includes('ご予約は可能でしょうか')
              ? '。'
              : '。ご予約は可能でしょうか。';
          }
          return `。${singleSlot}の受診を希望しております。ご予約は可能でしょうか。`;
        }
        const multiSentence = slots.some((s) => baseJa.includes(cleanSlotText(s)))
          ? ''
          : formatJapanesePreferredTimesSentence(slots);
        return `。${multiSentence}ご予約は可能でしょうか。`.replace(/。{2,}/gu, '。');
      }
      const defaultTimes = slots.some((s) => baseJa.includes(s))
        ? ''
        : `。${formatJapanesePreferredTimesSentence(slots)}`;
      return defaultTimes || '。';
    };

    const suffix = buildJaScheduleSuffix();
    const isScheduleOnlyJa =
      SPECIFIC_FUTURE_SCHEDULE_RE.test(baseJa) && !JA_SYMPTOM_WORD_RE.test(baseJa);

    if (isScheduleOnlyJa && timingIntent === 'specific_schedule') {
      const cleanScheduleJa = baseJa
        .replace(
          /(?:\s*(?:に|での|で|の)?\s*(?:受診|予約|診察)?\s*(?:を)?\s*(?:希望(?:します|しています|しております|です)?|お願い(?:いたします|します|したいです)?))+$/u,
          '',
        )
        .replace(/[のをにで\s]+$/u, '')
        .trim();
      const targetSchedule = cleanScheduleJa || baseJa;
      if (slots.length === 1 && !targetSchedule.includes(cleanSlotText(slots[0]!))) {
        return `${cleanSlotText(slots[0]!)}の受診を希望しております。ご予約は可能でしょうか。`;
      }
      if (slots.length >= 2) {
        return `${formatJapanesePreferredTimesSentence(slots)}ご予約は可能でしょうか。`;
      }
      return `${targetSchedule}の受診を希望しております。ご予約は可能でしょうか。`;
    }

    if (timingIntent === 'today_or_earliest' && /^(?:⚡\s*)?(?:最短|今日中|本日中)(?:\s*希望)?$/u.test(baseJa)) {
      const todayPhrase = /最短/u.test(baseJa)
        ? '本日これから最短での受診を希望しております'
        : '本日中の受診を希望しております';
      return `${todayPhrase}。本日受診することは可能でしょうか。`;
    }

    if (/初診予約したい|予約したい|予約を取りたい/.test(baseJa)) {
      const refined = baseJa
        .replace(/初診予約したい(?:です)?/g, '初診の予約をお願いしたくご連絡いたしました')
        .replace(/予約(?:を)?取りたい(?:です)?/g, '予約をお願いしたくご連絡いたしました')
        .replace(/予約したい(?:です)?/g, '予約をお願いしたくご連絡いたしました');
      return `${refined}${suffix}`;
    }

    if (/予約をお願い|受診をお願い|相談をお願い|受診を希望|予約を希望/.test(baseJa)) {
      const refined = baseJa
        .replace(/お願いしたいです$/, 'お願いいたしたく存じます')
        .replace(/取りたいです$/, 'お願いしたいです')
        .replace(/受診したいです$/, '受診を希望しております');
      return `${refined}${suffix}`;
    }

    const trailingScheduleHopeMatch = baseJa.match(
      /^(.+?)[。\s]+([^\s。]*(?:月|火|水|木|金|土|日)曜(?:日)?[^\s。]*|[^\s。]*(?:明日|明後日|来週)[^\s。]*)\s*(?:希望|で)$/u,
    );
    if (trailingScheduleHopeMatch && timingIntent === 'specific_schedule') {
      const symptomPart = trailingScheduleHopeMatch[1]!.replace(/[。、\s]+$/, '');
      const schedulePart = trailingScheduleHopeMatch[2]!.trim();
      return `${symptomPart}。${schedulePart}の受診を希望しております。ご予約は可能でしょうか。`;
    }

    const deptPhrase = dept && !baseJa.includes(dept) ? `${dept}での` : '';
    const clause = /(?:です|ます|あります|ございます)$/.test(baseJa)
      ? `${baseJa}。そのため、${deptPhrase}初診の予約をお願いしたくご連絡いたしました`
      : `${baseJa}の症状があるため、${deptPhrase}初診の予約をお願いしたくご連絡いたしました`;
    return `${clause}${suffix}`;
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

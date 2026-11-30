import type { ClinicSpokenLocale } from './clinicRegion';
import type { SupportedLocale } from './userLanguage';

const JAPANESE_KANA_RE = /[\u3040-\u309f\u30a0-\u30ff]/;
const CANTONESE_COLLOQUIAL_RE =
  /[唔嘅喺咁啲嚟咗冇佢]|(?:尋晚|聽日|睇醫生|探熱|邊度|呢度|無錯|係呀|唔該|多謝致電)/;

export function hasJapaneseKana(text: string | undefined | null): boolean {
  if (!text) return false;
  return JAPANESE_KANA_RE.test(text);
}

/**
 * 台湾（台灣華語 zh-TW）向けの文章に広東語特有の口語表現が誤混入していないかを判定する。
 */
export function hasCantoneseColloquialisms(text: string | undefined | null): boolean {
  if (!text) return false;
  return CANTONESE_COLLOQUIAL_RE.test(text);
}

/**
 * 患者・医院言語が日本語（`ja-JP`）以外であるにもかかわらず、翻訳欄にひらがな・カタカナ（日本語）が
 * そのまま混入・未翻訳のまま返されていないかを厳密に判定する。
 */
export function isUntranslatedJapaneseForLocale(
  translated: string | undefined | null,
  sourceJa: string | undefined | null,
  targetLocale: SupportedLocale | ClinicSpokenLocale,
): boolean {
  if (targetLocale === 'ja-JP') return false;
  const trimmed = (translated ?? '').trim();
  if (!trimmed) return true;
  if (hasJapaneseKana(trimmed)) return true;
  const sourceTrimmed = (sourceJa ?? '').trim();
  if (sourceTrimmed && trimmed === sourceTrimmed) {
    return true;
  }
  return false;
}

function localizeKnownClinicOrPlace(
  raw: string,
  locale: Exclude<ClinicSpokenLocale, 'ja-JP'>,
): string {
  const cleaned = raw.trim();
  if (!cleaned) return '';
  if (!hasJapaneseKana(cleaned)) return cleaned;
  const mapped = cleaned
    .replace(/EchoBridge Care\s*模擬クリニック/gi, () => {
      switch (locale) {
        case 'zh-TW':
          return 'EchoBridge Care 模擬診所';
        case 'yue-Hant-HK':
          return 'EchoBridge Care 模擬診所';
        case 'cmn-Hans-CN':
          return 'EchoBridge Care 模拟诊所';
        case 'ko-KR':
          return 'EchoBridge Care 모의 클리닉';
        case 'fr-FR':
          return 'Clinique simulée EchoBridge Care';
        case 'en-US':
          return 'EchoBridge Care Mock Clinic';
      }
    })
    .replace(/メディカルプラザ/g, () => {
      switch (locale) {
        case 'zh-TW':
        case 'yue-Hant-HK':
          return '醫療廣場';
        case 'cmn-Hans-CN':
          return '医疗广场';
        case 'ko-KR':
          return '메디컬 플라자';
        case 'fr-FR':
        case 'en-US':
          return 'Medical Plaza';
      }
    })
    .replace(/クリニック/g, () => {
      switch (locale) {
        case 'zh-TW':
        case 'yue-Hant-HK':
          return '診所';
        case 'cmn-Hans-CN':
          return '诊所';
        case 'ko-KR':
          return '클리닉';
        case 'fr-FR':
          return 'Clinique';
        case 'en-US':
          return 'Clinic';
      }
    });

  if (!hasJapaneseKana(mapped)) {
    return mapped.trim();
  }

  switch (locale) {
    case 'zh-TW':
      return '指定醫療診所';
    case 'yue-Hant-HK':
      return '指定醫療診所';
    case 'cmn-Hans-CN':
      return '指定医疗诊所';
    case 'ko-KR':
      return '선택하신 병원';
    case 'fr-FR':
      return 'la clinique sélectionnée';
    case 'en-US':
      return 'the selected clinic';
  }
}

export function sanitizeClinicNameForLocale(
  rawClinicName: string | undefined,
  targetLocale: SupportedLocale | ClinicSpokenLocale,
): string {
  if (!rawClinicName?.trim()) return '';
  if (targetLocale === 'ja-JP') return rawClinicName.trim();
  return localizeKnownClinicOrPlace(rawClinicName, targetLocale);
}

/**
 * 相手（AI模擬受付または医師）の発話が Gemini で翻訳漏れ（日本語かな混入・英語フォールバック等）
 * となった場合でも、指定言語（`zh-TW` 台灣華語・`yue-Hant-HK` 廣東話 含む全対象言語）の自然な訳文を返す。
 * 返却テキストに日本語ひらがな・カタカナを絶対に含めない。
 */
export function translateJapaneseMedicalFallback(
  jaText: string,
  targetLocale: SupportedLocale | ClinicSpokenLocale,
  role: 'receptionist' | 'doctor',
): string {
  if (targetLocale === 'ja-JP') return jaText;
  const text = jaText.trim();
  if (!text) {
    switch (targetLocale) {
      case 'zh-TW':
        return role === 'receptionist' ? '您好，這裡是診所櫃檯，感謝您的來電。' : '醫師正在向您詢問與說明診療情況。';
      case 'yue-Hant-HK':
        return role === 'receptionist' ? '呢度係診所接待處，多謝致電。' : '醫生緊係同你跟進緊情況。';
      case 'cmn-Hans-CN':
        return role === 'receptionist' ? '这里是诊所前台，感谢您的来电。' : '医生正在为您问诊说明。';
      case 'ko-KR':
        return role === 'receptionist' ? '병원 접수처입니다. 전화 감사합니다.' : '의사가 진료 내용을 안내하고 있습니다.';
      case 'fr-FR':
        return role === 'receptionist'
          ? 'Bonjour, réception de la clinique à l’appareil.'
          : 'Le médecin vous pose une question ou vous explique la suite.';
      case 'en-US':
        return role === 'receptionist'
          ? 'Thank you for calling the clinic reception.'
          : 'The doctor is asking a follow-up question or explaining your care.';
    }
  }

  const locale = targetLocale;
  const clauses: string[] = [];

  if (role === 'receptionist') {
    if (/お電話ありがとう|受付でございます|AI模擬受付/.test(text)) {
      const m: Record<Exclude<ClinicSpokenLocale, 'ja-JP'>, string> = {
        'zh-TW': '感謝您致電診所櫃檯，我們已經收到您的症狀諮詢。',
        'yue-Hant-HK': '多謝致電診所接待處，我哋已經收到你嘅症狀查詢。',
        'cmn-Hans-CN': '感谢致电诊所前台，已收到您的症状与预约咨询。',
        'ko-KR': '전화 감사합니다. 병원 접수처입니다. 말씀하신 증상 확인했습니다.',
        'fr-FR': 'Merci d’avoir appelé la réception de la clinique. Nous avons bien noté vos symptômes.',
        'en-US': 'Thank you for calling the clinic reception. We have noted your symptoms.',
      };
      clauses.push(m[locale]);
    }

    if (/10時半|10:30/.test(text) && /2時半|14:30/.test(text)) {
      const m: Record<Exclude<ClinicSpokenLocale, 'ja-JP'>, string> = {
        'zh-TW': '初診預約方面，明天上午 10:30 或下午 2:30 有空檔，請問哪個時段方便呢？',
        'yue-Hant-HK': '初診預約方面，聽日朝早 10:30 或者下晝 2:30 有位，請問邊個時間方便你？',
        'cmn-Hans-CN': '初诊预约方面，明天上午 10:30 或下午 2:30 有空位，请问哪个时间方便？',
        'ko-KR': '초진 예약으로 내일 오전 10시 30분 또는 오후 2시 30분이 가능합니다. 어느 시간이 편하신가요?',
        'fr-FR': 'Pour une première visite, demain à 10h30 ou 14h30 vous conviendrait-il ?',
        'en-US': 'For your first visit, would tomorrow at 10:30 AM or 2:30 PM work for you?',
      };
      clauses.push(m[locale]);
    } else if (/お取りいたし|予約.*承り|確保|日時.*いかが/.test(text)) {
      const m: Record<Exclude<ClinicSpokenLocale, 'ja-JP'>, string> = {
        'zh-TW': '好的，已為您保留您希望的預約時段。',
        'yue-Hant-HK': '好嘅，我哋已按你嘅希望時間幫你安排預約時段。',
        'cmn-Hans-CN': '好的，我们已按您的希望时间为您预留预约时段。',
        'ko-KR': '네, 말씀해 주신 희망 시간으로 예약 일정을 확인해 드렸습니다.',
        'fr-FR': 'Très bien, nous réservons le créneau demandé pour votre rendez-vous.',
        'en-US': 'Certainly, we are reserving your requested appointment time.',
      };
      clauses.push(m[locale]);
    }

    if (/保険証|資格確認書|パスポート|お薬手帳|身分証/.test(text)) {
      const m: Record<Exclude<ClinicSpokenLocale, 'ja-JP'>, string> = {
        'zh-TW':
          '請問您有日本健康保險證（或資格確認書）嗎？如果是來日本旅遊等沒有保險證的情況，請攜帶護照和付款方式。',
        'yue-Hant-HK':
          '請問你有冇日本健康保險證（或資格確認書）？如果係嚟日本旅遊等無保險證嘅情況，請帶護照同付款方式。',
        'cmn-Hans-CN':
          '请问您有日本健康保险证（或资格确认书）吗？如果是来日本旅游等没有保险证的情况，请携带护照和支付方式。',
        'ko-KR':
          '일본 건강보험증(또는 자격확인서)을 가지고 계신가요? 여행 등으로 보험증이 없으신 경우 여권과 결제 수단을 지참해 주세요.',
        'fr-FR':
          'Avez-vous une carte d’assurance maladie japonaise (ou attestation d’éligibilité) ? Si vous êtes en visite au Japon et n’en avez pas, veuillez apporter votre passeport et un moyen de paiement.',
        'en-US':
          "Do you have a Japanese health insurance card (or eligibility certificate)? If you are visiting Japan and don't have one, please bring your passport and a payment method.",
      };
      clauses.push(m[locale]);
    }

    if (/予約が完了|お待ちしており|場所は|住所|気をつけて/.test(text)) {
      const m: Record<Exclude<ClinicSpokenLocale, 'ja-JP'>, string> = {
        'zh-TW': '您的預約已經確認完成！請依約定時間前來診所，路上請小心。',
        'yue-Hant-HK': '你嘅預約已經完成確認！請按時過嚟診所，路上小心。',
        'cmn-Hans-CN': '您的预约已完成确认！请按时前来诊所，路上请慢走。',
        'ko-KR': '예약이 완료되었습니다! 안내된 위치로 조심히 오세요.',
        'fr-FR': 'Votre rendez-vous est confirmé ! Nous vous attendons à la clinique.',
        'en-US': 'Your appointment is confirmed! Please take care on your way to the clinic.',
      };
      clauses.push(m[locale]);
    }

    if (/お名前|電話番号|連絡先|生年月日/.test(text)) {
      const m: Record<Exclude<ClinicSpokenLocale, 'ja-JP'>, string> = {
        'zh-TW': '請問您的大名與聯絡電話號碼是幾號呢？',
        'yue-Hant-HK': '請問你嘅姓名同埋聯絡電話號碼係幾多？',
        'cmn-Hans-CN': '请问您的姓名和联系电话是多少？',
        'ko-KR': '성함과 연락처를 알려주시겠어요?',
        'fr-FR': 'Pourriez-vous me communiquer votre nom et votre numéro de téléphone ?',
        'en-US': 'May I have your name and contact phone number?',
      };
      clauses.push(m[locale]);
    }

    if (clauses.length === 0) {
      const genericRec: Record<Exclude<ClinicSpokenLocale, 'ja-JP'>, string> = {
        'zh-TW': '診所櫃檯已回覆您的詢問，請選擇下方的建議回覆或直接輸入文字繼續溝通。',
        'yue-Hant-HK': '診所接待處已經回覆你嘅預約詢問，請選擇下面嘅建議回覆或者打字繼續溝通。',
        'cmn-Hans-CN': '诊所前台已回复您的咨询，请选择下方推荐答复或输入文字继续沟通。',
        'ko-KR': '병원 접수처에서 답변했습니다. 아래 추천 답변을 선택하거나 직접 입력해 주세요.',
        'fr-FR': 'La réception a répondu à votre demande. Choisissez une réponse ci-dessous ou saisissez votre message.',
        'en-US': 'Clinic reception has replied. Please choose a quick reply below or type your response.',
      };
      return genericRec[locale];
    }

    return clauses.join(' ');
  }

  // role === 'doctor'
  if (/どのような症状|いつ頃から|熱は測り/.test(text)) {
    const m: Record<Exclude<ClinicSpokenLocale, 'ja-JP'>, string> = {
      'zh-TW': '請問今天哪裡不舒服？症狀是從什麼時候開始的，量過體溫了嗎？',
      'yue-Hant-HK': '請問今日邊度唔舒服？症狀係幾時開始，同埋有冇探熱（發燒）？',
      'cmn-Hans-CN': '请问今天哪里不舒服？症状是从什么时候开始的，有没有量过体温？',
      'ko-KR': '오늘 어떤 증상으로 오셨나요? 언제부터 시작되었고 체온은 재보셨나요?',
      'fr-FR': 'Quels sont vos symptômes aujourd’hui ? Quand ont-ils commencé et avez-vous pris votre température ?',
      'en-US': 'What brings you in today? When did your symptoms start, and have you checked your temperature?',
    };
    clauses.push(m[locale]);
  }
  if (/承知|把握|確認いたし|考慮|配慮|踏まえ/.test(text) && /お?薬|服用|アレルギー/.test(text)) {
    const m: Record<Exclude<ClinicSpokenLocale, 'ja-JP'>, string> = {
      'zh-TW': '我已了解您事前註明的用藥與過敏資訊，開立藥物時會多加留意。',
      'yue-Hant-HK': '我已經知道你事前備註嘅用藥同過敏情況，開藥時會特別留意。',
      'cmn-Hans-CN': '我已了解您事前备注的用药与过敏情况，开药时会特别注意。',
      'ko-KR': '사전에 적어주신 복용약 및 알레르기 정보를 확인했으며 처방 시 반영하겠습니다.',
      'fr-FR': 'J’ai bien pris note de vos médicaments et allergies indiqués et j’en tiendrai compte.',
      'en-US': 'I have noted the medications and allergy details from your pre-visit note and will keep them in mind.',
    };
    clauses.push(m[locale]);
  } else if (/飲んでいるお薬|服用中|アレルギー/.test(text)) {
    const m: Record<Exclude<ClinicSpokenLocale, 'ja-JP'>, string> = {
      'zh-TW': '請問您目前有在服用其他藥物，或有任何藥物、食物過敏嗎？',
      'yue-Hant-HK': '而家有冇食緊咩藥，或者對任何藥物、食物有敏感（過敏）？',
      'cmn-Hans-CN': '请问目前有在服用什么药物吗？有没有药物或食物过敏史？',
      'ko-KR': '현재 복용 중인 약이 있나요? 약물이나 음식 알레르기가 있으신가요?',
      'fr-FR': 'Prenez-vous actuellement des médicaments et avez-vous des allergies médicamenteuses ou alimentaires ?',
      'en-US': 'Are you currently taking any medications, or do you have any drug or food allergies?',
    };
    clauses.push(m[locale]);
  }
  if (/咳|鼻水|息苦し|随伴症状|ほかの症状|ほかに/.test(text)) {
    const m: Record<Exclude<ClinicSpokenLocale, 'ja-JP'>, string> = {
      'zh-TW': '請問還有咳嗽、流鼻水或呼吸不順等其他症狀嗎？',
      'yue-Hant-HK': '請問仲有無咳、流鼻水或者唞氣唔順等其他症狀？',
      'cmn-Hans-CN': '请问还有咳嗽、流鼻涕或呼吸困难等其他症状吗？',
      'ko-KR': '그 밖에 기침, 콧물, 호흡곤란 같은 다른 증상이 있으신가요?',
      'fr-FR': 'Avez-vous d’autres symptômes comme de la toux, le nez qui coule ou un essoufflement ?',
      'en-US': 'Do you have any other symptoms such as a cough, runny nose, or shortness of breath?',
    };
    clauses.push(m[locale]);
  }
  if (/処方|お薬を|安静|水分/.test(text)) {
    const m: Record<Exclude<ClinicSpokenLocale, 'ja-JP'>, string> = {
      'zh-TW': '我會為您開立舒緩症狀的藥物，請多喝水並好好休息。',
      'yue-Hant-HK': '我會開藥畀你舒緩症狀，記得飲多啲水同埋多休息。',
      'cmn-Hans-CN': '我会为您开具对症药物，请多补充水分并充分休息。',
      'ko-KR': '증상 완화를 위한 약을 처방해 드리겠습니다. 수분을 충분히 섭취하고 푹 쉬세요.',
      'fr-FR': 'Je vais vous prescrire un traitement adapté. Hydratez-vous bien et reposez-vous.',
      'en-US': 'I will prescribe medication for your symptoms. Please stay hydrated and rest well.',
    };
    clauses.push(m[locale]);
  }
  if (/再受診|2週間後|また来て|様子を見/.test(text)) {
    const m: Record<Exclude<ClinicSpokenLocale, 'ja-JP'>, string> = {
      'zh-TW': '為了確認您的恢復情況，請在兩週後的上午 10 點前來回診。',
      'yue-Hant-HK': '我想睇實你嘅康復進度，請喺 2 個星期後朝早 10 點返嚟覆診。',
      'cmn-Hans-CN': '为了确认恢复情况，请在 2 周后上午 10 点再来复诊。',
      'ko-KR': '경과 확인을 위해 2주 뒤 오전 10시에 다시 내원해 주세요.',
      'fr-FR': 'Pour vérifier votre rétablissement, merci de revenir en consultation de suivi dans 2 semaines à 10h00.',
      'en-US': 'Please come back for a follow-up visit in 2 weeks at 10:00 AM so we can check your recovery.',
    };
    clauses.push(m[locale]);
  }
  if (clauses.length === 0 && /痛|痛い|喉|咳|熱|熱発|お腹|腹痛|めまい|骨|骨折|腫れ/.test(text)) {
    const m: Record<Exclude<ClinicSpokenLocale, 'ja-JP'>, string> = {
      'zh-TW': '醫師正在確認您提及的疼痛或發燒等症狀，以進一步了解目前的嚴重程度。',
      'yue-Hant-HK': '醫生正確認你講嘅疼痛或發燒症狀，想進一步了解而家嘅嚴重程度。',
      'cmn-Hans-CN': '医生正在确认您提及的疼痛或发烧等症状，进一步了解目前的具体情况。',
      'ko-KR': '의사가 말씀하신 통증이나 발열 등의 증상과 현재 상태를 확인하고 있습니다.',
      'fr-FR': 'Le médecin vérifie les symptômes (douleur, fièvre, etc.) que vous ressentez actuellement.',
      'en-US': 'The doctor is confirming the details and severity of your current symptoms.',
    };
    clauses.push(m[locale]);
  }

  if (clauses.length === 0) {
    const genericDoctor: Record<Exclude<ClinicSpokenLocale, 'ja-JP'>, string> = {
      'zh-TW': '醫師已向您詢問或說明診療狀況，請選擇下方的建議回答或直接輸入回覆醫師。',
      'yue-Hant-HK': '醫生已經同你溝通緊診症情況，請揀選下面嘅建議回答或者輸入內容回應醫生。',
      'cmn-Hans-CN': '医生已向您询问或说明诊疗情况，请选择下方推荐回答或输入内容回复医生。',
      'ko-KR': '의사가 진료 내용을 안내했습니다. 아래 추천 답변을 선택하거나 직접 입력해 주세요.',
      'fr-FR': 'Le médecin vient de s’exprimer. Sélectionnez une réponse ci-dessous ou saisissez votre message.',
      'en-US': 'The doctor has spoken. Please choose a reply below or type your response.',
    };
    return genericDoctor[locale];
  }

  return clauses.join(' ');
}

export const PATIENT_NEGATION_RE =
  /(?:沒有|没有|並無|并无|並未|并未|未服用|未曾|無|无|冇|唔|不曾|不是|不要|不會|不会|特になし|なし|無し|ない|なく|ありません|いません|しておらず|飲んでいません|服用していません|飲用していな|\bno\b|\bnone\b|\bnot\b|\bnever\b|\bwithout\b|don['’]t|do not|haven['’]t|have not|없음|없습니다|없어요|없고|없으며|안\s*먹|복용하지\s*않|하지\s*않|aucun|aucune|pas\s+de|pas\s+d['’]|ne\s+prends\s+pas|n['’]ai\s+pas|\bsans\b)/iu;

const ALLERGY_CLAUSE_TERM_RE =
  /アレルギー|allerg|penicillin|ペニシリン|过敏|過敏|敏感|알레르기|allergie/iu;

const MEDICATION_TAKING_TERM_RE =
  /服用|飲んでいる薬|服薬|常用薬|medication|medicine|prescription|用药|吃药|吃過藥|食緊.*藥|食.*藥|藥物(?!.*(?:敏感|過敏))|药物(?!.*过敏)|お?薬(?!物.*(?:アレルギー|敏感|過敏|过敏))|복용.*약|약물(?!.*알레르기)|médicament|traitement/iu;

export interface PatientPolarityAnalysis {
  hasNoMed: boolean;
  hasNoAllergy: boolean;
  hasSomeAllergy: boolean;
}

const PATIENT_CLAUSE_SPLIT_RE =
  /(?:[。．!?！？、，,;；/\n]|(?<!\d)\.(?!\d))+|(?<=ません|ない|です|ます|だ)が|(?:けれど|けど|但是|但係|(?<!不)但|\bbut\b|하지만|mais)/iu;

export function splitPatientClauses(text: string): string[] {
  return text
    .split(PATIENT_CLAUSE_SPLIT_RE)
    .map((c) => c.trim())
    .filter(Boolean);
}

/**
 * 句・節（。・、・,・;・/・逆接接続詞 等）単位で否定語を判定し、
 * 「現時沒有服用任何藥物，亦沒有藥物或食物敏感史。」のような否定表現を誤って肯定扱いしないようにする。
 */
export function analyzePatientMedicationAllergyPolarity(text: string): PatientPolarityAnalysis {
  const clauses = splitPatientClauses(text);

  let hasNoMed = false;
  let hasNoAllergy = false;
  let hasSomeAllergy = false;

  for (const clause of clauses) {
    const hasNegation = PATIENT_NEGATION_RE.test(clause);
    const hasAllergy = ALLERGY_CLAUSE_TERM_RE.test(clause);
    const hasMedWithoutOnlyAllergy =
      MEDICATION_TAKING_TERM_RE.test(clause) &&
      (!hasAllergy ||
        /服用|飲んでいる|常用薬|お薬|食緊|복용|먹|taking|medications?|medicine|prends|traitement|current/iu.test(
          clause,
        ));

    if (hasMedWithoutOnlyAllergy && hasNegation) {
      hasNoMed = true;
    }

    if (hasAllergy) {
      if (hasNegation) {
        hasNoAllergy = true;
      } else {
        hasSomeAllergy = true;
      }
    }
  }

  return { hasNoMed, hasNoAllergy, hasSomeAllergy };
}

const PRE_ENTERED_ALLERGY_EXTRACT_RE =
  /(?:服用中の薬・アレルギー|アレルギー・服用薬メモ|Current medications\s*&\s*allergies|Allergies\s*\/\s*Medications|目前用药及过敏情况|过敏史与用药|現時用藥及過敏情況|藥物敏感及用藥|복용 중인 약 및 알레르기|알레르기\s*·\s*복용약|Médicaments en cours et allergies|Allergies\s*\/\s*Traitements)\s*[:：]\s*([^\n]+)/iu;

export function extractPreEnteredAllergyMemo(
  allergyMemo?: string | null,
  chiefComplaint?: string | null,
): string {
  const explicit = (allergyMemo ?? '').trim();
  if (explicit) return explicit;
  const rawChief = (chiefComplaint ?? '').trim();
  if (!rawChief) return '';
  const match = PRE_ENTERED_ALLERGY_EXTRACT_RE.exec(rawChief);
  return match?.[1]?.trim() ?? '';
}

export function buildAllergyAckByLocale(
  memo: string,
  locale: ClinicSpokenLocale,
): string {
  const trimmed = memo.trim();
  if (!trimmed) return '';
  const { hasNoMed, hasNoAllergy, hasSomeAllergy } =
    analyzePatientMedicationAllergyPolarity(trimmed);

  if (hasNoMed && hasNoAllergy && !hasSomeAllergy) {
    const noneAck: Record<ClinicSpokenLocale, string> = {
      'ja-JP': '服用中のお薬とアレルギーがない旨、承知しました。',
      'en-US':
        'I have noted that you are not taking any medications and have no allergies.',
      'cmn-Hans-CN': '我已了解您目前没有服药，也没有药物或食物过敏。',
      'yue-Hant-HK': '我已經知道你而家無食緊其他藥，亦無藥物或食物敏感。',
      'zh-TW': '我已了解您目前沒有服用其他藥物，也沒有藥物或食物過敏。',
      'ko-KR': '현재 복용 중인 약과 알레르기가 없으신 점 확인했습니다.',
      'fr-FR':
        'J’ai bien noté que vous ne prenez aucun médicament et n’avez aucune allergie.',
    };
    return noneAck[locale];
  }

  if (locale === 'ja-JP') {
    const cleanMemo = trimmed.replace(/[。．.\s]+$/u, '');
    return `「${cleanMemo}」の服用・アレルギーについて承知しました。`;
  }

  if (!hasJapaneseKana(trimmed)) {
    const cleanMemo = trimmed.replace(/[。．.\s]+$/u, '');
    const withContentAck: Record<Exclude<ClinicSpokenLocale, 'ja-JP'>, string> = {
      'en-US': `I have noted your medications and allergy details (${cleanMemo}).`,
      'cmn-Hans-CN': `我已了解您的用药与过敏情况（${cleanMemo}）。`,
      'yue-Hant-HK': `我已經知道你嘅用藥同過敏情況（${cleanMemo}）。`,
      'zh-TW': `我已了解您的用藥與過敏情況（${cleanMemo}）。`,
      'ko-KR': `알려주신 복용약 및 알레르기 정보(${cleanMemo})를 확인했습니다.`,
      'fr-FR': `J’ai bien pris note de vos médicaments et allergies (${cleanMemo}).`,
    };
    return withContentAck[locale];
  }

  const genericAck: Record<Exclude<ClinicSpokenLocale, 'ja-JP'>, string> = {
    'en-US':
      'I have noted the medications and allergy details from your pre-visit note.',
    'cmn-Hans-CN': '我已了解您事前备注的用药与过敏情况。',
    'yue-Hant-HK': '我已經知道你事前備註嘅用藥同過敏情況。',
    'zh-TW': '我已了解您事前備註的用藥與過敏情況。',
    'ko-KR': '사전 메모에 기재해 주신 복용약 및 알레르기 정보를 확인했습니다.',
    'fr-FR':
      'J’ai bien pris note des traitements et allergies indiqués dans votre note préalable.',
  };
  return genericAck[locale];
}

// ============================================================================
// 句読点正規化・日英（6言語）分離・病院向け純粋日本語サニタイズヘルパー
// ============================================================================

const ALLOWED_HOSPITAL_ASCII_TOKENS = new Set([
  'echobridge',
  'care',
  'ai',
  'web',
  'ok',
  'no',
  'am',
  'pm',
  'ct',
  'mri',
  'pcr',
  'otc',
  'covid',
  'ent',
  'faq',
  'pdf',
  'url',
  'gps',
  'sms',
  'api',
  'ng',
  'id',
  'jr',
  'karada',
  'mg',
  'ml',
  'cm',
  'mm',
  'kg',
  'bpm',
]);

const NON_JA_BOILERPLATE_RE =
  /(?:I would like to|Preferred times?:|first-visit appointment|general consultation|Looking for a|Je souhaiterais|Je souhaite prendre|Créneaux souhaités|我想预约|我想預約|期望就诊时间|希望應診時間|초진 예약|희망 진료 일시|Consultation about)/iu;

const FOREIGN_BOILERPLATE_STRIP_PATTERNS: readonly RegExp[] = [
  /(?:Hello,\s*)?I would like to book[^。.\n]*[。.]?/giu,
  /Preferred times?\s*:[^。.\n]*[。.]?/giu,
  /Consultation about\s*:[^。.\n]*[。.]?/giu,
  /(?:Bonjour,\s*)?Je souhaite(?:rais)?\s+prendre[^。.\n]*[。.]?/giu,
  /Créneaux souhaités\s*:[^。.\n]*[。.]?/giu,
  /(?:您好[，,]?\s*)?我想预约[^。.\n]*[。.]?/giu,
  /期望就诊时间\s*[：:][^。.\n]*[。.]?/giu,
  /(?:你好[，,]?\s*|您好[，,]?\s*)?我想預約[^。.\n]*[。.]?/giu,
  /希望應診時間\s*[：:][^。.\n]*[。.]?/giu,
  /(?:안녕하세요[，,]?\s*)?초진 예약[^。.\n]*[。.]?/giu,
  /희망 진료 일시\s*[：:][^。.\n]*[。.]?/giu,
];

const JA_GREETING_AND_SLOT_STRIP_PATTERNS: readonly RegExp[] = [
  /^(?:もしもし、|もしもし|お電話ありがとうございます。)?初めてご連絡します。/u,
  /^[。．.\s]*(?:受診)?希望日時は[、,\s]*[^。.]*[。．.]?\s*$/u,
];

/**
 * 言語切替や文連結時に発生しやすい二重句点（`。。`・`..`・`。. `・`.。`）を正規化する。
 */
export function normalizeSentencePunctuation(
  text: string | undefined | null,
  locale: SupportedLocale | ClinicSpokenLocale = 'ja-JP',
): string {
  let out = (text ?? '').trim();
  if (!out) return '';

  const preferJapanesePeriod =
    locale === 'ja-JP' ||
    locale === 'cmn-Hans-CN' ||
    locale === 'yue-Hant-HK' ||
    locale === 'zh-TW';

  out = out
    .replace(/\u3000+/g, ' ')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/\s+([。．、，])/g, '$1')
    .replace(/[。．]{2,}/g, '。')
    .replace(/\.{2,}/g, '.')
    .replace(/([。．])\s*\.+|\.+\s*([。．])/g, preferJapanesePeriod ? '。' : '.')
    .replace(/(?<!\d)\.(?!\d)(?=[A-Z\uAC00-\uD7AF])/g, '. ')
    .replace(/([。．])(?=[ぁ-んァ-ヶ一-龥])/gu, '$1')
    .replace(/[ \t]{2,}/g, ' ')
    .trim();

  if (preferJapanesePeriod && /[。．]$/.test(out)) {
    out = out.replace(/[。．]+$/, '。');
  } else if (!preferJapanesePeriod && /\.$/.test(out)) {
    out = out.replace(/\.+$/, '.');
  }

  return out;
}

/**
 * 病院受付・医師へ読み上げる純粋な日本語テキストに、英語・仏語・韓国語・中国語特有の文字や定型フレーズが
 * 混入していないかを判定する。
 */
export function hasNonJapaneseTextForHospitalSpeech(text: string | undefined | null): boolean {
  const s = (text ?? '').trim();
  if (!s) return false;
  if (NON_JA_BOILERPLATE_RE.test(s)) return true;
  if (/[\uAC00-\uD7AF\u1100-\u11FF\u3130-\u318F]/.test(s)) return true;
  if (/[àâäçéèêëîïôöùûüÿœæÀÂÄÇÉÈÊËÎÏÔÖÙÛÜŸŒÆ]/.test(s)) return true;
  if (/[唔嘅喺咁啲嚟咗冇佢尋睇啱唞诊药烧头请们这说还复嗓]|發燒|體溫|喉嚨|掛號|覆診|看診|門診|預約|哪裡|這裡|這麼/.test(s)) {
    return true;
  }

  const wordMatches = s.match(/\b[A-Za-z]{2,}\b|\bI\b/g) ?? [];
  for (const word of wordMatches) {
    const lower = word.toLowerCase();
    if (ALLOWED_HOSPITAL_ASCII_TOKENS.has(lower)) continue;
    // "KARADA" 等の全て大文字の日本固有名詞・略称は許容し、通常の英仏語単語（例: "I", "fever", "Clinic", "Preferred"）を検出
    if (word === 'I' || /[a-z]/.test(word)) {
      return true;
    }
  }
  return false;
}

interface ExtractedMedicalTags {
  temperature: string | null;
  onsetKey: 'last_night' | 'this_morning' | 'yesterday' | 'two_days_ago' | 'few_days_ago' | null;
  symptoms: Array<
    | 'fever'
    | 'sore_throat'
    | 'cough'
    | 'runny_nose'
    | 'headache'
    | 'stomach_pain'
    | 'nausea'
    | 'diarrhea'
    | 'rash'
    | 'dizziness'
    | 'shortness_of_breath'
    | 'injury_orthopedics'
    | 'fatigue'
    | 'ear_pain'
    | 'eye_symptom'
    | 'took_otc'
  >;
}

function extractMultilingualMedicalTags(raw: string): ExtractedMedicalTags {
  const normalized = raw.replace(/[０-９．]/g, (ch) =>
    ch === '．' ? '.' : String.fromCharCode(ch.charCodeAt(0) - 0xfee0),
  );

  const tempMatch = normalized.match(/\b(3[5-9](?:\.\d)?|4[0-2](?:\.\d)?)\s*(?:度|℃|°C|°\s*C|C\b)/i);
  const temperature = tempMatch ? tempMatch[1] : null;

  let onsetKey: ExtractedMedicalTags['onsetKey'] = null;
  if (/昨日の夜|昨夜|last\s+night|yesterday\s+(?:evening|night)|昨晚|昨天晚上|尋晚|어젯밤|hier\s+soir/iu.test(normalized)) {
    onsetKey = 'last_night';
  } else if (/今朝|this\s+morning|今早|今天早上|오늘\s*아침|ce\s+matin/iu.test(normalized)) {
    onsetKey = 'this_morning';
  } else if (/2日前|two\s+days\s+ago|2\s+days\s+ago|两天前|兩日前|이틀\s*전|il\s+y\s+a\s+2\s+jours/iu.test(normalized)) {
    onsetKey = 'two_days_ago';
  } else if (/数日前|few\s+days\s+ago|several\s+days|几天前|幾日前|며칠\s*전|quelques\s+jours/iu.test(normalized)) {
    onsetKey = 'few_days_ago';
  } else if (/昨日|きのう|yesterday|昨天|琴日|어제|hier\b/iu.test(normalized)) {
    onsetKey = 'yesterday';
  }

  const symptoms: ExtractedMedicalTags['symptoms'] = [];
  const pushUnique = (key: ExtractedMedicalTags['symptoms'][number]) => {
    if (!symptoms.includes(key)) symptoms.push(key);
  };

  if (
    temperature !== null ||
    /発熱|高熱|微熱|熱があ|熱が出|fever|pyrexia|发烧|发热|發燒|發熱|발열|열이|고열|fièvre/iu.test(normalized)
  ) {
    pushUnique('fever');
  }
  if (
    /喉の痛|喉が痛|のど|扁桃|咽頭|sore\s+throat|throat\s+pain|嗓子疼|嗓子痛|喉咙痛|喉嚨痛|목\s*통증|목이\s*아|인후통|mal\s+(?:à|a)\s+la\s+gorge/iu.test(
      normalized,
    )
  ) {
    pushUnique('sore_throat');
  }
  if (/咳|せき|cough|咳嗽|기침|toux/iu.test(normalized)) {
    pushUnique('cough');
  }
  if (
    /鼻水|鼻づまり|runny\s+nose|stuffy\s+nose|nasal|流鼻涕|流鼻水|鼻塞|콧물|코막힘|nez\s+qui\s+coule/iu.test(
      normalized,
    )
  ) {
    pushUnique('runny_nose');
  }
  if (
    /頭痛|頭が痛|headache|migraine|头疼|头痛|頭痛|두통|머리가\s*아|mal\s+(?:de|à\s+la)\s+tête/iu.test(
      normalized,
    )
  ) {
    pushUnique('headache');
  }
  if (
    /腹痛|胃痛|お腹が痛|stomach\s*(?:ache|pain)|abdominal\s+pain|肚子痛|肚子疼|胃痛|腹痛|肚痛|복통|배가\s*아|mal\s+(?:au\s+ventre|à\s+l'estomac)/iu.test(
      normalized,
    )
  ) {
    pushUnique('stomach_pain');
  }
  if (
    /吐き気|嘔吐|nausea|vomit|恶心|呕吐|想吐|噁心|嘔吐|메스꺼|구토|nausée|vomissement/iu.test(
      normalized,
    )
  ) {
    pushUnique('nausea');
  }
  if (/下痢|diarrhea|拉肚子|腹泻|肚瀉|腹瀉|설사|diarrhée/iu.test(normalized)) {
    pushUnique('diarrhea');
  }
  if (
    /発疹|皮疹|湿疹|かゆみ|赤み|赤い斑点|じんましん|rash|hives|itch|redness|皮疹|红疹|红点|红斑|紅疹|出疹|발진|두드러기|가려움|éruption|rougeur|démangeaison/iu.test(
      normalized,
    )
  ) {
    pushUnique('rash');
  }
  if (/めまい|dizziness|vertigo|头晕|頭暈|어지럼|현기증|vertige|étourdissement/iu.test(normalized)) {
    pushUnique('dizziness');
  }
  if (
    /息苦し|呼吸困難|shortness\s+of\s+breath|difficulty\s+breathing|呼吸困难|唞氣困難|숨이\s*차|호흡\s*곤란|essoufflement/iu.test(
      normalized,
    )
  ) {
    pushUnique('shortness_of_breath');
  }
  if (
    /骨折|捻挫|打撲|けが|怪我|切り傷|関節|腰痛|fracture|sprain|broken|injury|twisted\s+ankle|扭伤|拉傷|拗柴|골절|삠|부상|entorse|blessure/iu.test(
      normalized,
    )
  ) {
    pushUnique('injury_orthopedics');
  }
  if (/だるさ|倦怠感|だるい|fatigue|malaise|exhaust|乏力|疲倦|피로|무기력/iu.test(normalized)) {
    pushUnique('fatigue');
  }
  if (/耳の痛|耳が痛|earache|ear\s+pain|耳痛|耳朵痛|耳仔痛|귀\s*통증|mal\s+(?:à|aux)\s+oreille/iu.test(normalized)) {
    pushUnique('ear_pain');
  }
  if (/目の痛|目が痛|充血|eye\s+pain|red\s+eye|眼痛|眼红|眼紅|눈\s*통증|충혈|mal\s+aux\s+yeux/iu.test(normalized)) {
    pushUnique('eye_symptom');
  }
  if (
    /市販薬|解熱剤|風邪薬|pain\s+reliever|ibuprofen|acetaminophen|tylenol|otc|退烧药|感冒药|止痛药|成藥|해열제|진통제|médicament|antipyrétique|paracétamol/iu.test(
      normalized,
    )
  ) {
    pushUnique('took_otc');
  }

  return { temperature, onsetKey, symptoms };
}

function renderExtractedTagsForLocale(
  tags: ExtractedMedicalTags,
  locale: SupportedLocale,
): string {
  const { temperature, onsetKey, symptoms } = tags;
  if (symptoms.length === 0 && !temperature && !onsetKey) {
    return '';
  }

  const onsetMap: Record<SupportedLocale, Record<NonNullable<ExtractedMedicalTags['onsetKey']>, string>> = {
    'ja-JP': {
      last_night: '昨日の夜から',
      this_morning: '今朝から',
      two_days_ago: '2日前から',
      few_days_ago: '数日前から',
      yesterday: '昨日から',
    },
    'en-US': {
      last_night: 'since last night',
      this_morning: 'since this morning',
      two_days_ago: 'for 2 days',
      few_days_ago: 'for a few days',
      yesterday: 'since yesterday',
    },
    'cmn-Hans-CN': {
      last_night: '昨晚起',
      this_morning: '今天早上起',
      two_days_ago: '两天前起',
      few_days_ago: '几天前起',
      yesterday: '昨天起',
    },
    'yue-Hant-HK': {
      last_night: '尋晚開始',
      this_morning: '今朝開始',
      two_days_ago: '兩日前開始',
      few_days_ago: '幾日前開始',
      yesterday: '琴日開始',
    },
    'ko-KR': {
      last_night: '어젯밤부터',
      this_morning: '오늘 아침부터',
      two_days_ago: '이틀 전부터',
      few_days_ago: '며칠 전부터',
      yesterday: '어제부터',
    },
    'fr-FR': {
      last_night: 'depuis hier soir',
      this_morning: 'depuis ce matin',
      two_days_ago: 'depuis 2 jours',
      few_days_ago: 'depuis quelques jours',
      yesterday: 'depuis hier',
    },
  };

  const symptomLabels: Record<SupportedLocale, Record<ExtractedMedicalTags['symptoms'][number], string>> = {
    'ja-JP': {
      fever: temperature ? `${temperature}℃の発熱` : '発熱',
      sore_throat: '喉の痛み',
      cough: '咳',
      runny_nose: '鼻水・鼻づまり',
      headache: '頭痛',
      stomach_pain: '腹痛',
      nausea: '吐き気',
      diarrhea: '下痢',
      rash: '皮膚の発疹・赤み',
      dizziness: 'めまい',
      shortness_of_breath: '息苦しさ',
      injury_orthopedics: 'けが・関節の痛み',
      fatigue: 'だるさ・倦怠感',
      ear_pain: '耳の痛み',
      eye_symptom: '目の痛み・充血',
      took_otc: '市販薬の服用',
    },
    'en-US': {
      fever: temperature ? `${temperature}°C fever` : 'fever',
      sore_throat: 'sore throat',
      cough: 'cough',
      runny_nose: 'runny/stuffy nose',
      headache: 'headache',
      stomach_pain: 'stomach pain',
      nausea: 'nausea',
      diarrhea: 'diarrhea',
      rash: 'skin rash/redness',
      dizziness: 'dizziness',
      shortness_of_breath: 'shortness of breath',
      injury_orthopedics: 'injury or joint pain',
      fatigue: 'fatigue',
      ear_pain: 'ear pain',
      eye_symptom: 'eye pain or redness',
      took_otc: 'took over-the-counter medication',
    },
    'cmn-Hans-CN': {
      fever: temperature ? `${temperature}°C发烧` : '发烧',
      sore_throat: '嗓子疼',
      cough: '咳嗽',
      runny_nose: '流鼻涕・鼻塞',
      headache: '头痛',
      stomach_pain: '腹痛',
      nausea: '恶心',
      diarrhea: '腹泻',
      rash: '皮肤红疹',
      dizziness: '头晕',
      shortness_of_breath: '呼吸不畅',
      injury_orthopedics: '外伤或关节疼痛',
      fatigue: '乏力不适',
      ear_pain: '耳痛',
      eye_symptom: '眼痛或充血',
      took_otc: '已服用市售药物',
    },
    'yue-Hant-HK': {
      fever: temperature ? `發燒${temperature}°C` : '發燒',
      sore_throat: '喉嚨痛',
      cough: '咳嗽',
      runny_nose: '流鼻水・鼻塞',
      headache: '頭痛',
      stomach_pain: '肚痛',
      nausea: '作嘔想吐',
      diarrhea: '肚瀉',
      rash: '皮膚紅疹',
      dizziness: '頭暈',
      shortness_of_breath: '唞氣唔順',
      injury_orthopedics: '受傷或關節痛',
      fatigue: '疲倦乏力',
      ear_pain: '耳痛',
      eye_symptom: '眼痛或眼紅',
      took_otc: '食過成藥',
    },
    'ko-KR': {
      fever: temperature ? `${temperature}°C 발열` : '발열',
      sore_throat: '목 통증',
      cough: '기침',
      runny_nose: '콧물 · 코막힘',
      headache: '두통',
      stomach_pain: '복통',
      nausea: '메스꺼움',
      diarrhea: '설사',
      rash: '피부 발진 · 발적',
      dizziness: '어지럼증',
      shortness_of_breath: '호흡곤란',
      injury_orthopedics: '부상 및 관절 통증',
      fatigue: '피로감',
      ear_pain: '귀 통증',
      eye_symptom: '눈 통증 및 충혈',
      took_otc: '시판약 복용',
    },
    'fr-FR': {
      fever: temperature ? `fièvre à ${temperature} °C` : 'fièvre',
      sore_throat: 'mal de gorge',
      cough: 'toux',
      runny_nose: 'nez qui coule / bouché',
      headache: 'maux de tête',
      stomach_pain: 'maux de ventre',
      nausea: 'nausées',
      diarrhea: 'diarrhée',
      rash: 'éruption / rougeur cutanée',
      dizziness: 'vertiges',
      shortness_of_breath: 'essoufflement',
      injury_orthopedics: 'blessure ou douleur articulaire',
      fatigue: 'fatigue',
      ear_pain: 'mal à l’oreille',
      eye_symptom: 'douleur ou rougeur oculaire',
      took_otc: 'prise d’un médicament sans ordonnance',
    },
  };

  const parts = symptoms
    .filter((k) => k !== 'took_otc')
    .map((k) => symptomLabels[locale][k]);
  const hasOtc = symptoms.includes('took_otc');
  const onset = onsetKey ? onsetMap[locale][onsetKey] : '';

  if (parts.length === 0 && temperature) {
    parts.push(symptomLabels[locale].fever);
  }

  if (locale === 'ja-JP') {
    const body = parts.join('と') || '体調不良の症状';
    const otcSuffix = hasOtc ? '（市販薬を服用）' : '';
    return `${onset}${body}${otcSuffix}`;
  }
  if (locale === 'cmn-Hans-CN') {
    const body = parts.join('、') || '身体不适症状';
    const otcSuffix = hasOtc ? '，已服用市售药物' : '';
    return `${onset ? `${onset}出现` : ''}${body}${otcSuffix}`;
  }
  if (locale === 'yue-Hant-HK') {
    const body = parts.join('同') || '身體唔舒服';
    const otcSuffix = hasOtc ? '，食過成藥' : '';
    return `${onset ? `${onset}有` : ''}${body}${otcSuffix}`;
  }
  if (locale === 'ko-KR') {
    const body = parts.join(', ') || '불편한 증상';
    const otcSuffix = hasOtc ? ' (시판약 복용)' : '';
    return `${onset ? `${onset} ` : ''}${body}${otcSuffix}`;
  }
  if (locale === 'fr-FR') {
    const body = parts.join(', ') || 'symptômes actuels';
    const otcSuffix = hasOtc ? ' (prise d’un médicament sans ordonnance)' : '';
    return `${body}${onset ? ` ${onset}` : ''}${otcSuffix}`;
  }
  // en-US
  const body =
    parts.length > 1
      ? `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}`
      : parts[0] ?? 'current symptoms';
  const otcSuffix = hasOtc ? ' (took over-the-counter medication)' : '';
  return `${body}${onset ? ` ${onset}` : ''}${otcSuffix}`;
}

/**
 * 多言語で入力された症状テキストから、病院受付向けの純粋な日本語症状フレーズを抽出する。
 */
export function extractJapaneseMedicalClausesFromMultilingual(raw: string): string {
  const cleaned = raw.trim();
  if (!cleaned) return '';

  let stripped = cleaned;
  for (const re of FOREIGN_BOILERPLATE_STRIP_PATTERNS) {
    stripped = stripped.replace(re, ' ');
  }
  for (const re of JA_GREETING_AND_SLOT_STRIP_PATTERNS) {
    stripped = stripped.replace(re, ' ');
  }
  stripped = normalizeSentencePunctuation(stripped, 'ja-JP');

  if (
    stripped &&
    hasJapaneseKana(stripped) &&
    !hasNonJapaneseTextForHospitalSpeech(stripped)
  ) {
    return stripped;
  }

  const tags = extractMultilingualMedicalTags(cleaned);
  const synthesized = renderExtractedTagsForLocale(tags, 'ja-JP');
  if (synthesized) return synthesized;

  // かなを含みつつ英語語句が一部混在していた場合のみ、英語語句を取り除いて救済する
  if (hasJapaneseKana(cleaned)) {
    const kanaSegments = cleaned
      .split(/[。.\n!?！？:：]+/)
      .map((seg) => seg.trim())
      .filter((seg) => hasJapaneseKana(seg) && !hasNonJapaneseTextForHospitalSpeech(seg));
    if (kanaSegments.length > 0) {
      return normalizeSentencePunctuation(kanaSegments.join('。'), 'ja-JP');
    }
  }

  return '';
}

/**
 * 病院受付へ読み上げるテキストから英語・外国語定型文の混入を完全に除去し、純粋な日本語 + 単一句点に正規化する。
 */
export function sanitizePureJapaneseHospitalText(
  text: string | undefined | null,
  fallbackSymptomsJa = '発熱と症状の相談',
): string {
  const raw = (text ?? '').trim();
  if (!raw) {
    return normalizeSentencePunctuation(fallbackSymptomsJa, 'ja-JP');
  }

  let working = raw;
  for (const re of FOREIGN_BOILERPLATE_STRIP_PATTERNS) {
    working = working.replace(re, ' ');
  }
  working = normalizeSentencePunctuation(working, 'ja-JP');

  if (working && hasJapaneseKana(working) && !hasNonJapaneseTextForHospitalSpeech(working)) {
    return working;
  }

  const extracted = extractJapaneseMedicalClausesFromMultilingual(raw);
  if (extracted && hasJapaneseKana(extracted) && !hasNonJapaneseTextForHospitalSpeech(extracted)) {
    return normalizeSentencePunctuation(extracted, 'ja-JP');
  }

  const safeFallback =
    fallbackSymptomsJa.trim() &&
    hasJapaneseKana(fallbackSymptomsJa) &&
    !hasNonJapaneseTextForHospitalSpeech(fallbackSymptomsJa)
      ? fallbackSymptomsJa
      : '発熱と症状の相談';

  return normalizeSentencePunctuation(safeFallback, 'ja-JP');
}

function isScriptCompatibleWithLocale(
  text: string,
  targetLocale: SupportedLocale,
): boolean {
  const trimmed = text.trim();
  if (!trimmed) return true;
  switch (targetLocale) {
    case 'ja-JP':
      return !hasNonJapaneseTextForHospitalSpeech(trimmed);
    case 'en-US':
      return (
        !hasJapaneseKana(trimmed) &&
        !/[\u4e00-\u9fff\uAC00-\uD7AF]/u.test(trimmed) &&
        !/[àâäçéèêëîïôöùûüÿœæÀÂÄÇÉÈÊËÎÏÔÖÙÛÜŸŒÆ]/.test(trimmed)
      );
    case 'cmn-Hans-CN':
      return (
        !hasJapaneseKana(trimmed) &&
        !/[\uAC00-\uD7AF]/.test(trimmed) &&
        /[\u4e00-\u9fff]/.test(trimmed) &&
        !hasCantoneseColloquialisms(trimmed)
      );
    case 'yue-Hant-HK':
      return (
        !hasJapaneseKana(trimmed) &&
        !/[\uAC00-\uD7AF]/.test(trimmed) &&
        /[\u4e00-\u9fff]/.test(trimmed)
      );
    case 'ko-KR':
      return !hasJapaneseKana(trimmed) && /[\uAC00-\uD7AF]/.test(trimmed);
    case 'fr-FR':
      return (
        !hasJapaneseKana(trimmed) &&
        !/[\u4e00-\u9fff\uAC00-\uD7AF]/u.test(trimmed) &&
        !/\b(?:fever|sore\s+throat|throat|stomach|headache|cough|rash|since|last\s+night|yesterday|today|morning|pain|took|reliever|medication|appointment|consultation|looking\s+for)\b/i.test(
          trimmed,
        )
      );
  }
}

/**
 * Step 0 の手入力元の値を上書きすることなく、Step 3 等で切替先 UI 言語に合う表現へ非破壊で変換する。
 */
export function translateSymptomsToLocaleFallback(
  rawSymptoms: string,
  targetLocale: SupportedLocale,
): string {
  const trimmed = rawSymptoms.trim();
  if (!trimmed) return '';

  if (targetLocale === 'ja-JP') {
    if (isScriptCompatibleWithLocale(trimmed, 'ja-JP') && hasJapaneseKana(trimmed)) {
      return normalizeSentencePunctuation(trimmed, 'ja-JP');
    }
    return sanitizePureJapaneseHospitalText(trimmed, '体調不良による初診相談');
  }

  if (isScriptCompatibleWithLocale(trimmed, targetLocale)) {
    return normalizeSentencePunctuation(trimmed, targetLocale);
  }

  const tags = extractMultilingualMedicalTags(trimmed);
  const rendered = renderExtractedTagsForLocale(tags, targetLocale);
  if (rendered) {
    return normalizeSentencePunctuation(rendered, targetLocale);
  }

  const genericByLocale: Record<Exclude<SupportedLocale, 'ja-JP'>, string> = {
    'en-US': 'current symptoms (medical consultation)',
    'cmn-Hans-CN': '当前身体不适症状咨询',
    'yue-Hant-HK': '現時身體不適症狀諮詢',
    'ko-KR': '현재 불편한 증상 진료 상담',
    'fr-FR': 'symptômes actuels (consultation médicale)',
  };
  return genericByLocale[targetLocale];
}


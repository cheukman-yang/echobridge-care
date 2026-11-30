import { Firestore } from '@google-cloud/firestore';
import type { DepartmentChoice } from '../careTypes';
import type { Localized5Map } from '../i18n';
import type { SupportedLocale } from '../userLanguage';
import {
  FDMA_PROTOCOL_OFFICIAL_SOURCE_JA,
  SYMPTOM_CODES,
} from './types';
import type {
  PhoneTriageCategory,
  ProtocolDataSource,
  SymptomCode,
  UrgencyLevel,
} from './types';

export { SYMPTOM_CODES };
export type { PhoneTriageCategory, ProtocolDataSource, SymptomCode, UrgencyLevel };

export function isSymptomCode(value: unknown): value is SymptomCode {
  return typeof value === 'string' && (SYMPTOM_CODES as readonly string[]).includes(value);
}

/**
 * 総務省消防庁『緊急度判定プロトコル Ver.3（家庭自己判断／電話相談）』に準拠した
 * 構造化トリアージマスタレコード。病名は一切含めず、公式症候分類・電話相談カテゴリ（A / non-A）・
 * 緊急度・推奨診療科・行動指針のみを定義する。
 */
export interface TriageProtocol {
  symptom_code: SymptomCode;
  urgency_level: UrgencyLevel;
  is_red_flag: boolean;
  department_choice: DepartmentChoice;
  recommended_department: Localized5Map;
  protocol_source: string;
  guide_symptom_ref: string;
  phone_symptom_ref: string;
  phone_category: PhoneTriageCategory;
  symptom_classification: Localized5Map;
  label: Localized5Map;
  action_guide: Localized5Map;
  /** ローカル開発・オフライン・安全ゲート多重化のための6言語キーワード一覧 */
  keywords: readonly string[];
}

export const TRIAGE_PROTOCOLS_COLLECTION = 'triage_protocols';

export const OFFICIAL_TRIAGE_PROTOCOLS: readonly TriageProtocol[] = [
  // ==========================================================================
  // EMERGENCY / RED FLAG (7件 — 119番 / #7119 即時誘導・予約ブロック)
  // ==========================================================================
  {
    symptom_code: 'chest_pain',
    urgency_level: 'EMERGENCY',
    is_red_flag: true,
    department_choice: 'internal',
    recommended_department: {
      'ja-JP': '救急外来（循環器・救急科）',
      'en-US': 'Emergency Department (Cardiology / ER)',
      'cmn-Hans-CN': '急诊科（心内科／急救）',
      'yue-Hant-HK': '急症室（心臟科／急救）',
      'ko-KR': '응급실 (순환기·응급의학과)',
      'fr-FR': 'Urgences (Cardiologie / Urgences vitales)',
    },
    protocol_source: FDMA_PROTOCOL_OFFICIAL_SOURCE_JA,
    guide_symptom_ref: '症候8「胸が痛い（成人）」',
    phone_symptom_ref: '症候8「胸が痛い（成人）」',
    phone_category: 'A',
    symptom_classification: {
      'ja-JP': '症候8「胸が痛い（成人）」（Aカテゴリ）',
      'en-US': 'Symptom #8 "Chest Pain (Adult)" (Category A)',
      'cmn-Hans-CN': '症候8“胸痛（成人）”（电话咨询 A类）',
      'yue-Hant-HK': '症候8「心口痛（成人）」（電話諮詢 A類）',
      'ko-KR': '증후 8 「흉통(성인)」 (A카테고리)',
      'fr-FR': 'Symptôme n°8 « Douleur thoracique (Adulte) » (Catégorie A)',
    },
    label: {
      'ja-JP': '激しい胸痛・胸の圧迫感',
      'en-US': 'Severe Chest Pain / Pressure',
      'cmn-Hans-CN': '剧烈胸痛／胸口压迫感',
      'yue-Hant-HK': '心口劇痛／壓住痛',
      'ko-KR': '심한 가슴 통증·압박감',
      'fr-FR': 'Douleur thoracique intense / Oppression',
    },
    action_guide: {
      'ja-JP': '直ちに119番で救急車を要請し、衣服を緩めて安静な姿勢を保ってください。自己判断での徒歩・運転来院は避けてください。',
      'en-US': 'Call 119 for an ambulance immediately. Rest quietly, loosen tight clothing, and do not walk or drive yourself.',
      'cmn-Hans-CN': '请立即拨打119呼叫救护车，解开紧身衣物并保持安静姿势，切勿自行步行或驾车前往医院。',
      'yue-Hant-HK': '請即刻打119叫白車（救護車），鬆開緊身衫褲並保持安靜休息，千祈唔好自己行路或揸車去醫院。',
      'ko-KR': '즉시 119번으로 구급차를 부르고 옷을 느슨하게 한 뒤 안정을 취하세요. 직접 걷거나 운전해 이동하지 마세요.',
      'fr-FR': 'Appelez immédiatement le 119 pour une ambulance. Restez au repos, desserrez vos vêtements et ne conduisez pas vous-même.',
    },
    keywords: [
      '胸痛', '胸の痛み', '胸が痛', '胸が苦し', '締め付けられる',
      'chest pain', 'crushing chest', 'tightness in chest',
      'douleur thoracique', 'mal à la poitrine',
      '胸痛', '胸口痛', '胸闷剧痛',
      '心口劇痛', '心口痛',
      '가슴 통증', '흉통', '가슴이 조이',
    ],
  },
  {
    symptom_code: 'dyspnea',
    urgency_level: 'EMERGENCY',
    is_red_flag: true,
    department_choice: 'internal',
    recommended_department: {
      'ja-JP': '救急外来（呼吸器・救急科）',
      'en-US': 'Emergency Department (Respiratory / ER)',
      'cmn-Hans-CN': '急诊科（呼吸科／急救）',
      'yue-Hant-HK': '急症室（呼吸系統科／急救）',
      'ko-KR': '응급실 (호흡기·응급의학과)',
      'fr-FR': 'Urgences (Pneumologie / Urgences)',
    },
    protocol_source: FDMA_PROTOCOL_OFFICIAL_SOURCE_JA,
    guide_symptom_ref: '症候1「息が苦しい（成人）」',
    phone_symptom_ref: '症候1「息が苦しい（成人）」',
    phone_category: 'A',
    symptom_classification: {
      'ja-JP': '症候1「息が苦しい（成人）」（Aカテゴリ）',
      'en-US': 'Symptom #1 "Difficulty Breathing (Adult)" (Category A)',
      'cmn-Hans-CN': '症候1“呼吸困难（成人）”（电话咨询 A类）',
      'yue-Hant-HK': '症候1「呼吸困難（成人）」（電話諮詢 A類）',
      'ko-KR': '증후 1 「호흡곤란(성인)」 (A카테고리)',
      'fr-FR': 'Symptôme n°1 « Difficulté respiratoire (Adulte) » (Catégorie A)',
    },
    label: {
      'ja-JP': '強い息苦しさ・呼吸困難',
      'en-US': 'Difficulty Breathing / Shortness of Breath',
      'cmn-Hans-CN': '严重呼吸困难／喘不上气',
      'yue-Hant-HK': '嚴重呼吸困難／唞唔到氣',
      'ko-KR': '심한 호흡곤란·숨가쁨',
      'fr-FR': 'Difficulté respiratoire / Essoufflement sévère',
    },
    action_guide: {
      'ja-JP': '会話が途切れるほどの息苦しさや唇の変色がある場合は、直ちに119番へ連絡し、上体を少し起こして安静にしてください。',
      'en-US': 'Call 119 immediately if you struggle to speak in full sentences or feel short of breath. Sit slightly upright and stay calm.',
      'cmn-Hans-CN': '出现明显喘不上气或说话费力时，请立即拨打119呼叫救护车，保持半坐卧姿势安静等待。',
      'yue-Hant-HK': '如果唞唔到氣或者講唔到完整句子，請即刻打119叫白車，微微坐直上身保持鎮定等候。',
      'ko-KR': '숨쉬기 힘들거나 말을 잇기 어려운 경우 즉시 119번에 신고하고 상체를 약간 세운 자세로 안정을 취하세요.',
      'fr-FR': 'Appelez immédiatement le 119 en cas de difficulté à respirer ou à parler. Restez assis légèrement redressé au calme.',
    },
    keywords: [
      '呼吸困難', '息苦し', '息ができ', '息切れがひどい',
      '呼吸をしていない', '息がない', '声が出せない', '顔色が悪い',
      'shortness of breath', 'difficulty breathing', "can't breathe", 'cannot breathe', 'dyspnea',
      'essoufflement', 'difficulté à respirer',
      '呼吸困难', '喘不上气', '透不过气',
      '唞唔到氣', '呼吸困難', '氣促嚴重',
      '호흡곤란', '숨이 안 쉬어', '숨쉬기 힘',
    ],
  },
  {
    symptom_code: 'consciousness_disorder',
    urgency_level: 'EMERGENCY',
    is_red_flag: true,
    department_choice: 'internal',
    recommended_department: {
      'ja-JP': '救急外来（救命救急・脳神経）',
      'en-US': 'Emergency Department (Neurology / Critical Care)',
      'cmn-Hans-CN': '急诊科（神经内科／抢救室）',
      'yue-Hant-HK': '急症室（腦神經科／搶救室）',
      'ko-KR': '응급실 (신경과·응급의료센터)',
      'fr-FR': 'Urgences (Neurologie / Soins intensifs)',
    },
    protocol_source: FDMA_PROTOCOL_OFFICIAL_SOURCE_JA,
    guide_symptom_ref: '症候5「意識がおかしい（成人）」・症候6「けいれん（成人）」',
    phone_symptom_ref: '症候5「意識がおかしい（成人）」・症候6「けいれん（成人）」',
    phone_category: 'A',
    symptom_classification: {
      'ja-JP': '症候5「意識がおかしい（成人）」・症候6「けいれん（成人）」（Aカテゴリ）',
      'en-US': 'Symptoms #5 "Altered Consciousness" / #6 "Seizure" (Category A)',
      'cmn-Hans-CN': '症候5“意识异常”・症候6“抽搐（成人）”（电话咨询 A类）',
      'yue-Hant-HK': '症候5「神志不清」・症候6「抽筋（成人）」（電話諮詢 A類）',
      'ko-KR': '증후 5 「의식 이상」 · 증후 6 「경련(성인)」 (A카테고리)',
      'fr-FR': 'Symptômes n°5 « Trouble de la conscience » / n°6 « Convulsions » (Catégorie A)',
    },
    label: {
      'ja-JP': '意識もうろう・失神・けいれん',
      'en-US': 'Altered Consciousness / Fainting / Seizure',
      'cmn-Hans-CN': '意识模糊／晕厥／抽搐',
      'yue-Hant-HK': '神志不清／暈低／抽筋痙攣',
      'ko-KR': '의식 저하·실신·경련',
      'fr-FR': 'Trouble de la conscience / Malaise / Convulsions',
    },
    action_guide: {
      'ja-JP': '直ちに119番に通報し、嘔吐による窒息を防ぐため横向き（回復体位）にして救急隊の到着を待ってください。',
      'en-US': 'Call 119 immediately. Place the person on their side (recovery position) to keep the airway clear until paramedics arrive.',
      'cmn-Hans-CN': '请立即拨打119，协助患者侧卧以保持呼吸道通畅，切勿强行喂水或喂药。',
      'yue-Hant-HK': '請即刻打119叫白車，幫病人側身瞓低保持氣道暢通，唔好強行餵水或食藥。',
      'ko-KR': '즉시 119번에 신고하고 기도 확보를 위해 옆으로 눕힌 회복 자세를 유지하며 구급대를 기다리세요.',
      'fr-FR': 'Appelez immédiatement le 119 et placez la personne en position latérale de sécurité en attendant les secours.',
    },
    keywords: [
      '意識障害', '意識がもうろう', '意識がない', 'けいれん', '痙攣', '失神',
      '脈がない', '心臓が止まっている', '呼びかけても反応がない', '反応がない', '冷や汗',
      'unconscious', 'fainting', 'seizure', 'convulsion', 'passed out',
      'évanouissement', 'convulsions', 'perte de connaissance',
      '意识模糊', '晕倒', '抽搐', '昏迷',
      '神志不清', '暈低', '抽筋', '昏迷',
      '의식 저하', '기절', '실신', '경련',
    ],
  },
  {
    symptom_code: 'paralysis',
    urgency_level: 'EMERGENCY',
    is_red_flag: true,
    department_choice: 'internal',
    recommended_department: {
      'ja-JP': '救急外来（脳神経外科・脳神経内科）',
      'en-US': 'Emergency Department (Neurosurgery / Neurology)',
      'cmn-Hans-CN': '急诊科（神经外科／神经内科）',
      'yue-Hant-HK': '急症室（腦外科／腦神經科）',
      'ko-KR': '응급실 (신경외과·신경과)',
      'fr-FR': 'Urgences (Neurochirurgie / Neurologie)',
    },
    protocol_source: FDMA_PROTOCOL_OFFICIAL_SOURCE_JA,
    guide_symptom_ref: '症候10「ろれつが回らない（成人）」・症候24「しびれ（成人）」',
    phone_symptom_ref: '症候10「ろれつが回らない（成人）」・症候33「しびれ（成人）」',
    phone_category: 'A',
    symptom_classification: {
      'ja-JP': '受診ガイド 症候10・24 / 電話相談 症候10・33「ろれつが回らない・しびれ（成人）」（Aカテゴリ）',
      'en-US': 'Symptoms #10 & #24/#33 "Slurred Speech / Numbness (Adult)" (Category A)',
      'cmn-Hans-CN': '症候 #10・#24/#33“构音障碍／肢体麻木（成人）”（电话咨询 A类）',
      'yue-Hant-HK': '症候 #10・#24/#33「講嘢唔清／手腳麻痺（成人）」（電話諮詢 A類）',
      'ko-KR': '증후 #10 · #24/#33 「발음 어눌 · 저림/마비(성인)」 (A카테고리)',
      'fr-FR': 'Symptômes n°10 & n°24/33 « Trouble de l’élocution / Engourdissement » (Catégorie A)',
    },
    label: {
      'ja-JP': '片側の手足の麻痺・しびれ・ろれつ困難',
      'en-US': 'Sudden Limb Weakness / Facial Droop / Slurred Speech',
      'cmn-Hans-CN': '单侧手脚麻木无力／口齿不清／面部歪斜',
      'yue-Hant-HK': '半邊手腳麻痺無力／講嘢黐脷筋／面歪',
      'ko-KR': '한쪽 팔다리 마비·안면 비대칭·발음 어눌',
      'fr-FR': 'Paralysie soudaine d’un côté / Trouble de l’élocution',
    },
    action_guide: {
      'ja-JP': '発症時刻をメモし、直ちに119番で救急要請してください。様子見は禁物です。',
      'en-US': 'Note the exact time symptoms started and call 119 immediately. Do not wait to see if it improves.',
      'cmn-Hans-CN': '请记录症状出现的准确时间并立即拨打119呼叫救护车，切勿在家观察拖延。',
      'yue-Hant-HK': '請記低幾點開始出現症狀，並即刻打119叫白車，千祈唔好等陣先算。',
      'ko-KR': '증상이 시작된 정확한 시각을 기록하고 지체 없이 즉시 119번에 신고하세요.',
      'fr-FR': 'Notez l’heure exacte du début des symptômes et appelez immédiatement le 119 sans attendre.',
    },
    keywords: [
      '麻痺', '手足が動かない', 'ろれつが回らない', '顔がゆが', '半身にしびれ',
      'paralysis', 'numbness on one side', 'facial droop', 'slurred speech',
      'paralysie', 'engourdissement',
      '半身麻木', '手脚无力', '口齿不清', '嘴角歪斜',
      '手腳麻痺', '半邊無力', '面歪', '講嘢唔清',
      '마비', '발음이 어눌', '한쪽 팔다리',
    ],
  },
  {
    symptom_code: 'severe_bleeding',
    urgency_level: 'EMERGENCY',
    is_red_flag: true,
    department_choice: 'internal',
    recommended_department: {
      'ja-JP': '救急外来（外科・救命救急）',
      'en-US': 'Emergency Department (Trauma / Surgery)',
      'cmn-Hans-CN': '急诊科（外科／创伤急救）',
      'yue-Hant-HK': '急症室（外科／創傷急救）',
      'ko-KR': '응급실 (외과·외상센터)',
      'fr-FR': 'Urgences (Chirurgie / Traumatologie)',
    },
    protocol_source: FDMA_PROTOCOL_OFFICIAL_SOURCE_JA,
    guide_symptom_ref: '症候20「吐血・下血・血便（成人）」',
    phone_symptom_ref: '症候22「吐血・下血・血便（成人）」・症候50「出血（成人・小児）」',
    phone_category: 'non-A',
    symptom_classification: {
      'ja-JP': '受診ガイド 症候20 / 電話相談 症候22・50「吐血・下血・血便／出血」',
      'en-US': 'Symptoms #20/#22 "GI Bleeding" · Phone #50 "Severe Bleeding"',
      'cmn-Hans-CN': '症候 #20/#22“呕血・便血”・电话咨询 症候50“出血”',
      'yue-Hant-HK': '症候 #20/#22「嘔血・便血」・電話諮詢 症候50「出血」',
      'ko-KR': '증후 #20/#22 「토혈·하혈·혈변」 · 전화상담 증후 50 「출혈」',
      'fr-FR': 'Symptômes n°20/22 « Hémorragie digestive » · Tél. n°50 « Saignement »',
    },
    label: {
      'ja-JP': '止まらない大量出血・吐血・下血',
      'en-US': 'Severe Uncontrolled Bleeding / Vomiting Blood',
      'cmn-Hans-CN': '大量出血不止／呕血／便血',
      'yue-Hant-HK': '大量流血唔停／嘔血／痾血',
      'ko-KR': '멈추지 않는 대량 출혈·토혈·혈변',
      'fr-FR': 'Hémorragie abondante incontrôlée / Vomissement de sang',
    },
    action_guide: {
      'ja-JP': '清潔なガーゼや布で出血部位を強く直接圧迫しながら、直ちに119番へ連絡してください。',
      'en-US': 'Apply firm direct pressure with a clean cloth and call 119 immediately.',
      'cmn-Hans-CN': '请用干净纱布或毛巾直接用力按压出血部位，同时立即拨打119呼叫救护车。',
      'yue-Hant-HK': '請用乾淨紗布或毛巾直接用力撳住流血位置，同時即刻打119叫白車。',
      'ko-KR': '깨끗한 천이나 거즈로 출혈 부위를 강하게 직접 압박하면서 즉시 119번에 신고하세요.',
      'fr-FR': 'Comprimez fermement la plaie avec un linge propre et appelez immédiatement le 119.',
    },
    keywords: [
      '大量出血', '血が止まらない', '吐血', '大量の血',
      'severe bleeding', 'bleeding heavily', 'vomiting blood', "bleeding won't stop",
      'hémorragie', 'saignement abondant',
      '大量出血', '流血不止', '呕血', '吐血',
      '流血唔停', '大量流血', '嘔血',
      '대량 출혈', '피가 멈추지', '토혈',
    ],
  },
  {
    symptom_code: 'anaphylaxis_signs',
    urgency_level: 'EMERGENCY',
    is_red_flag: true,
    department_choice: 'internal',
    recommended_department: {
      'ja-JP': '救急外来（救急科・アレルギー対応）',
      'en-US': 'Emergency Department (Acute Allergic Reaction)',
      'cmn-Hans-CN': '急诊科（急性过敏急救）',
      'yue-Hant-HK': '急症室（急性敏感急救）',
      'ko-KR': '응급실 (급성 알레르기 응급)',
      'fr-FR': 'Urgences (Réaction allergique aiguë)',
    },
    protocol_source: FDMA_PROTOCOL_OFFICIAL_SOURCE_JA,
    guide_symptom_ref: '症候26「アレルギー（成人・小児）」',
    phone_symptom_ref: '症候37「アレルギー（成人・小児）」',
    phone_category: 'non-A',
    symptom_classification: {
      'ja-JP': '受診ガイド 症候26 / 電話相談 症候37「アレルギー（成人・小児）」',
      'en-US': 'Guide #26 / Phone #37 "Allergy (Adult & Child)"',
      'cmn-Hans-CN': '就诊指南 症候26 / 电话咨询 症候37“过敏（成人・儿童）”',
      'yue-Hant-HK': '求診指南 症候26 / 電話諮詢 症候37「過敏反應（成人・小童）」',
      'ko-KR': '수진가이드 증후 26 / 전화상담 증후 37 「알레르기(성인·소아)」',
      'fr-FR': 'Guide n°26 / Tél. n°37 « Allergie (Adulte & Enfant) »',
    },
    label: {
      'ja-JP': '食後・服薬後の全身じんましん＋息苦しさ・唇や喉の腫れ',
      'en-US': 'Widespread Hives with Throat/Lip Swelling or Breathing Trouble',
      'cmn-Hans-CN': '进食／服药后全身荨麻疹伴咽喉嘴唇肿胀',
      'yue-Hant-HK': '食嘢／食藥後全身風癩兼嘴唇喉嚨腫脹',
      'ko-KR': '음식·복약 후 전신 두드러기 및 입술·목 부종',
      'fr-FR': 'Urticaire généralisée avec gonflement des lèvres/de la gorge',
    },
    action_guide: {
      'ja-JP': '直ちに119番へ通報し、エピペン（自己注射薬）を処方されている場合は指示に従い使用し、仰向けで足を高くして安静にしてください。',
      'en-US': 'Call 119 immediately. Use a prescribed epinephrine auto-injector if available, and lie flat with legs elevated.',
      'cmn-Hans-CN': '请立即拨打119。如备有处方肾上腺素笔请按医嘱使用，平躺并抬高双腿等待救援。',
      'yue-Hant-HK': '請即刻打119叫白車。如有醫生處方急救針（EpiPen）請按指示使用，平訓並墊高雙腳等候。',
      'ko-KR': '즉시 119번에 신고하세요. 처방받은 에피펜이 있다면 지시에 따라 사용하고 다리를 높여 눕히세요.',
      'fr-FR': 'Appelez immédiatement le 119. Utilisez votre stylo d’adrénaline (EpiPen) si prescrit et allongez-vous jambes surélevées.',
    },
    keywords: [
      'アナフィラキシー', '喉が腫れ', '唇が腫れ', '全身にじんましん',
      'throat swelling', 'swollen lips', 'anaphylaxis', 'hives and breathing',
      'anaphylaxie', 'gonflement de la gorge',
      '喉咙肿胀', '嘴唇肿', '全身荨麻疹',
      '喉嚨腫', '嘴唇腫', '全身風癩',
      '목이 붓', '입술이 붓', '전신 두드러기',
    ],
  },
  {
    symptom_code: 'severe_headache_sudden',
    urgency_level: 'EMERGENCY',
    is_red_flag: true,
    department_choice: 'internal',
    recommended_department: {
      'ja-JP': '救急外来（脳神経外科）',
      'en-US': 'Emergency Department (Neurosurgery)',
      'cmn-Hans-CN': '急诊科（神经外科）',
      'yue-Hant-HK': '急症室（腦外科）',
      'ko-KR': '응급실 (신경외과)',
      'fr-FR': 'Urgences (Neurochirurgie)',
    },
    protocol_source: FDMA_PROTOCOL_OFFICIAL_SOURCE_JA,
    guide_symptom_ref: '症候7「頭痛（成人）」',
    phone_symptom_ref: '症候7「頭痛（成人）」',
    phone_category: 'A',
    symptom_classification: {
      'ja-JP': '症候7「頭痛（成人）」（Aカテゴリ・突然の激痛）',
      'en-US': 'Symptom #7 "Headache (Adult)" (Category A · Sudden Severe)',
      'cmn-Hans-CN': '症候7“头痛（成人）”（电话咨询 A类・突发剧痛）',
      'yue-Hant-HK': '症候7「頭痛（成人）」（電話諮詢 A類・突然劇痛）',
      'ko-KR': '증후 7 「두통(성인)」 (A카테고리 · 돌발성 극심한 두통)',
      'fr-FR': 'Symptôme n°7 « Céphalée (Adulte) » (Catégorie A · Brutale)',
    },
    label: {
      'ja-JP': '突然起きた経験のない激しい頭痛',
      'en-US': 'Sudden Worst-Ever Severe Headache',
      'cmn-Hans-CN': '突然发作的剧烈头痛',
      'yue-Hant-HK': '突然發作嘅劇烈頭痛',
      'ko-KR': '갑자기 발생한 극심한 두통',
      'fr-FR': 'Céphalée brutale et extrêmement violente',
    },
    action_guide: {
      'ja-JP': '頭を動かさず静かな場所で安静にし、直ちに119番で救急車を呼んでください。',
      'en-US': 'Keep your head still in a quiet place and call 119 for an ambulance immediately.',
      'cmn-Hans-CN': '请保持头部静止安静平卧，并立即拨打119呼叫救护车。',
      'yue-Hant-HK': '請盡量唔好郁個頭，安靜訓低並即刻打119叫白車。',
      'ko-KR': '머리를 움직이지 말고 조용한 곳에서 안정을 취하며 즉시 119번을 부르세요.',
      'fr-FR': 'Gardez la tête immobile au calme et appelez immédiatement le 119.',
    },
    keywords: [
      'バットで殴られた', '突然の激しい頭痛', '今までで一番痛い頭', '激しい頭痛',
      'thunderclap headache', 'sudden severe headache', 'worst headache',
      'mal de tête brutal', 'céphalée violente',
      '突然剧烈头痛', '爆炸样头痛',
      '突然劇烈頭痛',
      '갑작스러운 심한 두통', '망치로 맞은 듯한 두통',
    ],
  },

  // ==========================================================================
  // URGENT (5件 — 当日〜早期受診推奨・通常予約フローへ引き継ぎ)
  // ==========================================================================
  {
    symptom_code: 'high_fever',
    urgency_level: 'URGENT',
    is_red_flag: false,
    department_choice: 'internal',
    recommended_department: {
      'ja-JP': '内科（発熱外来対応）',
      'en-US': 'Internal Medicine (Fever Clinic)',
      'cmn-Hans-CN': '内科（发热门诊）',
      'yue-Hant-HK': '內科（發燒門診）',
      'ko-KR': '내과 (발열 클리닉)',
      'fr-FR': 'Médecine interne (Consultation fièvre)',
    },
    protocol_source: FDMA_PROTOCOL_OFFICIAL_SOURCE_JA,
    guide_symptom_ref: '症候13「発熱（成人）」',
    phone_symptom_ref: '症候14「発熱（成人）」',
    phone_category: 'non-A',
    symptom_classification: {
      'ja-JP': '受診ガイド 症候13 / 電話相談 症候14「発熱（成人）」',
      'en-US': 'Guide #13 / Phone #14 "Fever (Adult)"',
      'cmn-Hans-CN': '就诊指南 症候13 / 电话咨询 症候14“发热（成人）”',
      'yue-Hant-HK': '求診指南 症候13 / 電話諮詢 症候14「發燒（成人）」',
      'ko-KR': '수진가이드 증후 13 / 전화상담 증후 14 「발열(성인)」',
      'fr-FR': 'Guide n°13 / Tél. n°14 « Fièvre (Adulte) »',
    },
    label: {
      'ja-JP': '38.5℃以上の高熱・強い悪寒',
      'en-US': 'High Fever (≥38.5°C) / Chills',
      'cmn-Hans-CN': '38.5℃以上高烧／明显寒战',
      'yue-Hant-HK': '38.5℃以上高燒／發冷打冷震',
      'ko-KR': '38.5℃ 이상 고열·오한',
      'fr-FR': 'Forte fièvre (≥ 38,5 °C) / Frissons',
    },
    action_guide: {
      'ja-JP': 'こまめに水分・塩分を補給し、本日中の内科（発熱対応医療機関）への事前電話連絡・受診を推奨します。',
      'en-US': 'Stay hydrated and call ahead to book a same-day Internal Medicine / Fever Clinic visit today.',
      'cmn-Hans-CN': '请及时补充水分，建议今天就近预约内科（发热门诊）并提前电话告知发热情况。',
      'yue-Hant-HK': '請飲多啲水補充水份，建議今日之內打電話預約內科診所睇醫生。',
      'ko-KR': '수분을 충분히 섭취하고 오늘 중으로 내과(발열 대응 의원)에 사전 연락 후 진료받으시길 권장합니다.',
      'fr-FR': 'Hydratez-vous régulièrement et appelez pour réserver une consultation de médecine interne aujourd’hui.',
    },
    keywords: [
      '38.5', '39度', '39℃', '40度', '高熱', '悪寒',
      'high fever', '39°c', '38.5°c', 'chills',
      'forte fièvre', 'frissons',
      '高烧', '39度', '发冷寒战',
      '高燒', '打冷震',
      '고열', '39도', '오한',
    ],
  },
  {
    symptom_code: 'abdominal_pain',
    urgency_level: 'URGENT',
    is_red_flag: false,
    department_choice: 'internal',
    recommended_department: {
      'ja-JP': '内科・消化器内科',
      'en-US': 'Internal Medicine / Gastroenterology',
      'cmn-Hans-CN': '内科／消化内科',
      'yue-Hant-HK': '內科／腸胃肝臟科',
      'ko-KR': '내과 · 소화기내과',
      'fr-FR': 'Médecine interne / Gastro-entérologie',
    },
    protocol_source: FDMA_PROTOCOL_OFFICIAL_SOURCE_JA,
    guide_symptom_ref: '症候16「腹痛（成人）」',
    phone_symptom_ref: '症候17「腹痛（成人）」',
    phone_category: 'non-A',
    symptom_classification: {
      'ja-JP': '受診ガイド 症候16 / 電話相談 症候17「腹痛（成人）」',
      'en-US': 'Guide #16 / Phone #17 "Abdominal Pain (Adult)"',
      'cmn-Hans-CN': '就诊指南 症候16 / 电话咨询 症候17“腹痛（成人）”',
      'yue-Hant-HK': '求診指南 症候16 / 電話諮詢 症候17「腹痛（成人）」',
      'ko-KR': '수진가이드 증후 16 / 전화상담 증후 17 「복통(성인)」',
      'fr-FR': 'Guide n°16 / Tél. n°17 « Douleur abdominale (Adulte) »',
    },
    label: {
      'ja-JP': '持続する腹痛・胃痛',
      'en-US': 'Persistent Abdominal / Stomach Pain',
      'cmn-Hans-CN': '持续腹痛／胃痛',
      'yue-Hant-HK': '持續肚痛／胃痛',
      'ko-KR': '지속되는 복통·위통',
      'fr-FR': 'Douleur abdominale ou gastrique persistante',
    },
    action_guide: {
      'ja-JP': '食事を控えめにして安静を保ち、当日または早期に内科・消化器内科を受診してください（冷や汗を伴う激痛時は#7119/119へ）。',
      'en-US': 'Avoid heavy meals and schedule a prompt Internal Medicine / Gastroenterology visit today.',
      'cmn-Hans-CN': '请暂停油腻饮食并注意休息，建议尽快预约内科或消化内科就诊。',
      'yue-Hant-HK': '請暫時避免食肥膩嘢同多休息，建議盡快預約內科或腸胃科睇醫生。',
      'ko-KR': '자극적인 식사를 피하고 오늘 또는 빠른 시일 내에 내과·소화기내과 진료를 받으세요.',
      'fr-FR': 'Évitez les repas lourds et consultez rapidement en médecine interne ou gastro-entérologie.',
    },
    keywords: [
      '腹痛', 'お腹が痛', '胃が痛', '下腹部痛',
      'abdominal pain', 'stomach pain', 'stomachache', 'belly pain',
      'mal au ventre', 'douleur abdominale',
      '腹痛', '肚子疼', '胃痛',
      '肚痛', '胃痛',
      '복통', '배가 아', '위통',
    ],
  },
  {
    symptom_code: 'child_acute_fever',
    urgency_level: 'URGENT',
    is_red_flag: false,
    department_choice: 'pediatrics',
    recommended_department: {
      'ja-JP': '小児科',
      'en-US': 'Pediatrics',
      'cmn-Hans-CN': '儿科',
      'yue-Hant-HK': '兒科',
      'ko-KR': '소아과',
      'fr-FR': 'Pédiatrie',
    },
    protocol_source: FDMA_PROTOCOL_OFFICIAL_SOURCE_JA,
    guide_symptom_ref: '症候44「発熱（小児）」',
    phone_symptom_ref: '症候P-1「発熱（小児）」',
    phone_category: 'non-A',
    symptom_classification: {
      'ja-JP': '受診ガイド 症候44 / 電話相談 症候P-1「発熱（小児）」',
      'en-US': 'Guide #44 / Phone P-1 "Fever (Pediatric)"',
      'cmn-Hans-CN': '就诊指南 症候44 / 电话咨询 症候P-1“发热（小儿）”',
      'yue-Hant-HK': '求診指南 症候44 / 電話諮詢 症候P-1「發燒（小兒）」',
      'ko-KR': '수진가이드 증후 44 / 전화상담 증후 P-1 「발열(소아)」',
      'fr-FR': 'Guide n°44 / Tél. P-1 « Fièvre (Pédiatrie) »',
    },
    label: {
      'ja-JP': '子どもの急な発熱・体調不良',
      'en-US': "Child's Acute Fever / Illness",
      'cmn-Hans-CN': '儿童突发发烧／不适',
      'yue-Hant-HK': '小朋友突然發燒／唔舒服',
      'ko-KR': '소아 급성 발열·컨디션 저하',
      'fr-FR': 'Fièvre aiguë / symptômes chez l’enfant',
    },
    action_guide: {
      'ja-JP': '水分が摂れているか・機嫌や顔色を確認し、小児科を早期に受診してください（けいれん・ぐったり時は#8000または119番へ）。',
      'en-US': 'Monitor hydration and alertness, and book a prompt Pediatrics appointment.',
      'cmn-Hans-CN': '请留意孩子的精神状态与饮水量，尽快预约儿科门诊就诊。',
      'yue-Hant-HK': '請留意小朋友精神狀態同飲水情況，盡快預約兒科門診睇醫生。',
      'ko-KR': '아이의 수분 섭취와 기력을 확인하고 빠른 시간 내에 소아과 진료를 예약하세요.',
      'fr-FR': 'Surveillez l’hydratation et la vigilance de l’enfant, et prenez rapidement rendez-vous en pédiatrie.',
    },
    keywords: [
      '子ども', '子供', '娘', '息子', '幼児', '小児',
      'child', 'toddler', 'baby fever', 'my son', 'my daughter', 'pediatric',
      'enfant', 'bébé', 'pédiatrie',
      '孩子', '宝宝', '小孩发烧', '儿童',
      '小朋友', 'BB發燒', '仔女',
      '아이', '아기', '소아', '어린이',
    ],
  },
  {
    symptom_code: 'dizziness',
    urgency_level: 'URGENT',
    is_red_flag: false,
    department_choice: 'ent',
    recommended_department: {
      'ja-JP': '耳鼻咽喉科・内科',
      'en-US': 'ENT (Otolaryngology) / Internal Medicine',
      'cmn-Hans-CN': '耳鼻咽喉科／内科',
      'yue-Hant-HK': '耳鼻喉科／內科',
      'ko-KR': '이비인후과 · 내과',
      'fr-FR': 'ORL / Médecine interne',
    },
    protocol_source: FDMA_PROTOCOL_OFFICIAL_SOURCE_JA,
    guide_symptom_ref: '症候23「めまい・ふらつき（成人）」',
    phone_symptom_ref: '症候32「めまい・ふらつき（成人）」',
    phone_category: 'non-A',
    symptom_classification: {
      'ja-JP': '受診ガイド 症候23 / 電話相談 症候32「めまい・ふらつき（成人）」',
      'en-US': 'Guide #23 / Phone #32 "Dizziness / Vertigo (Adult)"',
      'cmn-Hans-CN': '就诊指南 症候23 / 电话咨询 症候32“头晕・眩晕（成人）”',
      'yue-Hant-HK': '求診指南 症候23 / 電話諮詢 症候32「頭暈・腳步浮浮（成人）」',
      'ko-KR': '수진가이드 증후 23 / 전화상담 증후 32 「어지럼증(성인)」',
      'fr-FR': 'Guide n°23 / Tél. n°32 « Vertiges / Étourdissements (Adulte) »',
    },
    label: {
      'ja-JP': 'めまい・立ちくらみ・耳鳴り',
      'en-US': 'Dizziness / Vertigo / Tinnitus',
      'cmn-Hans-CN': '头晕／天旋地转／耳鸣',
      'yue-Hant-HK': '頭暈／天旋地轉／耳鳴',
      'ko-KR': '어지럼증 · 현기증 · 이명',
      'fr-FR': 'Vertiges / Étourdissements / Acouphènes',
    },
    action_guide: {
      'ja-JP': '転倒に注意して座るか横になり、手足のしびれやろれつ困難がなければ耳鼻咽喉科または内科を受診してください。',
      'en-US': 'Sit or lie down to prevent falls. If there is no limb numbness or slurred speech, consult ENT or Internal Medicine.',
      'cmn-Hans-CN': '请坐下或躺下防止跌倒；若无手脚麻木或口齿不清，建议预约耳鼻咽喉科或内科就诊。',
      'yue-Hant-HK': '請坐低或訓低以免跌親；如果無手腳麻痺或講嘢唔清，建議預約耳鼻喉科或內科求診。',
      'ko-KR': '낙상 방지를 위해 앉거나 누워 안정을 취하고, 마비 증상이 없다면 이비인후과나 내과를 방문하세요.',
      'fr-FR': 'Asseyez-vous ou allongez-vous pour éviter les chutes. Sans signe neurologique, consultez en ORL ou médecine interne.',
    },
    keywords: [
      'めまい', 'ふらつき', '目が回る', '耳鳴り',
      'dizziness', 'dizzy', 'vertigo', 'lightheaded', 'ringing in ears',
      'vertige', 'étourdissement',
      '头晕', '眩晕', '耳鸣',
      '頭暈', '耳鳴',
      '어지럼증', '어지러', '현기증', '이명',
    ],
  },
  {
    symptom_code: 'orthopedic_trauma',
    urgency_level: 'URGENT',
    is_red_flag: false,
    department_choice: 'orthopedics',
    recommended_department: {
      'ja-JP': '整形外科',
      'en-US': 'Orthopedics',
      'cmn-Hans-CN': '骨科（整形外科）',
      'yue-Hant-HK': '骨科（整形外科）',
      'ko-KR': '정형외과',
      'fr-FR': 'Orthopédie',
    },
    protocol_source: FDMA_PROTOCOL_OFFICIAL_SOURCE_JA,
    guide_symptom_ref: '症候39「手足・顔面のけが（成人・小児）」・症候22「腰が痛い（成人）」',
    phone_symptom_ref: '症候58「外傷および熱傷の応急処置（成人・小児）」・症候12「腰・背中が痛い（成人）」',
    phone_category: 'non-A',
    symptom_classification: {
      'ja-JP': '受診ガイド 症候39・22 / 電話相談 症候58「手足のけが・骨折疑い・外傷・腰痛」',
      'en-US': 'Guide #39/#22 / Phone #58 "Limb Injury, Suspected Fracture, Trauma & Back Pain"',
      'cmn-Hans-CN': '就诊指南 症候39・22 / 电话咨询 症候58“四肢外伤・疑似骨折・扭伤与腰痛”',
      'yue-Hant-HK': '求診指南 症候39・22 / 電話諮詢 症候58「手腳外傷・懷疑骨折・拗柴與腰痛」',
      'ko-KR': '수진가이드 증후 39·22 / 전화상담 증후 58 「사지 외상·골절 의심·염좌·요통」',
      'fr-FR': 'Guide n°39/22 / Tél. n°58 « Traumatisme des membres, suspicion de fracture & lombalgie »',
    },
    label: {
      'ja-JP': '骨折の疑い・捻挫・打撲・切り傷・歩行困難・関節や腰の痛み',
      'en-US': 'Suspected Fracture / Sprain / Contusion / Cut / Difficulty Walking / Joint & Back Pain',
      'cmn-Hans-CN': '疑似骨折／扭伤／挫伤／割伤／行走困难／关节与腰痛',
      'yue-Hant-HK': '懷疑骨折／拗柴扭傷／撞傷／割傷／行唔到／關節與腰痛',
      'ko-KR': '골절 의심 · 염좌 · 타박상 · 열상 · 보행 곤란 · 관절/허리 통증',
      'fr-FR': 'Suspicion de fracture / Entorse / Contusion / Plaie / Difficulté à marcher',
    },
    action_guide: {
      'ja-JP': '骨折・歩行困難・強い腫れや変形の疑いがある場合は、患部を無理に動かさず固定・冷却したうえで早急に整形外科をご受診ください（激しい変形・しびれ・止まらない出血時は 119番 または #7119 へご相談ください）。',
      'en-US': 'If fracture, inability to walk, or severe swelling is suspected, keep the injured area still and supported and visit Orthopedics promptly (call 119 or #7119 if there is severe deformity, numbness, or heavy bleeding).',
      'cmn-Hans-CN': '如怀疑骨折、无法行走或剧烈肿痛，请避免强行移动患处并适当固定冰敷，尽快前往骨科（整形外科）就诊（若出现明显畸形、麻木或出血不止，请立即拨打119或#7119）。',
      'yue-Hant-HK': '如果懷疑骨折、行唔到或者嚴重腫痛，請唔好夾硬郁動患處並妥善固定冰敷，盡快去骨科（整形外科）求診（如有明顯變形、麻痺或流血不止，請即刻打119或#7119）。',
      'ko-KR': '골절이나 보행 곤란, 심한 부종이 의심되는 경우 환부를 무리하게 움직이지 말고 고정·냉찜질한 뒤 신속히 정형외과를 방문하세요(심한 변형·마비·지혈 불가 출혈 시 119 또는 #7119 연락).',
      'fr-FR': 'En cas de suspicion de fracture ou d’impossibilité de marcher, immobilisez la zone sans forcer et consultez rapidement un service d’orthopédie (appelez le 119 ou le #7119 en cas de déformation sévère ou d’hémorragie).',
    },
    keywords: [
      '整形外科', '骨', '折った', '折れた', '骨折', 'ひび', 'ヒビ', '捻挫', 'ねんざ',
      '打撲', '打ち身', '脱臼', '怪我', 'けが', 'ケガ', '切り傷', 'やけど', '火傷',
      '歩けない', '立てない', '腰痛', '腰が痛', '関節', '膝が痛', '足首', '突き指',
      'fracture', 'broken', 'broke my', 'sprain', 'bruise', 'dislocation',
      'orthopedic', "can't walk", 'cannot walk', 'joint pain', 'back pain', 'injury',
      'cassé', 'entorse', 'luxation', 'blessure', 'douleur articulaire', 'mal de dos',
      '扭伤', '挫伤', '摔伤', '关节痛', '走不了',
      '拗柴', '撞親', '整親', '行唔到', '骨裂',
      '골절', '뼈', '부러', '삠', '접질', '타박상', '관절', '요통', '걷기 힘',
    ],
  },
  {
    symptom_code: 'minor_burn_injury',
    urgency_level: 'URGENT',
    is_red_flag: false,
    department_choice: 'dermatology',
    recommended_department: {
      'ja-JP': '皮膚科・外科',
      'en-US': 'Dermatology / Minor Surgery',
      'cmn-Hans-CN': '皮肤科／外科',
      'yue-Hant-HK': '皮膚科／外科',
      'ko-KR': '피부과 · 외과',
      'fr-FR': 'Dermatologie / Petite chirurgie',
    },
    protocol_source: FDMA_PROTOCOL_OFFICIAL_SOURCE_JA,
    guide_symptom_ref: '症候35「やけど（成人・小児）」・症候34「咬まれた・刺された（成人・小児）」・症候39「手足・顔面のけが（成人・小児）」',
    phone_symptom_ref: '症候56「やけど（成人・小児）」・症候55「咬まれた・刺された（成人・小児）」・症候58「外傷および熱傷の応急処置（成人・小児）」',
    phone_category: 'non-A',
    symptom_classification: {
      'ja-JP': '受診ガイド 症候34・35・39 / 電話相談 症候55・56・58「やけど・虫刺され・けが」',
      'en-US': 'Guide #34/#35/#39 / Phone #55/#56/#58 "Minor Burn, Bite & Wound Care"',
      'cmn-Hans-CN': '就诊指南 症候34・35・39 / 电话咨询 症候55・56・58“烫伤・叮咬・外伤”',
      'yue-Hant-HK': '求診指南 症候34・35・39 / 電話諮詢 症候55・56・58「燙傷・咬傷・外傷」',
      'ko-KR': '수진가이드 증후 34·35·39 / 전화상담 증후 55·56·58 「화상·물림·외상」',
      'fr-FR': 'Guide n°34/35/39 / Tél. n°55/56/58 « Brûlure, piqûre & traumatisme léger »',
    },
    label: {
      'ja-JP': '軽度のやけど・擦り傷・虫刺されの腫れ',
      'en-US': 'Minor Burn / Skin Injury / Insect Bite Swelling',
      'cmn-Hans-CN': '轻度烫伤／擦伤／蚊虫叮咬红肿',
      'yue-Hant-HK': '輕微淥親／擦損／蚊蟲咬紅腫',
      'ko-KR': '경미한 화상 · 찰과상 · 벌레 물림 부종',
      'fr-FR': 'Brûlure légère / Plaie cutanée / Piqûre d’insecte',
    },
    action_guide: {
      'ja-JP': 'やけどは流水で15〜20分冷却し、水ぶくれを潰さずに皮膚科または外科を受診してください。',
      'en-US': 'Cool burns under running water for 15–20 minutes, do not pop blisters, and visit Dermatology or Surgery.',
      'cmn-Hans-CN': '烫伤请立即用流动冷水冲洗15～20分钟，切勿挑破水泡，尽快前往皮肤科或外科就诊。',
      'yue-Hant-HK': '淥親請即刻用流動凍水沖15至20分鐘，唔好篤穿水泡，盡快去皮膚科或外科睇醫生。',
      'ko-KR': '화상은 흐르는 찬물에 15~20분간 식히고 물집을 터뜨리지 않은 채 피부과나 외과를 방문하세요.',
      'fr-FR': 'Refroidissez la brûlure sous l’eau courante pendant 15 à 20 minutes sans percer les cloques, puis consultez en dermatologie.',
    },
    keywords: [
      'やけど', '火傷', '虫刺され', '水ぶくれ', '切り傷',
      'minor burn', 'blister', 'insect bite', 'skin cut',
      'brûlure', 'piqûre',
      '烫伤', '水泡', '蚊虫叮咬',
      '淥親', '水泡', '蚊咬',
      '화상', '물집', '벌레 물림',
    ],
  },

  // ==========================================================================
  // STANDARD (6件 — 通常外来受診・スマート病院検索へ引き継ぎ)
  // ==========================================================================
  {
    symptom_code: 'fever_mild',
    urgency_level: 'STANDARD',
    is_red_flag: false,
    department_choice: 'internal',
    recommended_department: {
      'ja-JP': '内科',
      'en-US': 'Internal Medicine',
      'cmn-Hans-CN': '内科',
      'yue-Hant-HK': '內科',
      'ko-KR': '내과',
      'fr-FR': 'Médecine interne',
    },
    protocol_source: FDMA_PROTOCOL_OFFICIAL_SOURCE_JA,
    guide_symptom_ref: '症候13「発熱（成人）」',
    phone_symptom_ref: '症候14「発熱（成人）」',
    phone_category: 'non-A',
    symptom_classification: {
      'ja-JP': '受診ガイド 症候13 / 電話相談 症候14「発熱（成人）」',
      'en-US': 'Guide #13 / Phone #14 "Fever (Adult)"',
      'cmn-Hans-CN': '就诊指南 症候13 / 电话咨询 症候14“发热（成人）”',
      'yue-Hant-HK': '求診指南 症候13 / 電話諮詢 症候14「發燒（成人）」',
      'ko-KR': '수진가이드 증후 13 / 전화상담 증후 14 「발열(성인)」',
      'fr-FR': 'Guide n°13 / Tél. n°14 « Fièvre (Adulte) »',
    },
    label: {
      'ja-JP': '発熱（37.5〜38.4℃）・だるさ',
      'en-US': 'Fever (37.5–38.4°C) / Fatigue',
      'cmn-Hans-CN': '发烧（37.5～38.4℃）／乏力',
      'yue-Hant-HK': '發燒（37.5～38.4℃）／周身攰',
      'ko-KR': '발열 (37.5~38.4℃) · 권태감',
      'fr-FR': 'Fièvre (37,5–38,4 °C) / Fatigue',
    },
    action_guide: {
      'ja-JP': '安静と水分補給を心がけ、事前に電話連絡のうえ内科外来をご受診ください。',
      'en-US': 'Rest, stay hydrated, and book an outpatient Internal Medicine visit by phone ahead of arrival.',
      'cmn-Hans-CN': '请注意休息与补水，提前电话预约内科普通门诊就诊。',
      'yue-Hant-HK': '請多休息同飲水，預先打電話預約內科門診應診。',
      'ko-KR': '안정을 취하고 수분을 보충하며 사전 전화 예약 후 내과 외래를 방문하세요.',
      'fr-FR': 'Reposez-vous, hydratez-vous bien et appelez à l’avance pour réserver une consultation en médecine interne.',
    },
    keywords: [
      '熱', '発熱', '37度', '38度', '微熱', 'だるい', '倦怠感',
      'fever', '38°c', '37.5', 'fatigue', 'chilly',
      'fièvre', 'courbatures',
      '发烧', '发热', '38度', '低烧', '乏力',
      '發燒', '微燒', '38度', '周身攰',
      '발열', '열이', '38도', '미열', '몸살',
    ],
  },
  {
    symptom_code: 'sore_throat',
    urgency_level: 'STANDARD',
    is_red_flag: false,
    department_choice: 'ent',
    recommended_department: {
      'ja-JP': '耳鼻咽喉科・内科',
      'en-US': 'ENT / Internal Medicine',
      'cmn-Hans-CN': '耳鼻咽喉科／内科',
      'yue-Hant-HK': '耳鼻喉科／內科',
      'ko-KR': '이비인후과 · 내과',
      'fr-FR': 'ORL / Médecine interne',
    },
    protocol_source: FDMA_PROTOCOL_OFFICIAL_SOURCE_JA,
    guide_symptom_ref: '症候15「のどが痛い（成人）」',
    phone_symptom_ref: '症候16「のどが痛い（成人）」',
    phone_category: 'non-A',
    symptom_classification: {
      'ja-JP': '受診ガイド 症候15 / 電話相談 症候16「のどが痛い（成人）」',
      'en-US': 'Guide #15 / Phone #16 "Sore Throat (Adult)"',
      'cmn-Hans-CN': '就诊指南 症候15 / 电话咨询 症候16“咽喉痛（成人）”',
      'yue-Hant-HK': '求診指南 症候15 / 電話諮詢 症候16「喉嚨痛（成人）」',
      'ko-KR': '수진가이드 증후 15 / 전화상담 증후 16 「인후통(성인)」',
      'fr-FR': 'Guide n°15 / Tél. n°16 « Mal de gorge (Adulte) »',
    },
    label: {
      'ja-JP': '喉の痛み・飲み込みにくさ',
      'en-US': 'Sore Throat / Pain Swallowing',
      'cmn-Hans-CN': '嗓子疼／咽喉肿痛',
      'yue-Hant-HK': '喉嚨痛／吞口水痛',
      'ko-KR': '인후통 · 목 따가움',
      'fr-FR': 'Mal de gorge / Douleur à la déglutition',
    },
    action_guide: {
      'ja-JP': '喉の保湿と水分摂取を行い、耳鼻咽喉科または内科外来をご受診ください（唾液も飲み込めない・息苦しい場合は緊急受診へ）。',
      'en-US': 'Keep your throat hydrated and schedule an ENT or Internal Medicine outpatient appointment.',
      'cmn-Hans-CN': '请保持咽喉湿润，预约耳鼻咽喉科或内科门诊就诊。',
      'yue-Hant-HK': '請飲暖水潤喉，預約耳鼻喉科或內科門診睇醫生。',
      'ko-KR': '목을 건조하지 않게 유지하고 이비인후과 또는 내과 외래를 예약하세요.',
      'fr-FR': 'Hydratez votre gorge et prenez rendez-vous en ORL ou médecine interne.',
    },
    keywords: [
      '喉の痛み', '喉が痛', 'のどが痛', '咽頭痛', '扁桃腺',
      'sore throat', 'throat hurts', 'throat pain',
      'mal de gorge', 'mal à la gorge', 'angine',
      '嗓子疼', '咽痛', '喉咙痛', '扁桃体',
      '喉嚨痛', '吞口水痛',
      '목이 아', '인후통', '목 따가',
    ],
  },
  {
    symptom_code: 'cough_phlegm',
    urgency_level: 'STANDARD',
    is_red_flag: false,
    department_choice: 'internal',
    recommended_department: {
      'ja-JP': '内科・呼吸器内科',
      'en-US': 'Internal Medicine / Pulmonology',
      'cmn-Hans-CN': '内科／呼吸内科',
      'yue-Hant-HK': '內科／呼吸系統科',
      'ko-KR': '내과 · 호흡기내과',
      'fr-FR': 'Médecine interne / Pneumologie',
    },
    protocol_source: FDMA_PROTOCOL_OFFICIAL_SOURCE_JA,
    guide_symptom_ref: '症候12「風邪をひいた（成人）」',
    phone_symptom_ref: '症候13「風邪をひいた（成人）」',
    phone_category: 'non-A',
    symptom_classification: {
      'ja-JP': '受診ガイド 症候12 / 電話相談 症候13「風邪をひいた（成人）」',
      'en-US': 'Guide #12 / Phone #13 "Common Cold / Cough (Adult)"',
      'cmn-Hans-CN': '就诊指南 症候12 / 电话咨询 症候13“感冒・咳嗽（成人）”',
      'yue-Hant-HK': '求診指南 症候12 / 電話諮詢 症候13「傷風感冒・咳嗽（成人）」',
      'ko-KR': '수진가이드 증후 12 / 전화상담 증후 13 「감기·기침(성인)」',
      'fr-FR': 'Guide n°12 / Tél. n°13 « Rhume / Toux (Adulte) »',
    },
    label: {
      'ja-JP': '咳・痰・鼻水',
      'en-US': 'Cough / Phlegm / Runny Nose',
      'cmn-Hans-CN': '咳嗽／有痰／流鼻涕',
      'yue-Hant-HK': '咳／有痰／流鼻水',
      'ko-KR': '기침 · 가래 · 콧물',
      'fr-FR': 'Toux / Expectorations / Nez qui coule',
    },
    action_guide: {
      'ja-JP': 'マスクを着用し、内科または呼吸器内科外来をご受診ください。',
      'en-US': 'Wear a mask when visiting the clinic and consult Internal Medicine or Pulmonology.',
      'cmn-Hans-CN': '就诊时请佩戴口罩，建议预约内科或呼吸内科门诊。',
      'yue-Hant-HK': '去診所時請戴好口罩，建議預約內科或呼吸系統科門診。',
      'ko-KR': '마스크를 착용하시고 내과 또는 호흡기내과 외래 진료를 받으세요.',
      'fr-FR': 'Portez un masque lors de votre venue et consultez en médecine interne ou pneumologie.',
    },
    keywords: [
      '咳', 'せき', '痰', '鼻水',
      'cough', 'coughing', 'phlegm', 'runny nose',
      'toux', 'rhume',
      '咳嗽', '有痰', '流鼻涕',
      '咳', '流鼻水', '有痰',
      '기침', '가래', '콧물',
    ],
  },
  {
    symptom_code: 'rash',
    urgency_level: 'STANDARD',
    is_red_flag: false,
    department_choice: 'dermatology',
    recommended_department: {
      'ja-JP': '皮膚科',
      'en-US': 'Dermatology',
      'cmn-Hans-CN': '皮肤科',
      'yue-Hant-HK': '皮膚科',
      'ko-KR': '피부과',
      'fr-FR': 'Dermatologie',
    },
    protocol_source: FDMA_PROTOCOL_OFFICIAL_SOURCE_JA,
    guide_symptom_ref: '症候14「発疹（成人）」',
    phone_symptom_ref: '症候15「発疹（成人）」・症候36「かゆみ（成人・小児）」',
    phone_category: 'non-A',
    symptom_classification: {
      'ja-JP': '受診ガイド 症候14 / 電話相談 症候15「発疹（成人）」・症候36「かゆみ」',
      'en-US': 'Guide #14 / Phone #15 "Rash (Adult)" · #36 "Itching"',
      'cmn-Hans-CN': '就诊指南 症候14 / 电话咨询 症候15“皮疹”・症候36“瘙痒”',
      'yue-Hant-HK': '求診指南 症候14 / 電話諮詢 症候15「出疹」・症候36「痕癢」',
      'ko-KR': '수진가이드 증후 14 / 전화상담 증후 15 「발진」 · 증후 36 「가려움」',
      'fr-FR': 'Guide n°14 / Tél. n°15 « Éruption » · n°36 « Démangeaisons »',
    },
    label: {
      'ja-JP': '発疹・皮膚の赤み・かゆみ・湿疹',
      'en-US': 'Skin Rash / Redness / Itching',
      'cmn-Hans-CN': '皮疹／皮肤发红／瘙痒',
      'yue-Hant-HK': '紅疹／皮膚紅腫／痕癢',
      'ko-KR': '발진 · 피부 붉어짐 · 가려움',
      'fr-FR': 'Éruption cutanée / Rougeur / Démangeaisons',
    },
    action_guide: {
      'ja-JP': '患部を掻き壊さないようにし、使用した塗り薬や服薬記録があれば持参して皮膚科を受診してください。',
      'en-US': 'Avoid scratching the area, bring any topical creams or medication records, and visit Dermatology.',
      'cmn-Hans-CN': '请勿抓挠患处，携带正在使用的药膏或服药记录前往皮肤科就诊。',
      'yue-Hant-HK': '盡量唔好R損患處，帶埋用緊嘅藥膏或食緊嘅藥去皮膚科睇醫生。',
      'ko-KR': '환부를 긁지 말고 사용 중인 연고나 복용 약 기록을 지참해 피부과를 방문하세요.',
      'fr-FR': 'Évitez de gratter la zone, apportez vos crèmes ou traitements en cours et consultez un dermatologue.',
    },
    keywords: [
      '発疹', '湿疹', 'かゆみ', 'かゆい', '赤い斑点', '発赤', 'じんましん',
      'rash', 'redness', 'itchy', 'itching', 'eczema', 'hives',
      'éruption', 'rougeur', 'démangeaison', 'eczéma',
      '皮疹', '红疹', '发红', '瘙痒', '湿疹',
      '紅疹', '皮膚紅', '好痕', '痕癢', '濕疹',
      '발진', '두드러기', '가려움', '붉은 반점',
    ],
  },
  {
    symptom_code: 'headache',
    urgency_level: 'STANDARD',
    is_red_flag: false,
    department_choice: 'internal',
    recommended_department: {
      'ja-JP': '内科・脳神経内科',
      'en-US': 'Internal Medicine / Neurology',
      'cmn-Hans-CN': '内科／神经内科',
      'yue-Hant-HK': '內科／腦神經科',
      'ko-KR': '내과 · 신경과',
      'fr-FR': 'Médecine interne / Neurologie',
    },
    protocol_source: FDMA_PROTOCOL_OFFICIAL_SOURCE_JA,
    guide_symptom_ref: '症候7「頭痛（成人）」',
    phone_symptom_ref: '症候7「頭痛（成人）」',
    phone_category: 'A',
    symptom_classification: {
      'ja-JP': '症候7「頭痛（成人）」（Aカテゴリ）',
      'en-US': 'Symptom #7 "Headache (Adult)" (Category A)',
      'cmn-Hans-CN': '症候7“头痛（成人）”（电话咨询 A类）',
      'yue-Hant-HK': '症候7「頭痛（成人）」（電話諮詢 A類）',
      'ko-KR': '증후 7 「두통(성인)」 (A카테고리)',
      'fr-FR': 'Symptôme n°7 « Céphalée (Adulte) » (Catégorie A)',
    },
    label: {
      'ja-JP': '頭痛・頭重感',
      'en-US': 'Mild-to-Moderate Headache',
      'cmn-Hans-CN': '头痛／头部沉重感',
      'yue-Hant-HK': '頭痛／頭重重',
      'ko-KR': '두통 · 머리 무거움',
      'fr-FR': 'Maux de tête modérés',
    },
    action_guide: {
      'ja-JP': '静かな部屋で休息し、症状が続く場合は内科または脳神経内科外来をご受診ください。',
      'en-US': 'Rest in a quiet room and schedule an Internal Medicine or Neurology outpatient visit if it persists.',
      'cmn-Hans-CN': '请在安静处休息，若持续疼痛建议预约内科或神经内科门诊。',
      'yue-Hant-HK': '請喺安靜地方休息，如果持續頭痛建議預約內科或腦神經科門診。',
      'ko-KR': '조용한 곳에서 휴식을 취하고 증상이 지속되면 내과 또는 신경과 외래를 방문하세요.',
      'fr-FR': 'Reposez-vous au calme et consultez en médecine interne ou neurologie si la douleur persiste.',
    },
    keywords: [
      '頭痛', '頭が痛', '偏頭痛', '片頭痛',
      'headache', 'head hurts', 'migraine',
      'mal de tête', 'maux de tête',
      '头痛', '头疼', '偏头痛',
      '頭痛', '頭赤', '偏頭痛',
      '두통', '머리가 아', '편두통',
    ],
  },
  {
    symptom_code: 'nausea',
    urgency_level: 'STANDARD',
    is_red_flag: false,
    department_choice: 'internal',
    recommended_department: {
      'ja-JP': '内科・消化器内科',
      'en-US': 'Internal Medicine / Gastroenterology',
      'cmn-Hans-CN': '内科／消化内科',
      'yue-Hant-HK': '內科／腸胃科',
      'ko-KR': '내과 · 소화기내과',
      'fr-FR': 'Médecine interne / Gastro-entérologie',
    },
    protocol_source: FDMA_PROTOCOL_OFFICIAL_SOURCE_JA,
    guide_symptom_ref: '症候19「吐き気・吐いた（成人）」・症候18「下痢（成人）」',
    phone_symptom_ref: '症候20「吐き気・吐いた（成人）」・症候19「下痢（成人）」',
    phone_category: 'non-A',
    symptom_classification: {
      'ja-JP': '受診ガイド 症候18・19 / 電話相談 症候19・20「下痢・吐き気・吐いた（成人）」',
      'en-US': 'Guide #18/#19 / Phone #19/#20 "Nausea, Vomiting & Diarrhea (Adult)"',
      'cmn-Hans-CN': '就诊指南 症候18・19 / 电话咨询 症候19・20“腹泻・恶心呕吐（成人）”',
      'yue-Hant-HK': '求診指南 症候18・19 / 電話諮詢 症候19・20「肚痾・作嘔嘔吐（成人）」',
      'ko-KR': '수진가이드 증후 18·19 / 전화상담 증후 19·20 「설사·구역질·구토(성인)」',
      'fr-FR': 'Guide n°18/19 / Tél. n°19/20 « Diarrhée, Nausées & Vomissements (Adulte) »',
    },
    label: {
      'ja-JP': '吐き気・嘔吐・下痢',
      'en-US': 'Nausea / Vomiting / Diarrhea',
      'cmn-Hans-CN': '恶心／呕吐／腹泻',
      'yue-Hant-HK': '作嘔／嘔吐／肚痾',
      'ko-KR': '구역질 · 구토 · 설사',
      'fr-FR': 'Nausées / Vomissements / Diarrhée',
    },
    action_guide: {
      'ja-JP': '経口補水液などを少量ずつ分けて摂取し、内科・消化器内科外来をご受診ください。',
      'en-US': 'Sip oral rehydration fluids in small amounts and consult Internal Medicine or Gastroenterology.',
      'cmn-Hans-CN': '请少量多次饮用口服补液盐补充水分，并预约内科或消化内科就诊。',
      'yue-Hant-HK': '請少少哋分幾次飲電解質水補充水份，並預約內科或腸胃科門診。',
      'ko-KR': '경구수액이나 이온음료를 조금씩 자주 마시며 내과·소화기내과 외래를 방문하세요.',
      'fr-FR': 'Buvez par petites gorgées une solution de réhydratation orale et consultez en médecine interne.',
    },
    keywords: [
      '吐き気', '嘔吐', '下痢', '気持ち悪い', '胃もたれ',
      'nausea', 'nauseous', 'vomiting', 'diarrhea',
      'nausée', 'vomissement', 'diarrhée',
      '恶心', '想吐', '腹泻', '拉肚子',
      '作嘔', '想嘔', '肚痾', '痾水',
      '구역질', '구토', '설사', '메스꺼움',
    ],
  },
  {
    symptom_code: 'eye_symptom',
    urgency_level: 'STANDARD',
    is_red_flag: false,
    department_choice: 'ophthalmology',
    recommended_department: {
      'ja-JP': '眼科',
      'en-US': 'Ophthalmology',
      'cmn-Hans-CN': '眼科',
      'yue-Hant-HK': '眼科',
      'ko-KR': '안과',
      'fr-FR': 'Ophtalmologie',
    },
    protocol_source: FDMA_PROTOCOL_OFFICIAL_SOURCE_JA,
    guide_symptom_ref: '症候29「目が痛い（成人・小児）」・症候30「目が赤い（成人・小児）」',
    phone_symptom_ref: '症候38「眼の症状（成人・小児）」',
    phone_category: 'non-A',
    symptom_classification: {
      'ja-JP': '受診ガイド 症候29・30 / 電話相談 症候38「目の痛み・充血・見えにくさ」',
      'en-US': 'Guide #29/#30 / Phone #38 "Eye Pain, Redness & Vision Symptoms"',
      'cmn-Hans-CN': '就诊指南 症候29・30 / 电话咨询 症候38“眼痛・眼红・视力异常”',
      'yue-Hant-HK': '求診指南 症候29・30 / 電話諮詢 症候38「眼痛・眼紅・視力問題」',
      'ko-KR': '수진가이드 증후 29·30 / 전화상담 증후 38 「눈 통증 · 충혈 · 시력 이상」',
      'fr-FR': 'Guide n°29/30 / Tél. n°38 « Douleur oculaire, rougeur & troubles visuels »',
    },
    label: {
      'ja-JP': '目の痛み・充血・目やに・見えにくさ',
      'en-US': 'Eye Pain / Red Eye / Blurred Vision',
      'cmn-Hans-CN': '眼痛／眼红充血／视物模糊',
      'yue-Hant-HK': '眼痛／眼紅／睇嘢模糊',
      'ko-KR': '눈 통증 · 충혈 · 시야 흐림',
      'fr-FR': 'Douleur oculaire / Œil rouge / Vision floue',
    },
    action_guide: {
      'ja-JP': 'コンタクトレンズを使用中の場合は外し、目をこすらず早めに眼科をご受診ください（薬品が目に入った場合は直ちに流水で洗い流してください）。',
      'en-US': 'Remove contact lenses if worn, avoid rubbing your eyes, and schedule an Ophthalmology visit promptly.',
      'cmn-Hans-CN': '如有佩戴隐形眼镜请先摘下，切勿揉眼，并尽快预约眼科门诊检查。',
      'yue-Hant-HK': '如有戴隱形眼鏡請先除低，千祈唔好捽眼，盡快預約眼科求診。',
      'ko-KR': '콘택트렌즈 착용 시 즉시 제거하고 눈을 비비지 않은 채 안과 외래를 방문하세요.',
      'fr-FR': 'Retirez vos lentilles de contact si vous en portez, ne frottez pas l’œil et consultez rapidement en ophtalmologie.',
    },
    keywords: [
      '眼科', '目の痛み', '目が痛', '目が赤', '目がかゆ', '充血', '目やに', 'ものもらい', 'かすみ目', '視界', '視力',
      'eye pain', 'red eye', 'blurry vision', 'stye', 'ophthalmolog',
      'douleur oculaire', 'œil rouge', 'vision floue',
      '眼痛', '眼红', '眼睛痛', '视线模糊',
      '眼痛', '眼紅', '睇嘢矇',
      '눈 통증', '눈이 아', '충혈', '안과',
    ],
  },
] as const;

export const PROTOCOL_BY_CODE: Readonly<Record<SymptomCode, TriageProtocol>> = Object.fromEntries(
  OFFICIAL_TRIAGE_PROTOCOLS.map((p) => [p.symptom_code, p]),
) as Record<SymptomCode, TriageProtocol>;

/**
 * Step 0 UI に表示する代表的なクイック症状タグ（通常症状 ＋ 緊急判定検証タグ）。
 */
export const QUICK_SYMPTOM_TAGS: readonly SymptomCode[] = [
  'fever_mild',
  'sore_throat',
  'cough_phlegm',
  'rash',
  'abdominal_pain',
  'dizziness',
  'headache',
  'nausea',
  'chest_pain',
  'dyspnea',
] as const;

export function getQuickTagLabel(code: SymptomCode, locale: SupportedLocale): string {
  return PROTOCOL_BY_CODE[code]?.label[locale] ?? code;
}

// ============================================================================
// Firestore (`triage_protocols`) クエリ ＆ 内蔵マスタ自動フォールバック
// ============================================================================

export interface FirestoreDocSnapshotLike {
  exists: boolean;
  data(): Record<string, unknown> | undefined;
}

export interface FirestoreReaderLike {
  getByCodes(codes: readonly SymptomCode[]): Promise<TriageProtocol[]>;
}

let cachedFirestoreInstance: Firestore | null | undefined;

export function isFirestoreConfigured(
  env: Record<string, string | undefined> = process.env,
): boolean {
  if (env.FIRESTORE_EMULATOR_HOST?.trim()) return true;
  if (env.FIRESTORE_TRIAGE_ENABLED?.trim().toLowerCase() === 'true') {
    return Boolean((env.FIRESTORE_PROJECT_ID ?? env.GOOGLE_CLOUD_PROJECT)?.trim());
  }
  return Boolean(env.FIRESTORE_PROJECT_ID?.trim());
}

function getFirestoreInstance(env: Record<string, string | undefined> = process.env): Firestore | null {
  if (!isFirestoreConfigured(env)) return null;
  if (cachedFirestoreInstance !== undefined) return cachedFirestoreInstance;
  try {
    const projectId = (env.FIRESTORE_PROJECT_ID ?? env.GOOGLE_CLOUD_PROJECT)?.trim();
    const databaseId = env.FIRESTORE_DATABASE_ID?.trim() || undefined;
    cachedFirestoreInstance = new Firestore({
      ...(projectId ? { projectId } : {}),
      ...(databaseId ? { databaseId } : {}),
    });
    return cachedFirestoreInstance;
  } catch {
    cachedFirestoreInstance = null;
    return null;
  }
}

export function resetFirestoreCacheForTests(): void {
  cachedFirestoreInstance = undefined;
}

function isValidFirestoreProtocol(raw: Record<string, unknown> | undefined): raw is Record<string, unknown> & TriageProtocol {
  if (!raw) return false;
  return (
    isSymptomCode(raw.symptom_code) &&
    (raw.urgency_level === 'EMERGENCY' ||
      raw.urgency_level === 'URGENT' ||
      raw.urgency_level === 'STANDARD') &&
    typeof raw.is_red_flag === 'boolean' &&
    typeof raw.guide_symptom_ref === 'string' &&
    typeof raw.phone_symptom_ref === 'string' &&
    typeof raw.protocol_source === 'string' &&
    typeof raw.recommended_department === 'object' &&
    raw.recommended_department !== null &&
    typeof raw.action_guide === 'object' &&
    raw.action_guide !== null
  );
}

function normalizeFirestoreProtocol(
  base: TriageProtocol,
  raw: Record<string, unknown> & Partial<TriageProtocol>,
): TriageProtocol {
  const merged = {
    ...base,
    ...raw,
  } as Record<string, unknown>;
  delete merged.protocol_id;

  const rawSource = typeof raw.protocol_source === 'string' ? raw.protocol_source : base.protocol_source;
  const normalizedSource =
    /厚生労働省|救急車利用マニュアル/.test(rawSource)
      ? FDMA_PROTOCOL_OFFICIAL_SOURCE_JA
      : rawSource;

  return {
    ...(merged as unknown as TriageProtocol),
    protocol_source: normalizedSource,
  };
}

/**
 * Firestore の `triage_protocols` コレクションから `symptom_code` で公式プロトコルを照会する。
 * 環境変数未設定・ローカル開発・タイムアウト・未登録コード時は自動的に内蔵マスタへフォールバックする。
 */
export async function queryTriageProtocolsByCodes(
  codes: readonly SymptomCode[],
  options?: {
    env?: Record<string, string | undefined>;
    customReader?: FirestoreReaderLike | null;
    timeoutMs?: number;
  },
): Promise<{ protocols: TriageProtocol[]; dataSource: ProtocolDataSource }> {
  const uniqueCodes = Array.from(new Set(codes)).filter(isSymptomCode);
  const targetCodes: readonly SymptomCode[] =
    uniqueCodes.length > 0 ? uniqueCodes : ['fever_mild'];

  const env = options?.env ?? process.env;
  const timeoutMs = options?.timeoutMs ?? 2_500;

  if (options?.customReader) {
    try {
      const fromReader = await options.customReader.getByCodes(targetCodes);
      if (fromReader.length > 0) {
        // Firestoreに一部コードが欠けていた場合も内蔵マスタで補完する
        const map = new Map(fromReader.map((p) => [p.symptom_code, p]));
        const merged = targetCodes.map((code) => {
          const doc = map.get(code);
          return doc
            ? normalizeFirestoreProtocol(PROTOCOL_BY_CODE[code], doc as unknown as Record<string, unknown>)
            : PROTOCOL_BY_CODE[code];
        });
        return { protocols: merged, dataSource: 'firestore' };
      }
    } catch {
      // Fall through to local_master
    }
  } else {
    const db = getFirestoreInstance(env);
    if (db) {
      try {
        const col = db.collection(TRIAGE_PROTOCOLS_COLLECTION);
        const queryPromise = col
          .where('symptom_code', 'in', targetCodes.slice(0, 10))
          .get();
        const timeoutPromise = new Promise<never>((_, reject) => {
          setTimeout(() => reject(new Error('firestore_timeout')), timeoutMs);
        });
        const snapshot = await Promise.race([queryPromise, timeoutPromise]);
        const docs: TriageProtocol[] = [];
        snapshot.forEach((doc) => {
          const data = doc.data() as Record<string, unknown> | undefined;
          if (isValidFirestoreProtocol(data)) {
            docs.push(normalizeFirestoreProtocol(PROTOCOL_BY_CODE[data.symptom_code], data));
          }
        });
        if (docs.length > 0) {
          const map = new Map(docs.map((p) => [p.symptom_code, p]));
          const merged = targetCodes.map((code) => map.get(code) ?? PROTOCOL_BY_CODE[code]);
          return { protocols: merged, dataSource: 'firestore' };
        }
      } catch {
        // Fall through to built-in master protocols
      }
    }
  }

  return {
    protocols: targetCodes.map((code) => PROTOCOL_BY_CODE[code]),
    dataSource: 'local_master',
  };
}

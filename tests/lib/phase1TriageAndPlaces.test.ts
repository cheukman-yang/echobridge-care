import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { POST as placesPost, GET as placesGet } from '@/app/api/places/route';
import { POST as triagePost } from '@/app/api/triage/route';
import { buildEmbeddedMapSrc } from '@/components/SameDayVisitPanel';
import { resolveBrowserTtsTag } from '@/lib/careSpeech';
import { getLocalePreset, getPhase1Copy } from '@/lib/i18n';
import {
  WEEKDAY_CODES,
  buildSlotLabelForTimeFilter,
  extractCoordinatesFromArea,
  searchSmartClinics,
} from '@/lib/placesService';
import {
  TRIAGE_GEMINI_TEMPERATURE,
  evaluateSymptomTriage,
  extractAffirmativeSymptomText,
  isPureNegativeAnswer,
  sanitizeNoDiagnosisText,
} from '@/lib/triage/engine';
import {
  OFFICIAL_TRIAGE_PROTOCOLS,
  PROTOCOL_BY_CODE,
  queryTriageProtocolsByCodes,
} from '@/lib/triage/protocols';
import {
  FDMA_GUIDE_PDF_FILENAME,
  FDMA_PHONE_PDF_FILENAME,
  FDMA_PROTOCOL_OFFICIAL_SOURCE_JA,
} from '@/lib/triage/types';
import {
  HOSPITAL_LOCALE,
  SUPPORTED_LOCALES,
  localeToLegacyLanguage,
  normalizeToSupportedLocale,
} from '@/lib/userLanguage';

describe('Phase 1 Backend: 5言語基盤・Firestoreハイブリッドグラウンディング・スマート病院検索', () => {
  it('6言語プリセット（fr-FR含む）を厳密なロケールコードで定義し、簡体字（普通話）と繁体字（広東語）・フランス語のSTT/TTS・医療語彙を分離する', async () => {
    expect(SUPPORTED_LOCALES).toEqual([
      'ja-JP',
      'en-US',
      'cmn-Hans-CN',
      'yue-Hant-HK',
      'ko-KR',
      'fr-FR',
    ]);
    expect(HOSPITAL_LOCALE).toBe('ja-JP');

    const mandarin = getLocalePreset('cmn-Hans-CN');
    const cantonese = getLocalePreset('yue-Hant-HK');
    const french = getLocalePreset('fr-FR');

    // STT / Browser TTS / Cloud TTS タグが厳密に分離されていること
    expect(mandarin.sttBcp47).toBe('cmn-Hans-CN');
    expect(cantonese.sttBcp47).toBe('yue-Hant-HK');
    expect(french.sttBcp47).toBe('fr-FR');
    expect(resolveBrowserTtsTag('cmn-Hans-CN')).toBe('zh-CN');
    expect(resolveBrowserTtsTag('yue-Hant-HK')).toBe('zh-HK');
    expect(resolveBrowserTtsTag('fr-FR')).toBe('fr-FR');
    expect(mandarin.cloudTtsLanguageCode).toBe('cmn-CN');
    expect(cantonese.cloudTtsLanguageCode).toBe('yue-HK');
    expect(french.cloudTtsLanguageCode).toBe('fr-FR');

    // 医療・窓口表現（普通話 vs 広東語口語 vs フランス語）が混同されていないこと
    const copyCn = getPhase1Copy('cmn-Hans-CN');
    const copyHk = getPhase1Copy('yue-Hant-HK');
    const copyFr = getPhase1Copy('fr-FR');
    expect(copyCn.emergencyCall119Btn).toContain('救护车');
    expect(copyHk.emergencyCall119Btn).toContain('白車');
    expect(copyFr.emergencyCall119Btn).toContain('119');
    expect(copyCn.quickReplyWritten.user).toContain('笔谈');
    expect(copyHk.quickReplyWritten.user).toContain('唔該');
    expect(copyFr.quickReplyWritten.user).toContain('écrit');

    // 既存2言語互換＋fr正規化マッピングの検証
    expect(normalizeToSupportedLocale('zh-HK')).toBe('yue-Hant-HK');
    expect(normalizeToSupportedLocale('zh-CN')).toBe('cmn-Hans-CN');
    expect(normalizeToSupportedLocale('ko')).toBe('ko-KR');
    expect(normalizeToSupportedLocale('fr')).toBe('fr-FR');
    expect(normalizeToSupportedLocale('fr-CA')).toBe('fr-FR');
    expect(localeToLegacyLanguage('ja-JP')).toBe('ja');
    expect(localeToLegacyLanguage('yue-Hant-HK')).toBe('en');
    expect(localeToLegacyLanguage('fr-FR')).toBe('en');

    // フランス語でのトリアージ評価が公的プロトコルにグラウンディングされること
    const frTriage = await evaluateSymptomTriage(
      {
        symptomsText: 'J’ai mal à la gorge et de la fièvre depuis hier soir',
        userLocale: 'fr-FR',
      },
      { env: {} },
    );
    expect(frTriage.urgency_level).toBe('STANDARD');
    expect(frTriage.recommended_department_user).toMatch(/ORL|Médecine interne/);
  });

  it('公的プロトコルマスタは18件定義され、総務省消防庁Ver.3の公式分類に準拠し、PDF格納およびFirestore/local_master切替が動作する', async () => {
    expect(OFFICIAL_TRIAGE_PROTOCOLS.length).toBeGreaterThanOrEqual(15);
    expect(OFFICIAL_TRIAGE_PROTOCOLS.length).toBeLessThanOrEqual(20);

    // 同梱公式PDF2ファイルが public/protocols/ に存在すること
    const publicProtocolsDir = path.join(process.cwd(), 'public', 'protocols');
    expect(fs.existsSync(path.join(publicProtocolsDir, FDMA_GUIDE_PDF_FILENAME))).toBe(true);
    expect(fs.existsSync(path.join(publicProtocolsDir, FDMA_PHONE_PDF_FILENAME))).toBe(true);
    // Cloud Run コンテナインポート互換のため実ファイル名は ASCII のみとする
    expect(FDMA_GUIDE_PDF_FILENAME).toMatch(/^[a-zA-Z0-9._-]+\.pdf$/);
    expect(FDMA_PHONE_PDF_FILENAME).toMatch(/^[a-zA-Z0-9._-]+\.pdf$/);

    // 架空の管理番号や誤った「厚生労働省」表記が一切含まれないこと
    const serialized = JSON.stringify(OFFICIAL_TRIAGE_PROTOCOLS);
    expect(serialized).not.toMatch(/MHLW-|FDMA-EM-|FDMA-7119-|厚生労働省|救急車利用マニュアル/);

    for (const proto of OFFICIAL_TRIAGE_PROTOCOLS) {
      expect('protocol_id' in proto).toBe(false);
      expect(proto.protocol_source).toBe(FDMA_PROTOCOL_OFFICIAL_SOURCE_JA);
      expect(proto.guide_symptom_ref).toBeTruthy();
      expect(proto.phone_symptom_ref).toBeTruthy();
      expect(['A', 'non-A']).toContain(proto.phone_category);
      for (const loc of SUPPORTED_LOCALES) {
        expect(proto.symptom_classification[loc]).toBeTruthy();
        expect(proto.recommended_department[loc]).toBeTruthy();
        expect(proto.action_guide[loc]).toBeTruthy();
        expect(proto.label[loc]).toBeTruthy();
      }
    }

    // 1) 環境変数未設定時は local_master へ自動フォールバック
    const fallbackRes = await queryTriageProtocolsByCodes(['rash', 'sore_throat'], {
      env: {},
    });
    expect(fallbackRes.dataSource).toBe('local_master');
    expect(fallbackRes.protocols.map((p) => p.symptom_code)).toEqual(['rash', 'sore_throat']);

    // 2) Firestore リーダー注入時は firestore データソースとして返却（レガシー誤出典も自動正規化）
    const customFirestoreRes = await queryTriageProtocolsByCodes(['rash'], {
      customReader: {
        getByCodes: async () => [
          {
            ...PROTOCOL_BY_CODE.rash,
            guide_symptom_ref: '症候14「発疹（成人）」',
            protocol_source: '厚生労働省・総務省消防庁『#7119』',
          },
        ],
      },
    });
    expect(customFirestoreRes.dataSource).toBe('firestore');
    expect(customFirestoreRes.protocols[0]?.protocol_source).toBe(FDMA_PROTOCOL_OFFICIAL_SOURCE_JA);
    expect(customFirestoreRes.protocols[0]?.guide_symptom_ref).toBe('症候14「発疹（成人）」');

    // 3) Firestore 例外時は安全に local_master へフォールバック
    const errorFallback = await queryTriageProtocolsByCodes(['chest_pain'], {
      customReader: {
        getByCodes: async () => {
          throw new Error('firestore_network_down');
        },
      },
    });
    expect(errorFallback.dataSource).toBe('local_master');
    expect(errorFallback.protocols[0]?.is_red_flag).toBe(true);
  });

  it('evaluateSymptomTriage は temperature: 0.1 & JSON Schema & 画像 inlineData で Gemini を呼び出し、診断断定表現を無害化する', async () => {
    const generateContentMock = vi.fn(async () => ({
      text: JSON.stringify({
        symptom_codes: ['rash', 'fever_mild'],
        red_flag_detected: false,
        visual_observations: ['Redness on left forearm; OTC package: Loxoprofen'],
        visual_observations_ja: ['左前腕に発赤あり・市販薬パッケージ記載：ロキソプロフェン'],
        follow_up_questions: ['Did the rash start after taking the medication?'],
        objective_symptom_memo_ja:
          '昨夜からの微熱および左前腕の発赤。インフルエンザの可能性が高いと自己心配されている。',
        objective_symptom_memo_user:
          'Mild fever and left forearm redness since last night.',
      }),
    }));

    const result = await evaluateSymptomTriage(
      {
        symptomsText: 'Fever and arm rash since last night',
        quickTags: ['rash'],
        userLocale: 'en-US',
        imageBase64: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJ',
      },
      {
        env: { GEMINI_API_KEY: 'test-key' },
        geminiModels: { generateContent: generateContentMock },
      },
    );

    expect(generateContentMock).toHaveBeenCalledTimes(1);
    const callArg = (
      generateContentMock.mock.calls as unknown as Array<
        [
          {
            config: { temperature: number; responseMimeType: string; responseSchema: unknown };
            contents: Array<{ parts: Array<{ inlineData?: { mimeType: string; data: string } }> }>;
          },
        ]
      >
    )[0]?.[0];
    expect(callArg?.config.temperature).toBe(TRIAGE_GEMINI_TEMPERATURE);
    expect(callArg?.config.temperature).toBe(0.1);
    expect(callArg?.config.responseMimeType).toBe('application/json');
    expect(callArg?.config.responseSchema).toBeTruthy();
    expect(callArg?.contents[0]?.parts[1]?.inlineData?.mimeType).toBe('image/png');

    expect(result.ai.source).toBe('gemini');
    expect(result.urgency_level).toBe('STANDARD');
    expect(result.is_red_flag).toBe(false);
    expect(result.visual_observations[0]).toContain('Loxoprofen');
    // 禁止されている病名断定表現がフィルタで除去されていること
    expect(result.objective_symptom_memo_ja).not.toContain('インフルエンザの可能性が高');
    expect(sanitizeNoDiagnosisText('肺炎です')).toBe('（医師による診察確認が必要）');
  });

  it('安全ゲート：LLMが red_flag_detected: false を返しても、プロトコル照合で is_red_flag === true なら強制的に EMERGENCY + 2言語救急カードを生成する', async () => {
    const generateContentMock = vi.fn(async () => ({
      text: JSON.stringify({
        symptom_codes: ['chest_pain'],
        red_flag_detected: false, // 万一モデルが過小評価したケース
        visual_observations: [],
        visual_observations_ja: [],
        follow_up_questions: ['いつから痛みますか？'],
        objective_symptom_memo_ja: '10分前からの強い胸の圧迫感',
        objective_symptom_memo_user: '10分鐘前開始心口劇痛',
      }),
    }));

    const result = await evaluateSymptomTriage(
      {
        symptomsText: '10分鐘前突然心口劇痛',
        userLocale: 'yue-Hant-HK',
      },
      {
        env: { GEMINI_API_KEY: 'test-key' },
        geminiModels: { generateContent: generateContentMock },
      },
    );

    expect(result.is_red_flag).toBe(true);
    expect(result.urgency_level).toBe('EMERGENCY');
    // 緊急時は確認質問で足止めしない
    expect(result.follow_up_questions).toEqual([]);
    expect(result.emergency_card).not.toBeNull();
    expect(result.emergency_card?.japaneseText).toContain('119番（救急車）');
    expect(result.emergency_card?.patientText).toContain('白車');
  });

  it('POST /api/triage Route Handler は不正入力を400で拒否し、正常入力に対して公的プロトコル根拠付きJSONを返す', async () => {
    const badReq = new Request('http://localhost/api/triage', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ symptomsText: '', quickTags: [] }),
    });
    const badRes = await triagePost(badReq);
    expect(badRes.status).toBe(400);

    const okReq = new Request('http://localhost/api/triage', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        symptomsText: '어젯밤부터 열이 나고 목이 아픕니다',
        quickTags: ['sore_throat'],
        userLocale: 'ko-KR',
      }),
    });
    const okRes = await triagePost(okReq);
    expect(okRes.status).toBe(200);
    const body = (await okRes.json()) as {
      urgency_level: string;
      grounded_protocols: Array<{
        symptom_code: string;
        protocol_source: string;
        guide_symptom_ref: string;
        phone_symptom_ref: string;
        symptom_classification_user: string;
      }>;
      disclaimer_ja: string;
    };
    expect(body.urgency_level).toBe('STANDARD');
    expect(body.grounded_protocols.length).toBeGreaterThan(0);
    expect(body.grounded_protocols[0]?.protocol_source).toBe(FDMA_PROTOCOL_OFFICIAL_SOURCE_JA);
    expect(body.grounded_protocols[0]?.guide_symptom_ref).toBeTruthy();
    expect(body.grounded_protocols[0]?.phone_symptom_ref).toBeTruthy();
    expect(body.disclaimer_ja).toContain('医療診断・病名の特定を行うものではなく');
  });

  it('searchSmartClinics & /api/places は Google Places API 応答およびキー未設定時の自動モック・曜日フィルタ（月〜日）に対応する', async () => {
    // 1) キー未設定時のモックフォールバック + 日曜フィルタ検証
    const sunMock = await searchSmartClinics(
      {
        departmentChoice: 'dermatology',
        area: '新宿駅周辺',
        userLocale: 'cmn-Hans-CN',
        timeFilter: 'weekday',
        weekday: 'sun',
      },
      { env: {} },
    );
    expect(sunMock.source).toBe('mock_fallback');
    expect(sunMock.places[0]?.isSandbox).toBe(true);
    expect(sunMock.resolvedSlotLabel).toContain('日');
    // 平日専用クリニックは日曜指定で除外され、年中無休クリニックが残ること
    expect(
      sunMock.places.every(
        (c) => c.isSandbox || (c.supportedWeekdays ?? []).includes('sun'),
      ),
    ).toBe(true);

    // 2) Google Maps Places API モック応答のパース検証
    const fakePlacesFetch = vi.fn(async () =>
      new Response(
        JSON.stringify({
          places: [
            {
              id: 'ChIJ-real-clinic-1',
              displayName: { text: '新宿駅前さくら内科クリニック' },
              formattedAddress: '東京都新宿区新宿3-1-1',
              nationalPhoneNumber: '03-1234-5678',
              currentOpeningHours: {
                openNow: true,
                weekdayDescriptions: ['月曜日: 9時00分～18時00分', '日曜日: 定休日'],
              },
            },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );

    const gplacesRes = await searchSmartClinics(
      {
        department: '内科',
        area: '新宿駅',
        userLocale: 'ja-JP',
        timeFilter: 'earliest',
      },
      {
        env: { GOOGLE_MAPS_API_KEY: 'fake-maps-key' },
        fetchImpl: fakePlacesFetch as unknown as typeof fetch,
      },
    );
    expect(gplacesRes.source).toBe('google_places');
    expect(gplacesRes.places[0]?.isSandbox).toBe(true);
    expect(gplacesRes.places[1]?.name).toBe('新宿駅前さくら内科クリニック');
    expect(gplacesRes.places[1]?.phone).toBe('03-1234-5678');

    const normalReqInit = (
      fakePlacesFetch.mock.calls as unknown as Array<[string, RequestInit]>
    )[0]?.[1];
    const normalReqBody = JSON.parse(String(normalReqInit?.body ?? '{}')) as {
      textQuery?: string;
      locationBias?: unknown;
    };
    expect(normalReqBody.textQuery).toBe('新宿駅 内科 クリニック');
    expect(normalReqBody.locationBias).toBeUndefined();

    // 2b) GPS座標入り area（日本語 / Lat・Lng / カンマ区切り）の場合は textQuery から座標を除き locationBias を付与
    expect(extractCoordinatesFromArea('現在地周辺（北緯35.692・東経139.697）')).toEqual({
      lat: 35.692,
      lng: 139.697,
    });
    expect(extractCoordinatesFromArea('Lat: 35.692, Lng: 139.697')).toEqual({
      lat: 35.692,
      lng: 139.697,
    });
    expect(extractCoordinatesFromArea('Current Location (35.692, 139.697)')).toEqual({
      lat: 35.692,
      lng: 139.697,
    });
    expect(extractCoordinatesFromArea('新宿駅周辺')).toBeNull();

    await searchSmartClinics(
      {
        department: '内科',
        area: '現在地周辺（北緯35.692・東経139.697）',
        userLocale: 'ja-JP',
        timeFilter: 'earliest',
      },
      {
        env: { GOOGLE_MAPS_API_KEY: 'fake-maps-key' },
        fetchImpl: fakePlacesFetch as unknown as typeof fetch,
      },
    );
    const gpsReqInit = (
      fakePlacesFetch.mock.calls as unknown as Array<[string, RequestInit]>
    )[1]?.[1];
    const gpsReqBody = JSON.parse(String(gpsReqInit?.body ?? '{}')) as {
      textQuery?: string;
      locationBias?: unknown;
    };
    expect(gpsReqBody.textQuery).toBe('内科 クリニック');
    expect(gpsReqBody.locationBias).toEqual({
      circle: {
        center: { latitude: 35.692, longitude: 139.697 },
        radius: 1500.0,
      },
    });

    // 3) Route Handler (POST & GET) 検証
    expect(WEEKDAY_CODES).toHaveLength(7);
    expect(buildSlotLabelForTimeFilter('ja-JP', 'today')).toContain('今日中');

    const postReq = new Request('http://localhost/api/places', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        departmentChoice: 'ent',
        area: '渋谷駅',
        timeFilter: 'today',
        userLocale: 'en-US',
      }),
    });
    const postRes = await placesPost(postReq);
    expect(postRes.status).toBe(200);

    const getRes = await placesGet(
      new Request('http://localhost/api/places?area=Tokyo&timeFilter=earliest'),
    );
    expect(getRes.status).toBe(200);

    // 4) Embedded Map フォールバックURL検証
    expect(buildEmbeddedMapSrc('新宿駅', '')).toBe(
      'https://maps.google.com/maps?q=%E6%96%B0%E5%AE%BF%E9%A7%85&output=embed',
    );
    expect(buildEmbeddedMapSrc('新宿駅', 'my-embed-key')).toContain(
      'https://www.google.com/maps/embed/v1/place?key=my-embed-key',
    );
  });

  it('Step 0 追加確認（Q&A）の否定回答バグ防止：質問文の緊急語句に反応せず、6言語の否定回答で通常受診を維持し、バイタル喪失・肯定時は緊急分岐を保つ', async () => {
    // 1) 純粋否定表現 & 否定節の除外 vs バイタル喪失・肯定症状の保持
    for (const neg of [
      'いいえ',
      'ない',
      'なし',
      '特にない',
      '大丈夫',
      '息苦しさはないです',
      '激しい頭痛はありません',
      'No',
      'None',
      'No shortness of breath',
      '没有',
      '没有喘不上气',
      '冇',
      '冇唞唔到氣',
      '없음',
      'Non',
      'Pas de gêne respiratoire',
    ]) {
      expect(extractAffirmativeSymptomText(neg)).toBe('');
    }
    expect(isPureNegativeAnswer('いいえ')).toBe(true);
    expect(isPureNegativeAnswer('わからない')).toBe(true);
    expect(isPureNegativeAnswer('Not sure')).toBe(true);
    expect(isPureNegativeAnswer('不确定')).toBe(true);
    expect(isPureNegativeAnswer('唔肯定')).toBe(true);
    expect(isPureNegativeAnswer('잘 모르겠음')).toBe(true);
    expect(isPureNegativeAnswer('Je ne sais pas')).toBe(true);
    expect(isPureNegativeAnswer('Non')).toBe(true);
    expect(isPureNegativeAnswer('息ができない')).toBe(false);
    expect(extractAffirmativeSymptomText('いいえ、水は飲めます')).toBe('');
    expect(extractAffirmativeSymptomText('いいえ、息苦しさはない')).toBe('');
    expect(extractAffirmativeSymptomText('喉が痛いです。息苦しさはありません。')).toBe(
      '喉が痛いです',
    );
    expect(extractAffirmativeSymptomText('呼吸をしていない')).toContain('呼吸をしていない');
    expect(extractAffirmativeSymptomText('意識がない')).toContain('意識がない');
    expect(extractAffirmativeSymptomText("can't breathe")).toContain("can't breathe");
    expect(extractAffirmativeSymptomText('唞唔到氣')).toContain('唞唔到氣');

    // 2) ローカルフォールバック再判定：質問文に「息苦しさ」「激しい頭痛」等が含まれても、否定・わからない回答なら通常外来のまま
    const negativeCases: Array<{
      locale: string;
      symptoms: string;
      qa: Array<{ question: string; answer: string }>;
    }> = [
      {
        locale: 'ja-JP',
        symptoms: '昨日から喉が痛くて微熱があります',
        qa: [
          { question: '症状はいつ頃から始まり、現在悪化していますか？', answer: 'わからない' },
          { question: '息苦しさや激しい頭痛、水分が摂れない状態はありませんか？', answer: 'いいえ、水は飲めます' },
        ],
      },
      {
        locale: 'ja-JP',
        symptoms: '昨日から喉が痛くて微熱があります',
        qa: [
          { question: '症状はいつ頃から始まり、現在悪化していますか？', answer: '悪化していません。大丈夫です' },
          { question: '息苦しさや激しい頭痛、水分が摂れない状態はありませんか？', answer: 'いいえ、息苦しさはないです' },
        ],
      },
      {
        locale: 'en-US',
        symptoms: 'I have had a sore throat and mild fever since yesterday',
        qa: [
          { question: 'When did the symptoms start, and are they getting worse?', answer: 'Not sure' },
          { question: 'Do you have any lip/eyelid swelling or trouble breathing?', answer: 'No shortness of breath, none' },
        ],
      },
      {
        locale: 'cmn-Hans-CN',
        symptoms: '从昨天开始嗓子疼还有低烧',
        qa: [{ question: '目前有没有呼吸困难或喘不上气的感觉？', answer: '不确定' }],
      },
      {
        locale: 'yue-Hant-HK',
        symptoms: '尋晚開始喉嚨痛同少少發燒',
        qa: [{ question: '有無覺得唞唔到氣或者呼吸困難？', answer: '唔肯定' }],
      },
      {
        locale: 'ko-KR',
        symptoms: '어젯밤부터 목이 아프고 미열이 있어요',
        qa: [{ question: '수분 섭취가 가능하며 숨이 차는 호흡곤란 증상은 없나요?', answer: '잘 모르겠음' }],
      },
      {
        locale: 'fr-FR',
        symptoms: 'J’ai mal à la gorge et une légère fièvre',
        qa: [{ question: 'Y a-t-il un gonflement ou une gêne respiratoire ?', answer: 'Je ne sais pas' }],
      },
    ];

    for (const c of negativeCases) {
      const initial = await evaluateSymptomTriage(
        { symptomsText: c.symptoms, userLocale: c.locale },
        { env: {} },
      );
      const res = await evaluateSymptomTriage(
        {
          symptomsText: c.symptoms,
          userLocale: c.locale,
          qaHistory: c.qa,
        },
        { env: {} },
      );
      expect(res.is_red_flag).toBe(false);
      expect(res.urgency_level).toBe('STANDARD');
      expect(res.symptom_codes).not.toContain('dyspnea');
      expect(res.symptom_codes).not.toContain('severe_headache_sudden');
      expect(['ent', 'internal']).toContain(res.department_choice);
      expect(res.department_choice).toBe(initial.department_choice);
      expect(res.symptom_codes).toEqual(initial.symptom_codes);
    }

    // 3) 肯定回答時は正しく緊急分岐（EMERGENCY）へエスカレーションすること
    const escalated = await evaluateSymptomTriage(
      {
        symptomsText: '昨日から喉が痛いです',
        userLocale: 'ja-JP',
        qaHistory: [
          {
            question: '息苦しさや水分が摂れない状態はありませんか？',
            answer: 'はい、先ほどから息苦しいです',
          },
        ],
      },
      { env: {} },
    );
    expect(escalated.is_red_flag).toBe(true);
    expect(escalated.urgency_level).toBe('EMERGENCY');

    // 4) Gemini 呼び出し時に follow_up_qa_pairs 分離形式と否定回答禁止指示が渡り、誤抽出してもガードで通常を維持すること
    const mockGenerate = vi.fn(async () => ({
      text: JSON.stringify({
        symptom_codes: ['sore_throat', 'dyspnea'],
        red_flag_detected: true,
        visual_observations: [],
        visual_observations_ja: [],
        follow_up_questions: [],
        objective_symptom_memo_ja: '咽頭痛と微熱あり（呼吸苦は否定）',
        objective_symptom_memo_user: '咽頭痛と微熱あり（呼吸苦は否定）',
      }),
    }));
    const resFromGemini = await evaluateSymptomTriage(
      {
        symptomsText: '昨日から喉が痛くて37.5度の微熱があります',
        userLocale: 'ja-JP',
        qaHistory: [
          {
            question: '息苦しさや激しい頭痛はありませんか？',
            answer: 'いいえ、特にないです',
          },
        ],
      },
      {
        env: { GEMINI_API_KEY: 'dummy-key' },
        geminiModels: { generateContent: mockGenerate },
      },
    );

    const mockReq = (
      mockGenerate.mock.calls as unknown as Array<
        [
          {
            contents?: Array<{ parts?: Array<{ text?: string }> }>;
            config?: { systemInstruction?: string };
          },
        ]
      >
    )[0]?.[0];
    const capturedSystemInstruction = mockReq?.config?.systemInstruction ?? '';
    const capturedUserText = mockReq?.contents?.[0]?.parts?.[0]?.text ?? '';

    expect(capturedSystemInstruction).toContain('follow_up_qa_pairs');
    expect(capturedSystemInstruction).toContain('system_question');
    const parsedPayload = JSON.parse(capturedUserText) as {
      follow_up_qa_pairs?: Array<{
        system_question: string;
        patient_answer: string;
        answer_is_negative: boolean;
      }>;
    };
    expect(parsedPayload.follow_up_qa_pairs).toEqual([
      {
        index: 1,
        system_question: '息苦しさや激しい頭痛はありませんか？',
        patient_answer: 'いいえ、特にないです',
        answer_is_negative: true,
      },
    ]);
    expect(resFromGemini.is_red_flag).toBe(false);
    expect(resFromGemini.urgency_level).toBe('STANDARD');
    expect(resFromGemini.symptom_codes).toEqual(['sore_throat']);
  });
});

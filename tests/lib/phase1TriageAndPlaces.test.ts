import { describe, expect, it, vi } from 'vitest';
import { POST as placesPost, GET as placesGet } from '@/app/api/places/route';
import { POST as triagePost } from '@/app/api/triage/route';
import { buildEmbeddedMapSrc } from '@/components/SameDayVisitPanel';
import { resolveBrowserTtsTag } from '@/lib/careSpeech';
import { getLocalePreset, getPhase1Copy } from '@/lib/i18n';
import {
  WEEKDAY_CODES,
  buildSlotLabelForTimeFilter,
  searchSmartClinics,
} from '@/lib/placesService';
import {
  TRIAGE_GEMINI_TEMPERATURE,
  evaluateSymptomTriage,
  sanitizeNoDiagnosisText,
} from '@/lib/triage/engine';
import {
  OFFICIAL_TRIAGE_PROTOCOLS,
  PROTOCOL_BY_CODE,
  queryTriageProtocolsByCodes,
} from '@/lib/triage/protocols';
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

  it('公的プロトコルマスタは18件定義され、Firestoreクエリ成功時は firestore、未設定・失敗時は local_master へ自動フォールバックする', async () => {
    expect(OFFICIAL_TRIAGE_PROTOCOLS.length).toBeGreaterThanOrEqual(15);
    expect(OFFICIAL_TRIAGE_PROTOCOLS.length).toBeLessThanOrEqual(20);

    for (const proto of OFFICIAL_TRIAGE_PROTOCOLS) {
      expect(proto.protocol_id).toBeTruthy();
      expect(proto.protocol_source).toBeTruthy();
      for (const loc of SUPPORTED_LOCALES) {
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

    // 2) Firestore リーダー注入時は firestore データソースとして返却
    const customFirestoreRes = await queryTriageProtocolsByCodes(['rash'], {
      customReader: {
        getByCodes: async () => [
          {
            ...PROTOCOL_BY_CODE.rash,
            protocol_id: 'FS-CUSTOM-104',
          },
        ],
      },
    });
    expect(customFirestoreRes.dataSource).toBe('firestore');
    expect(customFirestoreRes.protocols[0]?.protocol_id).toBe('FS-CUSTOM-104');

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
      grounded_protocols: Array<{ protocol_id: string }>;
      disclaimer_ja: string;
    };
    expect(body.urgency_level).toBe('STANDARD');
    expect(body.grounded_protocols.length).toBeGreaterThan(0);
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
});

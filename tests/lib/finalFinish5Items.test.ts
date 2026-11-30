// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import {
  analyzePatientMedicationAllergyPolarity,
  createCareAiService,
  polishPatientFallback,
} from '../../server/careAiService';
import type { GeminiRunner } from '../../server/geminiClient';
import { formatSavedRecordTimestamp } from '@/lib/careStorage';
import { CONSULT_QUICK_PHRASES } from '@/lib/i18n';
import { CONSULT_QUICK_PHRASES_6, getConsultQuickPhrases6 } from '@/lib/multilingual6Copy';
import { SUPPORTED_LOCALES, type SupportedLocale } from '@/lib/userLanguage';

function createOfflineRunner(): GeminiRunner {
  return {
    config: {
      backend: null,
      model: 'gemini-3.5-flash-lite',
      timeoutMs: 4000,
      extractionTimeoutMs: 6000,
    },
    status: {
      configured: false,
      backend: null,
      model: 'gemini-3.5-flash-lite',
    },
    async generateJson() {
      return {
        ok: false,
        reason: 'not_configured',
        ai: { source: 'fallback', reason: 'not_configured' },
      };
    },
  };
}

function createAffirmativeHallucinatingRunner(medOverrideJa?: string): GeminiRunner {
  return {
    config: {
      backend: 'api_key',
      model: 'gemini-3.5-flash-lite',
      timeoutMs: 4000,
      extractionTimeoutMs: 6000,
    },
    status: {
      configured: true,
      backend: 'api_key',
      model: 'gemini-3.5-flash-lite',
    },
    async generateJson<T>() {
      return {
        ok: true,
        data: {
          japaneseMedicalText:
            medOverrideJa ?? '薬物・食物アレルギーについてお伝えしたいことがあります。',
          englishText: '我有藥物敏感。',
        } as unknown as T,
        ai: { source: 'gemini', model: 'gemini-3.5-flash-lite' },
      };
    },
  };
}

describe('EchoBridge Care 最終仕上げ5項目（ユニットテスト）', () => {
  it('Req 1: 6言語の否定表現（服用なし・アレルギーなし）と混合表現の極性を正確に判定する', () => {
    expect(
      analyzePatientMedicationAllergyPolarity('現時沒有服用任何藥物，亦沒有藥物或食物敏感史。'),
    ).toEqual({
      hasNoMed: true,
      hasNoAllergy: true,
      hasSomeAllergy: false,
    });

    expect(
      analyzePatientMedicationAllergyPolarity('目前没有服用任何药物，也没有药物或食物过敏史。'),
    ).toEqual({
      hasNoMed: true,
      hasNoAllergy: true,
      hasSomeAllergy: false,
    });

    expect(analyzePatientMedicationAllergyPolarity('No medications or allergies')).toEqual({
      hasNoMed: true,
      hasNoAllergy: true,
      hasSomeAllergy: false,
    });

    expect(
      analyzePatientMedicationAllergyPolarity(
        'I am not taking any medication and have no drug or food allergies.',
      ),
    ).toEqual({
      hasNoMed: true,
      hasNoAllergy: true,
      hasSomeAllergy: false,
    });

    expect(
      analyzePatientMedicationAllergyPolarity(
        '현재 복용 중인 약은 없고 약물이나 음식 알레르기도 없습니다.',
      ),
    ).toEqual({
      hasNoMed: true,
      hasNoAllergy: true,
      hasSomeAllergy: false,
    });

    expect(
      analyzePatientMedicationAllergyPolarity(
        'Je ne prends aucun médicament et je n’ai aucune allergie.',
      ),
    ).toEqual({
      hasNoMed: true,
      hasNoAllergy: true,
      hasSomeAllergy: false,
    });

    // 読点なし混合文・逆接文
    expect(
      analyzePatientMedicationAllergyPolarity('薬は飲んでいませんがペニシリンアレルギーがあります'),
    ).toEqual({
      hasNoMed: true,
      hasNoAllergy: false,
      hasSomeAllergy: true,
    });

    expect(
      analyzePatientMedicationAllergyPolarity('沒有食緊藥，但係對青黴素敏感'),
    ).toEqual({
      hasNoMed: true,
      hasNoAllergy: false,
      hasSomeAllergy: true,
    });

    expect(
      analyzePatientMedicationAllergyPolarity(
        'I am not taking medicine but I have a penicillin allergy',
      ),
    ).toEqual({
      hasNoMed: true,
      hasNoAllergy: false,
      hasSomeAllergy: true,
    });

    expect(analyzePatientMedicationAllergyPolarity('我有藥物敏感')).toEqual({
      hasNoMed: false,
      hasNoAllergy: false,
      hasSomeAllergy: true,
    });
  });

  it('Req 1: polishPatientFallback が広東語↔日本語の否定表現・症状否定を肯定へ誤訳しない', () => {
    const yueToJa = polishPatientFallback(
      '現時沒有服用任何藥物，亦沒有藥物或食物敏感史。',
      'en',
      'ja',
      'yue-Hant-HK',
      'ja-JP',
    );
    expect(yueToJa.japaneseMedicalText).toContain(
      '現在服用している薬はなく、薬物や食物のアレルギーもありません',
    );
    expect(yueToJa.japaneseMedicalText).not.toContain('アレルギーについてお伝えしたい');

    const jaToYue = polishPatientFallback(
      '現在飲んでいる薬はなく、薬物・食物アレルギーもありません',
      'ja',
      'en',
      'ja-JP',
      'yue-Hant-HK',
    );
    expect(jaToYue.englishText).toContain('無藥物或食物敏感');
    expect(jaToYue.englishText).toContain('而家無食緊其他藥');
    expect(jaToYue.englishText).not.toContain('有藥物或食物敏感');

    const negatedSymptom = polishPatientFallback(
      '熱はありません',
      'ja',
      'en',
      'ja-JP',
      'en-US',
    );
    expect(negatedSymptom.englishText).not.toContain('Patient reports: fever.');
    expect(negatedSymptom.englishText).toContain('熱はありません');
  });

  it('Req 1: polishPatientConsultInput がオフライン時およびGemini極性反転ハルシネーション時に否定表現を守る', async () => {
    const cantoneseInput = '現時沒有服用任何藥物，亦沒有藥物或食物敏感史。';

    const offlineService = createCareAiService(createOfflineRunner());
    const offlineOut = await offlineService.polishPatientConsultInput({
      text: cantoneseInput,
      userLanguage: 'en',
      userLocale: 'yue-Hant-HK',
      patientLocale: 'yue-Hant-HK',
      doctorLanguage: 'ja',
      doctorLocale: 'ja-JP',
      history: [],
    });
    expect(offlineOut.japaneseMedicalText).toContain(
      '現在服用している薬はなく、薬物や食物のアレルギーもありません',
    );
    expect(offlineOut.japaneseMedicalText).not.toContain('アレルギーについてお伝えしたい');
    expect(offlineOut.englishText).toBe(cantoneseInput);

    // Geminiがアレルギー肯定へ反転させた場合
    const reversedAllergyService = createCareAiService(createAffirmativeHallucinatingRunner());
    const guardedAllergyOut = await reversedAllergyService.polishPatientConsultInput({
      text: cantoneseInput,
      userLanguage: 'en',
      userLocale: 'yue-Hant-HK',
      patientLocale: 'yue-Hant-HK',
      doctorLanguage: 'ja',
      doctorLocale: 'ja-JP',
      history: [],
    });
    expect(guardedAllergyOut.japaneseMedicalText).toBe(
      '現在服用している薬はなく、薬物や食物のアレルギーもありません。',
    );
    expect(guardedAllergyOut.englishText).toBe(cantoneseInput);

    // Geminiが服用肯定（「現在、薬を服用しております。」）へ反転させた場合
    const reversedMedService = createCareAiService(
      createAffirmativeHallucinatingRunner('現在、薬を服用しております。'),
    );
    const guardedMedOut = await reversedMedService.polishPatientConsultInput({
      text: cantoneseInput,
      userLanguage: 'en',
      userLocale: 'yue-Hant-HK',
      patientLocale: 'yue-Hant-HK',
      doctorLanguage: 'ja',
      doctorLocale: 'ja-JP',
      history: [],
    });
    expect(guardedMedOut.japaneseMedicalText).toBe(
      '現在服用している薬はなく、薬物や食物のアレルギーもありません。',
    );
  });

  it('Req 3: formatSavedRecordTimestamp が 24時間表記 YYYY/MM/DD HH:mm と日付のみフォールバックを返す', () => {
    expect(formatSavedRecordTimestamp('2026-11-28T09:05:00')).toBe('2026/11/28 09:05');
    expect(formatSavedRecordTimestamp('2026-11-28T20:45:00')).toBe('2026/11/28 20:45');

    const tzSample = '2026-11-28T20:45:00+09:00';
    const parsed = new Date(tzSample);
    const expectedLocal = `${parsed.getFullYear()}/${String(parsed.getMonth() + 1).padStart(
      2,
      '0',
    )}/${String(parsed.getDate()).padStart(2, '0')} ${String(parsed.getHours()).padStart(
      2,
      '0',
    )}:${String(parsed.getMinutes()).padStart(2, '0')}`;
    expect(formatSavedRecordTimestamp(tzSample)).toBe(expectedLocal);
    expect(formatSavedRecordTimestamp(tzSample)).toMatch(/^\d{4}\/\d{2}\/\d{2} \d{2}:\d{2}$/);

    // 時刻情報がない古い日付文字列は YYYY/MM/DD のみ返す
    expect(formatSavedRecordTimestamp('2026-11-28')).toBe('2026/11/28');
    expect(formatSavedRecordTimestamp('2026/5/3')).toBe('2026/05/03');
    expect(formatSavedRecordTimestamp('')).toBe('');
  });

  it('Req 4: 対面診察ワンタップ即答フレーズの3番目（index 2）に全6言語の「わかりました」系フレーズが追加されている', () => {
    expect(CONSULT_QUICK_PHRASES.ja_ja[2]).toEqual({
      id: 'understood',
      label: 'わかりました',
      japaneseText: 'わかりました',
      englishText: 'Understood',
    });
    expect(CONSULT_QUICK_PHRASES.en_ja[2]).toEqual({
      id: 'understood',
      label: 'Understood',
      japaneseText: 'わかりました',
      englishText: 'Understood',
    });
    expect(CONSULT_QUICK_PHRASES.ja_en[2]).toEqual({
      id: 'understood',
      label: 'わかりました',
      japaneseText: 'わかりました',
      englishText: 'Understood',
    });

    const expectedLabels: Record<SupportedLocale, string> = {
      'ja-JP': 'わかりました',
      'en-US': 'Understood',
      'cmn-Hans-CN': '明白了',
      'yue-Hant-HK': '明白晒',
      'ko-KR': '알겠습니다',
      'fr-FR': 'C’est compris',
    };

    for (const locale of SUPPORTED_LOCALES) {
      const items = CONSULT_QUICK_PHRASES_6[locale];
      expect(items[1].id).toBe('no');
      expect(items[2].id).toBe('understood');
      expect(items[2].label).toBe(expectedLabels[locale]);
      expect(items[2].japaneseText).toBe('わかりました');
      expect(items[2].englishText).toBe(
        locale === 'ja-JP' ? 'Understood' : expectedLabels[locale],
      );

      const overseasItems = getConsultQuickPhrases6(locale, true);
      expect(overseasItems[1].id).toBe('no');
      expect(overseasItems[2].id).toBe('understood');
      expect(overseasItems[2].label).toBe('わかりました');
      expect(overseasItems[2].japaneseText).toBe('わかりました');
      expect(overseasItems[2].englishText).toBe(expectedLabels[locale]);
    }
  });
});

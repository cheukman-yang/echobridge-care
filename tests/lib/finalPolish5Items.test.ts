// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import {
  createCareAiService,
  looksUnexpectedlyEnglishForLocale,
} from '../../server/careAiService';
import type { GeminiRunner } from '../../server/geminiClient';
import { CONSULT_QUICK_PHRASES, SANDBOX_QUICK_PHRASES } from '@/lib/i18n';
import {
  SANDBOX_QUICK_PHRASES_6,
  SHARED_UI_COPY_6,
  getConsultQuickPhrases6,
} from '@/lib/multilingual6Copy';
import {
  buildWeekdayTimeBandLabel,
  getWeekdayTimeBandLabels,
  searchSmartClinics,
  translateWeekdaySlotToJapanese,
} from '@/lib/placesService';
import {
  addPreferredSlot,
  clearAllPreferredSlots,
  compactPreferredSlots,
  removePreferredSlotAt,
  togglePreferredSlotChip,
} from '@/lib/preferredSlots';
import { SUPPORTED_LOCALES, type SupportedLocale } from '@/lib/userLanguage';

function createEnglishLeakingRunner(): GeminiRunner {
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
    async generateJson<T>(request: { feature?: string }) {
      const feature = request.feature;
      if (feature === 'clinic_search') {
        return {
          ok: true,
          data: {
            organizedSymptoms: '発熱と喉の痛み',
            organizedSymptomsEn: 'Fever and sore throat since last night',
            recommendedDepartments: ['Internal Medicine'],
            urgencyNote: 'Visit soon',
            suggestedIntent: '予約希望',
            candidateClinics: [
              {
                name: '新宿駅前クリニック',
                nameEn: 'Shinjuku Station Clinic',
                departments: ['Internal Medicine'],
                address: '東京都新宿区新宿3-1',
                distanceNote: 'Near Shinjuku Station',
                hours: '09:00-18:00',
                features: ['Walk-in OK', 'English friendly'],
                matchReason: 'Nearby Internal Medicine clinic found for you',
              },
            ],
          } as unknown as T,
          ai: { source: 'gemini', model: 'gemini-3.5-flash-lite' },
        };
      }
      if (feature === 'sandbox_reception') {
        return {
          ok: true,
          data: {
            receptionistJa: 'かしこまりました。ご予約を承りました。',
            receptionistEn:
              'We have confirmed your appointment for tomorrow morning. Please bring your insurance card.',
            suggestions: [
              { text: 'お願いします。', displayText: 'Yes, please confirm', tag: 'Confirm' },
              { text: '別の日時はありますか？', displayText: 'Any other time slot?', tag: 'Schedule' },
              { text: '持ち物は何が必要ですか？', displayText: 'What should I bring?', tag: 'Items' },
            ],
            appointmentConfirmed: true,
            isReservationConfirmed: true,
          } as unknown as T,
          ai: { source: 'gemini', model: 'gemini-3.5-flash-lite' },
        };
      }
      if (feature === 'draft_polish') {
        return {
          ok: true,
          data: {
            polishedText: 'I have had a fever and sore throat since last night.',
          } as unknown as T,
          ai: { source: 'gemini', model: 'gemini-3.5-flash-lite' },
        };
      }
      if (feature === 'consult_doctor_sim') {
        return {
          ok: true,
          data: {
            doctorJa: '本日はどのような症状でしょうか？',
            doctorEn: 'What symptoms are you experiencing today and when did they start?',
            suggestions: [
              { text: '昨日から熱があります。', displayText: 'I have had a fever since yesterday.', tag: 'Symptoms' },
              { text: '薬は飲んでいません。', displayText: 'I am not taking any medication.', tag: 'Meds' },
              { text: 'アレルギーはありません。', displayText: 'I have no known allergies.', tag: 'Allergy' },
            ],
          } as unknown as T,
          ai: { source: 'gemini', model: 'gemini-3.5-flash-lite' },
        };
      }
      if (feature === 'consult_reply') {
        return {
          ok: true,
          data: {
            doctorJa: 'アレルギーはありますか？',
            doctorEn: 'Do you have any medication or food allergies?',
            suggestions: [
              { text: 'はい。', displayText: 'Yes, I have an allergy', tag: 'Yes' },
              { text: 'いいえ。', displayText: 'No allergies', tag: 'No' },
              { text: '少し待ってください。', displayText: 'Let me type details', tag: 'Detail' },
            ],
          } as unknown as T,
          ai: { source: 'gemini', model: 'gemini-3.5-flash-lite' },
        };
      }
      if (feature === 'consult_polish') {
        return {
          ok: true,
          data: {
            japaneseMedicalText: '昨夜から38度の発熱があります。',
            englishText: 'I have had a fever of 38 degrees since last night.',
          } as unknown as T,
          ai: { source: 'gemini', model: 'gemini-3.5-flash-lite' },
        };
      }
      return {
        ok: true,
        data: {
          chiefComplaint: '昨夜からの発熱',
          chiefComplaintEn: 'Fever since last night',
          diagnosticPoints: ['所見：咽頭発赤'],
          diagnosticPointsEn: ['Findings: mild redness in throat'],
          prescriptionsAndInstructions: ['水分補給と安静'],
          prescriptionsAndInstructionsEn: ['Stay hydrated and rest well'],
          followUpSpokenText: '2週間後に来てください',
          followUpDate: '2026-12-15',
          followUpStartTime: '10:00',
          followUpTitle: 'Follow-up Visit at Clinic',
        } as unknown as T,
        ai: { source: 'gemini', model: 'gemini-3.5-flash-lite' },
      };
    },
  };
}

describe('EchoBridge Care 最終調整5項目（ユニットテスト）', () => {
  it('Item 2: preferredSlots ヘルパーが第1〜第3希望を上から詰め・再クリック解除＆削除上詰め・全消去できる', () => {
    let slots: [string, string, string] = ['', '', ''];
    slots = togglePreferredSlotChip(slots, 'A');
    expect(slots).toEqual(['A', '', '']);
    slots = togglePreferredSlotChip(slots, 'B');
    expect(slots).toEqual(['A', 'B', '', ].slice(0, 3) as [string, string, string]);
    slots = togglePreferredSlotChip(slots, 'C');
    expect(slots).toEqual(['A', 'B', 'C']);

    // 再クリックで解除し、残りを上から詰める
    slots = togglePreferredSlotChip(slots, 'A');
    expect(slots).toEqual(['B', 'C', '']);

    // 行削除も上から詰める
    slots = addPreferredSlot(slots, 'D');
    expect(slots).toEqual(['B', 'C', 'D']);
    slots = removePreferredSlotAt(slots, 1);
    expect(slots).toEqual(['B', 'D', '']);

    expect(compactPreferredSlots(['', 'X', ''])).toEqual(['X', '', '']);
    expect(clearAllPreferredSlots()).toEqual(['', '', '']);
  });

  it('Item 2: placesService が曜日＋時間帯（午前/午後/終日）の結合ラベルと日本語変換を6言語で生成できる', () => {
    expect(buildWeekdayTimeBandLabel('ja-JP', 'mon', 'pm')).toBe('月曜 午後(14:00〜17:00)');
    expect(buildWeekdayTimeBandLabel('ja-JP', 'fri', 'all_day')).toBe('金曜 終日可');
    expect(buildWeekdayTimeBandLabel('cmn-Hans-CN', 'wed', 'am')).toBe('周三 上午(9:30〜12:00)');
    expect(buildWeekdayTimeBandLabel('yue-Hant-HK', 'wed', 'am')).toBe('星期三 朝早(9:30〜12:00)');

    expect(translateWeekdaySlotToJapanese('Wed AM(9:30–12:00)', 'en-US')).toBe(
      '水曜 午前(9:30〜12:00)',
    );
    expect(translateWeekdaySlotToJapanese('周三 上午(9:30〜12:00)', 'cmn-Hans-CN')).toBe(
      '水曜 午前(9:30〜12:00)',
    );
    expect(translateWeekdaySlotToJapanese('星期三 下晝(14:00〜17:00)', 'yue-Hant-HK')).toBe(
      '水曜 午後(14:00〜17:00)',
    );
    expect(translateWeekdaySlotToJapanese('수요일 오전(9:30~12:00)', 'ko-KR')).toBe(
      '水曜 午前(9:30〜12:00)',
    );
    expect(translateWeekdaySlotToJapanese('Mer Matin (9h30–12h00)', 'fr-FR')).toBe(
      '水曜 午前(9:30〜12:00)',
    );

    expect(getWeekdayTimeBandLabels('ja-JP').all_day).toBe('終日可');
  });

  it('Item 3: searchSmartClinics（Google Places API モック＆ローカルフォールバック）が非英語ロケールで英語表現を混入しない', async () => {
    const fakePlacesFetch = vi.fn(async () => ({
      ok: true,
      json: async () => ({
        places: [
          {
            displayName: { text: '新宿内科クリニック' },
            formattedAddress: '東京都新宿区新宿3-1-1',
            nationalPhoneNumber: '03-1234-5678',
            regularOpeningHours: {
              weekdayDescriptions: ['月曜日: 9時00分～18時00分'],
            },
            currentOpeningHours: {
              openNow: true,
              weekdayDescriptions: ['月曜日: 9時00分～18時00分'],
            },
          },
        ],
      }),
    }));
    vi.stubGlobal('fetch', fakePlacesFetch);
    process.env.GOOGLE_MAPS_API_KEY = 'test-places-key';

    try {
      for (const locale of ['cmn-Hans-CN', 'yue-Hant-HK', 'ko-KR', 'fr-FR'] as SupportedLocale[]) {
        const res = await searchSmartClinics({
          area: '新宿駅周辺',
          department: 'internal',
          userLocale: locale,
          timeFilter: 'earliest',
        });
        expect(res.source).toBe('google_places');
        const firstReal = res.places[1];
        expect(firstReal).toBeTruthy();
        const combined = JSON.stringify(firstReal);
        expect(combined).not.toMatch(/\bNear\b|Nearby Internal Medicine|Walk-in|Available|Open Now/);
      }
    } finally {
      delete process.env.GOOGLE_MAPS_API_KEY;
      vi.unstubAllGlobals();
    }
  });

  it('Item 3: looksUnexpectedlyEnglishForLocale と careAiService の事後ガードが Gemini 英語漏れを確実に遮断・現地語化する', async () => {
    expect(looksUnexpectedlyEnglishForLocale('We have confirmed your appointment.', 'cmn-Hans-CN')).toBe(
      true,
    );
    expect(looksUnexpectedlyEnglishForLocale('已为您确认明天上午10点的预约。', 'cmn-Hans-CN')).toBe(false);
    expect(looksUnexpectedlyEnglishForLocale('唔好意思，可唔可以講慢少少？', 'yue-Hant-HK')).toBe(false);

    const service = createCareAiService(createEnglishLeakingRunner());

    for (const locale of ['cmn-Hans-CN', 'yue-Hant-HK'] as const) {
      const searchRes = await service.searchClinics({
        symptoms: '发烧',
        area: '新宿',
        userLanguage: 'en',
        userLocale: locale,
      });
      const searchSerialized = JSON.stringify({
        organizedSymptomsEn: searchRes.organizedSymptomsEn,
        clinics: searchRes.clinics.map((c) => ({
          depts: c.departmentsEn,
          dist: c.distanceNoteEn,
          reason: c.matchReasonEn,
          features: c.features,
        })),
      });
      expect(searchSerialized).not.toMatch(/Near |Nearby Internal Medicine|Walk-in|Fever and sore/);

      const receptionRes = await service.generateSandboxReceptionTurn({
        intent: '预约明早内科',
        history: [],
        userLanguage: 'en',
        userLocale: locale,
      });
      expect(receptionRes.receptionistEn).not.toContain('We have confirmed');
      receptionRes.suggestions.forEach((s) => {
        expect(s.displayText).not.toMatch(/Yes, please|Any other|What should/);
      });

      const polished = await service.polishDraftField({
        text: '发烧38度',
        field: 'symptoms',
        userLanguage: 'en',
        userLocale: locale,
      });
      expect(polished.polishedText).not.toContain('I have had a fever');

      const simDoc = await service.simulateDoctorTurn({
        chiefComplaint: '发烧38度',
        history: [],
        userLanguage: 'en',
        userLocale: locale,
        doctorLanguage: 'ja',
        doctorLocale: 'ja-JP',
      });
      expect(simDoc.doctorEn).not.toContain('What symptoms are you experiencing');

      const procSpeech = await service.processDoctorSpeech({
        doctorJapaneseText: 'アレルギーはありますか？',
        chiefComplaint: '发烧38度',
        history: [],
        userLanguage: 'en',
        userLocale: locale,
        doctorLanguage: 'ja',
        doctorLocale: 'ja-JP',
      });
      expect(procSpeech.doctorEn).not.toContain('Do you have any medication');
      procSpeech.suggestions.forEach((s) => {
        expect(s.tag).not.toMatch(/^(Yes|No|Detail)$/);
      });

      const polishConsult = await service.polishPatientConsultInput({
        text: '发烧38度',
        userLanguage: 'en',
        userLocale: locale,
        doctorLanguage: 'ja',
        doctorLocale: 'ja-JP',
        history: [],
      });
      expect(polishConsult.englishText).not.toContain('I have had a fever');

      const summary = await service.summarizeConsultation({
        turns: [
          {
            id: '1',
            speaker: 'patient',
            japaneseText: '熱があります',
            englishText: '发烧',
            timestamp: '10:00',
          },
        ],
        chiefComplaint: '发烧38度',
        clinicName: '新宿医院',
        userLanguage: 'en',
        userLocale: locale,
        doctorLanguage: 'ja',
        doctorLocale: 'ja-JP',
      });
      expect(summary.chiefComplaintEn).not.toContain('Fever since last night');
      expect((summary.diagnosticPointsEn ?? []).join(' ')).not.toContain('Findings:');
      expect((summary.prescriptionsAndInstructionsEn ?? []).join(' ')).not.toContain(
        'Stay hydrated',
      );
      expect(summary.followUp.title).not.toContain('Follow-up Visit');
    }
  });

  it('Item 4: Step 4 および /consult の即答フレーズがボタン文言どおりに送信・出力される', () => {
    expect(SANDBOX_QUICK_PHRASES.ja[0]?.label).toBe('はい、お願いします');
    expect(SANDBOX_QUICK_PHRASES.ja[0]?.textJa).toBe('はい、お願いします');
    expect(SANDBOX_QUICK_PHRASES.en[0]?.label).toBe('Yes, please');
    expect(SANDBOX_QUICK_PHRASES.en[0]?.textEn).toBe('Yes, please');

    expect(CONSULT_QUICK_PHRASES.ja_ja[0]?.label).toBe('はい');
    expect(CONSULT_QUICK_PHRASES.ja_ja[0]?.japaneseText).toBe('はい');
    expect(CONSULT_QUICK_PHRASES.ja_ja[2]?.label).toBe('わかりました');
    expect(CONSULT_QUICK_PHRASES.ja_ja[2]?.japaneseText).toBe('わかりました');
    expect(CONSULT_QUICK_PHRASES.ja_ja[3]?.label).toBe('少しゆっくり話してください');
    expect(CONSULT_QUICK_PHRASES.ja_ja[3]?.japaneseText).toBe('少しゆっくり話してください');

    for (const locale of SUPPORTED_LOCALES) {
      const sbList = SANDBOX_QUICK_PHRASES_6[locale];
      sbList.forEach((item) => {
        if (locale === 'ja-JP') {
          expect(item.textJa).toBe(item.label);
        } else {
          expect(item.textEn).toBe(item.label);
        }
      });

      const consultList = getConsultQuickPhrases6(locale, false);
      consultList.forEach((item) => {
        if (locale === 'ja-JP') {
          expect(item.japaneseText).toBe(item.label);
        } else {
          expect(item.englishText).toBe(item.label);
        }
      });
    }
  });

  it('Item 5: SHARED_UI_COPY_6 の Gemini 接続バッジ全6言語・カレンダー文言にモデル名が出ない', () => {
    expect(SHARED_UI_COPY_6['ja-JP'].aiGeminiActive).toBe('Gemini AI 接続済');
    expect(SHARED_UI_COPY_6['en-US'].aiGeminiActive).toBe('Gemini AI Connected');
    expect(SHARED_UI_COPY_6['cmn-Hans-CN'].aiGeminiActive).toBe('Gemini AI 已连接');
    expect(SHARED_UI_COPY_6['yue-Hant-HK'].aiGeminiActive).toBe('Gemini AI 已連接');
    expect(SHARED_UI_COPY_6['ko-KR'].aiGeminiActive).toBe('Gemini AI 연결됨');
    expect(SHARED_UI_COPY_6['fr-FR'].aiGeminiActive).toBe('Gemini AI connecté');

    for (const locale of SUPPORTED_LOCALES) {
      const notice = SHARED_UI_COPY_6[locale].calAiNotice('gemini-3.5-flash-lite');
      expect(notice).not.toMatch(/gemini-3\.5|gemini-2\.5|sandbox-fallback/i);
    }
  });
});

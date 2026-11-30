import { describe, expect, it } from 'vitest';
import { createCareAiService } from '../../server/careAiService';
import type { GeminiRunner } from '../../server/geminiClient';
import { createGeminiRunnerFromEnv } from '../../server/geminiClient';
import {
  classifyPreferredTimingIntent,
  hasContradictoryTodayPhrase,
  polishDraftLocally,
  stripContradictoryTodayVisitClauses,
} from '@/lib/draftPolish';
import { CARE_EXAMPLES, buildWizardOpeningMessage } from '@/lib/i18n';
import type { SupportedLocale } from '@/lib/userLanguage';

function createContradictoryTodayGeminiRunner(): GeminiRunner {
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
      if (request.feature === 'clinic_search') {
        return {
          ok: true,
          data: {
            organizedSymptoms: '発熱と喉の痛み',
            organizedSymptomsEn: '発熱と喉の痛み',
            recommendedDepartments: ['内科'],
            urgencyNote: '受診をご検討ください',
            suggestedIntent:
              '昨日の夜から発熱があるため、本日受診できる内科の初診予約をお願いしたいです。本日受診することは可能でしょうか。',
            candidateClinics: [
              {
                name: '新宿駅前クリニック',
                nameEn: '新宿駅前クリニック',
                departments: ['内科'],
                address: '東京都新宿区新宿3-1-1',
                distanceNote: '新宿駅 徒歩3分',
                hours: '9:00〜18:00',
                features: ['初診対応'],
                matchReason: '内科診療に対応しています',
              },
            ],
          } as unknown as T,
          ai: { source: 'gemini', model: 'gemini-3.5-flash-lite' },
        };
      }
      return {
        ok: true,
        data: {
          polishedText:
            '月曜日の受診を希望しております。本日受診することは可能でしょうか。',
        } as unknown as T,
        ai: { source: 'gemini', model: 'gemini-3.5-flash-lite' },
      };
    },
  };
}

function createMultilingualContradictoryRunner(textByCall: string): GeminiRunner {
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
        data: { polishedText: textByCall } as unknown as T,
        ai: { source: 'gemini', model: 'gemini-3.5-flash-lite' },
      };
    },
  };
}

describe('AIブラッシュアップ 希望日時整合性（全6言語・Gemini事後ガード＆ローカル整形）', () => {
  it('「月曜日 希望」や Step 1「月曜」指定時に「本日受診」が一切混入せず、希望日時どおりの敬語文になる', () => {
    const step4Mon = polishDraftLocally({
      text: '月曜日 希望',
      field: 'intent',
      userLanguage: 'ja',
      userLocale: 'ja-JP',
    });
    expect(step4Mon).not.toContain('本日');
    expect(step4Mon).not.toContain('今日');
    expect(step4Mon).toContain('月曜日');
    expect(step4Mon).toContain('受診を希望しております');
    expect(step4Mon).toContain('ご予約は可能でしょうか');

    const step3WithMondaySlot = polishDraftLocally({
      text: '昨日の夜から38度の熱と喉の痛みがあり、今日受診できる内科の初診予約をお願いしたいです。希望日時は、第1希望が月曜 午前(9:30〜12:00)です。',
      field: 'intent',
      userLanguage: 'ja',
      userLocale: 'ja-JP',
      departmentLabel: '内科',
      preferredSlots: ['月曜 午前(9:30〜12:00)'],
    });
    expect(step3WithMondaySlot).not.toContain('本日受診');
    expect(step3WithMondaySlot).not.toContain('本日');
    expect(step3WithMondaySlot).not.toContain('今日受診');
    expect(step3WithMondaySlot).toContain('月曜 午前(9:30〜12:00)');
    expect(step3WithMondaySlot).toContain('ご予約は可能でしょうか');

    const tomorrowSlot = polishDraftLocally({
      text: '明日午前にお願いします',
      field: 'intent',
      userLanguage: 'ja',
      userLocale: 'ja-JP',
    });
    expect(tomorrowSlot).not.toContain('本日');
    expect(tomorrowSlot).toContain('明日午前');
    expect(tomorrowSlot).toContain('ご予約は可能でしょうか');
  });

  it('「最短」「今日中」の場合のみ「本日受診することは可能でしょうか。」が含まれる', () => {
    const earliestPolished = polishDraftLocally({
      text: '昨日の夜から38度の発熱があります',
      field: 'intent',
      userLanguage: 'ja',
      userLocale: 'ja-JP',
      departmentLabel: '内科',
      preferredSlots: ['最短（今から一番早い時間）'],
    });
    expect(earliestPolished).toContain('最短');
    expect(earliestPolished).toContain('本日受診することは可能でしょうか。');

    const todayOnlyPolished = polishDraftLocally({
      text: '今日中 希望',
      field: 'intent',
      userLanguage: 'ja',
      userLocale: 'ja-JP',
    });
    expect(todayOnlyPolished).toContain('本日中の受診を希望しております');
    expect(todayOnlyPolished).toContain('本日受診することは可能でしょうか。');
  });

  it('「今朝から熱があります」のような発症時期の「今朝・今日から」は保持しつつ、月曜日希望時に「本日受診」を混ぜない', () => {
    expect(
      classifyPreferredTimingIntent('今朝から38度の熱があります', ['月曜 午後(14:00〜17:00)']),
    ).toBe('specific_schedule');

    const onsetWithMon = polishDraftLocally({
      text: '今朝から38度の熱があります',
      field: 'intent',
      userLanguage: 'ja',
      userLocale: 'ja-JP',
      departmentLabel: '内科',
      preferredSlots: ['月曜 午後(14:00〜17:00)'],
    });
    expect(onsetWithMon).toContain('今朝から');
    expect(onsetWithMon).toContain('月曜 午後(14:00〜17:00)');
    expect(onsetWithMon).not.toContain('本日受診');
    expect(onsetWithMon).not.toContain('本日');
  });

  it('buildWizardOpeningMessage は Step 1 の「今日受診できる内科」例文と「月曜」希望が組み合わさっても「今日受診」を除去する', () => {
    const opening = buildWizardOpeningMessage({
      symptoms: CARE_EXAMPLES.ja.clinicSymptoms,
      department: 'internal',
      preferredSlots: ['月曜 午前(9:30〜12:00)'],
      lang: 'ja',
      locale: 'ja-JP',
    });
    expect(opening).not.toContain('今日受診');
    expect(opening).not.toContain('本日');
    expect(opening).toContain('月曜 午前(9:30〜12:00)');
  });

  it('全6言語で特定曜日指定時に当日受診を表す矛盾表現（today / 今天 / 今日 / 오늘 / aujourd’hui）が追加されない', () => {
    const cases: Array<{
      locale: SupportedLocale;
      userLanguage: 'ja' | 'en';
      slot: string;
      text: string;
      geminiHallucination: string;
    }> = [
      {
        locale: 'ja-JP',
        userLanguage: 'ja',
        slot: '月曜 午前(9:30〜12:00)',
        text: '月曜日 希望',
        geminiHallucination: '月曜日の受診を希望しております。本日受診することは可能でしょうか。',
      },
      {
        locale: 'en-US',
        userLanguage: 'en',
        slot: 'Mon Morning (9:30–12:00)',
        text: 'Monday morning please',
        geminiHallucination: 'I want an appointment for Monday morning. Would it be possible to be seen today?',
      },
      {
        locale: 'cmn-Hans-CN',
        userLanguage: 'en',
        slot: '周一 上午(9:30〜12:00)',
        text: '希望周一上午预约',
        geminiHallucination: '我希望预约周一上午门诊。请问今天可以就诊吗？',
      },
      {
        locale: 'yue-Hant-HK',
        userLanguage: 'en',
        slot: '星期一 朝早(9:30〜12:00)',
        text: '我想預約星期一朝早',
        geminiHallucination: '我想預約星期一朝早睇醫生。請問今日可唔可以睇醫生？',
      },
      {
        locale: 'ko-KR',
        userLanguage: 'en',
        slot: '월요일 오전(9:30~12:00)',
        text: '월요일 오전에 예약하고 싶습니다',
        geminiHallucination: '월요일 오전에 예약을 원합니다. 오늘 진료 예약이 가능할까요?',
      },
      {
        locale: 'fr-FR',
        userLanguage: 'en',
        slot: 'Lun Matin (9h30–12h00)',
        text: 'Je souhaite un rendez-vous lundi matin',
        geminiHallucination:
          'Je souhaite un rendez-vous lundi matin. Serait-il possible de consulter aujourd’hui ?',
      },
    ];

    for (const c of cases) {
      const localResult = polishDraftLocally({
        text: c.text,
        field: 'intent',
        userLanguage: c.userLanguage,
        userLocale: c.locale,
        preferredSlots: [c.slot],
      });
      expect(hasContradictoryTodayPhrase(localResult, c.locale)).toBe(false);

      const stripped = stripContradictoryTodayVisitClauses(c.geminiHallucination, c.locale);
      expect(hasContradictoryTodayPhrase(stripped, c.locale)).toBe(false);
    }
  });

  it('careAiService.polishDraftField / searchClinics が Gemini の「本日受診」矛盾返答を事後ガードで確実に是正し、オフライン時はシステムプロンプトどおり矛盾なし整形を返す', async () => {
    const guardedService = createCareAiService(createContradictoryTodayGeminiRunner());

    const polishRes = await guardedService.polishDraftField({
      text: '月曜日 希望',
      field: 'intent',
      userLanguage: 'ja',
      userLocale: 'ja-JP',
      preferredSlots: ['月曜 午前(9:30〜12:00)'],
    });
    expect(polishRes.polishedText).toContain('月曜日');
    expect(polishRes.polishedText).not.toContain('本日受診');
    expect(polishRes.polishedText).not.toContain('本日');

    const searchRes = await guardedService.searchClinics({
      symptoms: '昨日の夜から発熱があります',
      area: '新宿',
      preferredSlots: ['月曜 午前(9:30〜12:00)'],
      userLanguage: 'ja',
      userLocale: 'ja-JP',
    });
    expect(searchRes.suggestedIntent).not.toContain('本日受診');
    expect(searchRes.suggestedIntent).not.toContain('本日');

    // 英語ロケールでの Gemini ハルシネーションも事後ガードで除外されること
    const enService = createCareAiService(
      createMultilingualContradictoryRunner(
        'I would like to book for Monday morning. Would it be possible to be seen today?',
      ),
    );
    const enPolished = await enService.polishDraftField({
      text: 'Monday morning please',
      field: 'intent',
      userLanguage: 'en',
      userLocale: 'en-US',
      preferredSlots: ['Mon Morning (9:30–12:00)'],
    });
    expect(hasContradictoryTodayPhrase(enPolished.polishedText, 'en-US')).toBe(false);

    // オフラインランナーでも「月曜日 希望」に「本日受診」が入らないこと
    const offlineService = createCareAiService(createGeminiRunnerFromEnv({}));
    const offlineMon = await offlineService.polishDraftField({
      text: '月曜日 希望',
      field: 'intent',
      userLanguage: 'ja',
      userLocale: 'ja-JP',
    });
    expect(offlineMon.polishedText).not.toContain('本日受診');
    expect(offlineMon.polishedText).toContain('月曜日の受診を希望しております');
  });
});

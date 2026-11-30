// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { HarmBlockThreshold, HarmCategory } from '@google/genai';
import { createCareAiService, polishPatientFallback } from '../../server/careAiService';
import {
  MEDICAL_ACCESSIBILITY_SAFETY_SETTINGS,
  createGeminiRunner,
  createGeminiRunnerFromEnv,
} from '../../server/geminiClient';
import type { GeminiModels } from '../../server/geminiClient';
import { SANDBOX_CLINIC } from '@/lib/careTypes';
import type { ClinicCandidate } from '@/lib/careTypes';
import {
  detectClinicLanguageFromLocation,
  getItemsToBringChecklist,
  getItemsToBringSummary,
} from '@/lib/clinicRegion';
import { polishDraftLocally } from '@/lib/draftPolish';
import {
  computeAudioDurationFailsafeMs,
  computeSpeechFailsafeMs,
  getCareSpeechProgressSnapshot,
  resetCareSpeechCache,
  speakCareText,
  startOutgoingRingtone,
  unlockCareAudio,
} from '@/lib/careSpeech';
import { sliceTextByProgress } from '@/lib/textStreaming';
import {
  DEPARTMENT_OPTIONS,
  SANDBOX_QUICK_PHRASES,
  getPhase1Copy,
  inferDepartmentChoiceFromSymptoms,
} from '@/lib/i18n';
import {
  hasCantoneseColloquialisms,
  hasJapaneseKana,
  translateJapaneseMedicalFallback,
} from '@/lib/medicalTranslationFallback';
import {
  CONSULT_QUICK_PHRASES_6,
  SANDBOX_QUICK_PHRASES_6,
  SANDBOX_UI_COPY_6,
  buildConsultInitialNote,
} from '@/lib/multilingual6Copy';
import {
  buildRollingDateDisplay,
  buildRollingDateSlotLabel,
  buildTodayTimeBandLabel,
  formatTodayAndTomorrowHours,
  searchSmartClinics,
} from '@/lib/placesService';
import { doesClinicMatchParsedSlot, parsePreferredSlot } from '@/lib/preferredSlotParser';
import { evaluateSymptomTriage } from '@/lib/triage/engine';
import { SUPPORTED_LOCALES } from '@/lib/userLanguage';

describe('モバイル一貫性・日時候補パーサー・TTSアンロック・即答フレーズ削除（Unit/Lib）', () => {
  beforeEach(() => {
    window.localStorage.clear();
    resetCareSpeechCache();
  });

  afterEach(() => {
    resetCareSpeechCache();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('Req 1: 選択した医療機関名（カラダ内科クリニック渋谷）が AI 模擬受付応答とカレンダー抽出に反映され、未指定時は模擬クリニックへフォールバックする', async () => {
    const aiService = createCareAiService(createGeminiRunnerFromEnv({}));

    const karadaGreeting = await aiService.generateSandboxReceptionTurn({
      intent: '明日11:30頃に初診予約をお願いします。',
      clinicName: 'カラダ内科クリニック渋谷',
      clinicAddress: '東京都渋谷区渋谷1-1-1',
      preferredSlots: ['明日11:30頃'],
      history: [],
      userLanguage: 'ja',
      userLocale: 'ja-JP',
    });
    expect(karadaGreeting.receptionistJa.startsWith('カラダ内科クリニック渋谷（AI模擬受付）でございます。')).toBe(true);

    const fallbackGreeting = await aiService.generateSandboxReceptionTurn({
      intent: '初診予約をお願いします。',
      history: [],
      userLanguage: 'ja',
      userLocale: 'ja-JP',
    });
    expect(fallbackGreeting.receptionistJa).toContain('EchoBridge Care 模擬クリニック');

    const extracted = await aiService.extractSandboxAppointment({
      intent: '初診予約をお願いします。',
      clinicName: 'カラダ内科クリニック渋谷',
      clinicAddress: '東京都渋谷区渋谷1-1-1',
      history: [{ id: 't1', sender: 'patient', textJa: '明日11:30頃でお願いします。' }],
      userLocale: 'ja-JP',
    });
    expect(extracted.appointment.location).toBe('カラダ内科クリニック渋谷');
    expect(extracted.appointment.title).toContain('カラダ内科クリニック渋谷');
    expect(extracted.appointment.startTime).toBe('11:30');
  });

  it('Req 2: 今日中の時間帯ラベル（全6言語）＆ 自由入力日時パーサー（15時以降 / 明日11:30頃 / 水曜の午後）＆ 営業時間絞り込み', async () => {
    for (const locale of SUPPORTED_LOCALES) {
      expect(buildTodayTimeBandLabel(locale, 'am').trim().length).toBeGreaterThan(0);
      expect(buildTodayTimeBandLabel(locale, 'pm').trim().length).toBeGreaterThan(0);
      expect(buildTodayTimeBandLabel(locale, 'all_day').trim().length).toBeGreaterThan(0);
    }
    expect(buildTodayTimeBandLabel('ja-JP', 'pm')).toBe('今日 午後(14:00〜17:00)');

    const after15 = parsePreferredSlot('15時以降');
    expect(after15.startMinutes).toBe(900);
    expect(after15.afterTime).toBe(true);

    const tomorrow1130 = parsePreferredSlot('明日11:30頃');
    expect(tomorrow1130.relativeDay).toBe('tomorrow');
    expect(tomorrow1130.startMinutes).toBe(690);
    expect(tomorrow1130.approximate).toBe(true);

    const wedPm = parsePreferredSlot('水曜の午後');
    expect(wedPm.weekday).toBe('wed');
    expect(wedPm.timeBand).toBe('pm');

    const afternoonOpenClinic: ClinicCandidate = {
      id: 'c-open-pm',
      name: '午後診療クリニック',
      departments: ['内科'],
      address: '東京都渋谷区渋谷1-1-1',
      distanceNote: '徒歩3分',
      hours: '月〜金 9:00〜13:00 / 14:30〜18:30',
      features: ['初診受付'],
      matchReason: '水曜午後診療あり',
      isSandbox: false,
    };
    const wedClosedClinic: ClinicCandidate = {
      id: 'c-wed-closed',
      name: '水曜休診クリニック',
      departments: ['内科'],
      address: '東京都渋谷区渋谷2-2-2',
      distanceNote: '徒歩5分',
      hours: '9:00〜13:00（水曜・日祝休診）',
      features: ['午前のみ'],
      matchReason: '水曜休診',
      isSandbox: false,
    };

    expect(doesClinicMatchParsedSlot(afternoonOpenClinic, wedPm)).toBe(true);
    expect(doesClinicMatchParsedSlot(wedClosedClinic, wedPm)).toBe(false);
    expect(doesClinicMatchParsedSlot(afternoonOpenClinic, after15)).toBe(true);

    const placesRes = await searchSmartClinics({
      department: '内科',
      area: '渋谷駅周辺',
      preferredSlots: ['15時以降'],
      userLocale: 'ja-JP',
    });
    expect(placesRes.places.length).toBeGreaterThan(1);
    expect(placesRes.places[0]!.id).toBe(SANDBOX_CLINIC.id);
  });

  it('Req 3 & 4: unlockCareAudio による単一 Audio 再利用・無停止アンロック・フェイルセーフタイマー・進捗状態・発信音停止', async () => {
    const pauseSpy = vi.fn();
    let audioConstructorCount = 0;
    const playHistory: string[] = [];

    class FakeAudio {
      src = '';
      muted = false;
      currentTime = 0;
      duration = 4;
      onloadedmetadata: (() => void) | null = null;
      ondurationchange: (() => void) | null = null;
      onplaying: (() => void) | null = null;
      ontimeupdate: (() => void) | null = null;
      onended: (() => void) | null = null;
      onerror: (() => void) | null = null;
      pause = pauseSpy;
      play = vi.fn(async () => {
        playHistory.push(this.src);
      });
      constructor() {
        audioConstructorCount += 1;
      }
    }
    vi.stubGlobal('Audio', FakeAudio);

    const stoppedNodes: string[] = [];
    class FakeWebAudioCtx {
      state: AudioContextState = 'suspended';
      currentTime = 0;
      destination = {};
      resume = vi.fn(async () => {
        this.state = 'running';
      });
      createBuffer = vi.fn(() => ({ duration: 0.001 }));
      createBufferSource = vi.fn(() => ({
        buffer: null as unknown,
        connect: vi.fn(),
        start: vi.fn(),
      }));
      createGain = vi.fn(() => ({
        gain: { setValueAtTime: vi.fn() },
        connect: vi.fn(),
        disconnect: vi.fn(() => stoppedNodes.push('gain')),
      }));
      createOscillator = vi.fn(() => ({
        type: 'sine',
        frequency: { setValueAtTime: vi.fn() },
        connect: vi.fn(),
        start: vi.fn(),
        stop: vi.fn(() => stoppedNodes.push('osc-stop')),
        disconnect: vi.fn(() => stoppedNodes.push('osc-disc')),
      }));
    }
    vi.stubGlobal('AudioContext', FakeWebAudioCtx);

    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        new Response(
          JSON.stringify({ available: true, audio: btoa('fake-mp3'), mimeType: 'audio/mpeg' }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        ),
      ),
    );

    unlockCareAudio();
    expect(audioConstructorCount).toBe(1);
    expect(pauseSpy).not.toHaveBeenCalled();

    // Speak turn 1 & 2 re-using the single unlocked Audio instance
    const p1 = speakCareText('最初の発話です', { lang: 'ja-JP' });
    await p1;
    expect(audioConstructorCount).toBe(1);
    expect(getCareSpeechProgressSnapshot().speaking).toBe(true);
    expect(getCareSpeechProgressSnapshot().progress).toBe(0);

    // Grab the created Audio via prototype spy? We can finish via failsafe or capture instance
    // Verify failsafe timeout bounds
    expect(computeSpeechFailsafeMs('短い')).toBe(2500);
    expect(computeSpeechFailsafeMs('あ'.repeat(200))).toBe(8000);

    const stopRing = startOutgoingRingtone();
    stopRing();
    expect(stoppedNodes.length).toBeGreaterThanOrEqual(4);

    // Verify failsafe timer guarantees never hanging when duration is unknown (NaN)
    resetCareSpeechCache();
    class CapturingAudio extends FakeAudio {
      static instances: CapturingAudio[] = [];
      constructor() {
        super();
        this.duration = Number.NaN;
        CapturingAudio.instances.push(this);
      }
    }
    vi.stubGlobal('Audio', CapturingAudio);

    vi.useFakeTimers();
    const onEnd = vi.fn();
    await speakCareText('フェイルセーフ確認用の短い発話', { lang: 'ja-JP', onEnd });
    expect(CapturingAudio.instances).toHaveLength(1);
    expect(getCareSpeechProgressSnapshot().speaking).toBe(true);
    expect(getCareSpeechProgressSnapshot().progress).toBe(0);
    expect(onEnd).not.toHaveBeenCalled();

    const waitMs = computeSpeechFailsafeMs('フェイルセーフ確認用の短い発話') + 250;
    await vi.advanceTimersByTimeAsync(waitMs);
    expect(onEnd).toHaveBeenCalledTimes(1);
    expect(getCareSpeechProgressSnapshot().speaking).toBe(false);

    // 長尺音声（18秒）で loadedmetadata が取得できた場合は 8秒 cap で途中切断されず、実再生時間+1.5秒まで完走する
    // さらに再生開始（onplaying / currentTime > 0）までは 0% を維持し、10%→0% の後戻りなしに単調増加する
    resetCareSpeechCache();
    CapturingAudio.instances = [];
    pauseSpy.mockClear();
    const longEnd = vi.fn();
    const progressValues: number[] = [];
    await speakCareText(
      'こちらは長文テスト用の音声です。途中で絶対に切れないことを確認するため長めの文を読み上げます。',
      {
        lang: 'ja-JP',
        speaker: 'provider',
        onProgress: (ratio) => progressValues.push(ratio),
        onEnd: longEnd,
      },
    );
    const longAudio = CapturingAudio.instances[0]!;
    longAudio.duration = 18;
    longAudio.onloadedmetadata?.();
    expect(getCareSpeechProgressSnapshot().speaker).toBe('provider');
    expect(getCareSpeechProgressSnapshot().progress).toBe(0);

    await vi.advanceTimersByTimeAsync(9_500);
    expect(longEnd).not.toHaveBeenCalled();
    expect(pauseSpy).not.toHaveBeenCalled();
    expect(getCareSpeechProgressSnapshot().speaking).toBe(true);
    expect(getCareSpeechProgressSnapshot().progress).toBe(0);

    longAudio.currentTime = 4.5;
    longAudio.ontimeupdate?.();
    expect(getCareSpeechProgressSnapshot().progress).toBe(25);

    longAudio.currentTime = 9;
    longAudio.ontimeupdate?.();
    expect(getCareSpeechProgressSnapshot().progress).toBe(50);
    expect(progressValues[progressValues.length - 1]).toBeCloseTo(0.5, 2);

    // 仮に時刻が少し揺り戻っても進捗率は単調減少せず 50% 以上を維持する
    longAudio.currentTime = 2;
    longAudio.ontimeupdate?.();
    expect(getCareSpeechProgressSnapshot().progress).toBe(50);

    // 実長 18秒 + 1.5秒バッファ = 19.5秒（既に9.5秒経過しているので合計17.5秒時点ではまだ維持）
    expect(computeAudioDurationFailsafeMs(18)).toBe(19_500);
    await vi.advanceTimersByTimeAsync(8_000);
    expect(longEnd).not.toHaveBeenCalled();
    longAudio.onended?.();
    expect(longEnd).toHaveBeenCalledTimes(1);
    expect(getCareSpeechProgressSnapshot().speaking).toBe(false);
    expect(progressValues[progressValues.length - 1]).toBe(1);

    // ブラウザ SpeechSynthesis フォールバック時も utterance.onstart まで 0% を維持し、開始後は単調増加して終了時に 100% へ到達する
    resetCareSpeechCache();
    vi.stubGlobal('Audio', undefined);
    class FakeUtterance {
      text: string;
      lang = 'ja-JP';
      rate = 1;
      voice: SpeechSynthesisVoice | null = null;
      onstart: (() => void) | null = null;
      onend: (() => void) | null = null;
      onerror: (() => void) | null = null;
      constructor(text: string) {
        this.text = text;
      }
    }
    const spokenUtterances: FakeUtterance[] = [];
    vi.stubGlobal('SpeechSynthesisUtterance', FakeUtterance);
    vi.stubGlobal('speechSynthesis', {
      getVoices: () => [],
      speak: vi.fn((u: FakeUtterance) => {
        spokenUtterances.push(u);
      }),
      cancel: vi.fn(),
    });
    const browserProgressRatios: number[] = [];
    const browserOnEnd = vi.fn();
    await speakCareText('ブラウザ音声の進捗テスト', {
      lang: 'ja-JP',
      speaker: 'patient',
      onProgress: (ratio) => browserProgressRatios.push(ratio),
      onEnd: browserOnEnd,
    });
    expect(spokenUtterances).toHaveLength(1);
    expect(getCareSpeechProgressSnapshot().speaking).toBe(true);
    expect(getCareSpeechProgressSnapshot().progress).toBe(0);

    // onstart 発火前はタイマーが進んでも 0% のまま待機する
    await vi.advanceTimersByTimeAsync(400);
    expect(getCareSpeechProgressSnapshot().progress).toBe(0);

    // onstart 発火後にのみ単調増加を開始する
    spokenUtterances[0]!.onstart?.();
    await vi.advanceTimersByTimeAsync(600);
    const midProgress = getCareSpeechProgressSnapshot().progress;
    expect(midProgress).toBeGreaterThan(0);
    expect(midProgress).toBeLessThanOrEqual(95);

    spokenUtterances[0]!.onend?.();
    expect(browserOnEnd).toHaveBeenCalledTimes(1);
    expect(getCareSpeechProgressSnapshot().speaking).toBe(false);
    expect(browserProgressRatios[0]).toBe(0);
    expect(browserProgressRatios[browserProgressRatios.length - 1]).toBe(1);

    // 文字単位ストリーミングヘルパー検証
    expect(sliceTextByProgress('お電話ありがとう', 0)).toBe('');
    expect(sliceTextByProgress('お電話ありがとう', 0.5)).toBe('お電話あ');
    expect(sliceTextByProgress('お電話ありがとう', 1)).toBe('お電話ありがとう');
  });

  it('Req 6: Step 4 通話中の即答フレーズ一覧から「もう一度ゆっくりお願いします」が全6言語で削除され、対面診察の「slowly」は保持されている', () => {
    expect(SANDBOX_QUICK_PHRASES.ja.some((item) => item.id === 'speak-slowly')).toBe(false);
    expect(SANDBOX_QUICK_PHRASES.en.some((item) => item.id === 'speak-slowly')).toBe(false);
    for (const locale of SUPPORTED_LOCALES) {
      expect(SANDBOX_QUICK_PHRASES_6[locale].some((item) => item.id === 'speak-slowly')).toBe(
        false,
      );
    }
    expect(CONSULT_QUICK_PHRASES_6['ja-JP'].some((item) => item.id === 'slowly')).toBe(true);
  });

  it('Req 1/2/3/6/7/9(最終仕上げ10点): DB/TTS略語廃止・外傷整形外科判定とSafetySettings・AI整形原文尊重・日付ローリングパーサー・yue-Hant-HK翻訳漏れ防止', async () => {
    // Item 1: DB/TTS 専門用語排除＆簡潔表記
    for (const locale of SUPPORTED_LOCALES) {
      const sb = SANDBOX_UI_COPY_6[locale];
      expect(`${sb.ttsOn} ${sb.ttsOff} ${sb.speakerReceptionist} ${sb.speakingTtsStatus} ${sb.jpTtsBadge}`).not.toMatch(
        /\b(TTS|DB)\b/,
      );
      expect(getPhase1Copy(locale).step0ImageHint).not.toMatch(/\b(TTS|DB)\b|DB非保存/);
    }
    expect(SANDBOX_UI_COPY_6['ja-JP'].ttsOn).toBe('音声ON');
    expect(SANDBOX_UI_COPY_6['ja-JP'].ttsOff).toBe('音声OFF');
    expect(SANDBOX_UI_COPY_6['en-US'].ttsOn).toBe('Voice ON');
    expect(SANDBOX_UI_COPY_6['en-US'].ttsOff).toBe('Voice OFF');
    expect(SANDBOX_UI_COPY_6['yue-Hant-HK'].ttsOn).toBe('語音開啟');
    expect(SANDBOX_UI_COPY_6['yue-Hant-HK'].ttsOff).toBe('語音關閉');

    // Item 2 & 3: SafetySettings & 外傷整形外科最優先判定・診療科オプション
    expect(
      MEDICAL_ACCESSIBILITY_SAFETY_SETTINGS.some(
        (s) =>
          s.category === HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT &&
          s.threshold === HarmBlockThreshold.BLOCK_ONLY_HIGH,
      ),
    ).toBe(true);
    const traumaTriage = await evaluateSymptomTriage(
      { symptomsText: '足の骨を折った', userLocale: 'ja-JP' },
      { geminiModels: null },
    );
    expect(traumaTriage.department_choice).toBe('orthopedics');
    expect(traumaTriage.recommended_department_ja).toBe('整形外科');
    expect(traumaTriage.grounded_protocols[0]?.action_guide_ja).toContain('整形外科');

    expect(DEPARTMENT_OPTIONS.map((d) => d.id)).toContain('orthopedics');
    expect(DEPARTMENT_OPTIONS.map((d) => d.id)).toContain('surgery');
    expect(DEPARTMENT_OPTIONS.map((d) => d.id)).toContain('ophthalmology');
    expect(inferDepartmentChoiceFromSymptoms('足の骨を折った')).toBe('orthopedics');
    expect(inferDepartmentChoiceFromSymptoms('整形外科を受診したい')).toBe('orthopedics');
    expect(inferDepartmentChoiceFromSymptoms('外科で傷を診てほしい')).toBe('surgery');
    expect(inferDepartmentChoiceFromSymptoms('目が痛くて充血している')).toBe('ophthalmology');

    // Item 6: AI整形（「ありがとう」等が予約定型文にすり替わらないこと）
    const polishedThanks = polishDraftLocally({
      text: 'ありがとう',
      field: 'chat_reply',
      userLanguage: 'ja',
      userLocale: 'ja-JP',
    });
    expect(polishedThanks).toBe('ありがとうございます。');
    expect(polishedThanks).not.toMatch(/お世話になっております|受診希望|初診予約|診察をお願いいたします/);

    const fakeHallucinatingModels: GeminiModels = {
      generateContent: vi.fn(async () => ({
        text: JSON.stringify({
          polishedText: 'お世話になっております。受診希望の連絡をいたしました。',
        }),
      })),
    };
    const aiWithGuard = createCareAiService(
      createGeminiRunner(
        { backend: 'api_key', apiKey: 'test', model: 'gemini-test', timeoutMs: 2000, extractionTimeoutMs: 2000 },
        fakeHallucinatingModels,
      ),
    );
    const guardResult = await aiWithGuard.polishDraftField({
      text: 'ありがとう',
      field: 'chat_reply',
      userLanguage: 'ja',
      userLocale: 'ja-JP',
    });
    expect(guardResult.polishedText).toBe('ありがとうございます。');

    // Item 7: 日付ローリングフォーマット＆パーサー（11月30日での誤曜日マッチなし）
    const baseSun = new Date('2026-11-29T03:00:00.000Z'); // 2026-11-29 12:00 JST (Sun)
    expect(buildRollingDateDisplay('ja-JP', 0, baseSun)).toBe('11/29(日)');
    expect(buildRollingDateDisplay('ja-JP', 1, baseSun)).toBe('11/30(月)');
    expect(buildRollingDateSlotLabel('ja-JP', 1, 'pm', baseSun)).toBe('11/30(月) 午後(14:00〜17:00)');

    const parsedRolling = parsePreferredSlot('11/30(月) 午後(14:00〜17:00)');
    expect(parsedRolling.month).toBe(11);
    expect(parsedRolling.day).toBe(30);
    expect(parsedRolling.weekday).toBe('mon');
    expect(parsedRolling.timeBand).toBe('pm');
    expect(parsedRolling.startMinutes).toBe(840);
    expect(parsedRolling.endMinutes).toBe(1020);

    const parsedKanjiDate = parsePreferredSlot('11月30日 午前');
    expect(parsedKanjiDate.month).toBe(11);
    expect(parsedKanjiDate.day).toBe(30);
    expect(parsedKanjiDate.weekday).toBeNull();
    expect(parsedKanjiDate.timeBand).toBe('am');

    // Item 9: yue-Hant-HK 等で日本語ひらがな・カタカナが翻訳欄へ漏れないこと
    const localAi = createCareAiService(createGeminiRunnerFromEnv({}));
    const yueFallbackReception = await localAi.generateSandboxReceptionTurn({
      intent: '我想預約初診。',
      clinicName: 'カラダ内科クリニック渋谷',
      clinicAddress: '東京都渋谷区2-2-2 メディカルプラザ',
      preferredSlots: [],
      history: [],
      userLanguage: 'en',
      userLocale: 'yue-Hant-HK',
    });
    expect(hasJapaneseKana(yueFallbackReception.receptionistEn)).toBe(false);

    const yueDoctorSpeechFallback = await localAi.processDoctorSpeech({
      doctorJapaneseText: 'お薬を処方します。2週間後に再受診してください。',
      chiefComplaint: '喉嚨痛',
      history: [],
      userLanguage: 'en',
      userLocale: 'yue-Hant-HK',
      patientLocale: 'yue-Hant-HK',
      doctorLocale: 'ja-JP',
    });
    expect(hasJapaneseKana(yueDoctorSpeechFallback.doctorEn)).toBe(false);
    expect(yueDoctorSpeechFallback.doctorEn.length).toBeGreaterThan(5);

    const fakeLeakModels: GeminiModels = {
      generateContent: vi.fn(async () => ({
        text: JSON.stringify({
          receptionistJa: 'お電話ありがとうございます。明日の午前10時30分はいかがでしょうか。',
          receptionistEn: 'お電話ありがとうございます。明日の午前10時30分はいかがでしょうか。',
          suggestions: [
            { text: '明日の午前10時半でお願いします。', displayText: 'Tomorrow 10:30 AM', tag: 'Morning' },
            { text: '明日の午後2時半でお願いします。', displayText: '明天下午2:30', tag: 'PM' },
            { text: 'はい', displayText: 'Yes', tag: 'OK' },
          ],
          isReservationConfirmed: false,
        }),
      })),
    };
    const aiWithLeakGuard = createCareAiService(
      createGeminiRunner(
        { backend: 'api_key', apiKey: 'test', model: 'gemini-test', timeoutMs: 2000, extractionTimeoutMs: 2000 },
        fakeLeakModels,
      ),
    );
    const leakedGuardRes = await aiWithLeakGuard.generateSandboxReceptionTurn({
      intent: '我想預約初診。',
      history: [],
      userLanguage: 'en',
      userLocale: 'yue-Hant-HK',
    });
    expect(hasJapaneseKana(leakedGuardRes.receptionistEn)).toBe(false);
    expect(leakedGuardRes.receptionistEn).toMatch(/10:30|診所|初診/);
  });

  it('Req 2/5/6(最終9点Unit): 医療機関所在地の自動言語判定(台湾zh-TW/広東語分離)・海外持参物・本日明日営業時間・原文保持フォールバック', async () => {
    const jp = detectClinicLanguageFromLocation({
      clinicName: 'カラダ内科クリニック渋谷',
      clinicAddress: '東京都渋谷区渋谷2-21-1',
    });
    expect(jp.clinicLocale).toBe('ja-JP');
    expect(jp.isOverseas).toBe(false);

    const tw = detectClinicLanguageFromLocation({
      clinicName: '臺大醫院',
      clinicAddress: '台北市中正區中山南路7號',
    });
    expect(tw.clinicLocale).toBe('zh-TW');
    expect(tw.ttsLanguageCode).toBe('cmn-TW');
    expect(tw.isOverseas).toBe(true);

    const hk = detectClinicLanguageFromLocation({
      clinicName: '養和醫院',
      clinicAddress: '香港跑馬地山村道2號',
    });
    expect(hk.clinicLocale).toBe('yue-Hant-HK');
    expect(hk.ttsLanguageCode).toBe('yue-HK');

    expect(
      detectClinicLanguageFromLocation({
        clinicAddress: '100 ChaoYang District, Beijing, China',
      }).clinicLocale,
    ).toBe('cmn-Hans-CN');
    expect(
      detectClinicLanguageFromLocation({
        clinicAddress: 'Seoul, Gangnam-gu, South Korea',
      }).clinicLocale,
    ).toBe('ko-KR');
    expect(
      detectClinicLanguageFromLocation({
        clinicAddress: 'Paris, France',
      }).clinicLocale,
    ).toBe('fr-FR');
    expect(
      detectClinicLanguageFromLocation({
        clinicAddress: 'New York, NY, USA',
      }).clinicLocale,
    ).toBe('en-US');

    expect(getItemsToBringSummary('ja-JP', false)).toContain('マイナンバーカード');
    expect(getItemsToBringSummary('ja-JP', true)).toContain('パスポート');
    expect(getItemsToBringChecklist('ja-JP', 'zh-TW', true).some((i) => i.clinicText.includes('護照'))).toBe(
      true,
    );

    const dynamicHours = formatTodayAndTomorrowHours({
      locale: 'ja-JP',
      baseDate: new Date('2026-11-29T10:00:00+09:00'),
    });
    expect(dynamicHours).toContain('本日(日曜)');
    expect(dynamicHours).toContain('明日(月曜)');
    const smartRes = await searchSmartClinics({ area: '渋谷', timeFilter: 'today', userLocale: 'ja-JP' });
    const realClinic = smartRes.places.find((c) => !c.isSandbox);
    expect(realClinic?.hours).toContain('本日(');

    const verbatimRes = polishPatientFallback('ありがとう', 'en', 'ja', 'en-US', 'ja-JP');
    expect(verbatimRes.japaneseMedicalText).toBe('ありがとう');
    expect(verbatimRes.japaneseMedicalText).not.toContain('外来受診の症状についてご相談をお願いいたします');
    const translatedThanks = polishPatientFallback('Thank you', 'en', 'ja', 'en-US', 'ja-JP');
    expect(translatedThanks.japaneseMedicalText).toBe('ありがとうございます。');
    const customVerbatim = polishPatientFallback('2階で待っています', 'ja', 'ja', 'ja-JP', 'ja-JP');
    expect(customVerbatim.japaneseMedicalText).toBe('2階で待っています');

    const service = createCareAiService(createGeminiRunnerFromEnv({}));
    const taipeiTurn0 = await service.generateSandboxReceptionTurn({
      intent: '発熱があります',
      clinicName: '台北診所',
      clinicAddress: '台北市信義區100號',
      clinicLocale: 'zh-TW',
      isOverseasClinic: true,
      history: [],
      userLanguage: 'ja',
      userLocale: 'ja-JP',
    });
    expect(hasCantoneseColloquialisms(taipeiTurn0.receptionistJa)).toBe(false);
    expect(taipeiTurn0.receptionistJa).toMatch(/掛號|初診預約|明天/);

    const taipeiTurn1 = await service.generateSandboxReceptionTurn({
      intent: '発熱があります',
      clinicName: '台北診所',
      clinicAddress: '台北市信義區100號',
      clinicLocale: 'zh-TW',
      isOverseasClinic: true,
      history: [
        { id: '1', sender: 'receptionist', textJa: taipeiTurn0.receptionistJa },
        { id: '2', sender: 'patient', textJa: '請幫我預約明天上午10:30。' },
      ],
      userLanguage: 'ja',
      userLocale: 'ja-JP',
    });
    expect(hasCantoneseColloquialisms(taipeiTurn1.receptionistJa)).toBe(false);
    expect(taipeiTurn1.receptionistJa).toContain('護照');
    expect(taipeiTurn1.receptionistEn).toContain('パスポート');
    expect(taipeiTurn1.receptionistEn).not.toContain('マイナンバーカード');
  });

  it('全6言語仕上げ5項目: 模擬受付保険証文言統一・主訴お薬メモ正規化結合・医師AI重複質問回避', async () => {
    const localAi = createCareAiService(createGeminiRunnerFromEnv({}));

    // Item 2: Step 4 保険証・持ち物確認フレーズの6言語統一と日本語かな混入なし
    for (const locale of SUPPORTED_LOCALES) {
      const turn1 = await localAi.generateSandboxReceptionTurn({
        intent: '初診予約をお願いします。',
        history: [
          { id: 'r0', sender: 'receptionist', textJa: '明日の午前10時半はいかがでしょうか。' },
          { id: 'p0', sender: 'patient', textJa: '明日の午前10時半でお願いいたします。' },
        ],
        userLanguage: locale === 'ja-JP' ? 'ja' : 'en',
        userLocale: locale,
      });
      expect(turn1.receptionistJa).toContain(
        '健康保険証（または資格確認書）はお持ちですか？観光などで保険証がない場合は、パスポートとお支払い手段をご持参ください。',
      );
      expect(turn1.receptionistJa).toContain('資格確認書');
      expect(turn1.receptionistJa).not.toContain('お薬手帳');
      if (locale !== 'ja-JP') {
        expect(hasJapaneseKana(turn1.receptionistEn)).toBe(false);
        expect(turn1.receptionistEn).not.toMatch(/\b(?:Myna|MyNumber|My Number)\b|お薬手帳|약수첩/i);
      }
      if (locale === 'en-US') {
        expect(turn1.receptionistEn).toContain(
          "Do you have a Japanese health insurance card (or eligibility certificate)? If you are visiting Japan and don't have one, please bring your passport and a payment method.",
        );
      }
    }

    const fbEnRec = translateJapaneseMedicalFallback(
      '健康保険証（または資格確認書）はお持ちですか？',
      'en-US',
      'receptionist',
    );
    expect(fbEnRec).toBe(
      "Do you have a Japanese health insurance card (or eligibility certificate)? If you are visiting Japan and don't have one, please bring your passport and a payment method.",
    );

    // Item 4: 二重句点（。。）防止・空欄時主訴のみ・入力時改行＋自然ラベル結合（全6言語）
    expect(
      buildConsultInitialNote({
        chiefComplaint: '昨日の夜から喉の痛みがあり、今朝になって38.0度の発熱があります。。',
        allergyMemo: '',
        locale: 'ja-JP',
      }),
    ).toBe('昨日の夜から喉の痛みがあり、今朝になって38.0度の発熱があります。');

    for (const locale of SUPPORTED_LOCALES) {
      const onlyChief = buildConsultInitialNote({
        chiefComplaint: locale === 'en-US' ? 'Fever since last night..' : '発熱があります。。',
        allergyMemo: '   ',
        locale,
      });
      expect(onlyChief).not.toContain('。。');
      expect(onlyChief).not.toContain('..');
      expect(onlyChief).not.toContain('\n');

      const combined = buildConsultInitialNote({
        chiefComplaint: locale === 'en-US' ? 'Sore throat..' : '喉が痛いです。。',
        allergyMemo: locale === 'en-US' ? 'Penicillin allergy.' : 'ペニシリンアレルギーあり。。',
        locale,
      });
      expect(combined).not.toContain('。。');
      expect(combined).not.toContain('..');
      expect(combined.split('\n')).toHaveLength(2);
    }

    const jaCombined = buildConsultInitialNote({
      chiefComplaint: '昨日の夜から喉の痛みがあります。',
      allergyMemo: 'ロキソニン服用中、ペニシリンアレルギーあり',
      locale: 'ja-JP',
    });
    expect(jaCombined).toBe(
      '昨日の夜から喉の痛みがあります。\n服用中の薬・アレルギー：ロキソニン服用中、ペニシリンアレルギーあり',
    );

    // Item 5: 医師AIへのお薬メモ引き継ぎ（Geminiプロンプト渡し＋フォールバック時の全6言語承知・重複質問なし）
    const capturedPrompts: Array<{ systemInstruction: string; contents: string }> = [];
    const capturingModels: GeminiModels = {
      generateContent: vi.fn(async (params: unknown) => {
        const req = params as { config?: { systemInstruction?: string }; contents?: string };
        capturedPrompts.push({
          systemInstruction: String(req.config?.systemInstruction ?? ''),
          contents: String(req.contents ?? ''),
        });
        return {
          text: JSON.stringify({
            doctorJa: 'ロキソニン服用中について承知しました。本日はどのような症状でしょうか？',
            doctorEn:
              'I have noted your medications and allergy details (Loxonin). What brings you in today?',
            suggestions: [
              { text: '昨夜から喉が痛いです。', displayText: 'Sore throat since last night.', tag: 'Throat' },
              { text: '今朝から発熱があります。', displayText: 'Fever since this morning.', tag: 'Fever' },
              { text: '咳が少し出ます。', displayText: 'Mild cough.', tag: 'Cough' },
            ],
          }),
        };
      }),
    };
    const mockGeminiService = createCareAiService(
      createGeminiRunner(
        { backend: 'api_key', apiKey: 'test', model: 'gemini-test', timeoutMs: 2000, extractionTimeoutMs: 2000 },
        capturingModels,
      ),
    );
    await mockGeminiService.simulateDoctorTurn({
      chiefComplaint: jaCombined,
      allergyMemo: 'ロキソニン服用中、ペニシリンアレルギーあり',
      history: [],
      userLanguage: 'ja',
      userLocale: 'ja-JP',
    });
    expect(capturedPrompts).toHaveLength(1);
    expect(capturedPrompts[0]!.systemInstruction).toContain('重複して聞き返さず');
    expect(capturedPrompts[0]!.contents).toContain('ロキソニン服用中、ペニシリンアレルギーあり');

    for (const locale of SUPPORTED_LOCALES) {
      const sampleMemo =
        locale === 'ja-JP'
          ? 'ロキソニン服用中、ペニシリンアレルギーあり'
          : locale === 'en-US'
            ? 'Taking ibuprofen, penicillin allergy'
            : locale === 'cmn-Hans-CN'
              ? '正在服用布洛芬，对青霉素过敏'
              : locale === 'yue-Hant-HK'
                ? '食緊布洛芬，對盤尼西林過敏'
                : locale === 'ko-KR'
                  ? '이부프로펜 복용 중, 페니실린 알레르기'
                  : 'Prise d’ibuprofène, allergie à la pénicilline';

      const docTurn0 = await localAi.simulateDoctorTurn({
        chiefComplaint: 'Sore throat',
        allergyMemo: sampleMemo,
        history: [],
        userLanguage: locale === 'ja-JP' ? 'ja' : 'en',
        userLocale: locale,
      });
      expect(docTurn0.doctorJa).toContain('承知しました');
      if (locale !== 'ja-JP') {
        expect(hasJapaneseKana(docTurn0.doctorEn)).toBe(false);
      }

      const docTurn1 = await localAi.simulateDoctorTurn({
        chiefComplaint: 'Sore throat',
        allergyMemo: sampleMemo,
        history: [
          {
            id: 'd0',
            speaker: 'doctor',
            japaneseText: docTurn0.doctorJa,
            englishText: docTurn0.doctorEn,
            timestamp: '2026-11-29T00:00:00Z',
          },
          {
            id: 'p0',
            speaker: 'patient',
            japaneseText: '昨夜から喉が痛いです。',
            timestamp: '2026-11-29T00:01:00Z',
          },
        ],
        userLanguage: locale === 'ja-JP' ? 'ja' : 'en',
        userLocale: locale,
      });
      expect(docTurn1.doctorJa).toContain('承知しました');
      expect(docTurn1.doctorJa).not.toContain('現在飲んでいるお薬');
      expect(docTurn1.doctorJa).not.toContain('食べ物のアレルギーはありますか');
      expect(docTurn1.doctorEn).not.toMatch(/Are you currently taking any medications/i);
      if (locale !== 'ja-JP') {
        expect(hasJapaneseKana(docTurn1.doctorEn)).toBe(false);
      }
    }
  });
});

// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SandboxCallView } from '@/components/SandboxCallView';
import { UserLanguageProvider } from '@/contexts/UserLanguageContext';
import { resetCareSpeechCache } from '@/lib/careSpeech';
import { clearSavedReservations } from '@/lib/careStorage';
import { SANDBOX_CLINIC } from '@/lib/careTypes';
import { clearCustomPhrases } from '@/lib/customPhrases';
import { clearUserLanguage, saveUserLocale } from '@/lib/userLanguage';

describe('Step 4（SandboxCallView）TTS音声再生完了と画面表示タイミングの同期', () => {
  beforeEach(() => {
    window.localStorage.clear();
    resetCareSpeechCache();
    clearSavedReservations();
    clearCustomPhrases();
    clearUserLanguage();
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  function installControllableAudio() {
    const audioInstances: Array<{
      currentTime: number;
      duration: number;
      pause: ReturnType<typeof vi.fn>;
      play: ReturnType<typeof vi.fn>;
      onloadedmetadata: (() => void) | null;
      ondurationchange: (() => void) | null;
      ontimeupdate: (() => void) | null;
      onended: (() => void) | null;
      onplaying: (() => void) | null;
      onerror: (() => void) | null;
    }> = [];

    class FakeAudio {
      currentTime = 0;
      duration = 4;
      pause = vi.fn();
      play = vi.fn(async () => {});
      onloadedmetadata: (() => void) | null = null;
      ondurationchange: (() => void) | null = null;
      ontimeupdate: (() => void) | null = null;
      onended: (() => void) | null = null;
      onplaying: (() => void) | null = null;
      onerror: (() => void) | null = null;
      constructor() {
        audioInstances.push(this);
      }
    }
    vi.stubGlobal('Audio', FakeAudio);
    return audioInstances;
  }

  it('TTS音声ON時: 患者音声中に裏でAI応答を先読みしつつ、完了直後にクリニック吹き出しを一括表示し、クリニック音声完了直後に3択候補を表示する', async () => {
    saveUserLocale('ja-JP');
    const audioInstances = installControllableAudio();

    const ttsCalls: string[] = [];
    let receptionCalls = 0;

    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === 'string' ? input : input.toString();
      if (url.includes('/api/tts')) {
        const body = JSON.parse(String(init?.body ?? '{}')) as { text: string };
        ttsCalls.push(body.text);
        return new Response(
          JSON.stringify({ available: true, audio: btoa('mp3'), mimeType: 'audio/mpeg' }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }
      if (url.includes('/api/sandbox-reception')) {
        receptionCalls += 1;
        return new Response(
          JSON.stringify({
            receptionistJa:
              receptionCalls === 1
                ? 'お電話ありがとうございます。ご希望の日時はございますか？'
                : '月曜日の午前10時30分でお取りできます。健康保険証をご持参ください。',
            receptionistEn: '',
            suggestions: [
              {
                text: '月曜日の午前10時30分でお願いします。',
                displayText: '月曜日の午前10時30分でお願いします。',
                tag: '日時決定',
              },
              {
                text: '午後の枠はありますか？',
                displayText: '午後の枠はありますか？',
                tag: '変更',
              },
              {
                text: '持ち物を教えてください。',
                displayText: '持ち物を教えてください。',
                tag: '確認',
              },
            ],
            isReservationConfirmed: receptionCalls >= 2,
            ai: { source: 'gemini', model: 'gemini-2.5-flash' },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }
      return new Response('{}', { status: 200 });
    });
    vi.stubGlobal('fetch', fetchMock);

    render(
      <UserLanguageProvider>
        <SandboxCallView
          intent="月曜日の受診を希望しております。ご予約は可能でしょうか。"
          voice="female"
          clinic={SANDBOX_CLINIC}
          onExit={vi.fn()}
        />
      </UserLanguageProvider>,
    );

    // 1. 患者の初回挨拶TTS再生中（onended 前）:
    // - 裏側で /api/sandbox-reception は先行呼び出しされていること
    // - 控えめな「相手が聞いています…」が表示され、クリニック吹き出しはまだ出ないこと
    // - 下部入力ドック全体（3択候補・即答・入力欄）は非表示になり、進捗バーはタイムライン内の最新患者吹き出し直下に 0% から表示されること
    await waitFor(() => {
      expect(audioInstances).toHaveLength(1);
      expect(receptionCalls).toBe(1);
      expect(screen.getByTestId('sandbox-listening-status').textContent).toBe('相手が聞いています…');
    });
    expect(screen.queryByTestId('sandbox-bottom-dock')).toBeNull();
    const initialProgressStatus = screen.getByTestId('sandbox-speaking-status');
    expect(screen.getByTestId('sandbox-timeline-log').contains(initialProgressStatus)).toBe(true);
    expect(screen.getByTestId('sandbox-speech-progress-bar').getAttribute('aria-valuenow')).toBe('0');
    expect(
      screen.queryByText('お電話ありがとうございます。ご希望の日時はございますか？'),
    ).toBeNull();
    expect(screen.queryByTestId('sandbox-toggle-suggestions-button')).toBeNull();

    // 2. 患者の初回挨拶再生完了直後:
    // - クリニック音声の開始とともに吹き出しが1字ずつストリーミング開始され、クリニック音声中は患者用進捗バーと下部入力ドックを非表示にすること
    // - まだクリニック音声の再生中なので、全長全文や3択回答候補はまだ出ないこと
    audioInstances[0]!.currentTime = 0;
    audioInstances[0]!.onended?.();
    await waitFor(() => {
      expect(ttsCalls).toHaveLength(2);
      expect(document.querySelector('[data-streaming="true"]')).not.toBeNull();
    });
    expect(screen.queryByTestId('sandbox-speaking-status')).toBeNull();
    expect(screen.queryByTestId('sandbox-listening-status')).toBeNull();
    expect(screen.queryByTestId('sandbox-bottom-dock')).toBeNull();
    expect(screen.queryByTestId('sandbox-toggle-suggestions-button')).toBeNull();

    // 音声50%進行で途中の文字数までストリーミング出現（再生中は引き続き下部入力ドック非表示）
    audioInstances[0]!.currentTime = 2;
    audioInstances[0]!.ontimeupdate?.();
    await waitFor(() => {
      const streamingBubble = document.querySelector('[data-streaming="true"]');
      expect(streamingBubble?.textContent).toContain('お電話ありがとうございます');
    });
    expect(screen.queryByTestId('sandbox-bottom-dock')).toBeNull();
    expect(
      screen.queryByText('お電話ありがとうございます。ご希望の日時はございますか？'),
    ).toBeNull();

    // 3. クリニック音声の完了直後に全文が確定表示され、下部入力ドック（3択候補・即答・入力欄）が表示されること
    audioInstances[0]!.onended?.();
    await waitFor(() => {
      expect(
        screen.getByText('お電話ありがとうございます。ご希望の日時はございますか？'),
      ).toBeTruthy();
      expect(screen.getByTestId('sandbox-bottom-dock')).toBeTruthy();
      expect(screen.getByTestId('sandbox-toggle-suggestions-button')).toBeTruthy();
    });

    // 4. 患者が3択で返信 → 即座に下部入力ドックが非表示になり、患者音声中はタイムライン内に 0% 進捗バーが表示され、次ターンのクリニック吹き出しは先回り表示されないこと
    fireEvent.click(screen.getByTestId('sandbox-toggle-suggestions-button'));
    fireEvent.click(
      screen.getByRole('button', { name: '月曜日の午前10時30分でお願いします。' }),
    );
    expect(screen.queryByTestId('sandbox-bottom-dock')).toBeNull();
    await waitFor(() => {
      expect(ttsCalls).toHaveLength(3);
      expect(receptionCalls).toBe(2);
      expect(screen.getByTestId('sandbox-listening-status').textContent).toBe('相手が聞いています…');
      expect(screen.getByTestId('sandbox-speaking-status')).toBeTruthy();
    });
    expect(
      screen.getByTestId('sandbox-timeline-log').contains(screen.getByTestId('sandbox-speaking-status')),
    ).toBe(true);
    expect(screen.getByTestId('sandbox-speech-progress-bar').getAttribute('aria-valuenow')).toBe('0');
    expect(
      screen.queryByText('月曜日の午前10時30分でお取りできます。健康保険証をご持参ください。'),
    ).toBeNull();
    expect(screen.queryByTestId('sandbox-toggle-suggestions-button')).toBeNull();

    // 5. 患者音声完了 → クリニック吹き出しがストリーミング開始（完了前は進捗バー・下部入力ドック・3択すべて非表示）
    audioInstances[0]!.currentTime = 0;
    audioInstances[0]!.onended?.();
    await waitFor(() => {
      expect(ttsCalls).toHaveLength(4);
      expect(document.querySelector('[data-streaming="true"]')).not.toBeNull();
    });
    expect(screen.queryByTestId('sandbox-speaking-status')).toBeNull();
    expect(screen.queryByTestId('sandbox-bottom-dock')).toBeNull();
    expect(screen.queryByTestId('sandbox-toggle-suggestions-button')).toBeNull();
    expect(screen.queryByText('予約日時の案内が完了しました')).toBeNull();

    // 6. クリニック音声完了 → 全文・下部入力ドック・3択候補および確定案内が表示される（吹き出し上の Replay ボタンは非表示）
    audioInstances[0]!.onended?.();
    await waitFor(() => {
      expect(
        screen.getByText('月曜日の午前10時30分でお取りできます。健康保険証をご持参ください。'),
      ).toBeTruthy();
      expect(screen.getByTestId('sandbox-bottom-dock')).toBeTruthy();
      expect(screen.getByTestId('sandbox-toggle-suggestions-button')).toBeTruthy();
      expect(screen.getByText('予約日時の案内が完了しました')).toBeTruthy();
    });
    expect(screen.queryByRole('button', { name: /Replay|再生/i })).toBeNull();
    expect(document.querySelector('[data-testid^="sandbox-replay-user-lang-"]')).toBeNull();
  });

  it('TTS音声OFF時は音声完了を待機せず、吹き出しと3択候補を即座に表示し、再生中のOFF切替でも停止せず進む', async () => {
    saveUserLocale('ja-JP');
    const audioInstances = installControllableAudio();

    let receptionCalls = 0;
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = typeof input === 'string' ? input : input.toString();
      if (url.includes('/api/tts')) {
        return new Response(
          JSON.stringify({ available: true, audio: btoa('mp3'), mimeType: 'audio/mpeg' }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }
      if (url.includes('/api/sandbox-reception')) {
        receptionCalls += 1;
        return new Response(
          JSON.stringify({
            receptionistJa: `受付応答第${receptionCalls}ターンです。`,
            receptionistEn: '',
            suggestions: [
              { text: `回答${receptionCalls}`, displayText: `回答${receptionCalls}`, tag: '返答' },
            ],
            isReservationConfirmed: false,
            ai: { source: 'fallback', reason: 'not_configured' },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }
      return new Response('{}', { status: 200 });
    });
    vi.stubGlobal('fetch', fetchMock);

    render(
      <UserLanguageProvider>
        <SandboxCallView
          intent="月曜日の受診を希望しております。"
          voice="female"
          clinic={SANDBOX_CLINIC}
          onExit={vi.fn()}
        />
      </UserLanguageProvider>,
    );

    // 1. 患者の初回挨拶再生中に TTS を OFF に切り替える → pause され、待たずに吹き出しと下部入力ドック・3択候補が表示されること
    expect(screen.queryByTestId('sandbox-bottom-dock')).toBeNull();
    await waitFor(() => {
      expect(audioInstances).toHaveLength(1);
    });
    fireEvent.click(screen.getByTestId('sandbox-tts-toggle-button'));
    expect(audioInstances[0]!.pause).toHaveBeenCalledTimes(1);

    await waitFor(() => {
      expect(screen.getByText('受付応答第1ターンです。')).toBeTruthy();
      expect(screen.getByTestId('sandbox-bottom-dock')).toBeTruthy();
      expect(screen.getByTestId('sandbox-toggle-suggestions-button')).toBeTruthy();
    });
    expect(audioInstances).toHaveLength(1);

    // 2. TTS音声OFF状態のまま返信 → 送信瞬間は下部入力ドックを隠し、出力完了後に次ターンの吹き出しと下部入力ドックが出ること
    fireEvent.click(screen.getByTestId('sandbox-toggle-suggestions-button'));
    fireEvent.click(screen.getByRole('button', { name: '回答1' }));
    expect(screen.queryByTestId('sandbox-bottom-dock')).toBeNull();

    await waitFor(() => {
      expect(screen.getByText('受付応答第2ターンです。')).toBeTruthy();
      expect(screen.getByTestId('sandbox-bottom-dock')).toBeTruthy();
      expect(screen.getByTestId('sandbox-toggle-suggestions-button')).toBeTruthy();
    });
    expect(audioInstances).toHaveLength(1);
  });
});

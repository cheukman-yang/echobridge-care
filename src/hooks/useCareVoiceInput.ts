"use client";

import { useCallback, useEffect, useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';
import {
  isBrowserSpeechRecognitionSupported,
  isCloudMediaRecordingSupported,
  startBrowserSpeechRecognition,
  transcribeAudioBlob,
} from '@/lib/careSpeech';
import type { BrowserSpeechSession, CareSpeechLang } from '@/lib/careSpeech';
import { triggerHaptic } from '@/lib/haptics';
import { getVoiceInputUiCopy } from '@/lib/multilingual6Copy';
import type { SupportedLocale } from '@/lib/userLanguage';

export const PUSH_TO_TALK_HOLD_MS = 600;

export type VoiceInputStatus = 'idle' | 'recording' | 'transcribing';

export interface UseCareVoiceInputOptions {
  lang: CareSpeechLang;
  uiLocale: SupportedLocale;
  onTranscript: (text: string) => void;
  onInterim?: (text: string) => void;
  disabled?: boolean;
}

function selectPreferredRecorderMimeType(): string | undefined {
  if (typeof MediaRecorder === 'undefined' || typeof MediaRecorder.isTypeSupported !== 'function') {
    return undefined;
  }
  const candidates = [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/ogg;codecs=opus',
    'audio/mp4',
  ];
  for (const candidate of candidates) {
    if (MediaRecorder.isTypeSupported(candidate)) {
      return candidate;
    }
  }
  return undefined;
}

function stopMediaStreamTracks(stream: MediaStream | null): void {
  if (!stream) return;
  for (const track of stream.getTracks()) {
    try {
      track.stop();
    } catch {
      // ignore track cleanup failures
    }
  }
}

function isPermissionDeniedError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const name = 'name' in error && typeof error.name === 'string' ? error.name : '';
  const message = 'message' in error && typeof error.message === 'string' ? error.message : '';
  return (
    name === 'NotAllowedError' ||
    name === 'PermissionDeniedError' ||
    name === 'SecurityError' ||
    /permission|denied|not allowed/i.test(`${name} ${message}`)
  );
}

/**
 * 体調不良者や発話困難者向けに、タップ切替（トグル）と 600ms 以上長押し（Push-to-Talk）を
 * 両立させた全6言語音声入力フック。
 * Cloud Speech-to-Text（/api/stt）を優先し、MediaRecorder 非対応環境のみ Web Speech API にフォールバックする。
 */
export function useCareVoiceInput({
  lang,
  uiLocale,
  onTranscript,
  onInterim,
  disabled = false,
}: UseCareVoiceInputOptions) {
  const copy = getVoiceInputUiCopy(uiLocale);

  const [status, setStatus] = useState<VoiceInputStatus>('idle');
  const [notice, setNotice] = useState<string | null>(null);

  const statusRef = useRef<VoiceInputStatus>('idle');
  const isMountedRef = useRef(true);
  const abortedRef = useRef(false);
  const stopRequestedBeforeStartRef = useRef(false);

  const pointerDownAtRef = useRef(0);
  const startedDuringPressRef = useRef(false);
  const ignoreNextClickRef = useRef(false);
  const clearIgnoreTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const browserSessionRef = useRef<BrowserSpeechSession | null>(null);

  const langRef = useRef(lang);
  const copyRef = useRef(copy);
  const onTranscriptRef = useRef(onTranscript);
  const onInterimRef = useRef(onInterim);

  useEffect(() => {
    langRef.current = lang;
    copyRef.current = copy;
    onTranscriptRef.current = onTranscript;
    onInterimRef.current = onInterim;
  }, [lang, copy, onTranscript, onInterim]);

  const updateStatus = useCallback((next: VoiceInputStatus) => {
    statusRef.current = next;
    if (isMountedRef.current) {
      setStatus(next);
    }
  }, []);

  const abortRecording = useCallback(() => {
    abortedRef.current = true;
    stopRequestedBeforeStartRef.current = false;
    browserSessionRef.current?.abort();
    browserSessionRef.current = null;
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      try {
        mediaRecorderRef.current.stop();
      } catch {
        // ignore
      }
    }
    mediaRecorderRef.current = null;
    stopMediaStreamTracks(mediaStreamRef.current);
    mediaStreamRef.current = null;
    chunksRef.current = [];
    updateStatus('idle');
  }, [updateStatus]);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      if (clearIgnoreTimerRef.current) {
        clearTimeout(clearIgnoreTimerRef.current);
        clearIgnoreTimerRef.current = null;
      }
      abortRecording();
    };
  }, [abortRecording]);

  const stopRecording = useCallback(() => {
    if (statusRef.current !== 'recording') return;
    triggerHaptic('tap');

    if (browserSessionRef.current) {
      browserSessionRef.current.stop();
      return;
    }

    const recorder = mediaRecorderRef.current;
    if (recorder && recorder.state !== 'inactive') {
      updateStatus('transcribing');
      try {
        recorder.stop();
      } catch {
        stopMediaStreamTracks(mediaStreamRef.current);
        mediaStreamRef.current = null;
        mediaRecorderRef.current = null;
        updateStatus('idle');
      }
      return;
    }

    // getUserMedia の解決前に停止要求が来た場合
    stopRequestedBeforeStartRef.current = true;
    stopMediaStreamTracks(mediaStreamRef.current);
    mediaStreamRef.current = null;
    updateStatus('idle');
  }, [updateStatus]);

  const startCloudRecording = useCallback(async () => {
    updateStatus('recording');
    stopRequestedBeforeStartRef.current = false;
    abortedRef.current = false;
    chunksRef.current = [];

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (
        abortedRef.current ||
        stopRequestedBeforeStartRef.current ||
        !isMountedRef.current
      ) {
        stopMediaStreamTracks(stream);
        if (stopRequestedBeforeStartRef.current && !abortedRef.current && isMountedRef.current) {
          setNotice(copyRef.current.noSpeechNotice);
        }
        updateStatus('idle');
        return;
      }

      mediaStreamRef.current = stream;
      const preferredMimeType = selectPreferredRecorderMimeType();
      let recorder: MediaRecorder;
      try {
        recorder = preferredMimeType
          ? new MediaRecorder(stream, { mimeType: preferredMimeType })
          : new MediaRecorder(stream);
      } catch {
        recorder = new MediaRecorder(stream);
      }

      mediaRecorderRef.current = recorder;
      recorder.ondataavailable = (event: BlobEvent) => {
        if (event.data && event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      recorder.onerror = () => {
        stopMediaStreamTracks(stream);
        if (mediaStreamRef.current === stream) mediaStreamRef.current = null;
        if (mediaRecorderRef.current === recorder) mediaRecorderRef.current = null;
        if (!abortedRef.current && isMountedRef.current) {
          setNotice(copyRef.current.errorNotice);
        }
        updateStatus('idle');
      };

      recorder.onstop = async () => {
        stopMediaStreamTracks(stream);
        if (mediaStreamRef.current === stream) mediaStreamRef.current = null;
        if (mediaRecorderRef.current === recorder) mediaRecorderRef.current = null;

        if (abortedRef.current || !isMountedRef.current) {
          chunksRef.current = [];
          updateStatus('idle');
          return;
        }

        const recordedMimeType = recorder.mimeType || preferredMimeType || 'audio/webm';
        const blob = new Blob(chunksRef.current, { type: recordedMimeType });
        chunksRef.current = [];

        if (blob.size === 0) {
          setNotice(copyRef.current.noSpeechNotice);
          updateStatus('idle');
          return;
        }

        updateStatus('transcribing');
        const result = await transcribeAudioBlob(blob, langRef.current);
        if (abortedRef.current || !isMountedRef.current) {
          updateStatus('idle');
          return;
        }

        if (result.ok) {
          const text = result.transcript.trim();
          if (text) {
            setNotice(null);
            onTranscriptRef.current(text);
          } else {
            setNotice(copyRef.current.noSpeechNotice);
          }
        } else if (result.reason === 'empty_audio') {
          setNotice(copyRef.current.noSpeechNotice);
        } else {
          setNotice(copyRef.current.errorNotice);
        }
        updateStatus('idle');
      };

      recorder.start();
    } catch (error) {
      stopMediaStreamTracks(mediaStreamRef.current);
      mediaStreamRef.current = null;
      mediaRecorderRef.current = null;
      if (!abortedRef.current && isMountedRef.current) {
        if (isPermissionDeniedError(error)) {
          setNotice(copyRef.current.permissionDeniedNotice);
        } else {
          const errName = error instanceof Error ? error.name : '';
          const isUnsupported =
            errName === 'NotSupportedError' ||
            errName === 'NotFoundError' ||
            errName === 'TypeError';
          setNotice(isUnsupported ? copyRef.current.unsupportedNotice : copyRef.current.errorNotice);
        }
      }
      updateStatus('idle');
    }
  }, [updateStatus]);

  const startRecording = useCallback(() => {
    if (disabled || statusRef.current !== 'idle') return;
    setNotice(null);
    abortedRef.current = false;
    triggerHaptic('tap');

    if (isCloudMediaRecordingSupported()) {
      void startCloudRecording();
      return;
    }

    if (isBrowserSpeechRecognitionSupported()) {
      let endedSynchronously = false;
      updateStatus('recording');
      const session = startBrowserSpeechRecognition({
        lang: langRef.current,
        onInterim: (interim) => {
          onInterimRef.current?.(interim);
        },
        onFinal: (finalText) => {
          const text = finalText.trim();
          if (text) {
            onTranscriptRef.current(text);
          }
        },
        onError: (reason) => {
          endedSynchronously = true;
          browserSessionRef.current = null;
          if (isMountedRef.current) {
            setNotice(
              /not-allowed|service-not-allowed|permission/i.test(reason)
                ? copyRef.current.permissionDeniedNotice
                : copyRef.current.errorNotice,
            );
          }
          updateStatus('idle');
        },
        onEnd: () => {
          endedSynchronously = true;
          browserSessionRef.current = null;
          updateStatus('idle');
        },
      });
      if (!session) {
        if (isMountedRef.current) {
          setNotice(copyRef.current.unsupportedNotice);
        }
        updateStatus('idle');
        return;
      }
      if (!endedSynchronously) {
        browserSessionRef.current = session;
      }
      return;
    }

    setNotice(copyRef.current.unsupportedNotice);
    updateStatus('idle');
  }, [disabled, startCloudRecording, updateStatus]);

  const scheduleClickReset = useCallback(() => {
    if (clearIgnoreTimerRef.current) {
      clearTimeout(clearIgnoreTimerRef.current);
    }
    clearIgnoreTimerRef.current = setTimeout(() => {
      ignoreNextClickRef.current = false;
      clearIgnoreTimerRef.current = null;
    }, 50);
  }, []);

  const handlePointerDown = useCallback(
    (event: ReactPointerEvent<HTMLButtonElement>) => {
      if (disabled || statusRef.current === 'transcribing') return;
      if (event.pointerType === 'mouse' && event.button !== 0) return;

      ignoreNextClickRef.current = true;
      pointerDownAtRef.current = Date.now();

      if (statusRef.current === 'idle') {
        startedDuringPressRef.current = true;
        startRecording();
      } else if (statusRef.current === 'recording') {
        startedDuringPressRef.current = false;
        stopRecording();
      }
    },
    [disabled, startRecording, stopRecording],
  );

  const handlePointerUp = useCallback(() => {
    const startedDuringThisPress = startedDuringPressRef.current;
    const elapsedMs = Date.now() - pointerDownAtRef.current;
    startedDuringPressRef.current = false;
    scheduleClickReset();

    if (
      startedDuringThisPress &&
      elapsedMs >= PUSH_TO_TALK_HOLD_MS &&
      statusRef.current === 'recording'
    ) {
      stopRecording();
    }
  }, [scheduleClickReset, stopRecording]);

  const handlePointerCancel = useCallback(() => {
    startedDuringPressRef.current = false;
    scheduleClickReset();
  }, [scheduleClickReset]);

  const handleClick = useCallback(() => {
    if (ignoreNextClickRef.current) {
      ignoreNextClickRef.current = false;
      if (clearIgnoreTimerRef.current) {
        clearTimeout(clearIgnoreTimerRef.current);
        clearIgnoreTimerRef.current = null;
      }
      return;
    }
    if (disabled || statusRef.current === 'transcribing') return;
    if (statusRef.current === 'recording') {
      stopRecording();
    } else {
      startRecording();
    }
  }, [disabled, startRecording, stopRecording]);

  return {
    status,
    isRecording: status === 'recording',
    isTranscribing: status === 'transcribing',
    notice,
    clearNotice: useCallback(() => setNotice(null), []),
    stop: stopRecording,
    abort: abortRecording,
    buttonHandlers: {
      onPointerDown: handlePointerDown,
      onPointerUp: handlePointerUp,
      onPointerCancel: handlePointerCancel,
      onClick: handleClick,
    },
  };
}

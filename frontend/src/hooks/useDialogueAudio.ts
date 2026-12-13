import { useCallback, useEffect, useRef, useState } from 'react';
import { fetchTtsAudioBlob } from '../lib/api';
import { speakNative, stopNativeSpeech } from '../lib/nativeTts';
import type { AppSettings, CharacterConfig, DialogueLine } from '../types';

export type PlayMode = 'idle' | 'sequence' | 'single' | 'shadowing' | 'praise';

interface UseDialogueAudioOptions {
  lines: DialogueLine[];
  settings: AppSettings;
  playbackRate: 0.8 | 1.0;
  shadowingSeconds: number;
  autoAdvanceShadowing: boolean;
  onActiveLineChange?: (index: number) => void;
  onSequenceComplete?: () => void;
}

export function useDialogueAudio({
  lines,
  settings,
  playbackRate,
  shadowingSeconds,
  autoAdvanceShadowing,
  onActiveLineChange,
  onSequenceComplete,
}: UseDialogueAudioOptions) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [isLoadingAudio, setIsLoadingAudio] = useState(false);
  const [playMode, setPlayMode] = useState<PlayMode>('idle');
  const [shadowingRemaining, setShadowingRemaining] = useState<number | null>(null);
  const [singleLoop, setSingleLoop] = useState(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const urlCacheRef = useRef<Map<string, string>>(new Map());
  const pendingFetchRef = useRef<Map<string, Promise<string>>>(new Map());
  const sessionTokenRef = useRef(0);
  const countdownTimerRef = useRef<number | null>(null);

  const singleLoopRef = useRef(singleLoop);
  singleLoopRef.current = singleLoop;

  const settingsRef = useRef(settings);
  settingsRef.current = settings;

  const playbackRateRef = useRef(playbackRate);
  playbackRateRef.current = playbackRate;

  const autoAdvanceRef = useRef(autoAdvanceShadowing);
  autoAdvanceRef.current = autoAdvanceShadowing;

  const shadowingSecondsRef = useRef(shadowingSeconds);
  shadowingSecondsRef.current = shadowingSeconds;

  const onActiveLineChangeRef = useRef(onActiveLineChange);
  onActiveLineChangeRef.current = onActiveLineChange;

  const onSequenceCompleteRef = useRef(onSequenceComplete);
  onSequenceCompleteRef.current = onSequenceComplete;

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = playbackRate;
    }
  }, [playbackRate]);

  const clearCountdown = useCallback(() => {
    if (countdownTimerRef.current !== null) {
      window.clearInterval(countdownTimerRef.current);
      countdownTimerRef.current = null;
    }
    setShadowingRemaining(null);
  }, []);

  const stopAll = useCallback(() => {
    sessionTokenRef.current += 1;
    clearCountdown();
    if (audioRef.current) {
      audioRef.current.onended = null;
      audioRef.current.onerror = null;
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    void stopNativeSpeech();
    setIsPlaying(false);
    setIsPaused(false);
    setIsLoadingAudio(false);
    setPlayMode('idle');
  }, [clearCountdown]);

  useEffect(() => {
    return () => {
      stopAll();
      for (const url of urlCacheRef.current.values()) {
        URL.revokeObjectURL(url);
      }
      urlCacheRef.current.clear();
    };
  }, [stopAll]);

  const getAudioUrl = useCallback(async (text: string, speakerId?: string, voice?: string) => {
    const s = settingsRef.current;
    const isCharB = speakerId === 'char_b';
    const voiceSig =
      s.ttsMode === 'edge'
        ? `${isCharB ? s.edgeVoiceB : s.edgeVoiceA}:${isCharB ? s.edgePitchB : s.edgePitchA}`
        : s.ttsMode === 'openai'
          ? `${isCharB ? s.ttsVoiceB : s.ttsVoiceA}:${isCharB ? s.ttsInstructionsB : s.ttsInstructionsA}`
          : `${voice ?? speakerId ?? 'default'}`;
    const key = `${s.ttsMode}::${voiceSig}::${text.trim()}`;
    const existing = urlCacheRef.current.get(key);
    if (existing) return existing;

    const inflight = pendingFetchRef.current.get(key);
    if (inflight) return inflight;

    const promise = fetchTtsAudioBlob({
      text,
      speakerId,
      voice: s.ttsMode === 'backend' ? voice : undefined,
      settings: s,
    })
      .then((blob) => {
        const objectUrl = URL.createObjectURL(blob);
        urlCacheRef.current.set(key, objectUrl);
        return objectUrl;
      })
      .finally(() => {
        pendingFetchRef.current.delete(key);
      });

    pendingFetchRef.current.set(key, promise);
    return promise;
  }, []);

  const prefetchAround = useCallback(
    (index: number) => {
      if (settingsRef.current.ttsMode === 'native') return;
      for (let i = index; i <= Math.min(lines.length - 1, index + 2); i += 1) {
        const line = lines[i];
        if (line) {
          getAudioUrl(line.text, line.speaker_id).catch(() => {
            // fallback handles offline gracefully
          });
        }
      }
    },
    [getAudioUrl, lines],
  );

  useEffect(() => {
    if (lines.length > 0) {
      prefetchAround(0);
    }
  }, [lines, prefetchAround]);

  const playWithNativeFallback = useCallback(
    (text: string, speakerId: string | undefined, rate: number, token: number, onEnd: () => void) => {
      setIsLoadingAudio(false);
      setIsPlaying(true);
      setIsPaused(false);

      speakNative({ text, rate, speakerId })
        .then(() => {
          if (sessionTokenRef.current !== token) return;
          onEnd();
        })
        .catch(() => {
          if (sessionTokenRef.current !== token) return;
          setIsPlaying(false);
        });
    },
    [],
  );

  const playAudioText = useCallback(
    async (
      params: { text: string; speakerId?: string; voice?: string; rateOverride?: 0.8 | 1.0 },
      token: number,
      onEnd: () => void,
    ) => {
      const effectiveRate = params.rateOverride ?? playbackRateRef.current;

      if (settingsRef.current.ttsMode === 'native') {
        playWithNativeFallback(params.text, params.speakerId, effectiveRate, token, onEnd);
        return;
      }

      setIsLoadingAudio(true);

      try {
        const url = await getAudioUrl(params.text, params.speakerId, params.voice);
        if (sessionTokenRef.current !== token) return;

        if (!audioRef.current) {
          audioRef.current = new Audio();
        }
        const audio = audioRef.current;
        audio.onended = null;
        audio.onerror = null;
        audio.src = url;
        audio.playbackRate = effectiveRate;

        audio.onended = () => {
          if (sessionTokenRef.current !== token) return;
          onEnd();
        };
        audio.onerror = () => {
          if (sessionTokenRef.current !== token) return;
          playWithNativeFallback(params.text, params.speakerId, effectiveRate, token, onEnd);
        };

        await audio.play();
        if (sessionTokenRef.current !== token) return;
        setIsLoadingAudio(false);
        setIsPlaying(true);
        setIsPaused(false);
      } catch {
        if (sessionTokenRef.current !== token) return;
        setIsLoadingAudio(false);
        playWithNativeFallback(params.text, params.speakerId, effectiveRate, token, onEnd);
      }
    },
    [getAudioUrl, playWithNativeFallback],
  );

  const playSequence = useCallback(
    (startIndex = 0, rateOverride?: 0.8 | 1.0) => {
      if (lines.length === 0) return;
      stopAll();
      const token = sessionTokenRef.current;
      setPlayMode('sequence');

      const stepLine = (idx: number) => {
        if (sessionTokenRef.current !== token) return;
        if (idx >= lines.length) {
          setIsPlaying(false);
          setPlayMode('idle');
          onSequenceCompleteRef.current?.();
          return;
        }
        onActiveLineChangeRef.current?.(idx);
        prefetchAround(idx);
        const line = lines[idx];
        playAudioText(
          { text: line.text, speakerId: line.speaker_id, rateOverride },
          token,
          () => stepLine(idx + 1),
        );
      };

      stepLine(startIndex);
    },
    [lines, playAudioText, prefetchAround, stopAll],
  );

  const playSingleLine = useCallback(
    (index: number, forceLoop?: boolean) => {
      const line = lines[index];
      if (!line) return;
      stopAll();
      const token = sessionTokenRef.current;
      setPlayMode('single');
      onActiveLineChangeRef.current?.(index);
      prefetchAround(index);

      const loopEnabled = forceLoop ?? singleLoopRef.current;

      const runOnce = () => {
        if (sessionTokenRef.current !== token) return;
        playAudioText({ text: line.text, speakerId: line.speaker_id }, token, () => {
          if (sessionTokenRef.current !== token) return;
          if (loopEnabled || singleLoopRef.current) {
            window.setTimeout(runOnce, 350);
          } else {
            setIsPlaying(false);
            setPlayMode('idle');
          }
        });
      };

      runOnce();
    },
    [lines, playAudioText, prefetchAround, stopAll],
  );

  const playShadowingLine = useCallback(
    (index: number) => {
      const line = lines[index];
      if (!line) return;
      stopAll();
      const token = sessionTokenRef.current;
      setPlayMode('shadowing');
      onActiveLineChangeRef.current?.(index);
      prefetchAround(index);

      const runShadowIndex = (idx: number) => {
        const current = lines[idx];
        if (!current || sessionTokenRef.current !== token) {
          setIsPlaying(false);
          setPlayMode('idle');
          return;
        }
        onActiveLineChangeRef.current?.(idx);
        prefetchAround(idx);

        playAudioText({ text: current.text, speakerId: current.speaker_id }, token, () => {
          if (sessionTokenRef.current !== token) return;
          setIsPlaying(false);

          const totalMs = shadowingSecondsRef.current * 1000;
          const startedAt = Date.now();
          setShadowingRemaining(shadowingSecondsRef.current);

          countdownTimerRef.current = window.setInterval(() => {
            if (sessionTokenRef.current !== token) {
              clearCountdown();
              return;
            }
            const elapsed = Date.now() - startedAt;
            const left = Math.max(0, (totalMs - elapsed) / 1000);
            setShadowingRemaining(left);

            if (left <= 0) {
              clearCountdown();
              if (autoAdvanceRef.current && idx + 1 < lines.length) {
                runShadowIndex(idx + 1);
              } else {
                setPlayMode('idle');
              }
            }
          }, 80);
        });
      };

      runShadowIndex(index);
    },
    [clearCountdown, lines, playAudioText, prefetchAround, stopAll],
  );

  const playPraise = useCallback(
    (character: CharacterConfig) => {
      const text = character.praise_line || 'Nice work! You nailed it today.';
      stopAll();
      const token = sessionTokenRef.current;
      setPlayMode('praise');
      playAudioText(
        {
          text,
          speakerId: character.id,
          voice: settingsRef.current.ttsMode === 'backend' ? character.tts_voice : undefined,
          rateOverride: 1.0,
        },
        token,
        () => {
          if (sessionTokenRef.current !== token) return;
          setIsPlaying(false);
          setPlayMode('idle');
        },
      );
    },
    [playAudioText, stopAll],
  );

  const togglePause = useCallback(() => {
    if (settingsRef.current.ttsMode === 'native') {
      if (isPlaying) {
        stopAll();
        return true;
      }
      return false;
    }

    const audio = audioRef.current;
    if (!audio || !audio.src) return false;
    if (isPlaying && !audio.paused) {
      audio.pause();
      setIsPlaying(false);
      setIsPaused(true);
      return true;
    }
    if (isPaused && audio.paused) {
      audio.play().catch(() => {});
      setIsPlaying(true);
      setIsPaused(false);
      return true;
    }
    return false;
  }, [isPaused, isPlaying, stopAll]);

  return {
    isPlaying,
    isPaused,
    isLoadingAudio,
    playMode,
    shadowingRemaining,
    singleLoop,
    setSingleLoop,
    playSequence,
    playSingleLine,
    playShadowingLine,
    playPraise,
    togglePause,
    stopAll,
  };
}

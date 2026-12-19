import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { IntroMusicContext, useIntroMusic } from "../lib/introMusicContext";
import type { IntroMusicContextValue } from "../lib/introMusicContext";
import {
  announceIntroMusicEnd,
  announceIntroMusicStart,
  DEVICE_SPEECH_START_EVENT,
  SCENE_AUDIO_START_EVENT,
} from "../lib/audioEvents";

export const INTRO_MUSIC_SRC = "/media/intro/dramatic-intro.wav";
const INTRO_FALLBACK_MS = 3_600;
const DEFAULT_VOLUME = 0.65;

export function IntroMusicProvider({ children, storyId = null }: { children: ReactNode; storyId?: string | null }) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const tokenRef = useRef(0);
  const activeRef = useRef(false);
  const callbackRef = useRef<(() => void) | null>(null);
  const volumeRef = useRef(DEFAULT_VOLUME);
  const mutedRef = useRef(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [hasPlayed, setHasPlayed] = useState(false);
  const [volume, setVolumeState] = useState(DEFAULT_VOLUME);
  const [muted, setMuted] = useState(false);
  const [error, setError] = useState("");
  const [previousStoryId, setPreviousStoryId] = useState(storyId);

  // Reset route-scoped state during render, without remounting the player below.
  if (previousStoryId !== storyId) {
    setPreviousStoryId(storyId);
    setIsPlaying(false);
    setHasPlayed(false);
    setError("");
  }

  const clearTimer = useCallback(() => {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const finishIntro = useCallback((token: number, complete: boolean) => {
    if (token !== tokenRef.current || !activeRef.current) return;
    activeRef.current = false;
    tokenRef.current += 1;
    clearTimer();
    const audio = audioRef.current;
    if (audio) {
      audio.pause();
      audio.currentTime = 0;
    }
    const callback = callbackRef.current;
    callbackRef.current = null;
    setIsPlaying(false);
    if (complete) setHasPlayed(true);
    announceIntroMusicEnd();
    // The callback is cleared before narration starts. The provider's external
    // narration listener therefore cannot cancel this intentional handoff.
    if (complete && callback) callback();
  }, [clearTimer]);

  const cancelIntro = useCallback(() => {
    const wasActive = activeRef.current;
    activeRef.current = false;
    tokenRef.current += 1;
    clearTimer();
    callbackRef.current = null;
    const audio = audioRef.current;
    if (audio) {
      audio.pause();
      audio.currentTime = 0;
    }
    setIsPlaying(false);
    setError("");
    if (wasActive) announceIntroMusicEnd();
  }, [clearTimer]);

  const playIntro = useCallback((onComplete: () => void) => {
    if (activeRef.current) cancelIntro();
    const token = ++tokenRef.current;
    activeRef.current = true;
    callbackRef.current = onComplete;
    setError("");
    setIsPlaying(true);
    announceIntroMusicStart();

    const audio = audioRef.current;
    if (!audio) {
      timerRef.current = setTimeout(() => finishIntro(token, true), INTRO_FALLBACK_MS);
      return;
    }

    try {
      audio.pause();
      audio.currentTime = 0;
      audio.volume = volumeRef.current;
      audio.muted = mutedRef.current;
      const result = audio.play();
      if (result && typeof result.catch === "function") {
        result.catch(() => {
          if (token !== tokenRef.current || !activeRef.current) return;
          setError("Intro audio could not start; narration will continue without it.");
          finishIntro(token, true);
        });
      }
      // Some test DOMs and older browsers do not emit ended reliably. The
      // token makes this fallback harmless when the real ended event wins.
      timerRef.current = setTimeout(() => finishIntro(token, true), INTRO_FALLBACK_MS);
    } catch {
      setError("Intro audio could not start; narration will continue without it.");
      finishIntro(token, true);
    }
  }, [cancelIntro, finishIntro]);

  const setVolume = useCallback((value: number) => {
    if (!Number.isFinite(value)) return;
    const next = Math.max(0, Math.min(1, value));
    volumeRef.current = next;
    setVolumeState(next);
    if (audioRef.current) audioRef.current.volume = next;
  }, []);

  const toggleMuted = useCallback(() => {
    const next = !mutedRef.current;
    mutedRef.current = next;
    setMuted(next);
    if (audioRef.current) audioRef.current.muted = next;
  }, []);

  useEffect(() => {
    const stopForNarration = () => {
      if (activeRef.current) cancelIntro();
    };
    window.addEventListener(DEVICE_SPEECH_START_EVENT, stopForNarration);
    window.addEventListener(SCENE_AUDIO_START_EVENT, stopForNarration);
    return () => {
      window.removeEventListener(DEVICE_SPEECH_START_EVENT, stopForNarration);
      window.removeEventListener(SCENE_AUDIO_START_EVENT, stopForNarration);
    };
  }, [cancelIntro]);

  useEffect(() => () => {
    // Story ID changes run this cleanup without resetting the player subtree.
    const wasActive = activeRef.current;
    activeRef.current = false;
    tokenRef.current += 1;
    callbackRef.current = null;
    clearTimer();
    const audio = audioRef.current;
    if (audio) {
      audio.pause();
      audio.currentTime = 0;
    }
    if (wasActive) announceIntroMusicEnd();
  }, [storyId, clearTimer]);

  const value = useMemo<IntroMusicContextValue>(() => ({
    storyId,
    isPlaying,
    hasPlayed,
    volume,
    muted,
    error,
    playIntro,
    cancelIntro,
    setVolume,
    toggleMuted,
  }), [storyId, isPlaying, hasPlayed, volume, muted, error, playIntro, cancelIntro, setVolume, toggleMuted]);

  return (
    <IntroMusicContext.Provider value={value}>
      {children}
      <audio
        ref={audioRef}
        data-testid="dramatic-intro-audio"
        src={INTRO_MUSIC_SRC}
        preload={storyId ? "auto" : "none"}
        aria-hidden="true"
        className="intro-music-audio"
        onEnded={() => finishIntro(tokenRef.current, true)}
        onError={() => {
          if (!activeRef.current) return;
          setError("Intro audio could not load; narration will continue without it.");
          finishIntro(tokenRef.current, true);
        }}
      />
    </IntroMusicContext.Provider>
  );
}

export function IntroMusicControls() {
  const intro = useIntroMusic();
  if (!intro) return null;
  return (
    <div className="intro-music-controls" role="group" aria-label="Dramatic intro music controls">
      <button
        type="button"
        className="btn btn-secondary btn-sm"
        onClick={intro.toggleMuted}
        aria-pressed={intro.muted}
        aria-label={intro.muted ? "Unmute music" : "Mute music"}
      >
        {intro.muted ? "Unmute music" : "Mute music"}
      </button>
      <label className="intro-volume">
        <span>Music volume</span>
        <input
          type="range"
          min="0"
          max="1"
          step="0.05"
          value={intro.volume}
          onChange={(event) => intro.setVolume(Number(event.target.value))}
          aria-label="Intro music volume"
          aria-valuetext={`${Math.round(intro.volume * 100)}%`}
        />
      </label>
      <span className="small intro-music-status" role="status">
        {intro.isPlaying ? "Dramatic intro playing…" : intro.error || (intro.hasPlayed ? "Intro complete · narration can continue" : "Original synthesized intro · starts on Play")}
      </span>
    </div>
  );
}

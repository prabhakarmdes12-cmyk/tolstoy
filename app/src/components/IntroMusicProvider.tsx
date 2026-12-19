import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { IntroMusicContext, useIntroMusic } from "../lib/introMusicContext";
import type { IntroMusicContextValue } from "../lib/introMusicContext";
import { getStory } from "../lib/content";
import { getStoryMusicProfile } from "../lib/storyMusic";
import {
  announceIntroMusicEnd,
  announceIntroMusicStart,
  DEVICE_SPEECH_START_EVENT,
  SCENE_AUDIO_START_EVENT,
} from "../lib/audioEvents";

export const INTRO_MUSIC_SRC = "/media/intro/dramatic-intro.wav";
const INTRO_FALLBACK_MS = 3_600;
const DEFAULT_VOLUME = 0.65;
const BACKGROUND_DUCK = 0.18;

/**
 * Coordinates dramatic transitions and optional story-mood ambience. Nothing
 * in this provider starts audio from a route render: every play path is called
 * by a control, a link activation, or an already-opted-in queue callback.
 */
export function IntroMusicProvider({ children, storyId = null }: { children: ReactNode; storyId?: string | null }) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const backgroundRef = useRef<HTMLAudioElement>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const tokenRef = useRef(0);
  const activeRef = useRef(false);
  const transitionStoryRef = useRef<string | null>(null);
  const callbackRef = useRef<(() => void) | null>(null);
  const completedStoryRef = useRef<string | null>(null);
  const routeStoryRef = useRef(storyId);
  const volumeRef = useRef(DEFAULT_VOLUME);
  const mutedRef = useRef(false);
  const backgroundEnabledRef = useRef(false);
  const backgroundStoryRef = useRef<string | null>(null);
  const backgroundPlayingRef = useRef(false);
  const backgroundTokenRef = useRef(0);
  const narrationStoryRef = useRef<string | null>(null);
  const narrationActiveRef = useRef(false);

  const [isPlaying, setIsPlaying] = useState(false);
  const [transitionStoryId, setTransitionStoryId] = useState<string | null>(null);
  const [completedStoryId, setCompletedStoryId] = useState<string | null>(null);
  const [hasPlayed, setHasPlayed] = useState(false);
  const [volume, setVolumeState] = useState(DEFAULT_VOLUME);
  const [muted, setMuted] = useState(false);
  const [error, setError] = useState("");
  const [previousStoryId, setPreviousStoryId] = useState(storyId);
  const [backgroundEnabled, setBackgroundEnabledState] = useState(false);
  const [backgroundPlaying, setBackgroundPlaying] = useState(false);
  const [backgroundStoryId, setBackgroundStoryId] = useState<string | null>(null);
  const [backgroundError, setBackgroundError] = useState("");

  // Reset route-scoped manual-intro state during render, without remounting
  // the player. An explicit transition for the incoming route must survive
  // the navigation that follows its link activation.
  if (previousStoryId !== storyId) {
    setPreviousStoryId(storyId);
    setHasPlayed(completedStoryId === storyId);
    setError("");
    if (!isPlaying || transitionStoryId !== storyId) {
      setIsPlaying(false);
      setTransitionStoryId(null);
    }
  }

  const clearTimer = useCallback(() => {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const pauseTransitionAudio = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.pause();
    try { audio.currentTime = 0; } catch { /* Metadata may not be ready. */ }
  }, []);

  const finishIntro = useCallback((token: number, complete: boolean) => {
    if (token !== tokenRef.current || !activeRef.current) return;
    const target = transitionStoryRef.current;
    const callback = callbackRef.current;
    activeRef.current = false;
    tokenRef.current += 1;
    transitionStoryRef.current = null;
    callbackRef.current = null;
    clearTimer();
    pauseTransitionAudio();
    setIsPlaying(false);
    setTransitionStoryId(null);
    if (complete && target) {
      completedStoryRef.current = target;
      setCompletedStoryId(target);
      setHasPlayed(routeStoryRef.current === target);
    }
    announceIntroMusicEnd();
    // Clear the callback before narration starts so the external narration
    // listener cannot cancel this intentional handoff.
    if (complete && callback) callback();
  }, [clearTimer, pauseTransitionAudio]);

  const cancelIntro = useCallback(() => {
    const wasActive = activeRef.current;
    activeRef.current = false;
    tokenRef.current += 1;
    transitionStoryRef.current = null;
    callbackRef.current = null;
    clearTimer();
    pauseTransitionAudio();
    setIsPlaying(false);
    setTransitionStoryId(null);
    setError("");
    if (wasActive) announceIntroMusicEnd();
  }, [clearTimer, pauseTransitionAudio]);

  const stopBackground = useCallback(() => {
    narrationActiveRef.current = false;
    narrationStoryRef.current = null;
    backgroundStoryRef.current = null;
    backgroundPlayingRef.current = false;
    backgroundTokenRef.current += 1;
    const audio = backgroundRef.current;
    if (audio) {
      audio.pause();
      try { audio.currentTime = 0; } catch { /* Metadata may not be ready. */ }
    }
    setBackgroundPlaying(false);
    setBackgroundStoryId(null);
    setBackgroundError("");
  }, []);

  const pauseBackground = useCallback(() => {
    narrationActiveRef.current = false;
    backgroundPlayingRef.current = false;
    backgroundTokenRef.current += 1;
    backgroundRef.current?.pause();
    setBackgroundPlaying(false);
  }, []);

  const startBackground = useCallback((id: string) => {
    narrationStoryRef.current = id;
    narrationActiveRef.current = true;
    if (!backgroundEnabledRef.current || !id || activeRef.current) return;
    const audio = backgroundRef.current;
    if (!audio) return;
    const profile = getStoryMusicProfile(getStory(id));
    const sameStory = backgroundStoryRef.current === id;
    if (sameStory && backgroundPlayingRef.current) return;
    const token = ++backgroundTokenRef.current;
    if (!sameStory) {
      audio.pause();
      audio.src = profile.src;
      try { audio.currentTime = 0; } catch { /* Metadata may not be ready. */ }
      backgroundStoryRef.current = id;
    }
    setBackgroundStoryId(id);
    setBackgroundError("");
    audio.loop = true;
    audio.volume = volumeRef.current * BACKGROUND_DUCK;
    audio.muted = mutedRef.current;
    const failed = () => {
      if (token !== backgroundTokenRef.current) return;
      backgroundPlayingRef.current = false;
      setBackgroundPlaying(false);
      setBackgroundError("Background music could not start. Narration can continue without it.");
    };
    try {
      const result = audio.play();
      if (result && typeof result.catch === "function") result.catch(failed);
    } catch {
      failed();
    }
  }, []);

  const setBackgroundEnabled = useCallback((enabled: boolean) => {
    backgroundEnabledRef.current = enabled;
    setBackgroundEnabledState(enabled);
    setBackgroundError("");
    if (!enabled) {
      backgroundPlayingRef.current = false;
      backgroundTokenRef.current += 1;
      backgroundRef.current?.pause();
      setBackgroundPlaying(false);
      return;
    }
    const id = narrationStoryRef.current;
    if (narrationActiveRef.current && id && !activeRef.current) startBackground(id);
  }, [startBackground]);

  const retryBackground = useCallback(() => {
    const id = narrationStoryRef.current;
    if (!id || !narrationActiveRef.current) {
      setBackgroundError("Start or resume narration to retry music.");
      return;
    }
    startBackground(id);
  }, [startBackground]);

  const stopMusic = useCallback(() => {
    cancelIntro();
    stopBackground();
  }, [cancelIntro, stopBackground]);

  const playTransition = useCallback((id: string, onComplete?: () => void, force = false): boolean => {
    if (!id) {
      onComplete?.();
      return false;
    }
    if (activeRef.current && transitionStoryRef.current === id && !force) {
      if (onComplete) callbackRef.current = onComplete;
      return true;
    }
    // A completed link transition should not delay a subsequent Play action
    // for the same story. A different story always gets its own transition.
    if (!activeRef.current && completedStoryRef.current === id && !force) {
      onComplete?.();
      return true;
    }
    if (activeRef.current) cancelIntro();
    stopBackground();
    const token = ++tokenRef.current;
    activeRef.current = true;
    transitionStoryRef.current = id;
    callbackRef.current = onComplete || null;
    setTransitionStoryId(id);
    setIsPlaying(true);
    setHasPlayed(false);
    setError("");
    announceIntroMusicStart();

    const audio = audioRef.current;
    if (!audio) {
      timerRef.current = setTimeout(() => finishIntro(token, true), INTRO_FALLBACK_MS);
      return true;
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
          setError("Transition music could not start; narration will continue without it.");
          finishIntro(token, true);
        });
      }
      // The token makes this fallback harmless when the real ended event wins.
      timerRef.current = setTimeout(() => finishIntro(token, true), INTRO_FALLBACK_MS);
    } catch {
      setError("Transition music could not start; narration will continue without it.");
      finishIntro(token, true);
    }
    return true;
  }, [cancelIntro, finishIntro, stopBackground]);

  const playIntro = useCallback((onComplete: () => void) => {
    if (storyId) playTransition(storyId, onComplete);
    else onComplete();
  }, [playTransition, storyId]);

  const setVolume = useCallback((value: number) => {
    if (!Number.isFinite(value)) return;
    const next = Math.max(0, Math.min(1, value));
    volumeRef.current = next;
    setVolumeState(next);
    if (audioRef.current) audioRef.current.volume = next;
    if (backgroundRef.current) backgroundRef.current.volume = next * BACKGROUND_DUCK;
  }, []);

  const toggleMuted = useCallback(() => {
    const next = !mutedRef.current;
    mutedRef.current = next;
    setMuted(next);
    if (audioRef.current) audioRef.current.muted = next;
    if (backgroundRef.current) backgroundRef.current.muted = next;
  }, []);

  useEffect(() => { routeStoryRef.current = storyId; }, [storyId]);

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

  // Browser Back and other non-Link route changes must not leave an old
  // transition or its callback alive. Incoming explicit transitions match the
  // new route and are deliberately preserved.
  useEffect(() => {
    if (activeRef.current && transitionStoryRef.current !== storyId) cancelIntro();
  }, [storyId, cancelIntro]);

  useEffect(() => {
    const onVisibilityChange = () => {
      if (!document.hidden) return;
      pauseBackground();
      if (activeRef.current) cancelIntro();
    };
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => document.removeEventListener("visibilitychange", onVisibilityChange);
  }, [cancelIntro, pauseBackground]);

  useEffect(() => () => {
    activeRef.current = false;
    tokenRef.current += 1;
    callbackRef.current = null;
    transitionStoryRef.current = null;
    backgroundTokenRef.current += 1;
    clearTimer();
    audioRef.current?.pause();
    backgroundRef.current?.pause();
  }, [clearTimer]);

  const profileStoryId = backgroundStoryId || storyId;
  const backgroundProfile = profileStoryId ? getStoryMusicProfile(getStory(profileStoryId)) : null;
  const value = useMemo<IntroMusicContextValue>(() => ({
    storyId,
    transitionStoryId,
    isPlaying,
    hasPlayed,
    volume,
    muted,
    error,
    playIntro,
    cancelIntro,
    setVolume,
    toggleMuted,
    playTransition,
    stopMusic,
    backgroundEnabled,
    backgroundPlaying,
    backgroundStoryId,
    backgroundProfile,
    backgroundError,
    setBackgroundEnabled,
    retryBackground,
    startBackground,
    pauseBackground,
    stopBackground,
  }), [
    storyId, transitionStoryId, isPlaying, hasPlayed, volume, muted, error,
    playIntro, cancelIntro, setVolume, toggleMuted, playTransition, stopMusic,
    backgroundEnabled, backgroundPlaying, backgroundStoryId, backgroundProfile,
    backgroundError, setBackgroundEnabled, retryBackground, startBackground, pauseBackground, stopBackground,
  ]);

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
          setError("Transition music could not load; narration will continue without it.");
          finishIntro(tokenRef.current, true);
        }}
      />
      <audio
        ref={backgroundRef}
        data-testid="story-background-audio"
        loop
        preload="none"
        aria-hidden="true"
        className="story-background-audio"
        onPlay={() => {
          if (!backgroundEnabledRef.current || !narrationActiveRef.current) {
            backgroundRef.current?.pause();
            return;
          }
          backgroundPlayingRef.current = true;
          setBackgroundPlaying(true);
        }}
        onPause={() => {
          backgroundPlayingRef.current = false;
          setBackgroundPlaying(false);
        }}
        onError={() => {
          if (!backgroundEnabledRef.current || !narrationActiveRef.current) return;
          backgroundPlayingRef.current = false;
          setBackgroundPlaying(false);
          setBackgroundError("Background music could not load. Narration can continue without it.");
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
      <button
        type="button"
        className="btn btn-secondary btn-sm background-music-toggle"
        onClick={() => intro.setBackgroundEnabled(!intro.backgroundEnabled)}
        aria-pressed={intro.backgroundEnabled}
        aria-label="Background music setting"
      >
        {intro.backgroundEnabled ? "Background music on" : "Background music off"}
      </button>
      <span className="small intro-music-status" role="status">
        {intro.isPlaying ? "Dramatic transition playing…" : intro.error || (intro.hasPlayed ? "Transition complete · narration can continue" : "Original synthesized transition · starts on Play")}
      </span>
      <span className="small background-music-status">
        {intro.backgroundProfile ? `${intro.backgroundProfile.label} bed · synthesized draft` : "Story-mood bed · synthesized draft"}
        {" · "}{intro.backgroundEnabled ? (intro.backgroundPlaying ? "playing quietly under narration" : "on · starts with narration") : "optional · off"}
      </span>
      {intro.backgroundError && <>
        <span className="small background-music-error" role="status">{intro.backgroundError}</span>
        <button type="button" className="btn btn-secondary btn-sm" onClick={intro.retryBackground}>Retry background music</button>
      </>}
    </div>
  );
}

export function BackgroundMusicQuickControl() {
  const intro = useIntroMusic();
  if (!intro) return null;
  return (
    <span className="background-music-quick-group">
      <button
        type="button"
        className="btn btn-secondary btn-sm background-music-quick"
        onClick={() => intro.setBackgroundEnabled(!intro.backgroundEnabled)}
        aria-pressed={intro.backgroundEnabled}
        aria-label="Toggle background music"
        title={intro.backgroundProfile ? `${intro.backgroundProfile.label} · synthesized draft` : "Optional story-mood music"}
      >
        {intro.backgroundEnabled ? "Music on" : "Music off"}
        <span className="music-draft-label" aria-hidden="true">draft</span>
      </button>
      {intro.backgroundError && <>
        <span className="small background-music-quick-error" role="status">{intro.backgroundError}</span>
        <button type="button" className="btn btn-secondary btn-sm" onClick={intro.retryBackground}>Retry music</button>
      </>}
    </span>
  );
}

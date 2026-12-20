import { useCallback, useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { DEVICE_SPEECH_PAUSE_EVENT } from "../lib/audioEvents";
import { getExperience, stories } from "../lib/content";
import { useIntroMusic } from "../lib/introMusicContext";
import { hasKeyboardModifier, isInteractiveTarget } from "../lib/keyboard";
import { usePlayer } from "../lib/playerContext";
import { PlaybackQueueContext } from "../lib/playbackQueueContext";
import type { PlaybackOrderMode, PlaybackQueueStatus, PlaybackQueueValue, PlaybackRepeatMode, SceneController } from "../lib/playbackQueueContext";

const ADVANCE_DELAY_MS = 1_200;
const SPEECH_START_TIMEOUT_MS = 8_000;

function routeStoryId(pathname: string): string | null {
  const match = pathname.match(/^\/stories\/([^/]+)\/?$/);
  if (!match) return null;
  try {
    return decodeURIComponent(match[1]);
  } catch {
    return match[1];
  }
}

/**
 * One opt-in queue for transitions, device narration, and recorded scenes.
 * Starting is always tied to a control; route changes and Stop cancel pending
 * advancement and invalidate transition callbacks.
 */
export function PlaybackQueueProvider({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const location = useLocation();
  const player = usePlayer();
  const music = useIntroMusic();
  const playerRef = useRef(player);
  const musicRef = useRef(music);
  const pathnameRef = useRef(location.pathname);
  // Retain the registered controller across Stop/handoff so a scene that stays
  // mounted can resume. Identity checks reject stale scenes; unregister clears it.
  const controllerRef = useRef<SceneController | null>(null);
  const advanceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const transitionRequestRef = useRef(0);
  const pausedTransitionRef = useRef(false);
  const transitionFinishRef = useRef<(() => void) | null>(null);
  const statusRef = useRef<PlaybackQueueStatus>("idle");
  const storyIdRef = useRef<string | null>(null);
  const sceneIndexRef = useRef(0);
  const orderModeRef = useRef<PlaybackOrderMode>("sequential");
  const shuffleBagRef = useRef<string[]>([]);
  const [status, setStatus] = useState<PlaybackQueueStatus>("idle");
  const [storyId, setStoryId] = useState<string | null>(null);
  const [sceneIndex, setSceneIndex] = useState(0);
  const [message, setMessage] = useState("");
  const [orderMode, setOrderModeState] = useState<PlaybackOrderMode>("sequential");
  const repeatModeRef = useRef<PlaybackRepeatMode>("off");
  const [repeatMode, setRepeatModeState] = useState<PlaybackRepeatMode>("off");

  useEffect(() => { playerRef.current = player; });
  useEffect(() => { musicRef.current = music; });
  useEffect(() => { pathnameRef.current = location.pathname; });

  const commitStatus = useCallback((next: PlaybackQueueStatus) => {
    statusRef.current = next;
    setStatus(next);
  }, []);

  const commitStory = useCallback((next: string | null) => {
    storyIdRef.current = next;
    setStoryId(next);
  }, []);

  const commitScene = useCallback((next: number) => {
    sceneIndexRef.current = next;
    setSceneIndex(next);
  }, []);

  const clearAdvanceTimer = useCallback(() => {
    if (advanceTimerRef.current !== null) {
      clearTimeout(advanceTimerRef.current);
      advanceTimerRef.current = null;
    }
  }, []);

  // A shuffled run is a shuffled bag of every other story, consumed as the
  // queue advances, so each story plays once before the collection ends.
  const buildShuffleBag = useCallback((excludeId: string | null) => {
    const pool = stories.map((story) => story.id).filter((id) => id !== excludeId);
    for (let index = pool.length - 1; index > 0; index -= 1) {
      const swap = Math.floor(Math.random() * (index + 1));
      [pool[index], pool[swap]] = [pool[swap], pool[index]];
    }
    shuffleBagRef.current = pool;
  }, []);

  const setOrderMode = useCallback((mode: PlaybackOrderMode) => {
    orderModeRef.current = mode;
    setOrderModeState(mode);
    if (mode === "shuffle") buildShuffleBag(storyIdRef.current);
    else shuffleBagRef.current = [];
    if (statusRef.current !== "idle") {
      setMessage(mode === "shuffle" ? "Shuffle on. The collection plays in a random order." : "Sequential order. The collection plays in story order.");
    }
  }, [buildShuffleBag]);

  const setRepeatMode = useCallback((mode: PlaybackRepeatMode) => {
    repeatModeRef.current = mode;
    setRepeatModeState(mode);
    if (statusRef.current !== "idle") {
      setMessage(mode === "one" ? "Repeating this story." : mode === "all" ? "Repeat on. The collection loops." : "Repeat off.");
    }
  }, []);

  /** Look at the next story without consuming it (used for the “Next:” hint). */
  const peekNextId = useCallback((): string | null => {
    const id = storyIdRef.current;
    if (!id) return null;
    if (repeatModeRef.current === "one") return id;
    if (orderModeRef.current === "shuffle") {
      const bagged = shuffleBagRef.current[0] || null;
      if (bagged) return bagged;
      if (repeatModeRef.current !== "all") return null;
      buildShuffleBag(id);
      return shuffleBagRef.current[0] || null;
    }
    const index = stories.findIndex((story) => story.id === id);
    const nextId = index >= 0 ? stories[index + 1]?.id || null : null;
    if (nextId) return nextId;
    return repeatModeRef.current === "all" ? stories[0]?.id || null : null;
  }, [buildShuffleBag]);

  /** Consume the next story for auto-advance or an explicit Next press. */
  const consumeNextId = useCallback((): string | null => {
    const id = storyIdRef.current;
    if (!id) return null;
    if (repeatModeRef.current === "one") return id;
    if (orderModeRef.current === "shuffle") {
      const bagged = shuffleBagRef.current.shift() || null;
      if (bagged) return bagged;
      if (repeatModeRef.current !== "all") return null;
      buildShuffleBag(id);
      return shuffleBagRef.current.shift() || null;
    }
    const index = stories.findIndex((story) => story.id === id);
    const nextId = index >= 0 ? stories[index + 1]?.id || null : null;
    if (nextId) return nextId;
    return repeatModeRef.current === "all" ? stories[0]?.id || null : null;
  }, [buildShuffleBag]);

  const stop = useCallback(() => {
    transitionRequestRef.current += 1;
    pausedTransitionRef.current = false;
    clearAdvanceTimer();
    commitStatus("idle");
    commitStory(null);
    commitScene(0);
    setMessage("");
    musicRef.current?.stopMusic();
    controllerRef.current?.pause();
    playerRef.current.clearStory();
  }, [clearAdvanceTimer, commitScene, commitStatus, commitStory]);

  const pause = useCallback(() => {
    const current = statusRef.current;
    if (current !== "playing" && current !== "transitioning") return;
    transitionRequestRef.current += 1;
    pausedTransitionRef.current = current === "transitioning";
    clearAdvanceTimer();
    if (current === "transitioning") musicRef.current?.cancelIntro();
    commitStatus("paused");
    setMessage(current === "transitioning" ? "Transition paused. Resume to replay it." : "Paused. Resume when you’re ready.");
    musicRef.current?.pauseBackground();
    const id = storyIdRef.current;
    if (id && getExperience(id)) controllerRef.current?.pause();
    else if (id && playerRef.current.storyId === id) playerRef.current.pause();
  }, [clearAdvanceTimer, commitStatus]);

  const startNarration = useCallback((id: string, nextScene: number, restart: boolean) => {
    if (statusRef.current !== "playing" || storyIdRef.current !== id || sceneIndexRef.current !== nextScene) return;
    if (getExperience(id)) {
      const controller = controllerRef.current;
      if (controller?.storyId === id && controller.sceneIndex === nextScene) controller.play(restart);
      // A newly routed scene registers and starts from its own effect. If the
      // browser blocks that handoff, syncScene pauses with a visible Resume.
    } else if (!playerRef.current.supported) {
      commitStatus("paused");
      setMessage("Narration is unavailable here. Read the story instead.");
      musicRef.current?.stopBackground();
    } else {
      playerRef.current.playStory(id, { restart, skipIntro: true });
    }
  }, [commitStatus]);

  const goToStory = useCallback((id: string, nextScene = 0, autoplay = true, withTransition = true) => {
    if (!stories.some((story) => story.id === id)) return;
    const request = ++transitionRequestRef.current;
    pausedTransitionRef.current = false;
    clearAdvanceTimer();
    musicRef.current?.stopMusic();

    // Commit the new identity before pausing the old scene so its pause event
    // cannot be mistaken for an ended scene in the new queue position.
    commitStory(id);
    commitScene(nextScene);
    controllerRef.current?.pause();
    playerRef.current.clearStory();

    const transition = autoplay && withTransition && Boolean(musicRef.current);
    commitStatus(autoplay ? (transition ? "transitioning" : "playing") : "paused");
    setMessage(autoplay ? (transition ? "Opening story…" : "Playing") : "Paused");
    const href = `/stories/${encodeURIComponent(id)}`;
    pathnameRef.current = href;
    if (location.pathname !== href) navigate(href);
    if (!autoplay) return;

    if (transition) {
      const finish = () => {
        transitionFinishRef.current = null;
        if (
          request !== transitionRequestRef.current || statusRef.current !== "transitioning" ||
          storyIdRef.current !== id || sceneIndexRef.current !== nextScene
        ) return;
        commitStatus("playing");
        setMessage("Playing");
        startNarration(id, nextScene, true);
      };
      transitionFinishRef.current = finish;
      const started = musicRef.current!.playTransition(id, finish, true);
      if (!started) {
        transitionFinishRef.current = null;
        commitStatus("playing");
        startNarration(id, nextScene, true);
      }
    } else {
      startNarration(id, nextScene, true);
    }
  }, [clearAdvanceTimer, commitScene, commitStatus, commitStory, location.pathname, navigate, startNarration]);

  const start = useCallback((id: string, nextScene = 0) => {
    // A fresh collection run always gets a fresh shuffled order.
    if (orderModeRef.current === "shuffle") buildShuffleBag(id);
    goToStory(id, nextScene, true, true);
  }, [buildShuffleBag, goToStory]);

  const resume = useCallback(() => {
    const id = storyIdRef.current;
    if (!id) return;
    if (statusRef.current === "ended" || statusRef.current === "idle" || pausedTransitionRef.current) {
      pausedTransitionRef.current = false;
      goToStory(id, sceneIndexRef.current, true, true);
      return;
    }
    transitionRequestRef.current += 1;
    clearAdvanceTimer();
    commitStatus("playing");
    setMessage("Playing");
    startNarration(id, sceneIndexRef.current, false);
  }, [clearAdvanceTimer, commitStatus, goToStory, startNarration]);

  const toggle = useCallback((id: string, nextScene = 0) => {
    if (storyIdRef.current === id && (statusRef.current === "playing" || statusRef.current === "transitioning")) pause();
    else if (storyIdRef.current === id && statusRef.current === "paused") resume();
    else start(id, nextScene);
  }, [pause, resume, start]);

  const restart = useCallback(() => {
    const id = storyIdRef.current;
    if (!id) return;
    transitionRequestRef.current += 1;
    pausedTransitionRef.current = false;
    clearAdvanceTimer();
    musicRef.current?.stopMusic();
    commitStatus("playing");
    setMessage("Playing");
    startNarration(id, sceneIndexRef.current, true);
  }, [clearAdvanceTimer, commitStatus, startNarration]);

  const selectScene = useCallback((id: string, nextScene: number) => {
    if (storyIdRef.current !== id || statusRef.current === "idle") return;
    const experience = getExperience(id);
    if (!experience) return;
    const bounded = Math.max(0, Math.min(nextScene, experience.scenes.length - 1));
    clearAdvanceTimer();
    if (statusRef.current === "transitioning") {
      transitionRequestRef.current += 1;
      musicRef.current?.cancelIntro();
      musicRef.current?.pauseBackground();
      commitStatus("paused");
      pausedTransitionRef.current = false;
    }
    commitScene(bounded);
    if (statusRef.current === "ended") commitStatus("paused");
    setMessage(statusRef.current === "playing" ? "Playing" : "Paused");
  }, [clearAdvanceTimer, commitScene, commitStatus]);

  const scheduleNextStory = useCallback(() => {
    clearAdvanceTimer();
    const id = storyIdRef.current;
    if (!id || statusRef.current !== "playing") return;
    const nextId = peekNextId();
    if (!nextId) {
      commitStatus("ended");
      setMessage(orderModeRef.current === "shuffle"
        ? "You’ve reached the end of the shuffled collection."
        : "You’ve reached the end of the collection.");
      musicRef.current?.pauseBackground();
      return;
    }
    const nextStory = stories.find((story) => story.id === nextId);
    setMessage(repeatModeRef.current === "one" && nextId === id
      ? "Repeating this story."
      : `Next: ${nextStory?.title.display || nextId}`);
    advanceTimerRef.current = setTimeout(() => {
      advanceTimerRef.current = null;
      if (statusRef.current !== "playing" || storyIdRef.current !== id) return;
      // Re-read the order at fire time: the mode may have changed while waiting.
      const targetId = consumeNextId();
      if (!targetId) return;
      goToStory(targetId, 0, true, true);
    }, ADVANCE_DELAY_MS);
  }, [clearAdvanceTimer, commitStatus, consumeNextId, goToStory, peekNextId]);

  const syncScene = useCallback((next: "playing" | "paused" | "ended" | "error", id: string, index: number, detail = "") => {
    if (statusRef.current === "idle" || statusRef.current === "transitioning" || storyIdRef.current !== id || sceneIndexRef.current !== index) return;
    if (next === "playing") {
      if (statusRef.current === "paused") commitStatus("playing");
      setMessage("Playing");
      return;
    }
    if (next === "error") {
      clearAdvanceTimer();
      commitStatus("paused");
      setMessage(detail || "Playback paused. Tap Resume to try again.");
      return;
    }
    if (next === "paused") {
      if (statusRef.current !== "playing") return;
      clearAdvanceTimer();
      commitStatus("paused");
      setMessage("Paused. Resume when you’re ready.");
      return;
    }
    if (statusRef.current !== "playing") return;
    const experience = getExperience(id);
    if (experience && index + 1 < experience.scenes.length) {
      commitScene(index + 1);
      setMessage("Next scene");
      return;
    }
    scheduleNextStory();
  }, [clearAdvanceTimer, commitScene, commitStatus, scheduleNextStory]);

  const next = useCallback(() => {
    const id = storyIdRef.current;
    if (!id || statusRef.current === "idle") return;
    const experience = getExperience(id);
    if (experience && sceneIndexRef.current + 1 < experience.scenes.length) {
      selectScene(id, sceneIndexRef.current + 1);
      return;
    }
    const targetId = consumeNextId();
    if (!targetId) return;
    const shouldPlay = statusRef.current === "playing" || statusRef.current === "transitioning";
    goToStory(targetId, 0, shouldPlay, shouldPlay);
  }, [consumeNextId, goToStory, selectScene]);

  // Previous always steps back in canonical story order, even while shuffled.
  const previous = useCallback(() => {
    const id = storyIdRef.current;
    if (!id || statusRef.current === "idle") return;
    if (getExperience(id) && sceneIndexRef.current > 0) {
      selectScene(id, sceneIndexRef.current - 1);
      return;
    }
    const index = stories.findIndex((story) => story.id === id);
    const target = index > 0 ? stories[index - 1] : undefined;
    const shouldPlay = statusRef.current === "playing" || statusRef.current === "transitioning";
    if (target) goToStory(target.id, 0, shouldPlay, shouldPlay);
  }, [goToStory, selectScene]);

  const registerScene = useCallback((controller: SceneController) => {
    controllerRef.current = controller;
    return () => {
      if (controllerRef.current === controller) controllerRef.current = null;
    };
  }, []);

  // Device narration reports completion through the shared player. Recorded
  // scenes use syncScene instead; the two paths never race. The advance is
  // deferred a tick so this effect only synchronizes with the external player
  // state and the queue updates from the timer, not from inside the effect.
  useEffect(() => {
    const id = storyId;
    if (status !== "playing" || !id || getExperience(id)) return;
    if (player.storyId !== id || player.state !== "ended") return;
    const handle = window.setTimeout(() => scheduleNextStory(), 0);
    return () => window.clearTimeout(handle);
  }, [player.state, player.storyId, scheduleNextStory, status, storyId]);

  useEffect(() => {
    const onDevicePause = (event: Event) => {
      const id = storyIdRef.current;
      if (statusRef.current !== "playing" || !id || getExperience(id)) return;
      transitionRequestRef.current += 1;
      clearAdvanceTimer();
      commitStatus("paused");
      setMessage((event as CustomEvent<string>).detail || "Playback paused. Resume when you’re ready.");
    };
    window.addEventListener(DEVICE_SPEECH_PAUSE_EVENT, onDevicePause);
    return () => window.removeEventListener(DEVICE_SPEECH_PAUSE_EVENT, onDevicePause);
  }, [clearAdvanceTimer, commitStatus]);

  // Some browsers neither throw nor fire an error when speech is blocked. If
  // no real onstart arrives, cancel the pending utterance and offer Resume.
  useEffect(() => {
    const id = storyId;
    if (status !== "playing" || !id || getExperience(id) || player.storyId !== id || player.state !== "playing" || !player.message.startsWith("Preparing device narration")) return;
    const timer = setTimeout(() => {
      const current = playerRef.current;
      if (statusRef.current !== "playing" || storyIdRef.current !== id || current.storyId !== id || current.state !== "playing" || !current.message.startsWith("Preparing device narration")) return;
      current.pause();
      commitStatus("paused");
      setMessage("Narration did not start. Tap Resume to try again.");
    }, SPEECH_START_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, [commitStatus, player.message, player.state, player.storyId, status, storyId]);

  // Capture shortcuts only for an active queue, before the legacy manual
  // player sees them. Interactive controls retain their native keyboard behavior.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (statusRef.current === "idle" || event.defaultPrevented || event.repeat || hasKeyboardModifier(event) || isInteractiveTarget(event.target)) return;
      const id = storyIdRef.current;
      if (!id) return;
      const key = event.key.toLowerCase();
      const playKey = event.code === "Space" || event.key === " " || key === "k";
      const illustrated = Boolean(getExperience(id));
      if (playKey) {
        event.preventDefault();
        event.stopImmediatePropagation();
        if (statusRef.current === "playing" || statusRef.current === "transitioning") pause();
        else resume();
        return;
      }
      if (key === "escape") {
        event.preventDefault();
        event.stopImmediatePropagation();
        stop();
        return;
      }
      if (key === "r") {
        event.preventDefault();
        event.stopImmediatePropagation();
        if (illustrated) restart();
        else if (statusRef.current === "playing") playerRef.current.replaySentence();
        else resume();
        return;
      }
      if (key === "arrowright" || key === "l" || key === "arrowleft" || key === "j") {
        event.preventDefault();
        event.stopImmediatePropagation();
        const forward = key === "arrowright" || key === "l";
        if (illustrated) {
          if (forward) next();
          else previous();
        } else {
          if (statusRef.current === "paused") resume();
          if (forward) playerRef.current.nextSentence();
          else playerRef.current.previousSentence();
        }
        return;
      }
    };
    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, [commitStatus, next, pause, previous, restart, resume, stop]);

  // Hidden pages pause the whole opted-in queue, including a pending sting.
  // Returning to the page never resumes sound without a fresh user action.
  useEffect(() => {
    const onVisibilityChange = () => {
      if (document.hidden && statusRef.current !== "idle") pause();
    };
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => document.removeEventListener("visibilitychange", onVisibilityChange);
  }, [pause]);

  // Landing on a different story route cancels continuous play; leaving the
  // story routes entirely keeps the queue running behind the NowPlayingBar.
  useEffect(() => {
    const routeId = routeStoryId(location.pathname);
    if (!routeId) {
      // The music provider drops a pending transition when the route leaves
      // the story, so hand off to narration before that cancel lands.
      if (statusRef.current === "transitioning") transitionFinishRef.current?.();
      return;
    }
    if (statusRef.current !== "idle" && storyIdRef.current && routeId !== storyIdRef.current) stop();
  }, [location.pathname, stop]);

  useEffect(() => () => {
    transitionRequestRef.current += 1;
    clearAdvanceTimer();
  }, [clearAdvanceTimer]);

  const value: PlaybackQueueValue = {
    status, storyId, sceneIndex, message, orderMode, setOrderMode, repeatMode, setRepeatMode,
    start, toggle, pause, resume, restart, stop, next, previous,
    selectScene, syncScene, registerScene,
  };

  return <PlaybackQueueContext.Provider value={value}>{children}</PlaybackQueueContext.Provider>;
}

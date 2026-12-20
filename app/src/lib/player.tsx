import React, { useCallback, useEffect, useRef, useState } from "react";
import { stories } from "./content";
import { announceDeviceSpeechPause, announceDeviceSpeechStart, INTRO_MUSIC_START_EVENT, SCENE_AUDIO_START_EVENT } from "./audioEvents";
import { speakStoryTitle } from "./storyTitle";
import { hasKeyboardModifier, isInteractiveTarget } from "./keyboard";
import { useIntroMusic } from "./introMusicContext";
import { getNarrationLanguage, getNarrationText, splitNarrationText } from "./narrationText";
import type { NarrationChunk } from "./narrationText";
import { PlayerContext } from "./playerContext";
import type { PlayerContextValue, PlayerState, PlayStoryOptions, ReaderMode } from "./playerContext";

const SETTINGS_KEY = "tolstoy.reader.settings.v1";
const DEFAULT_RATE = 0.95;

type SavedSettings = {
  voiceURI: string;
  rate: number;
  highlight: boolean;
  sleepMinutes: number;
};

type PlayerActions = Pick<
  PlayerContextValue,
  "playStory" | "pause" | "replaySentence" | "nextSentence" | "previousSentence"
>;

function validRate(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0.5 && value <= 2;
}

function validSleepMinutes(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 && value <= 180;
}

function readSettings(): Partial<SavedSettings> {
  if (typeof window === "undefined") return {};
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(SETTINGS_KEY) || "{}");
    if (!parsed || typeof parsed !== "object") return {};
    const value = parsed as Record<string, unknown>;
    return {
      ...(typeof value.voiceURI === "string" ? { voiceURI: value.voiceURI } : {}),
      ...(validRate(value.rate) ? { rate: value.rate } : {}),
      ...(typeof value.highlight === "boolean" ? { highlight: value.highlight } : {}),
      ...(validSleepMinutes(value.sleepMinutes) ? { sleepMinutes: Math.round(value.sleepMinutes) } : {}),
    };
  } catch {
    return {};
  }
}

function isPlayKey(event: KeyboardEvent): boolean {
  return event.code === "Space" || event.key === " " || event.key.toLowerCase() === "k";
}

export function PlayerProvider({ children }: { children: React.ReactNode }) {
  const intro = useIntroMusic();
  const supported = typeof window !== "undefined" && "speechSynthesis" in window;
  const synth = supported ? window.speechSynthesis : null;
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [voiceURI, setVoiceURI] = useState("");
  const [rate, setRate] = useState(DEFAULT_RATE);
  const [mode, setMode] = useState<ReaderMode>("listen");
  const [highlight, setHighlight] = useState(true);
  const [sleepMinutes, setSleepMinutes] = useState(0);
  const [sleepRemaining, setSleepRemaining] = useState<number | null>(null);
  const [settingsReady, setSettingsReady] = useState(false);
  const [storyId, setStoryId] = useState<string | null>(null);
  const [chunks, setChunks] = useState<NarrationChunk[]>([]);
  const [cursor, setCursor] = useState(0);
  const [wordCursor, setWordCursor] = useState<number | null>(null);
  const [state, setState] = useState<PlayerState>("idle");
  const [message, setMessage] = useState("");
  const [fullTransportCount, setFullTransportCount] = useState(0);

  const gen = useRef(0);
  const introRef = useRef(intro);
  const storyIdRef = useRef<string | null>(null);
  const stateRef = useRef<PlayerState>("idle");
  const cursorRef = useRef(0);
  const wordCursorRef = useRef<number | null>(null);
  const chunksRef = useRef<NarrationChunk[]>([]);
  const voicesRef = useRef<SpeechSynthesisVoice[]>([]);
  const voiceURIRef = useRef("");
  const rateRef = useRef(DEFAULT_RATE);
  const sleepMinutesRef = useRef(0);
  const sleepRemainingRef = useRef<number | null>(null);
  const sleepEndsAtRef = useRef<number | null>(null);
  const pauseRef = useRef<(message?: string) => void>(() => {});
  const actionsRef = useRef<PlayerActions | null>(null);

  function changeState(next: PlayerState) {
    stateRef.current = next;
    setState(next);
  }

  function changeCursor(next: number) {
    cursorRef.current = next;
    setCursor(next);
  }

  function changeWordCursor(next: number | null) {
    wordCursorRef.current = next;
    setWordCursor(next);
  }

  function changeChunks(next: NarrationChunk[]) {
    chunksRef.current = next;
    setChunks(next);
  }

  function updateVoiceURI(value: string) {
    voiceURIRef.current = value;
    setVoiceURI(value);
  }

  function updateRate(value: number) {
    if (!validRate(value)) return;
    rateRef.current = value;
    setRate(value);
  }

  function clearSleepTimer() {
    sleepEndsAtRef.current = null;
    sleepRemainingRef.current = null;
    setSleepRemaining(null);
  }

  function armSleepTimer(minutes: number, announce = true) {
    const duration = Math.max(1, Math.round(minutes));
    sleepMinutesRef.current = duration;
    setSleepMinutes(duration);
    sleepEndsAtRef.current = Date.now() + duration * 60_000;
    sleepRemainingRef.current = duration * 60;
    setSleepRemaining(duration * 60);
    if (announce) setMessage(`Sleep timer set for ${duration} minutes.`);
  }

  function updateSleepMinutes(value: number) {
    if (!validSleepMinutes(value)) return;
    const minutes = Math.round(value);
    sleepMinutesRef.current = minutes;
    setSleepMinutes(minutes);
    if (minutes === 0) {
      clearSleepTimer();
      setMessage("Sleep timer off.");
    } else {
      armSleepTimer(minutes);
    }
  }

  // Load saved preferences after hydration; the timer itself is re-armed on play.
  // Defer the external-storage read so the first client render matches SSR.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      const saved = readSettings();
      if (saved.voiceURI !== undefined) updateVoiceURI(saved.voiceURI);
      if (saved.rate !== undefined) updateRate(saved.rate);
      if (saved.highlight !== undefined) setHighlight(saved.highlight);
      if (saved.sleepMinutes !== undefined) {
        sleepMinutesRef.current = saved.sleepMinutes;
        setSleepMinutes(saved.sleepMinutes);
      }
      setSettingsReady(true);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!settingsReady || typeof window === "undefined") return;
    const settings: SavedSettings = { voiceURI, rate, highlight, sleepMinutes };
    try {
      window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    } catch {
      // Privacy modes can disable storage; playback still works without it.
    }
  }, [settingsReady, voiceURI, rate, highlight, sleepMinutes]);

  useEffect(() => { introRef.current = intro; });
  useEffect(() => { storyIdRef.current = storyId; }, [storyId]);
  useEffect(() => { stateRef.current = state; }, [state]);
  useEffect(() => { cursorRef.current = cursor; }, [cursor]);
  useEffect(() => { wordCursorRef.current = wordCursor; }, [wordCursor]);
  useEffect(() => { chunksRef.current = chunks; }, [chunks]);
  useEffect(() => { voicesRef.current = voices; }, [voices]);
  useEffect(() => { voiceURIRef.current = voiceURI; }, [voiceURI]);
  useEffect(() => { rateRef.current = rate; }, [rate]);
  useEffect(() => { sleepMinutesRef.current = sleepMinutes; }, [sleepMinutes]);
  useEffect(() => { sleepRemainingRef.current = sleepRemaining; }, [sleepRemaining]);

  useEffect(() => {
    if (!synth) return;
    const load = () => setVoices(synth.getVoices());
    load();
    synth.addEventListener("voiceschanged", load);
    return () => synth.removeEventListener("voiceschanged", load);
  }, [synth]);

  useEffect(() => {
    if (!synth) return;
    const stopForSceneAudio = () => {
      gen.current++;
      clearSleepTimer();
      synth.cancel();
      changeState("idle");
      changeCursor(0);
      changeWordCursor(null);
      setMessage("Device narration stopped so scene audio can play.");
    };
    const pauseForIntro = () => {
      if (stateRef.current !== "playing") return;
      gen.current++;
      synth.cancel();
      changeState("paused");
      setMessage("Narration paused while the dramatic intro plays.");
    };
    window.addEventListener(SCENE_AUDIO_START_EVENT, stopForSceneAudio);
    window.addEventListener(INTRO_MUSIC_START_EVENT, pauseForIntro);
    return () => {
      window.removeEventListener(SCENE_AUDIO_START_EVENT, stopForSceneAudio);
      window.removeEventListener(INTRO_MUSIC_START_EVENT, pauseForIntro);
    };
  }, [synth]);

  useEffect(() => () => {
    gen.current++;
    synth?.cancel();
  }, [synth]);

  const sleepTimerActive = sleepRemaining !== null;
  useEffect(() => {
    if (!sleepTimerActive) return;
    const tick = () => {
      const endsAt = sleepEndsAtRef.current;
      if (endsAt === null) return;
      const remaining = Math.max(0, Math.ceil((endsAt - Date.now()) / 1000));
      sleepRemainingRef.current = remaining;
      setSleepRemaining(remaining);
      if (remaining > 0) return;
      sleepEndsAtRef.current = null;
      sleepRemainingRef.current = null;
      sleepMinutesRef.current = 0;
      setSleepRemaining(null);
      setSleepMinutes(0);
      pauseRef.current("Sleep timer ended. Narration paused.");
    };
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [sleepTimerActive]);

  useEffect(() => { pauseRef.current = pauseWithMessage; });
  useEffect(() => {
    actionsRef.current = { playStory, pause, replaySentence, nextSentence, previousSentence };
  });

  // Global shortcuts control the mini-player while browsing. Editable and
  // interactive targets keep their native keyboard behavior.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.repeat || hasKeyboardModifier(event) || isInteractiveTarget(event.target)) return;
      const id = storyIdRef.current;
      const actions = actionsRef.current;
      if (!id || !actions) return;
      const key = event.key.toLowerCase();
      if (isPlayKey(event)) {
        event.preventDefault();
        if (stateRef.current === "playing") actions.pause();
        else actions.playStory(id);
      } else if (key === "arrowright" || key === "l") {
        event.preventDefault();
        actions.nextSentence();
      } else if (key === "arrowleft" || key === "j") {
        event.preventDefault();
        actions.previousSentence();
      } else if (key === "r") {
        event.preventDefault();
        actions.replaySentence();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  function matchingFor(lang: string) {
    return voicesRef.current.filter((voice) => voice.lang.toLowerCase().startsWith(lang.toLowerCase()));
  }

  function pickVoice(lang: string) {
    const matching = matchingFor(lang);
    return voicesRef.current.find((voice) =>
      voice.voiceURI === voiceURIRef.current && voice.lang.toLowerCase().startsWith(lang.toLowerCase())
    ) || matching[0];
  }

  function finishStory(ch: NarrationChunk[], token: number) {
    if (token !== gen.current) return;
    changeState("ended");
    changeCursor(ch.length);
    introRef.current?.pauseBackground();
    setMessage("Finished reading.");
  }

  function speakFrom(id: string, ch: NarrationChunk[], index: number, token: number) {
    if (!synth || token !== gen.current) return;
    if (index >= ch.length) {
      finishStory(ch, token);
      return;
    }
    const lang = getNarrationLanguage(id);
    const utterance = new SpeechSynthesisUtterance(ch[index].text);
    utterance.lang = lang === "hi" ? "hi-IN" : "en-US";
    utterance.rate = rateRef.current;
    const voice = pickVoice(lang);
    if (voice) utterance.voice = voice;
    utterance.onstart = () => {
      if (token !== gen.current) return;
      changeCursor(index);
      changeWordCursor(null);
      changeState("playing");
      setMessage(voice ? `Reading with ${voice.name}.` : "Reading with the device default voice.");
    };
    utterance.onboundary = (event) => {
      if (token !== gen.current || !Number.isFinite(event.charIndex)) return;
      // Boundary events are optional in device voices. When supplied, they
      // give us a real character offset rather than a timer-based guess.
      changeWordCursor(Math.max(0, event.charIndex));
    };
    utterance.onend = () => {
      if (token !== gen.current) return;
      const next = index + 1;
      changeCursor(next);
      changeWordCursor(null);
      if (next >= ch.length) finishStory(ch, token);
      else speakFrom(id, ch, next, token);
    };
    utterance.onerror = (event) => {
      if (token !== gen.current) return;
      const message = `Audio could not continue (${event.error || "error"}). Resume to retry this sentence.`;
      changeState("paused");
      setMessage(message);
      announceDeviceSpeechPause(message);
    };
    changeCursor(index);
    try {
      synth.speak(utterance);
    } catch {
      changeState("paused");
      setMessage("Audio could not start. Resume to retry this sentence.");
    }
  }

  function playStoryDirect(id: string, opts?: PlayStoryOptions) {
    if (!synth) {
      setMessage("Device narration is not supported in this browser.");
      return;
    }
    const same = storyIdRef.current === id;
    const nextChunks = same && chunksRef.current.length
      ? chunksRef.current
      : splitNarrationText(getNarrationText(id));
    if (!nextChunks.length) {
      setMessage("There is no text to read for this record.");
      return;
    }
    const previousState = stateRef.current;
    const requested = opts?.startAt ?? (opts?.restart ? 0 : same && previousState !== "ended" ? cursorRef.current : 0);
    const startAt = Math.max(0, Math.min(requested, nextChunks.length - 1));
    // A story that starts from its first sentence opens with its title and
    // writer in audio. Resuming mid-story, seeking, or replaying a sentence
    // never repeats the title card.
    const announceTitle = startAt === 0 && (Boolean(opts?.restart) || !same || previousState === "ended" || previousState === "idle");
    gen.current++;
    synth.cancel();
    announceDeviceSpeechStart();
    introRef.current?.startBackground(id);
    storyIdRef.current = id;
    setStoryId(id);
    changeChunks(nextChunks);
    changeCursor(startAt);
    changeWordCursor(null);
    changeState("playing");
    setMessage("Preparing device narration…");
    if (sleepMinutesRef.current > 0 && sleepRemainingRef.current === null) {
      armSleepTimer(sleepMinutesRef.current, false);
    }
    const token = gen.current;
    const lang = getNarrationLanguage(id);
    const voice = pickVoice(lang);
    const startContent = () => {
      if (token !== gen.current) return;
      speakFrom(id, nextChunks, startAt, token);
    };
    if (announceTitle) {
      // The title card speaks first; a failed or cancelled title never blocks
      // the story itself. onComplete runs synchronously from the utterance
      // callbacks so the first sentence follows without a microtask hop.
      void speakStoryTitle(id, {
        lang,
        rate: rateRef.current,
        voice,
        isActive: () => token === gen.current,
        onStart: () => {
          if (token !== gen.current) return;
          changeState("playing");
          setMessage(voice ? `Reading with ${voice.name}.` : "Reading with the device default voice.");
        },
        onComplete: () => startContent(),
      });
    } else {
      startContent();
    }
  }

  /** All user-facing device playback entries share the route's intro provider. */
  function playStory(id: string, opts?: PlayStoryOptions) {
    const currentIntro = introRef.current;
    if (opts?.skipIntro || !currentIntro || currentIntro.storyId !== id) {
      playStoryDirect(id, opts);
      return;
    }
    if (currentIntro.isPlaying) {
      currentIntro.cancelIntro();
      return;
    }
    if (!currentIntro.hasPlayed) {
      currentIntro.playIntro(() => playStoryDirect(id, opts));
      return;
    }
    playStoryDirect(id, opts);
  }

  function cancelPendingIntro(id: string | null) {
    const currentIntro = introRef.current;
    if (id && currentIntro?.isPlaying && (currentIntro.storyId === id || currentIntro.transitionStoryId === id)) {
      currentIntro.cancelIntro();
    }
  }

  function pauseWithMessage(note?: string) {
    cancelPendingIntro(storyIdRef.current);
    introRef.current?.pauseBackground();
    if (!synth) return;
    gen.current++;
    synth.cancel();
    changeState("paused");
    const message = note || "Paused. Resume restarts this sentence.";
    setMessage(message);
    announceDeviceSpeechPause(message);
  }

  function pause() {
    pauseWithMessage();
  }

  const registerFullTransport = useCallback(() => {
    setFullTransportCount((count) => count + 1);
    return () => setFullTransportCount((count) => Math.max(0, count - 1));
  }, []);

  function resume() {
    const id = storyIdRef.current;
    if (id) playStory(id);
  }

  function stop() {
    cancelPendingIntro(storyIdRef.current);
    introRef.current?.stopMusic();
    gen.current++;
    clearSleepTimer();
    synth?.cancel();
    changeState("idle");
    changeCursor(0);
    changeWordCursor(null);
    setMessage("Stopped.");
  }

  /** Move the shared reader position without requiring a mode remount. */
  function seekStory(id: string, index: number) {
    const same = storyIdRef.current === id;
    const nextChunks = same && chunksRef.current.length
      ? chunksRef.current
      : splitNarrationText(getNarrationText(id));
    if (!nextChunks.length) return;
    const next = Math.max(0, Math.min(Math.round(index), nextChunks.length - 1));
    const wasPlaying = same && stateRef.current === "playing";
    storyIdRef.current = id;
    setStoryId(id);
    changeChunks(nextChunks);
    changeCursor(next);
    changeWordCursor(null);
    if (wasPlaying) {
      playStory(id, { startAt: next, skipIntro: true });
    } else {
      gen.current++;
      synth?.cancel();
      changeState(same && stateRef.current === "paused" ? "paused" : "idle");
      setMessage(`Position set to sentence ${next + 1} of ${nextChunks.length}.`);
    }
  }

  /** Leave a story route without letting its device voice follow the user. */
  function clearStory() {
    cancelPendingIntro(storyIdRef.current);
    introRef.current?.stopMusic();
    gen.current++;
    clearSleepTimer();
    synth?.cancel();
    storyIdRef.current = null;
    setStoryId(null);
    changeChunks([]);
    changeCursor(0);
    changeWordCursor(null);
    changeState("idle");
    setMessage("");
  }

  function restart() {
    const id = storyIdRef.current;
    if (id) playStory(id, { restart: true });
  }

  function replaySentence() {
    const id = storyIdRef.current;
    const currentChunks = chunksRef.current;
    if (!id || !currentChunks.length) return;
    const index = Math.max(0, Math.min(cursorRef.current, currentChunks.length - 1));
    playStory(id, { startAt: index, skipIntro: true });
  }

  function nextSentence() {
    const id = storyIdRef.current;
    const currentChunks = chunksRef.current;
    if (!id || !currentChunks.length || cursorRef.current >= currentChunks.length - 1) return;
    playStory(id, { startAt: cursorRef.current + 1, skipIntro: true });
  }

  function previousSentence() {
    const id = storyIdRef.current;
    const currentChunks = chunksRef.current;
    if (!id || !currentChunks.length) return;
    playStory(id, { startAt: Math.max(0, cursorRef.current - 1), skipIntro: true });
  }

  function nextStory() {
    const id = storyIdRef.current;
    if (!id) return;
    const index = stories.findIndex((story) => story.id === id);
    const next = stories[index + 1];
    if (next) playStory(next.id, { restart: true });
  }

  function prevStory() {
    const id = storyIdRef.current;
    if (!id) return;
    const index = stories.findIndex((story) => story.id === id);
    const previous = stories[index - 1];
    if (previous) playStory(previous.id, { restart: true });
  }

  const percent = chunks.length
    ? Math.min(100, Math.round((Math.min(cursor, chunks.length) / chunks.length) * 100))
    : 0;
  const value: PlayerContextValue = {
    supported, storyId, state, mode, setMode, cursor, wordCursor, chunks, voices, voiceURI, setVoiceURI: updateVoiceURI,
    rate, setRate: updateRate, highlight, setHighlight,
    sleepMinutes, sleepRemaining, setSleepMinutes: updateSleepMinutes, message,
    playStory, seekStory, clearStory, pause, resume, stop, restart, replaySentence, nextSentence, previousSentence,
    nextStory, prevStory, percent, fullTransport: fullTransportCount > 0, registerFullTransport,
  };
  return <PlayerContext.Provider value={value}>{children}</PlayerContext.Provider>;
}

import React, { useEffect, useRef, useState } from "react";
import { stories } from "./content";
import { announceDeviceSpeechStart, SCENE_AUDIO_START_EVENT } from "./audioEvents";
import { hasKeyboardModifier, isInteractiveTarget } from "./keyboard";
import { getNarrationLanguage, getNarrationText, splitNarrationText } from "./narrationText";
import type { NarrationChunk } from "./narrationText";
import { PlayerContext } from "./playerContext";
import type { PlayerContextValue, PlayerState, PlayStoryOptions } from "./playerContext";

const SETTINGS_KEY = "tolstoy.reader.settings.v1";
const DEFAULT_RATE = 0.95;

type SavedSettings = {
  voiceURI: string;
  rate: number;
  highlight: boolean;
  autoNext: boolean;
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
      ...(typeof value.autoNext === "boolean" ? { autoNext: value.autoNext } : {}),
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
  const supported = typeof window !== "undefined" && "speechSynthesis" in window;
  const synth = supported ? window.speechSynthesis : null;
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [voiceURI, setVoiceURI] = useState("");
  const [rate, setRate] = useState(DEFAULT_RATE);
  const [highlight, setHighlight] = useState(true);
  const [autoNext, setAutoNext] = useState(false);
  const [sleepMinutes, setSleepMinutes] = useState(0);
  const [sleepRemaining, setSleepRemaining] = useState<number | null>(null);
  const [settingsReady, setSettingsReady] = useState(false);
  const [storyId, setStoryId] = useState<string | null>(null);
  const [chunks, setChunks] = useState<NarrationChunk[]>([]);
  const [cursor, setCursor] = useState(0);
  const [state, setState] = useState<PlayerState>("idle");
  const [message, setMessage] = useState("");

  const gen = useRef(0);
  const storyIdRef = useRef<string | null>(null);
  const stateRef = useRef<PlayerState>("idle");
  const cursorRef = useRef(0);
  const chunksRef = useRef<NarrationChunk[]>([]);
  const voicesRef = useRef<SpeechSynthesisVoice[]>([]);
  const voiceURIRef = useRef("");
  const rateRef = useRef(DEFAULT_RATE);
  const autoNextRef = useRef(false);
  const sleepMinutesRef = useRef(0);
  const sleepRemainingRef = useRef<number | null>(null);
  const sleepEndsAtRef = useRef<number | null>(null);
  const autoNextTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pauseRef = useRef<() => void>(() => {});
  const actionsRef = useRef<PlayerActions | null>(null);

  function changeState(next: PlayerState) {
    stateRef.current = next;
    setState(next);
  }

  function changeCursor(next: number) {
    cursorRef.current = next;
    setCursor(next);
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

  function updateAutoNext(value: boolean) {
    autoNextRef.current = value;
    setAutoNext(value);
  }

  function clearAutoNextTimer() {
    if (autoNextTimerRef.current !== null) {
      clearTimeout(autoNextTimerRef.current);
      autoNextTimerRef.current = null;
    }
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
      if (saved.autoNext !== undefined) updateAutoNext(saved.autoNext);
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
    const settings: SavedSettings = { voiceURI, rate, highlight, autoNext, sleepMinutes };
    try {
      window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    } catch {
      // Privacy modes can disable storage; playback still works without it.
    }
  }, [settingsReady, voiceURI, rate, highlight, autoNext, sleepMinutes]);

  useEffect(() => { storyIdRef.current = storyId; }, [storyId]);
  useEffect(() => { stateRef.current = state; }, [state]);
  useEffect(() => { cursorRef.current = cursor; }, [cursor]);
  useEffect(() => { chunksRef.current = chunks; }, [chunks]);
  useEffect(() => { voicesRef.current = voices; }, [voices]);
  useEffect(() => { voiceURIRef.current = voiceURI; }, [voiceURI]);
  useEffect(() => { rateRef.current = rate; }, [rate]);
  useEffect(() => { autoNextRef.current = autoNext; }, [autoNext]);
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
      clearAutoNextTimer();
      clearSleepTimer();
      synth.cancel();
      changeState("idle");
      changeCursor(0);
      setMessage("Device narration stopped so scene audio can play.");
    };
    window.addEventListener(SCENE_AUDIO_START_EVENT, stopForSceneAudio);
    return () => window.removeEventListener(SCENE_AUDIO_START_EVENT, stopForSceneAudio);
  }, [synth]);

  useEffect(() => () => {
    gen.current++;
    if (autoNextTimerRef.current !== null) clearTimeout(autoNextTimerRef.current);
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
      pauseRef.current();
      setMessage("Sleep timer ended. Narration paused.");
    };
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [sleepTimerActive]);

  useEffect(() => { pauseRef.current = pause; });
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

  function finishStory(id: string, ch: NarrationChunk[], token: number) {
    if (token !== gen.current) return;
    changeState("ended");
    changeCursor(ch.length);
    setMessage("Finished reading.");
    if (!autoNextRef.current) return;
    const index = stories.findIndex((story) => story.id === id);
    const next = stories[index + 1];
    if (!next) return;
    autoNextTimerRef.current = setTimeout(() => {
      autoNextTimerRef.current = null;
      if (gen.current === token) playStory(next.id, { restart: true });
    }, 350);
  }

  function speakFrom(id: string, ch: NarrationChunk[], index: number, token: number) {
    if (!synth || token !== gen.current) return;
    if (index >= ch.length) {
      finishStory(id, ch, token);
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
      changeState("playing");
      setMessage(voice ? `Reading with ${voice.name}.` : "Reading with the device default voice.");
    };
    utterance.onend = () => {
      if (token !== gen.current) return;
      const next = index + 1;
      changeCursor(next);
      if (next >= ch.length) finishStory(id, ch, token);
      else speakFrom(id, ch, next, token);
    };
    utterance.onerror = (event) => {
      if (token !== gen.current) return;
      changeState("paused");
      setMessage(`Audio could not continue (${event.error || "error"}). Resume to retry this sentence.`);
    };
    changeCursor(index);
    try {
      synth.speak(utterance);
    } catch {
      changeState("paused");
      setMessage("Audio could not start. Resume to retry this sentence.");
    }
  }

  function playStory(id: string, opts?: PlayStoryOptions) {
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
    const requested = opts?.startAt ?? (opts?.restart ? 0 : same && stateRef.current !== "ended" ? cursorRef.current : 0);
    const startAt = Math.max(0, Math.min(requested, nextChunks.length - 1));
    clearAutoNextTimer();
    gen.current++;
    synth.cancel();
    announceDeviceSpeechStart();
    storyIdRef.current = id;
    setStoryId(id);
    changeChunks(nextChunks);
    changeCursor(startAt);
    changeState("playing");
    setMessage("Preparing device narration…");
    if (sleepMinutesRef.current > 0 && sleepRemainingRef.current === null) {
      armSleepTimer(sleepMinutesRef.current, false);
    }
    speakFrom(id, nextChunks, startAt, gen.current);
  }

  function pause() {
    if (!synth) return;
    gen.current++;
    clearAutoNextTimer();
    synth.cancel();
    changeState("paused");
    setMessage("Paused. Resume restarts this sentence.");
  }

  function resume() {
    const id = storyIdRef.current;
    if (id) playStory(id);
  }

  function stop() {
    gen.current++;
    clearAutoNextTimer();
    clearSleepTimer();
    synth?.cancel();
    changeState("idle");
    changeCursor(0);
    setMessage("Stopped.");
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
    playStory(id, { startAt: index });
  }

  function nextSentence() {
    const id = storyIdRef.current;
    const currentChunks = chunksRef.current;
    if (!id || !currentChunks.length || cursorRef.current >= currentChunks.length - 1) return;
    playStory(id, { startAt: cursorRef.current + 1 });
  }

  function previousSentence() {
    const id = storyIdRef.current;
    const currentChunks = chunksRef.current;
    if (!id || !currentChunks.length) return;
    playStory(id, { startAt: Math.max(0, cursorRef.current - 1) });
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
    supported, storyId, state, cursor, chunks, voices, voiceURI, setVoiceURI: updateVoiceURI,
    rate, setRate: updateRate, highlight, setHighlight, autoNext, setAutoNext: updateAutoNext,
    sleepMinutes, sleepRemaining, setSleepMinutes: updateSleepMinutes, message,
    playStory, pause, resume, stop, restart, replaySentence, nextSentence, previousSentence,
    nextStory, prevStory, percent,
  };
  return <PlayerContext.Provider value={value}>{children}</PlayerContext.Provider>;
}

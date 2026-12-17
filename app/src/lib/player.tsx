import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";
import { stories, getDemo } from "./content";

type State = "idle" | "playing" | "paused" | "ended";
type Ctx = {
  supported: boolean;
  storyId: string | null;
  state: State;
  cursor: number;
  chunks: string[];
  voices: SpeechSynthesisVoice[];
  voiceURI: string; setVoiceURI: (v: string) => void;
  rate: number; setRate: (n: number) => void;
  highlight: boolean; setHighlight: (v: boolean) => void;
  autoNext: boolean; setAutoNext: (v: boolean) => void;
  message: string;
  playStory: (id: string, opts?: { restart?: boolean }) => void;
  pause: () => void;
  resume: () => void;
  stop: () => void;
  restart: () => void;
  nextStory: () => void;
  prevStory: () => void;
  percent: number;
};

const PlayerCtx = createContext<Ctx | null>(null);
export function usePlayer() { const v = useContext(PlayerCtx); if (!v) throw new Error("PlayerProvider missing"); return v; }

function splitText(text: string): string[] {
  const sentences = text.match(/[^.!?।\n]+[.!?।]*/g) || [text];
  const out: string[] = [];
  for (const sentence of sentences) {
    let s = sentence.replace(/\s+/g, " ").trim();
    while (s.length > 180) { let pos = s.lastIndexOf(" ", 180); if (pos < 40) pos = 180; out.push(s.slice(0, pos).trim()); s = s.slice(pos).trim(); }
    if (s) out.push(s);
  }
  return out.length ? out : [text.trim()];
}
function storyText(id: string) {
  const demo = getDemo(id);
  if (demo) return demo.scenes.join("\n\n");
  const s = stories.find(x => x.id === id);
  return s?.text.ocrDraft || "";
}
function storyLang(id: string) { return stories.find(x => x.id === id)?.language || "en"; }

export function PlayerProvider({ children }: { children: React.ReactNode }) {
  const supported = typeof window !== "undefined" && "speechSynthesis" in window;
  const synth = supported ? window.speechSynthesis : null;
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [voiceURI, setVoiceURI] = useState("");
  const [rate, setRate] = useState(0.95);
  const [highlight, setHighlight] = useState(true);
  const [autoNext, setAutoNext] = useState(true);
  const [storyId, setStoryId] = useState<string | null>(null);
  const [chunks, setChunks] = useState<string[]>([]);
  const [cursor, setCursor] = useState(0);
  const [state, setState] = useState<State>("idle");
  const [message, setMessage] = useState("");
  const gen = useRef(0);
  const storyIdRef = useRef<string | null>(null);
  storyIdRef.current = storyId;

  useEffect(() => { if (!synth) return; const load = () => setVoices(synth.getVoices()); load(); synth.addEventListener("voiceschanged", load); return () => synth.removeEventListener("voiceschanged", load); }, [synth]);
  useEffect(() => () => { gen.current++; synth?.cancel(); }, [synth]);

  function matchingFor(lang: string) { return voices.filter(v => v.lang.toLowerCase().startsWith(lang.toLowerCase())); }
  function pickVoice(lang: string) { const m = matchingFor(lang); return voices.find(v => v.voiceURI === voiceURI && v.lang.toLowerCase().startsWith(lang.toLowerCase())) || m[0]; }

  function speakFrom(id: string, ch: string[], index: number, token: number) {
    if (!synth) return;
    if (index >= ch.length) {
      setState("ended"); setCursor(ch.length); setMessage("Finished reading.");
      if (autoNext) {
        const idx = stories.findIndex(s => s.id === id);
        const next = stories[idx + 1];
        if (next) { setTimeout(() => { if (gen.current === token) playStory(next.id, { restart: true }); }, 350); }
      }
      return;
    }
    const lang = storyLang(id);
    const u = new SpeechSynthesisUtterance(ch[index]);
    u.lang = lang === "hi" ? "hi-IN" : "en-US";
    u.rate = rate;
    const v = pickVoice(lang); if (v) u.voice = v;
    u.onstart = () => { if (token !== gen.current) return; setCursor(index); setState("playing"); setMessage(v ? `Reading with ${v.name}.` : "Reading with device default voice."); };
    u.onend = () => { if (token !== gen.current) return; const next = index + 1; setCursor(next); if (next >= ch.length) { setState("ended"); setMessage("Finished reading."); if (autoNext) { const i = stories.findIndex(s=>s.id===id); const ns=stories[i+1]; if (ns) setTimeout(()=>{ if(gen.current===token) playStory(ns.id,{restart:true}); },350); } } else { speakFrom(id, ch, next, token); } };
    u.onerror = (e) => { if (token !== gen.current) return; setState("paused"); setMessage(`Audio could not continue (${e.error || "error"}).`); };
    setCursor(index);
    synth.speak(u);
  }

  function playStory(id: string, opts?: { restart?: boolean }) {
    if (!synth) return;
    const same = storyIdRef.current === id;
    const ch = same && chunks.length ? chunks : splitText(storyText(id));
    const startAt = opts?.restart ? 0 : (same ? (state === "ended" ? 0 : cursor) : 0);
    gen.current++; synth.cancel();
    setStoryId(id); setChunks(ch); setCursor(startAt); setState("playing");
    speakFrom(id, ch, startAt, gen.current);
  }
  function pause() { if (!synth) return; gen.current++; synth.cancel(); setState("paused"); setMessage("Paused."); }
  function resume() { if (storyId) playStory(storyId); }
  function stop() { gen.current++; synth?.cancel(); setState("idle"); setCursor(0); setMessage("Stopped."); }
  function restart() { if (storyId) playStory(storyId, { restart: true }); }
  function nextStory() { if (!storyId) return; const i = stories.findIndex(s=>s.id===storyId); const n = stories[i+1]; if (n) playStory(n.id, {restart:true}); }
  function prevStory() { if (!storyId) return; const i = stories.findIndex(s=>s.id===storyId); const p = stories[i-1]; if (p) playStory(p.id, {restart:true}); }

  const percent = chunks.length ? Math.min(100, Math.round((Math.min(cursor, chunks.length) / chunks.length) * 100)) : 0;
  const value = useMemo(() => ({ supported, storyId, state, cursor, chunks, voices, voiceURI, setVoiceURI, rate, setRate, highlight, setHighlight, autoNext, setAutoNext, message, playStory, pause, resume, stop, restart, nextStory, prevStory, percent }), [supported, storyId, state, cursor, chunks, voices, voiceURI, rate, highlight, autoNext, message, percent]);
  return <PlayerCtx.Provider value={value}>{children}</PlayerCtx.Provider>;
}

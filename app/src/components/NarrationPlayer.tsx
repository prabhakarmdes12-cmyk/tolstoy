import { useEffect, useMemo, useRef, useState } from "react";

type Props = { text: string; lang: "hi" | "en" | string; label?: string };

function splitText(text: string): string[] {
  const sentences = text.match(/[^.!?।\n]+[.!?।]*/g) || [text];
  const out: string[] = [];
  for (const sentence of sentences) {
    let s = sentence.replace(/\s+/g, " ").trim();
    while (s.length > 180) {
      let pos = s.lastIndexOf(" ", 180);
      if (pos < 40) pos = 180;
      out.push(s.slice(0, pos).trim());
      s = s.slice(pos).trim();
    }
    if (s) out.push(s);
  }
  return out.length ? out : [text.trim()];
}

export function NarrationPlayer({ text, lang, label = "Listen to this story" }: Props) {
  const supported = typeof window !== "undefined" && "speechSynthesis" in window;
  const synth = supported ? window.speechSynthesis : null;
  const chunks = useMemo(() => splitText(text), [text]);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [voiceURI, setVoiceURI] = useState("");
  const [rate, setRate] = useState(0.95);
  const [state, setState] = useState<"idle" | "playing" | "paused" | "ended">("idle");
  const [cursor, setCursor] = useState(0);
  const [message, setMessage] = useState("");
  const [highlight, setHighlight] = useState(true);
  const gen = useRef(0);
  const utterRef = useRef<SpeechSynthesisUtterance | null>(null);

  useEffect(() => {
    if (!synth) return;
    const load = () => setVoices(synth.getVoices());
    load();
    synth.addEventListener("voiceschanged", load);
    return () => { synth.removeEventListener("voiceschanged", load); };
  }, [synth]);

  const matching = useMemo(() => voices.filter(v => v.lang.toLowerCase().startsWith(lang.toLowerCase())), [voices, lang]);
  const selectedVoice = voices.find(v => v.voiceURI === voiceURI && v.lang.toLowerCase().startsWith(lang.toLowerCase())) || matching[0];

  useEffect(() => { // reset on story/lang change
    gen.current++; synth?.cancel(); utterRef.current = null; setState("idle"); setCursor(0); setMessage("");
  }, [text, lang, synth]);

  useEffect(() => () => { gen.current++; synth?.cancel(); }, [synth]);

  function stopAll(next: "idle" | "paused" | "ended" = "idle", msg = "") {
    gen.current++; synth?.cancel(); utterRef.current = null; setState(next); setMessage(msg);
    if (next === "idle" || next === "ended") { /* keep cursor */ }
  }

  function speakFrom(index: number, token: number) {
    if (!synth) return;
    if (index >= chunks.length) { setState("ended"); setCursor(chunks.length); setMessage("Finished reading."); return; }
    const u = new SpeechSynthesisUtterance(chunks[index]);
    u.lang = lang === "hi" ? "hi-IN" : "en-US";
    u.rate = rate;
    if (selectedVoice) u.voice = selectedVoice;
    utterRef.current = u;
    u.onstart = () => { if (token !== gen.current) return; setCursor(index); setState("playing"); setMessage(selectedVoice ? `Reading with ${selectedVoice.name}.` : "Reading with device default voice."); };
    u.onend = () => { if (token !== gen.current) return; const next = index + 1; setCursor(next); if (next >= chunks.length) { setState("ended"); setMessage("Finished reading."); } else { speakFrom(next, token); } };
    u.onerror = (e) => { if (token !== gen.current) return; setState("paused"); setMessage(`Audio could not continue (${e.error || "error"}). Try another voice or browser.`); };
    setCursor(index);
    synth.speak(u);
  }

  function play() {
    if (!synth || !chunks.length) return;
    const startAt = state === "ended" ? 0 : cursor;
    gen.current++;
    synth.cancel();
    setState("playing");
    speakFrom(startAt, gen.current);
  }
  function pause() {
    if (!synth) return;
    gen.current++; synth.cancel(); utterRef.current = null; setState("paused"); setMessage("Paused.");
  }
  function restart() {
    if (!synth) return;
    gen.current++; synth.cancel(); setState("playing"); setCursor(0); speakFrom(0, gen.current);
  }
  function stop() { stopAll("idle", "Stopped."); setCursor(0); }

  const percent = chunks.length ? Math.min(100, Math.round((Math.min(cursor, chunks.length) / chunks.length) * 100)) : 0;

  return (
    <div className="player card" aria-label="Narration player">
      <div className="player-head">
        <div>
          <h3 style={{marginBottom:4}}>{label}</h3>
          <p className="small" style={{margin:0}}>Uses your device's built-in voice (no audio file). Availability/quality depends on your browser and installed voices.</p>
        </div>
        <span className="pill">{lang === "hi" ? "Hindi" : "English"}</span>
      </div>

      {!supported && <div className="notice notice-warn" style={{marginTop:12}}>Audio narration is not supported in this browser. You can still read the story.</div>}

      <div className="player-controls">
        <button className="btn" onClick={state === "playing" ? pause : play} disabled={!supported || !chunks.length}>
          {state === "playing" ? "Pause" : state === "paused" ? "Resume" : state === "ended" ? "Play again" : "Play"}
        </button>
        <button className="btn btn-secondary" onClick={restart} disabled={!supported || !chunks.length}>Restart</button>
        <button className="btn btn-secondary" onClick={stop} disabled={!supported || state === "idle"}>Stop</button>
      </div>

      <div className="player-grid">
        <label className="field" style={{minWidth:180}}>
          <span>Voice</span>
          <select value={voiceURI} onChange={e => setVoiceURI(e.target.value)} disabled={!supported}>
            <option value="">{matching.length ? `Auto (${lang.toUpperCase()} voice)` : `Device default (${lang.toUpperCase()})`}</option>
            {matching.map(v => <option key={v.voiceURI} value={v.voiceURI}>{v.name}{v.localService ? "" : " (online)"}</option>)}
          </select>
        </label>
        <label className="field" style={{minWidth:160}}>
          <span>Speed: {rate.toFixed(2)}x</span>
          <input type="range" min={0.7} max={1.2} step={0.05} value={rate} onChange={e => setRate(Number(e.target.value))} disabled={!supported} />
        </label>
        <label className="field" style={{minWidth:140, flex:"0 0 auto"}}>
          <span>Highlight</span>
          <div style={{minHeight:46, display:"flex", alignItems:"center", gap:8}}>
            <input id="hl" type="checkbox" checked={highlight} onChange={e=>setHighlight(e.target.checked)} />
            <label htmlFor="hl" className="small" style={{margin:0}}>Show current sentence</label>
          </div>
        </label>
      </div>

      <div className="progress-bar" aria-label="Narration progress"><div className="progress-fill" style={{width:`${percent}%`}} /></div>
      <div className="player-status">
        <span className="small">{percent}%</span>
        <span className="small" aria-live="polite">{message || (supported ? "Ready to read aloud." : "")}</span>
      </div>

      {highlight && chunks.length > 0 && (
        <div className="narration-text" aria-label="Narration text">
          {chunks.map((c, i) => (
            <span key={i} className={i === cursor && (state === "playing" || state === "paused") ? "narration-chunk active" : "narration-chunk"}>{c} </span>
          ))}
        </div>
      )}
    </div>
  );
}

import { useMemo } from "react";
import { usePlayer } from "../lib/player";
import { getStory, getDemo } from "../lib/content";

type Props = { storyId: string; label?: string };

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

export function NarrationPlayer({ storyId, label = "Listen to this story" }: Props) {
  const p = usePlayer();
  const story = getStory(storyId);
  const lang = story?.language || "en";
  const demo = getDemo(storyId);
  const text = demo ? demo.scenes.join("\n\n") : (story?.text.ocrDraft || "");
  const localChunks = useMemo(() => splitText(text), [text]);
  const isCurrent = p.storyId === storyId;
  const chunks = isCurrent ? p.chunks : localChunks;
  const cursor = isCurrent ? p.cursor : 0;
  const state = isCurrent ? p.state : "idle";
  const matching = p.voices.filter(v => v.lang.toLowerCase().startsWith(lang.toLowerCase()));

  return (
    <div className="player card" aria-label="Narration player">
      <div className="player-head">
        <div>
          <h3 style={{marginBottom:4}}>{label}</h3>
          <p className="small" style={{margin:0}}>Device read-aloud (no audio files). Continues across stories when you navigate.</p>
        </div>
        <span className="pill">{lang === "hi" ? "Hindi" : "English"}</span>
      </div>

      {!p.supported && <div className="notice notice-warn" style={{marginTop:12}}>Audio narration is not supported in this browser. You can still read the story.</div>}

      <div className="player-controls">
        <button className="btn" onClick={() => state === "playing" ? p.pause() : p.playStory(storyId)} disabled={!p.supported || !chunks.length}>
          {state === "playing" ? "Pause" : state === "paused" ? "Resume" : state === "ended" ? "Play again" : "Play"}
        </button>
        <button className="btn btn-secondary" onClick={() => p.playStory(storyId, {restart:true})} disabled={!p.supported || !chunks.length}>Restart</button>
        <button className="btn btn-secondary" onClick={p.stop} disabled={!p.supported || !isCurrent || state === "idle"}>Stop</button>
        <button className="btn btn-secondary" onClick={p.prevStory} disabled={!p.supported || !isCurrent}>Prev story</button>
        <button className="btn btn-secondary" onClick={p.nextStory} disabled={!p.supported || !isCurrent}>Next story</button>
      </div>

      <div className="player-grid">
        <label className="field" style={{minWidth:180}}>
          <span>Voice</span>
          <select value={p.voiceURI} onChange={e => p.setVoiceURI(e.target.value)} disabled={!p.supported}>
            <option value="">{matching.length ? `Auto (${lang.toUpperCase()} voice)` : `Device default (${lang.toUpperCase()})`}</option>
            {matching.map(v => <option key={v.voiceURI} value={v.voiceURI}>{v.name}{v.localService ? "" : " (online)"}</option>)}
          </select>
        </label>
        <label className="field" style={{minWidth:160}}>
          <span>Speed: {p.rate.toFixed(2)}x</span>
          <input type="range" min={0.7} max={1.2} step={0.05} value={p.rate} onChange={e => p.setRate(Number(e.target.value))} disabled={!p.supported} />
        </label>
        <label className="field" style={{minWidth:140, flex:"0 0 auto"}}>
          <span>Options</span>
          <div style={{minHeight:46, display:"flex", alignItems:"center", gap:14, flexWrap:"wrap"}}>
            <label className="small" style={{margin:0, display:"flex", gap:6, alignItems:"center"}}><input type="checkbox" checked={p.highlight} onChange={e=>p.setHighlight(e.target.checked)} />Highlight</label>
            <label className="small" style={{margin:0, display:"flex", gap:6, alignItems:"center"}}><input type="checkbox" checked={p.autoNext} onChange={e=>p.setAutoNext(e.target.checked)} />Auto-next story</label>
          </div>
        </label>
      </div>

      <div className="progress-bar" aria-label="Narration progress"><div className="progress-fill" style={{width:`${isCurrent ? p.percent : 0}%`}} /></div>
      <div className="player-status">
        <span className="small">{isCurrent ? p.percent : 0}%</span>
        <span className="small" aria-live="polite">{isCurrent ? (p.message || "Ready.") : "Press Play to listen. Audio keeps playing as you browse."}</span>
      </div>

      {p.highlight && chunks.length > 0 && (
        <div className="narration-text" aria-label="Narration text">
          {chunks.map((c, i) => (
            <span key={i} className={isCurrent && i === cursor && (state === "playing" || state === "paused") ? "narration-chunk active" : "narration-chunk"}>{c} </span>
          ))}
        </div>
      )}
    </div>
  );
}

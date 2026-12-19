import { Fragment, useEffect, useId, useMemo, useRef, useState } from "react";
import { usePlayer } from "../lib/playerContext";
import type { ReaderMode } from "../lib/playerContext";
import { getStory } from "../lib/content";
import { hasKeyboardModifier, isInteractiveTarget } from "../lib/keyboard";
import { getNarrationText, splitNarrationText } from "../lib/narrationText";
import { useIntroMusic } from "../lib/introMusicContext";

type Props = { storyId: string; label?: string; mode?: ReaderMode };

function formatRemaining(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const remainder = seconds % 60;
  return `${minutes}:${String(remainder).padStart(2, "0")}`;
}

function ChunkContent({ text, wordCursor }: { text: string; wordCursor: number | null }) {
  if (wordCursor === null) return <>{text}</>;
  const parts = text.split(/(\s+)/);
  return (
    <>
      {parts.map((part, index) => {
        const start = parts.slice(0, index).reduce((total, previous) => total + previous.length, 0);
        if (!part.trim()) return part;
        const active = wordCursor >= start && wordCursor < start + part.length;
        return (
          <span
            key={`${index}-${start}`}
            className={`narration-word${active ? " active" : ""}`}
            data-testid={active ? "active-narration-word" : undefined}
          >{part}</span>
        );
      })}
    </>
  );
}

export function NarrationPlayer({ storyId, label = "Read or listen", mode: modeProp }: Props) {
  const p = usePlayer();
  const intro = useIntroMusic();
  const mode = modeProp ?? p.mode;
  const transcriptId = useId();
  const [transcriptOpen, setTranscriptOpen] = useState(true);
  const story = getStory(storyId);
  const lang = story?.language || "en";
  const localChunks = useMemo(() => splitNarrationText(getNarrationText(storyId)), [storyId]);
  const isCurrent = p.storyId === storyId;
  const chunks = isCurrent && p.chunks.length ? p.chunks : localChunks;
  const cursor = isCurrent ? p.cursor : 0;
  const state = isCurrent ? p.state : "idle";
  const matching = p.voices.filter((voice) => voice.lang.toLowerCase().startsWith(lang.toLowerCase()));
  const activeChunkRef = useRef<HTMLSpanElement | null>(null);
  const playerRef = useRef(p);
  const hasChunks = chunks.length > 0;
  const canControlCurrent = p.supported && isCurrent && hasChunks;
  const activeIndex = isCurrent && cursor < chunks.length ? cursor : -1;
  const announcedChunk = isCurrent && activeIndex >= 0 && (state === "playing" || state === "paused")
    ? chunks[activeIndex]?.text || ""
    : "";

  useEffect(() => { playerRef.current = p; });

  // Before the first story is playing, Space/K starts this page's reader.
  // Once a story is active, the provider owns the global mini-player shortcuts.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.repeat || hasKeyboardModifier(event) || isInteractiveTarget(event.target)) return;
      const current = playerRef.current;
      if (current.storyId) return;
      if (event.code === "Space" || event.key === " " || event.key.toLowerCase() === "k") {
        event.preventDefault();
        current.playStory(storyId);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [storyId]);

  useEffect(() => {
    if (!isCurrent || !p.highlight || state !== "playing" || !transcriptOpen || !activeChunkRef.current) return;
    const element = activeChunkRef.current;
    if (typeof element.scrollIntoView !== "function") return;
    const reduceMotion = typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    element.scrollIntoView({ block: "nearest", behavior: reduceMotion ? "auto" : "smooth" });
  }, [cursor, isCurrent, p.highlight, state, transcriptOpen]);

  function togglePlayback() {
    if (state === "playing") p.pause();
    else p.playStory(storyId);
  }

  return (
    <section className={`player card ${mode}-mode`} aria-label="Story reader and narration player" data-mode={mode}>
      <div className="player-head">
        <div>
          <span className="eyebrow">Your reading pace</span>
          <h3>{label}</h3>
          <p className="small player-intro">{mode === "listen" ? "Cinematic Listen · " : "Book-style Read · "}Browser voice, not a recorded narrator. Your voice and reading preferences stay on this device. Word highlighting uses device boundary events when available.</p>
        </div>
        <span className="pill">{lang === "hi" ? "Hindi" : "English"}</span>
      </div>

      {!p.supported && <div className="notice notice-warn player-unsupported">Device narration is unavailable here. The complete text remains readable.</div>}

      <div className="player-controls player-primary-controls" role="group" aria-label="Playback controls">
        <button className="btn player-play-button" type="button" onClick={togglePlayback} aria-keyshortcuts="Space K" disabled={!p.supported || !hasChunks} aria-label={intro?.isPlaying ? "Cancel dramatic intro" : undefined}>
          {intro?.isPlaying ? "Cancel intro" : state === "playing" ? "Pause" : state === "paused" ? "Resume sentence" : state === "ended" ? "Read again" : "Play"}
        </button>
        <button className="btn btn-secondary" type="button" onClick={p.previousSentence} disabled={!canControlCurrent || cursor === 0 || intro?.isPlaying}>Previous sentence</button>
        <button className="btn btn-secondary" type="button" onClick={p.replaySentence} aria-keyshortcuts="R" disabled={!canControlCurrent || intro?.isPlaying}>Replay sentence</button>
        <button className="btn btn-secondary" type="button" onClick={p.nextSentence} disabled={!canControlCurrent || cursor >= chunks.length - 1 || intro?.isPlaying}>Next sentence</button>
        <button className="btn btn-secondary" type="button" onClick={() => p.playStory(storyId, { restart: true })} disabled={!p.supported || !hasChunks || intro?.isPlaying}>Restart story</button>
      </div>

      <label className="field narration-seek">
        <span>Seek / scrub · sentence {hasChunks ? Math.min(cursor + 1, chunks.length) : 0} of {chunks.length}</span>
        <input
          type="range"
          min="0"
          max={Math.max(0, chunks.length - 1)}
          step="1"
          value={Math.min(cursor, Math.max(0, chunks.length - 1))}
          disabled={!hasChunks}
          onChange={(event) => p.seekStory(storyId, Number(event.target.value))}
          aria-label="Narration position"
          aria-valuetext={hasChunks ? `Sentence ${Math.min(cursor + 1, chunks.length)} of ${chunks.length}` : "No narration position"}
        />
      </label>

      <div className="player-grid">
        <label className="field">
          <span>Voice</span>
          <select value={p.voiceURI} onChange={(event) => p.setVoiceURI(event.target.value)} disabled={!p.supported}>
            <option value="">{matching.length ? `Auto (${lang.toUpperCase()} voice)` : `Device default (${lang.toUpperCase()})`}</option>
            {matching.map((voice) => <option key={voice.voiceURI} value={voice.voiceURI}>{voice.name}{voice.localService ? "" : " (online)"}</option>)}
          </select>
        </label>
        <label className="field">
          <span>Speed: {p.rate.toFixed(2)}×</span>
          <input type="range" min={0.5} max={2} step={0.05} value={p.rate} onChange={(event) => p.setRate(Number(event.target.value))} disabled={!p.supported} aria-label="Playback speed" />
        </label>
        <label className="field">
          <span>Sleep timer{p.sleepRemaining !== null ? ` · ${formatRemaining(p.sleepRemaining)}` : p.sleepMinutes > 0 ? " · starts on play" : ""}</span>
          <select value={p.sleepMinutes} onChange={(event) => p.setSleepMinutes(Number(event.target.value))}>
            <option value={0}>Off</option>
            <option value={5}>5 minutes</option>
            <option value={15}>15 minutes</option>
            <option value={30}>30 minutes</option>
            <option value={45}>45 minutes</option>
          </select>
        </label>
      </div>

      <div className="player-options">
        <label><input type="checkbox" checked={p.highlight} onChange={(event) => p.setHighlight(event.target.checked)} /> Highlight the current sentence / word</label>
        <label><input type="checkbox" checked={p.autoNext} onChange={(event) => p.setAutoNext(event.target.checked)} /> Play the next story automatically</label>
      </div>

      <div className="progress-bar" role="progressbar" aria-label="Narration progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={isCurrent ? p.percent : 0}>
        <div className="progress-fill" style={{ width: `${isCurrent ? p.percent : 0}%` }} />
      </div>
      <div className="player-status">
        <span className="small">{isCurrent ? `${p.percent}%` : "Ready"}</span>
        <span className="small" aria-live="polite">{isCurrent ? (p.message || "Ready.") : "Press Play, or use Space, to begin."}</span>
      </div>

      <details className="shortcut-help">
        <summary>Keyboard shortcuts</summary>
        <p><kbd>Space</kbd> / <kbd>K</kbd> play or pause · <kbd>J</kbd> / <kbd>←</kbd> previous sentence · <kbd>L</kbd> / <kbd>→</kbd> next sentence · <kbd>R</kbd> replay sentence · <kbd>M</kbd> switch Listen / Read</p>
      </details>

      <p className="sr-only" role="status" aria-live="polite" aria-atomic="true">{announcedChunk}</p>
      <button
        type="button"
        className="btn btn-secondary btn-sm transcript-toggle"
        aria-expanded={transcriptOpen}
        aria-controls={transcriptId}
        onClick={() => setTranscriptOpen((open) => !open)}
      >
        {transcriptOpen ? "Hide transcript / captions" : "Show transcript / captions"}
      </button>
      <div
        id={transcriptId}
        className={`narration-text reader-text ${mode}-mode`}
        role="region"
        aria-label="Story text"
        aria-live="off"
        lang={lang}
        tabIndex={0}
        hidden={!transcriptOpen}
        data-testid="story-transcript"
      >
        {chunks.map((chunk, index) => {
          const active = index === activeIndex && p.highlight && (state === "playing" || state === "paused");
          return (
            <Fragment key={`${index}-${chunk.text.slice(0, 16)}`}>
              {chunk.paragraphStart && index > 0 && <span className="reader-paragraph-break" aria-hidden="true"><br /><br /></span>}
              <span
                ref={index === activeIndex ? activeChunkRef : undefined}
                className={`narration-chunk${active ? " active" : ""}`}
                aria-current={index === activeIndex && (state === "playing" || state === "paused") ? "true" : undefined}
                data-testid={`reader-sentence-${index}`}
                data-highlight={active ? (p.wordCursor === null ? "sentence" : "word") : undefined}
              ><ChunkContent text={chunk.text} wordCursor={active ? p.wordCursor : null} /></span>{" "}
            </Fragment>
          );
        })}
      </div>
    </section>
  );
}

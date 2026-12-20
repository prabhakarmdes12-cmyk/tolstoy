import { Fragment, useEffect, useId, useMemo, useRef, useState } from "react";
import { usePlayer } from "../lib/playerContext";
import type { ReaderMode } from "../lib/playerContext";
import { getStory } from "../lib/content";
import { hasKeyboardModifier, isInteractiveTarget } from "../lib/keyboard";
import { getNarrationText, splitNarrationText } from "../lib/narrationText";
import { useIntroMusic } from "../lib/introMusicContext";
import { usePlaybackQueue } from "../lib/playbackQueueContext";
import {
  READER_FONT_MAX,
  READER_FONT_MIN,
  READER_FONT_STEP,
  setReaderSettings,
  useReaderSettings,
} from "../lib/readerSettings";
import { PauseIcon, PlayIcon, ReplayIcon, SkipBackIcon, SkipForwardIcon } from "./ControlIcons";
import { QueueOrderToggle } from "./QueueOrderToggle";

type Props = { storyId: string; label?: string; mode?: ReaderMode };

function formatRemaining(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const remainder = seconds % 60;
  return `${minutes}:${String(remainder).padStart(2, "0")}`;
}

export function ChunkContent({ text, wordCursor }: { text: string; wordCursor: number | null }) {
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

const LINE_HEIGHT_OPTIONS: Array<{ label: string; value: number }> = [
  { label: "Tight", value: 1.6 },
  { label: "Normal", value: 1.9 },
  { label: "Loose", value: 2.2 },
];

const MEASURE_OPTIONS: Array<{ label: string; value: number }> = [
  { label: "Narrow", value: 58 },
  { label: "Medium", value: 68 },
  { label: "Wide", value: 80 },
];

const THEME_OPTIONS: Array<{ label: string; value: "light" | "sepia" | "night" }> = [
  { label: "Light", value: "light" },
  { label: "Sepia", value: "sepia" },
  { label: "Night", value: "night" },
];

/** PDF-reader style controls: text size, spacing, measure, and page theme. */
function ReaderToolbar() {
  const settings = useReaderSettings();
  return (
    <div className="reader-toolbar" role="group" aria-label="Reading settings">
      <div className="reader-tool-group" role="group" aria-label="Text size">
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => setReaderSettings({ fontSize: settings.fontSize - READER_FONT_STEP })}
          disabled={settings.fontSize <= READER_FONT_MIN}
          aria-label="Smaller text"
        >
          A−
        </button>
        <span className="reader-tool-value" aria-live="polite">{settings.fontSize}px</span>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => setReaderSettings({ fontSize: settings.fontSize + READER_FONT_STEP })}
          disabled={settings.fontSize >= READER_FONT_MAX}
          aria-label="Larger text"
        >
          A+
        </button>
      </div>
      <div className="reader-tool-group" role="group" aria-label="Line spacing">
        {LINE_HEIGHT_OPTIONS.map((option) => (
          <button
            key={option.value}
            type="button"
            className="btn btn-secondary btn-sm"
            aria-pressed={settings.lineHeight === option.value}
            onClick={() => setReaderSettings({ lineHeight: option.value })}
          >
            {option.label}
          </button>
        ))}
      </div>
      <div className="reader-tool-group" role="group" aria-label="Column width">
        {MEASURE_OPTIONS.map((option) => (
          <button
            key={option.value}
            type="button"
            className="btn btn-secondary btn-sm"
            aria-pressed={settings.measure === option.value}
            onClick={() => setReaderSettings({ measure: option.value })}
          >
            {option.label}
          </button>
        ))}
      </div>
      <div className="reader-tool-group" role="group" aria-label="Reading theme">
        {THEME_OPTIONS.map((option) => (
          <button
            key={option.value}
            type="button"
            className="btn btn-secondary btn-sm"
            aria-pressed={settings.theme === option.value}
            onClick={() => setReaderSettings({ theme: option.value })}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export function NarrationPlayer({ storyId, label = "Read or listen", mode: modeProp }: Props) {
  const p = usePlayer();
  const intro = useIntroMusic();
  const queue = usePlaybackQueue();
  const mode = modeProp ?? p.mode;
  const transcriptId = useId();
  const [transcriptOpen, setTranscriptOpen] = useState(mode === "read");
  const [previousMode, setPreviousMode] = useState(mode);
  if (previousMode !== mode) {
    setPreviousMode(mode);
    setTranscriptOpen(mode === "read");
  }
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
  const captionIndex = activeIndex >= 0 ? activeIndex : Math.min(cursor, Math.max(0, chunks.length - 1));
  const captionChunk = chunks[captionIndex];
  const isQueued = Boolean(queue && queue.status !== "idle" && queue.storyId === storyId);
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
        if (queue) queue.start(storyId);
        else current.playStory(storyId);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [queue, storyId]);

  useEffect(() => {
    if (!isCurrent || !p.highlight || state !== "playing" || !transcriptOpen || !activeChunkRef.current) return;
    const element = activeChunkRef.current;
    if (typeof element.scrollIntoView !== "function") return;
    const reduceMotion = typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    element.scrollIntoView({ block: "nearest", behavior: reduceMotion ? "auto" : "smooth" });
  }, [cursor, isCurrent, p.highlight, state, transcriptOpen]);

  function togglePlayback() {
    if (queue) {
      queue.toggle(storyId);
      return;
    }
    if (state === "playing") p.pause();
    else p.playStory(storyId);
  }

  const playText = queue
    ? isQueued && (queue.status === "playing" || queue.status === "transitioning")
      ? "Pause"
      : isQueued && queue.status === "paused"
        ? "Resume"
        : isQueued && queue.status === "ended"
          ? "Play again"
          : "Play all"
    : intro?.isPlaying
      ? "Cancel intro"
      : state === "playing"
        ? "Pause"
        : state === "paused"
          ? "Resume sentence"
          : state === "ended"
            ? "Read again"
            : "Play";

  return (
    <section className={`player card ${mode}-mode${isQueued ? " queue-active" : ""}`} aria-label="Story reader and narration player" data-mode={mode}>
      <div className="player-head">
        <span className="eyebrow">{mode === "listen" ? "Listen" : "Read"}</span>
        <h2 className="sr-only">{label}</h2>
        <span className="honesty-badge">Device voice</span>
      </div>

      {!p.supported && <div className="notice notice-warn player-unsupported">Narration is unavailable here. The complete text remains readable.</div>}

      {mode === "listen" && captionChunk && (
        <div className={`cinematic-caption${activeIndex >= 0 ? " is-active" : ""}`} aria-hidden="true">
          <span>{activeIndex >= 0 && state === "playing" ? "Now playing" : "Begin the story"}</span>
          <p lang={lang}><ChunkContent text={captionChunk.text} wordCursor={activeIndex >= 0 && p.highlight ? p.wordCursor : null} /></p>
        </div>
      )}

      <div className="player-controls player-primary-controls" role="group" aria-label="Playback controls">
        <button className="btn player-play-button" type="button" onClick={togglePlayback} aria-keyshortcuts="Space K" disabled={!p.supported || !hasChunks} aria-label={playText}>
          {playText === "Pause" ? <PauseIcon /> : <PlayIcon />}
          {playText}
        </button>
        <button className="btn btn-secondary player-secondary-control" type="button" onClick={p.previousSentence} disabled={!canControlCurrent || cursor === 0 || intro?.isPlaying}><SkipBackIcon />Previous sentence</button>
        <button className="btn btn-secondary player-secondary-control" type="button" onClick={p.replaySentence} aria-keyshortcuts="R" disabled={!canControlCurrent || intro?.isPlaying}><ReplayIcon />Replay sentence</button>
        <button className="btn btn-secondary player-secondary-control" type="button" onClick={p.nextSentence} disabled={!canControlCurrent || cursor >= chunks.length - 1 || intro?.isPlaying}><SkipForwardIcon />Next sentence</button>
      </div>

      <label className="field narration-seek">
        <span className="sr-only">Story position</span>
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

      <div className="progress-bar" role="progressbar" aria-label="Narration progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={isCurrent ? p.percent : 0}>
        <div className="progress-fill" style={{ width: `${isCurrent ? p.percent : 0}%` }} />
      </div>
      {hasChunks && (
        <p className="small narration-counter" data-testid="narration-counter">
          {`Sentence ${Math.min(cursor + 1, chunks.length)} of ${chunks.length} · ${isCurrent ? p.percent : 0}%`}
        </p>
      )}
      <div className="player-status" role="status">
        <span className="small">{isQueued ? queue?.message : isCurrent ? p.message : "Press Play all to begin the collection."}</span>
      </div>

      <details className="player-settings">
        <summary>Listening settings</summary>
        <div className="player-settings-body">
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
              <span>Sleep timer{p.sleepRemaining !== null ? ` · ${formatRemaining(p.sleepRemaining)}` : ""}</span>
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
            <span className="player-order">
              <span className="small">Collection order</span>
              <QueueOrderToggle />
            </span>
            <button className="btn btn-secondary btn-sm" type="button" onClick={() => isQueued && queue ? queue.restart() : p.playStory(storyId, { restart: true })} disabled={!p.supported || !hasChunks || intro?.isPlaying}><ReplayIcon />Restart story</button>
          </div>
          <div className="shortcut-help">
            <span>Keyboard shortcuts</span>
            <p><kbd>Space</kbd> / <kbd>K</kbd> play or pause · <kbd>J</kbd> / <kbd>←</kbd> previous sentence · <kbd>L</kbd> / <kbd>→</kbd> next sentence · <kbd>R</kbd> replay sentence · <kbd>M</kbd> switch Listen / Read</p>
          </div>
          <p className="small">Browser speech synthesis, not a recorded narrator. Pronunciation and pacing require listening review. Preferences stay on this device.</p>
        </div>
      </details>

      <p className="sr-only" role="status" aria-live="polite" aria-atomic="true">{announcedChunk}</p>
      {mode === "read" && <ReaderToolbar />}
      {mode === "listen" && (
        <button
          type="button"
          className="btn btn-secondary btn-sm transcript-toggle"
          aria-expanded={transcriptOpen}
          aria-controls={transcriptId}
          onClick={() => setTranscriptOpen((open) => !open)}
        >
          {transcriptOpen ? "Hide text" : "Show text"}
        </button>
      )}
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
              ><ChunkContent text={chunk.text} wordCursor={active && mode === "read" ? p.wordCursor : null} /></span>{" "}
            </Fragment>
          );
        })}
      </div>
    </section>
  );
}

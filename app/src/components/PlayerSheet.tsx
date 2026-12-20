import { useEffect, useMemo, useRef } from "react";
import type { ReactNode } from "react";
import { usePlayer } from "../lib/playerContext";
import { usePlaybackQueue } from "../lib/playbackQueueContext";
import { stories } from "../lib/content";
import { getChapters } from "../lib/chapters";
import type { Story } from "../lib/types";
import { useBookmarks } from "../lib/bookmarks";
import { ChevronDownIcon, StopIcon } from "./ControlIcons";
import { IntroMusicControls } from "./IntroMusicProvider";
import { QueueOrderToggle } from "./QueueOrderToggle";

type Props = {
  open: boolean;
  onClose: () => void;
  story: Story;
  details?: ReactNode;
  /** Jump to a bookmarked sentence (closes the sheet first). */
  onSeek?: (sentence: number) => void;
};

const SLEEP_OPTIONS = [0, 5, 15, 30, 45];

/**
 * The single overflow sheet (···): voice, speed, music, repeat, sleep timer,
 * queue, bookmarks, and story details. Every mode shows only the sections
 * that apply — no decorative controls.
 */
export function PlayerSheet({ open, onClose, story, details, onSeek }: Props) {
  const p = usePlayer();
  const queue = usePlaybackQueue();
  const bookmarks = useBookmarks(story.id);
  const closeRef = useRef<HTMLButtonElement | null>(null);
  // Only text-embedded chapters jump the narration cursor; demo scenes step
  // through their own experience UI instead.
  const textChapters = useMemo(
    () => getChapters(story.id).filter((chapter) => chapter.chunk !== undefined),
    [story.id]
  );
  const lang = story.language || "en";
  const matching = p.voices.filter((voice) => voice.lang.toLowerCase().startsWith(lang.toLowerCase()));

  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  const queueActive = Boolean(queue && queue.status !== "idle" && queue.storyId);
  const storyIndex = stories.findIndex((item) => item.id === story.id);
  const upNext = [stories[storyIndex + 1], stories[storyIndex + 2]].filter(Boolean) as typeof stories;
  const repeatLabel = !queue
    ? null
    : queue.repeatMode === "one"
      ? "Repeat: this story"
      : queue.repeatMode === "all"
        ? "Repeat: the collection"
        : "Repeat: off";

  // Always mounted (so static renders keep the honesty disclosures in the
  // HTML) but inert and display-hidden until opened — never tabbable or
  // exposed to assistive tech while closed.
  return (
    <div
      className={`player-sheet${open ? " is-open" : ""}`}
      role="dialog"
      aria-modal={open ? "true" : undefined}
      aria-label="Story options"
      aria-hidden={open ? undefined : "true"}
      inert={!open}
      data-testid="player-sheet"
    >
      <button type="button" className="sheet-backdrop" tabIndex={-1} aria-hidden="true" onClick={onClose} />
      <div className="sheet-panel">
        <header className="sheet-head">
          <span className="eyebrow">Story options</span>
          <button ref={closeRef} type="button" className="btn btn-secondary btn-sm" onClick={onClose} aria-label="Close story options">
            <ChevronDownIcon />Close
          </button>
        </header>

        <div className="sheet-body">
          <section className="sheet-section" aria-label="Narration voice and speed">
            <h2>Narration</h2>
            {p.supported ? (
              <div className="player-grid">
                <label className="field">
                  <span>Voice</span>
                  <select value={p.voiceURI} onChange={(event) => p.setVoiceURI(event.target.value)}>
                    <option value="">{matching.length ? `Auto (${lang.toUpperCase()} voice)` : `Device default (${lang.toUpperCase()})`}</option>
                    {matching.map((voice) => <option key={voice.voiceURI} value={voice.voiceURI}>{voice.name}{voice.localService ? "" : " (online)"}</option>)}
                  </select>
                </label>
                <label className="field">
                  <span>Speed: {p.rate.toFixed(2)}×</span>
                  <input type="range" min={0.5} max={2} step={0.05} value={p.rate} onChange={(event) => p.setRate(Number(event.target.value))} aria-label="Playback speed" />
                </label>
                <label className="field">
                  <span>Sleep timer{p.sleepRemaining !== null ? ` · ${Math.ceil(p.sleepRemaining / 60)} min left` : ""}</span>
                  <select value={p.sleepMinutes} onChange={(event) => p.setSleepMinutes(Number(event.target.value))}>
                    {SLEEP_OPTIONS.map((minutes) => (
                      <option key={minutes} value={minutes}>{minutes === 0 ? "Off" : `${minutes} minutes`}</option>
                    ))}
                  </select>
                </label>
              </div>
            ) : (
              <p className="small">Device narration is unavailable here. The complete text remains readable.</p>
            )}
            <label className="sheet-option">
              <input type="checkbox" checked={p.highlight} onChange={(event) => p.setHighlight(event.target.checked)} />
              Highlight the current sentence and word
            </label>
          </section>

          <section className="sheet-section" aria-label="Background music">
            <h2>Music</h2>
            <IntroMusicControls />
            <p className="small">Synthesized draft beds, optional and independent of narration volume.</p>
          </section>

          {queueActive && queue && (
            <section className="sheet-section" aria-label="Queue and repeat">
              <h2>Queue</h2>
              <div className="sheet-row">
                <QueueOrderToggle />
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  aria-pressed={queue.repeatMode !== "off"}
                  onClick={() => queue.setRepeatMode(queue.repeatMode === "off" ? "all" : queue.repeatMode === "all" ? "one" : "off")}
                >
                  {repeatLabel}
                </button>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => { queue.stop(); onClose(); }}>
                  <StopIcon />Stop
                </button>
              </div>
              {upNext.length > 0 && (
                <ul className="sheet-up-next" aria-label="Up next">
                  {upNext.map((item) => (
                    <li key={item.id}>
                      <button type="button" className="btn btn-secondary btn-sm" onClick={() => { queue.start(item.id, 0); onClose(); }}>
                        {item.title.display}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}

          {textChapters.length > 1 && (
            <section className="sheet-section" aria-label="Chapters">
              <h2>Chapters</h2>
              <ul className="sheet-up-next">
                {textChapters.map((chapter, index) => (
                  <li key={chapter.index}>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => {
                        onClose();
                        if (chapter.chunk !== undefined) onSeek?.(chapter.chunk);
                      }}
                    >
                      {index + 1}. {chapter.title}
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {bookmarks.length > 0 && (
            <section className="sheet-section" aria-label="Bookmarks">
              <h2>Bookmarks</h2>
              <ul className="sheet-up-next">
                {bookmarks.map((item) => (
                  <li key={item.sentence}>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => {
                        onClose();
                        onSeek?.(item.sentence);
                      }}
                    >
                      Sentence {item.sentence + 1}: {item.snippet}
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section className="sheet-section" aria-label="Story details and credits">
            <h2>Story details</h2>
            {details}
            <div className="garden-audio-settings">
              <h3>Shortcuts</h3>
              <p className="small"><kbd>Space</kbd> / <kbd>K</kbd> play or pause · <kbd>J</kbd> / <kbd>←</kbd> previous sentence · <kbd>L</kbd> / <kbd>→</kbd> next sentence · <kbd>R</kbd> replay sentence · <kbd>M</kbd> switch Listen / Read</p>
              <p className="small">Browser speech synthesis, not a recorded narrator. Pronunciation and pacing require listening review. Preferences stay on this device.</p>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

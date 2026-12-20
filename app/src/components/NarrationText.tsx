import { Fragment, useEffect, useRef } from "react";
import { usePlayer } from "../lib/playerContext";
import { getStory } from "../lib/content";
import { getNarrationText, splitNarrationText } from "../lib/narrationText";
import { getBookmarks } from "../lib/bookmarks";

/** Word-level rendering for the active narration sentence. */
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

type Props = {
  storyId: string;
  /**
   * "read" is the literary surface: word-level highlight and tap-to-narrate.
   * "along" is the optional Listen follow-along: sentence-level highlight.
   */
  variant: "read" | "along";
  /** Render bookmark flags next to saved sentences (read surface). */
  showBookmarks?: boolean;
  className?: string;
  testId?: string;
};

/**
 * The story text itself — shared by the Read surface and the Listen
 * "Read along" panel. One cursor, one highlight: in Read mode tapping a
 * sentence starts narration from that point (selection-safe, so dragging to
 * copy text never hijacks playback). Keyboard users keep the existing
 * transport shortcuts and seek slider rather than a tab stop per sentence.
 */
export function NarrationText({ storyId, variant, showBookmarks = false, className = "", testId }: Props) {
  const p = usePlayer();
  const story = getStory(storyId);
  const lang = story?.language || "en";
  const isCurrent = p.storyId === storyId;
  const localChunks = splitNarrationText(getNarrationText(storyId));
  const chunks = isCurrent && p.chunks.length ? p.chunks : localChunks;
  const cursor = isCurrent ? p.cursor : 0;
  const state = isCurrent ? p.state : "idle";
  const activeIndex = isCurrent && cursor < chunks.length ? cursor : -1;
  const bookmarked = new Set((showBookmarks ? getBookmarks(storyId) : []).map((item) => item.sentence));
  const activeRef = useRef<HTMLSpanElement | null>(null);

  // Keep the spoken sentence in view while narration runs, without yanking
  // the page around while the reader is idle.
  useEffect(() => {
    if (state !== "playing" || !activeRef.current) return;
    // Optional call: jsdom does not implement scrollIntoView.
    activeRef.current.scrollIntoView?.({ block: "nearest", behavior: "smooth" });
  }, [cursor, state]);

  const startFrom = (index: number) => {
    if (!p.supported || !chunks.length) return;
    const selection = typeof window !== "undefined" ? window.getSelection()?.toString() : "";
    if (selection) return; // Drag-selecting text must not seek.
    p.playStory(storyId, { startAt: index });
  };

  if (!chunks.length) {
    return (
      <div className={`narration-text reader-text text-${variant} ${className}`.trim()} data-testid={testId}>
        <p className="small">There is no readable narration text on this device for this record.</p>
      </div>
    );
  }

  return (
    <div
      className={`narration-text reader-text text-${variant} ${className}`.trim()}
      role="region"
      aria-label="Story text"
      aria-live="off"
      lang={lang}
      tabIndex={0}
      data-testid={testId}
    >
      {chunks.map((chunk, index) => {
        const active = index === activeIndex && p.highlight && (state === "playing" || state === "paused");
        const flag = bookmarked.has(index);
        return (
          <Fragment key={`${index}-${chunk.text.slice(0, 16)}`}>
            {chunk.paragraphStart && index > 0 && <span className="reader-paragraph-break" aria-hidden="true"><br /><br /></span>}
            {flag && (
              <span className="bookmark-flag" data-testid={`bookmark-flag-${index}`} title="Bookmarked" aria-hidden="true">◆ </span>
            )}
            <span
              ref={index === activeIndex ? activeRef : undefined}
              className={`narration-chunk${active ? " active" : ""}${variant === "read" ? " seekable" : ""}`}
              aria-current={index === activeIndex && (state === "playing" || state === "paused") ? "true" : undefined}
              data-testid={`reader-sentence-${index}`}
              data-highlight={active ? (p.wordCursor === null ? "sentence" : "word") : undefined}
              onClick={variant === "read" ? () => startFrom(index) : undefined}
            ><ChunkContent
              text={chunk.text}
              wordCursor={active && variant === "read" ? p.wordCursor : null}
            /></span>{" "}
          </Fragment>
        );
      })}
    </div>
  );
}

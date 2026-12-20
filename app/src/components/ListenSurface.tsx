import { useRef, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { usePlayer } from "../lib/playerContext";
import { useIntroMusic } from "../lib/introMusicContext";
import { usePlaybackQueue } from "../lib/playbackQueueContext";
import { languageLabel, stories } from "../lib/content";
import { getNarrationText, splitNarrationText } from "../lib/narrationText";
import { chapterAt, chapterHeadingLabel, getChapters } from "../lib/chapters";
import { useArtPalette } from "../lib/artPalette";
import type { Story } from "../lib/types";
import {
  BookIcon,
  ChevronLeftIcon,
  PauseIcon,
  PlayIcon,
  SequentialIcon,
  ShuffleIcon,
  SkipBackIcon,
  SkipForwardIcon,
} from "./ControlIcons";
import { ChunkContent, NarrationText } from "./NarrationText";
import { StoryArtwork } from "./StoryCover";

type Props = {
  story: Story;
  statusLabel?: string;
  coverCaption?: string;
  onOpenSheet: () => void;
};

const KARAOKE_NEXT_LINES = 3;

/**
 * The Listen experience: a full-screen artwork player with a minimal glass
 * HUD docked at the bottom — story identity and quick controls left, the
 * current karaoke sentence center, transport right, progress beneath. One
 * sentence-based progress bar (never fabricated timestamps), an optional
 * Read-along panel, and the overflow sheet for everything secondary. Swiping
 * down (or Back to stories) collapses into the global mini-player while
 * playback continues.
 */
export function ListenSurface({ story, statusLabel, coverCaption, onOpenSheet }: Props) {
  const p = usePlayer();
  const intro = useIntroMusic();
  const queue = usePlaybackQueue();
  const navigate = useNavigate();
  const palette = useArtPalette(story.id);
  const [readAlong, setReadAlong] = useState(false);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  const storyId = story.id;
  const isCurrent = p.storyId === storyId;
  const localChunks = splitNarrationText(getNarrationText(storyId));
  const chunks = isCurrent && p.chunks.length ? p.chunks : localChunks;
  const cursor = isCurrent ? p.cursor : 0;
  const state = isCurrent ? p.state : "idle";
  const storyIndex = stories.findIndex((item) => item.id === storyId);
  const previousStory = storyIndex > 0 ? stories[storyIndex - 1] : undefined;
  const nextStory = storyIndex >= 0 && storyIndex < stories.length - 1 ? stories[storyIndex + 1] : undefined;

  const queueActive = Boolean(queue && queue.status !== "idle" && queue.storyId === storyId);
  const transitioning = queue?.status === "transitioning";
  const introActive = Boolean(intro?.isPlaying && (intro.storyId === storyId || intro.transitionStoryId === storyId));
  const playing = queueActive
    ? queue!.status === "playing" || transitioning
    : state === "playing";
  const positionLabel = chunks.length
    ? `Sentence ${Math.min(cursor + 1, chunks.length)} of ${chunks.length}`
    : "No narration position";
  const percent = isCurrent ? p.percent : 0;

  const playText = queueActive
    ? transitioning
      ? "Intro"
      : queue!.status === "playing"
        ? "Pause"
        : queue!.status === "paused"
          ? "Resume"
          : "Play"
    : introActive
      ? "Cancel intro"
      : state === "playing"
        ? "Pause"
        : state === "paused"
          ? "Resume"
          : "Play";

  function togglePlayback() {
    if (queue) {
      queue.toggle(storyId);
      return;
    }
    if (state === "playing") p.pause();
    else p.playStory(storyId);
  }

  function skipTo(target: Story | undefined, direction: "previous" | "next") {
    if (!target) return;
    if (queue && queue.status !== "idle") {
      if (direction === "previous") queue.previous();
      else queue.next();
      return;
    }
    navigate(`/stories/${encodeURIComponent(target.id)}`);
    p.playStory(target.id, { restart: true });
  }

  const collapse = () => navigate("/stories");

  const onTouchStart = (event: React.TouchEvent) => {
    const touch = event.touches[0];
    touchStartRef.current = { x: touch.clientX, y: touch.clientY };
  };
  const onTouchEnd = (event: React.TouchEvent) => {
    const start = touchStartRef.current;
    touchStartRef.current = null;
    if (!start) return;
    const touch = event.changedTouches[0];
    const deltaY = touch.clientY - start.y;
    const deltaX = touch.clientX - start.x;
    // Swipe down (or up past the artwork) collapses into the mini-player.
    if (Math.abs(deltaY) >= 90 && Math.abs(deltaX) < 70) collapse();
  };

  const currentChunk = chunks[cursor];
  const upcoming = chunks.slice(cursor + 1, cursor + 1 + KARAOKE_NEXT_LINES);
  const shuffleOn = queue?.orderMode === "shuffle";
  const chapters = useMemo(() => getChapters(storyId), [storyId]);
  const activeChapter = chapterAt(chapters, cursor);
  const karaokeLabel = introActive || transitioning
    ? "Intro"
    : activeChapter
      ? chapterHeadingLabel(activeChapter)
      : playing
        ? "Now playing"
        : "Begin the story";

  return (
    <section
      className="listen-surface"
      aria-label="Story player"
      data-testid="listen-surface"
      style={{
        "--ls-bg": palette.bg,
        "--ls-bg-soft": palette.bgSoft,
      } as React.CSSProperties}
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
    >
      {/* Full-screen artwork fills the surface; the HUD floats above it. */}
      <div className="ls-canvas" aria-hidden="true">
        <StoryArtwork story={story} eager decorative className="ls-canvas-art" />
        <span className="ls-canvas-scrim" />
      </div>

      <p className="sr-only" role="status" aria-live="polite">
        {state === "playing" && currentChunk ? currentChunk.text : ""}
      </p>

      <div className="ls-main">
        {readAlong && (
          <aside className="ls-readalong" aria-label="Read along">
            <div className="ls-readalong-head">
              <span className="ls-karaoke-label">Read along</span>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setReadAlong(false)}>Hide text</button>
            </div>
            <NarrationText storyId={storyId} variant="along" testId="story-transcript" />
          </aside>
        )}

        {!p.supported && (
          <p className="ls-unavailable small" role="status">Narration is unavailable here. The complete text remains readable.</p>
        )}

        {intro?.error && (
          <div className="music-recovery">
            <span className="small" role="status">{intro.error}</span>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => {
                intro.cancelIntro();
                if (queue && queue.status !== "idle" && queue.storyId) queue.resume();
                else p.playStory(storyId, { skipIntro: true });
              }}
            >
              Continue narration
            </button>
          </div>
        )}

        <div className="ls-hud" data-testid="ls-hud">
          <div className="ls-hud-disclosures">
            <span className="ls-disclosure">● Device narration</span>
            <span className="ls-disclosure ls-draft">{statusLabel || "Draft preview"}</span>
            {coverCaption && <span className="ls-disclosure">{coverCaption}</span>}
            <button type="button" className="ls-caption-btn" onClick={onOpenSheet}>Source &amp; credits</button>
          </div>

          <div className="ls-hud-row">
            <div className="ls-hud-id">
              <button type="button" className="ls-icon-btn ls-hud-back" aria-label="Back to stories" onClick={collapse}>
                <ChevronLeftIcon />
              </button>
              <div className="ls-hud-titles">
                <h1 className="ls-title" lang={story.language}>{story.title.display}</h1>
                <p className="ls-byline">
                  <span>{story.author}</span>
                  <span aria-hidden="true">·</span>
                  <span>{languageLabel(story.language)}</span>
                </p>
              </div>
              <div className="ls-hud-quick">
                <button
                  type="button"
                  className="ls-icon-btn"
                  aria-pressed={readAlong}
                  aria-label="Read along"
                  title="Read along"
                  onClick={() => setReadAlong((open) => !open)}
                >
                  <BookIcon />
                </button>
                <button
                  type="button"
                  className="ls-chip"
                  aria-label={`${p.rate.toFixed(1)}× speed — narration speed`}
                  onClick={onOpenSheet}
                >
                  {p.rate.toFixed(1)}×
                </button>
                <button
                  type="button"
                  className="ls-chip"
                  aria-label={`Sleep timer${p.sleepRemaining !== null ? ` · ${Math.ceil(p.sleepRemaining / 60)} min left` : ""}`}
                  onClick={onOpenSheet}
                >
                  Sleep timer
                </button>
              </div>
            </div>

            <div className="ls-karaoke" aria-hidden="true">
              <span className="ls-karaoke-label" data-testid="ls-karaoke-label">{karaokeLabel}</span>
              {currentChunk ? (
                <button
                  type="button"
                  className="ls-karaoke-current"
                  onClick={() => p.supported && p.replaySentence()}
                  aria-label="Replay current sentence"
                  tabIndex={-1}
                >
                  <span lang={story.language}><ChunkContent text={currentChunk.text} wordCursor={isCurrent && p.highlight ? p.wordCursor : null} /></span>
                </button>
              ) : (
                <p className="ls-karaoke-current">{story.title.display}</p>
              )}
              {upcoming.map((chunk, index) => (
                <p key={`${cursor + 1 + index}`} className="ls-karaoke-next" lang={story.language}>{chunk.text}</p>
              ))}
            </div>

            <div className="ls-transport" role="group" aria-label="Playback controls">
              <button
                type="button"
                className="ls-icon-btn"
                aria-pressed={Boolean(shuffleOn)}
                aria-label={shuffleOn ? "Shuffle is on — switch to sequential order" : "Shuffle the collection"}
                title={shuffleOn ? "Shuffle on" : "Shuffle"}
                disabled={!queue || queue.status === "idle"}
                onClick={() => queue?.setOrderMode(shuffleOn ? "sequential" : "shuffle")}
              >
                {shuffleOn ? <ShuffleIcon /> : <SequentialIcon />}
              </button>
              <button
                type="button"
                className="ls-icon-btn"
                aria-label="Previous story"
                title={previousStory?.title.display || "Previous story"}
                disabled={!previousStory}
                data-testid="previous-story"
                onClick={() => skipTo(previousStory, "previous")}
              >
                <SkipBackIcon />
              </button>
              <button
                type="button"
                className="ls-play"
                onClick={togglePlayback}
                disabled={!p.supported || (!chunks.length && !queueActive)}
                aria-label={playText}
              >
                {playing ? <PauseIcon /> : <PlayIcon />}
              </button>
              <button
                type="button"
                className="ls-icon-btn"
                aria-label="Next story"
                title={nextStory?.title.display || "Next story"}
                disabled={!nextStory}
                data-testid="next-story"
                onClick={() => skipTo(nextStory, "next")}
              >
                <SkipForwardIcon />
              </button>
              <button type="button" className="ls-icon-btn" aria-label="Queue and story options" title="Queue and options" onClick={onOpenSheet}>
                <SequentialIcon />
              </button>
            </div>
          </div>

          <label className="ls-seek">
            <span className="sr-only">Story position</span>
            <input
              type="range"
              min="0"
              max={Math.max(0, chunks.length - 1)}
              step="1"
              value={Math.min(cursor, Math.max(0, chunks.length - 1))}
              disabled={!chunks.length}
              onChange={(event) => p.seekStory(storyId, Number(event.target.value))}
              aria-label="Narration position"
              aria-valuetext={positionLabel}
            />
          </label>
          <div className="ls-progress-labels">
            <span>{positionLabel}</span>
            <span>{transitioning || introActive ? "Intro" : `${percent}%`}</span>
          </div>
        </div>
      </div>
    </section>
  );
}

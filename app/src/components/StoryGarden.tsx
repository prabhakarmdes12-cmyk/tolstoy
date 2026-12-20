import { useEffect, useMemo, useRef, useState } from "react";
import type { CSSProperties, ReactNode } from "react";
import { Link, useNavigate } from "react-router-dom";
import { languageLabel, stories } from "../lib/content";
import { getNarrationText, splitNarrationText } from "../lib/narrationText";
import { isInteractiveTarget, hasKeyboardModifier } from "../lib/keyboard";
import { usePlayer } from "../lib/playerContext";
import { useReaderSettings } from "../lib/readerSettings";
import { useIntroMusic } from "../lib/introMusicContext";
import { usePlaybackQueue } from "../lib/playbackQueueContext";
import { useArtPalette } from "../lib/artPalette";
import { toggleBookmark, useBookmarks } from "../lib/bookmarks";
import { getReadingPosition, saveReadingPosition } from "../lib/readingPosition";
import { chapterAt, getChapters } from "../lib/chapters";
import type { Chapter } from "../lib/chapters";
import type { DemoRetelling, Story, StoryExperience } from "../lib/types";
import { DemoExperience } from "./DemoExperience";
import { ListenSurface } from "./ListenSurface";
import { NarrationText } from "./NarrationText";
import { PlayerSheet } from "./PlayerSheet";
import { ReaderSettingsPopover } from "./ReaderToolbar";
import { StoryArtwork } from "./StoryCover";

type Props = {
  story: Story;
  demo?: DemoRetelling;
  experience?: StoryExperience;
  coverCaption?: string;
  statusLabel?: string;
  details?: ReactNode;
};

function StoryHeading({ story, statusLabel, coverCaption, headingRef }: {
  story: Story;
  statusLabel?: string;
  coverCaption?: string;
  headingRef?: React.Ref<HTMLHeadingElement>;
}) {
  return (
    <header className="story-heading-block">
      <h1 ref={headingRef} tabIndex={-1} className="garden-title" lang={story.language}>{story.title.display}</h1>
      <p className="story-byline">
        <span>{story.author}</span>
        <span aria-hidden="true">·</span>
        <span>{languageLabel(story.language)}</span>
        <span aria-hidden="true">·</span>
        <span>{story.readingMinutesEstimate} min</span>
      </p>
      <div className="story-heading-disclosures">
        {statusLabel && <span className="garden-status-pill">{statusLabel}</span>}
        {coverCaption && <span className="garden-draft-note">{coverCaption}</span>}
      </div>
    </header>
  );
}

/** Story skip for experience pages (the Listen surface owns its own). */
function DemoSkip({ storyId }: { storyId: string }) {
  const player = usePlayer();
  const queue = usePlaybackQueue();
  const navigate = useNavigate();
  const storyIndex = stories.findIndex((item) => item.id === storyId);
  const previousStory = storyIndex > 0 ? stories[storyIndex - 1] : undefined;
  const nextStory = storyIndex >= 0 && storyIndex < stories.length - 1 ? stories[storyIndex + 1] : undefined;
  const skipTo = (target: Story | undefined, direction: "previous" | "next") => {
    if (!target) return;
    if (queue && queue.status !== "idle") {
      if (direction === "previous") queue.previous();
      else queue.next();
      return;
    }
    navigate(`/stories/${encodeURIComponent(target.id)}`);
    player.playStory(target.id, { restart: true });
  };
  return (
    <nav className="demo-skip" aria-label="Previous and next story">
      <button type="button" className="btn btn-secondary btn-sm" disabled={!previousStory} data-testid="previous-story" aria-label="Previous story" onClick={() => skipTo(previousStory, "previous")}>
        ← Previous story
      </button>
      <button type="button" className="btn btn-secondary btn-sm" disabled={!nextStory} data-testid="next-story" aria-label="Next story" onClick={() => skipTo(nextStory, "next")}>
        Next story →
      </button>
    </nav>
  );
}

function ChapterNav({ storyId, demo, sceneIndex }: { storyId: string; demo?: DemoRetelling; sceneIndex: number }) {
  // Gated on real chapter divisions: experience/demo scenes, or अध्याय
  // headings embedded in the story text. Plain stories render nothing —
  // never fake chapters.
  const chapters = useMemo(() => (demo ? [] : getChapters(storyId)), [storyId, demo]);
  const queue = usePlaybackQueue();
  const player = usePlayer();
  if (chapters.length <= 1) return null;

  // Text chapters track the reader's cursor; demo chapters track the queue.
  const textMode = chapters[0]?.chunk !== undefined;
  const cursor = player.storyId === storyId ? player.cursor : 0;
  const activeChapter = chapterAt(chapters, cursor);
  const current = textMode
    ? Math.max(0, activeChapter?.index ?? 0)
    : Math.min(Math.max(sceneIndex, 0), chapters.length - 1);

  const go = (chapter: Chapter) => {
    if (chapter.chunk !== undefined) {
      player.seekStory(storyId, chapter.chunk);
      // Optional call: jsdom does not implement scrollIntoView.
      requestAnimationFrame(() => {
        document.getElementById(`chapter-chunk-${chapter.chunk}`)?.scrollIntoView?.({ block: "start", behavior: "smooth" });
      });
      return;
    }
    if (chapter.scene !== undefined) queue?.selectScene(storyId, chapter.scene);
  };

  const introChunks = textMode && chapters[0].chunk !== undefined ? chapters[0].chunk : 0;
  const inIntro = introChunks > 0 && cursor < introChunks;

  return (
    <nav className="chapter-nav" aria-label="Chapters" data-testid="chapter-nav">
      <div className="chapter-nav-row">
        <button type="button" className="btn btn-secondary btn-sm" disabled={current === 0} onClick={() => go(chapters[current - 1])}>
          ← {chapters[current - 1]?.title || "Previous chapter"}
        </button>
        <span className="small" role="status">Chapter {current + 1} of {chapters.length}: {chapters[current].title}</span>
        <button type="button" className="btn btn-secondary btn-sm" disabled={current >= chapters.length - 1} onClick={() => go(chapters[current + 1])}>
          {chapters[current + 1]?.title || "Next chapter"} →
        </button>
      </div>
      {textMode && (
        <div className="chapter-nav-tools">
          <label className="field chapter-jump">
            <span className="sr-only">Jump to chapter</span>
            <select
              value={current}
              aria-label="Jump to chapter"
              onChange={(event) => go(chapters[Number(event.target.value)] ?? chapters[0])}
            >
              {chapters.map((chapter, index) => (
                <option key={chapter.index} value={index}>अध्याय {index + 1}: {chapter.title}</option>
              ))}
            </select>
          </label>
          {inIntro && (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              data-testid="skip-intro"
              onClick={() => go(chapters[0])}
            >
              Skip intro · अध्याय 1 →
            </button>
          )}
        </div>
      )}
    </nav>
  );
}

/** Route-level reader shell; providers remain above it across mode changes. */
export function StoryGarden({ story, demo, experience, coverCaption, statusLabel, details }: Props) {
  const player = usePlayer();
  const music = useIntroMusic();
  const queue = usePlaybackQueue();
  const { mode, setMode } = player;
  const headingRef = useRef<HTMLHeadingElement>(null);
  const reader = useReaderSettings();
  const palette = useArtPalette(story.id);
  const bookmarks = useBookmarks(story.id);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [readerSheetOpen, setReaderSheetOpen] = useState(false);
  const [chromeHidden, setChromeHidden] = useState(false);
  const lastScrollRef = useRef(0);
  const lastSaveRef = useRef(0);
  const queueActive = Boolean(queue && queue.status !== "idle" && queue.storyId === story.id);

  const localChunks = useMemo(() => splitNarrationText(getNarrationText(story.id)), [story.id]);
  const activeChunks = player.storyId === story.id && player.chunks.length ? player.chunks : localChunks;
  const activeSentence = player.storyId === story.id ? Math.min(player.cursor, Math.max(0, activeChunks.length - 1)) : 0;
  const bookmarkedNow = bookmarks.some((item) => item.sentence === activeSentence);

  useEffect(() => {
    headingRef.current?.focus({ preventScroll: true });
  }, [story.id]);

  // The full reader is on screen here, so the persistent bar collapses to the
  // floating mini-player instead of repeating these transport controls.
  const registerFullTransport = player.registerFullTransport;
  useEffect(() => registerFullTransport(), [registerFullTransport]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.repeat || hasKeyboardModifier(event) || isInteractiveTarget(event.target)) return;
      if (event.key.toLowerCase() === "m") {
        event.preventDefault();
        setMode(mode === "listen" ? "read" : "listen");
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mode, setMode]);

  // Restore the saved reading position in Read mode — seed the shared player
  // without autoplaying; narration starts only when the reader asks.
  useEffect(() => {
    if (mode !== "read") return;
    const saved = getReadingPosition(story.id);
    if (player.storyId === story.id) {
      if (saved && saved.cursor > 0) player.seekStory(story.id, saved.cursor);
    } else if (!player.storyId) {
      player.seekStory(story.id, saved?.cursor ?? 0);
    }
    if (saved && saved.scrollY > 0) {
      const frame = requestAnimationFrame(() => window.scrollTo(0, saved.scrollY));
      return () => cancelAnimationFrame(frame);
    }
    // Intentionally keyed to story/mode only: restoring is a mount-time event.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [story.id, mode]);

  // Persist the reading position (sentence + scroll) while reading.
  useEffect(() => {
    if (mode !== "read") return;
    const persist = (force = false) => {
      const now = Date.now();
      if (!force && now - lastSaveRef.current < 400) return;
      lastSaveRef.current = now;
      const cursor = player.storyId === story.id ? player.cursor : 0;
      saveReadingPosition(story.id, cursor, window.scrollY);
    };
    const onScroll = () => persist();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      persist(true);
    };
  }, [story.id, mode, player.cursor, player.storyId]);

  // Hide the chrome while the reader scrolls into the text; any focus or
  // scroll-up brings it back (keyboard users are never locked out).
  useEffect(() => {
    if (mode !== "read") return;
    lastScrollRef.current = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      if (y > lastScrollRef.current + 6 && y > 140) setChromeHidden(true);
      else if (y < lastScrollRef.current - 6) setChromeHidden(false);
      lastScrollRef.current = y;
    };
    const onFocusIn = () => setChromeHidden(false);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("focusin", onFocusIn);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("focusin", onFocusIn);
    };
  }, [mode]);

  const clearForNavigation = () => {
    queue?.stop();
    player.clearStory();
    music?.stopMusic();
  };
  const title = story.title.display;

  const onToggleBookmark = () => {
    const chunk = activeChunks[activeSentence];
    const snippet = (chunk?.text || title).replace(/\s+/g, " ").trim().slice(0, 72);
    toggleBookmark(story.id, activeSentence, snippet);
  };

  const seekAndPlay = (sentence: number) => {
    if (!player.supported) return;
    player.playStory(story.id, { startAt: sentence });
  };

  return (
    <section
      className={`story-garden ${mode}-mode${queueActive ? " queue-active" : ""}${mode === "read" && chromeHidden ? " chrome-hidden" : ""}`}
      aria-label={`${title} story experience`}
      data-mode={mode}
      data-reader-theme={reader.theme}
      style={{
        "--reader-font": `${reader.fontSize}px`,
        "--reader-lh": String(reader.lineHeight),
        "--reader-measure": `${reader.measure}ch`,
        ...(mode === "listen" ? { "--ls-bg": palette.bg, "--ls-bg-soft": palette.bgSoft } : {}),
      } as CSSProperties}
    >
      {demo && (
        <>
          <div className="garden-backdrop" aria-hidden="true">
            <StoryArtwork story={story} eager decorative className="garden-backdrop-art" />
          </div>
          <div className="garden-scrim" aria-hidden="true" />
        </>
      )}

      <div className={`garden-inner${demo ? " with-demo" : ""}`}>
        <header className={`garden-chrome${chromeHidden ? " is-hidden" : ""}`}>
          <div className="garden-chrome-left">
            <Link to="/stories" className="garden-all-stories" onClick={clearForNavigation}>← Stories</Link>
            <span className="garden-wordmark">Story Garden</span>
          </div>
          <div className="mode-switch" role="group" aria-label="Reading mode">
            <button type="button" className={mode === "listen" ? "active" : ""} aria-pressed={mode === "listen"} aria-keyshortcuts="M" onClick={() => setMode("listen")}>Listen</button>
            <button type="button" className={mode === "read" ? "active" : ""} aria-pressed={mode === "read"} aria-keyshortcuts="M" onClick={() => setMode("read")}>Read</button>
          </div>
          <div className="garden-chrome-actions">
            {mode === "read" && (
              <button
                type="button"
                className="chrome-btn"
                aria-label="Reading settings"
                aria-expanded={readerSheetOpen}
                onClick={() => setReaderSheetOpen((open) => !open)}
              >
                Aa
              </button>
            )}
            <button
              type="button"
              className="chrome-btn"
              aria-label={bookmarkedNow ? "Remove bookmark from current sentence" : "Bookmark current sentence"}
              aria-pressed={bookmarkedNow}
              onClick={onToggleBookmark}
              disabled={!activeChunks.length}
            >
              {bookmarkedNow ? "◆" : "◇"}
            </button>
            <button
              type="button"
              className="chrome-btn"
              aria-label="Story options"
              aria-expanded={sheetOpen}
              onClick={() => setSheetOpen(true)}
            >
              ···
            </button>
          </div>
        </header>

        <p className="sr-only" role="status" aria-live="polite">{mode === "listen" ? "Listen mode" : "Read mode"}. Story position preserved.</p>

        {/* One stable reader host: keyed children keep DemoExperience (and its
            audio element) mounted across Listen/Read switches. */}
        <div
          id="story-garden-reader"
          className={`garden-reader${demo ? " demo-host" : mode === "listen" ? "" : " read-single"}`}
          aria-label={`${mode === "listen" ? "Listen" : "Read"} story reader`}
        >
          {demo ? (
            <>
              <StoryHeading key="heading" story={story} statusLabel={statusLabel} coverCaption={coverCaption} headingRef={headingRef} />
              {mode === "listen" && <DemoSkip key="skip" storyId={story.id} />}
              {mode === "read" && (
                <figure key="plate" className="read-plate">
                  <StoryArtwork story={story} eager />
                  {coverCaption && <figcaption>{coverCaption}</figcaption>}
                </figure>
              )}
              <DemoExperience key="experience" demo={demo} experience={experience} mode={mode} />
            </>
          ) : mode === "listen" ? (
            <ListenSurface key="listen" story={story} statusLabel={statusLabel} coverCaption={coverCaption} onOpenSheet={() => setSheetOpen(true)} />
          ) : (
            <article key="article" className="read-article">
              <StoryHeading story={story} statusLabel={statusLabel} coverCaption={coverCaption} headingRef={headingRef} />
              <figure className="read-plate">
                <StoryArtwork story={story} eager />
                {coverCaption && <figcaption>{coverCaption}</figcaption>}
              </figure>
              <ChapterNav storyId={story.id} demo={demo} sceneIndex={queue?.sceneIndex ?? 0} />
              <NarrationText storyId={story.id} variant="read" showBookmarks testId="story-transcript" />
            </article>
          )}
        </div>
      </div>

      <ReaderSettingsPopover open={readerSheetOpen} onClose={() => setReaderSheetOpen(false)} />
      <PlayerSheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        story={story}
        details={details}
        onSeek={seekAndPlay}
      />
    </section>
  );
}

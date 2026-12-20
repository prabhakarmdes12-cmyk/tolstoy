import { useEffect, useRef } from "react";
import type { CSSProperties, ReactNode } from "react";
import { Link } from "react-router-dom";
import { languageLabel, stories } from "../lib/content";
import { isInteractiveTarget, hasKeyboardModifier } from "../lib/keyboard";
import { usePlayer } from "../lib/playerContext";
import { useReaderSettings } from "../lib/readerSettings";
import { useIntroMusic } from "../lib/introMusicContext";
import { usePlaybackQueue } from "../lib/playbackQueueContext";
import type { DemoRetelling, Story, StoryExperience } from "../lib/types";
import { ChevronLeftIcon, ChevronRightIcon } from "./ControlIcons";
import { DemoExperience } from "./DemoExperience";
import { IntroMusicControls } from "./IntroMusicProvider";
import { NarrationPlayer } from "./NarrationPlayer";
import { StoryArtwork } from "./StoryCover";
import { StoryLink } from "./StoryLink";

type Props = {
  story: Story;
  demo?: DemoRetelling;
  experience?: StoryExperience;
  coverCaption?: string;
  statusLabel?: string;
  details?: ReactNode;
};

/** Route-level reader shell; providers remain above it across mode changes. */
export function StoryGarden({ story, demo, experience, coverCaption, statusLabel, details }: Props) {
  const player = usePlayer();
  const music = useIntroMusic();
  const queue = usePlaybackQueue();
  const { mode, setMode } = player;
  const headingRef = useRef<HTMLHeadingElement>(null);
  const reader = useReaderSettings();
  const storyIndex = stories.findIndex((item) => item.id === story.id);
  const previous = storyIndex > 0 ? stories[storyIndex - 1] : undefined;
  const next = storyIndex >= 0 ? stories[storyIndex + 1] : undefined;
  const queueActive = Boolean(queue && queue.status !== "idle" && queue.storyId === story.id);

  useEffect(() => {
    headingRef.current?.focus({ preventScroll: true });
  }, [story.id]);

  // The full reader is on screen here, so the persistent bar collapses to
  // status + Stop instead of repeating these transport controls.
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

  const clearForNavigation = () => {
    queue?.stop();
    player.clearStory();
    music?.stopMusic();
  };
  const title = story.title.display;

  return (
    <section
      className={`story-garden ${mode}-mode${queueActive ? " queue-active" : ""}`}
      aria-label={`${title} story experience`}
      data-mode={mode}
      data-reader-theme={reader.theme}
      style={{
        "--reader-font": `${reader.fontSize}px`,
        "--reader-lh": String(reader.lineHeight),
        "--reader-measure": `${reader.measure}ch`,
      } as CSSProperties}
    >
      <div className="garden-backdrop" aria-hidden="true">
        <StoryArtwork story={story} eager decorative className="garden-backdrop-art" />
      </div>
      <div className="garden-scrim" aria-hidden="true" />
      <div className="garden-inner">
        <header className="garden-topbar">
          <div className="garden-heading">
            <Link to="/stories" className="garden-all-stories" onClick={clearForNavigation}>← Stories</Link>
            <span className="eyebrow">Story Garden</span>
            <h1 ref={headingRef} tabIndex={-1} className="garden-title" lang={story.language}>{title}</h1>
            <div className="card-meta garden-meta" aria-label="Story details summary">
              <span className="pill">{languageLabel(story.language)}</span>
              <span className="pill">{story.readingMinutesEstimate} min</span>
            </div>
            {statusLabel && <span className="garden-status-pill">{statusLabel}</span>}
            {coverCaption && <p className="garden-draft-note">{coverCaption}</p>}
          </div>
          <div className="garden-actions">
            <details className="garden-details">
              <summary aria-label="Story information" title="Story information"><span aria-hidden="true">i</span><span className="details-summary-text">Details</span></summary>
              <div className="garden-details-panel">
                {details}
                <div className="garden-audio-settings">
                  <h2>Audio &amp; shortcuts</h2>
                  <IntroMusicControls />
                  <p className="small"><kbd>M</kbd> switch mode · <kbd>Space</kbd> play/pause · <kbd>Esc</kbd> stop the continuous queue</p>
                </div>
              </div>
            </details>
            <div className="mode-switch" role="group" aria-label="Reading mode">
              <button type="button" className={mode === "listen" ? "active" : ""} aria-pressed={mode === "listen"} aria-keyshortcuts="M" aria-controls="story-garden-reader" onClick={() => setMode("listen")}>Listen</button>
              <button type="button" className={mode === "read" ? "active" : ""} aria-pressed={mode === "read"} aria-keyshortcuts="M" aria-controls="story-garden-reader" onClick={() => setMode("read")}>Read</button>
            </div>
            <nav className="garden-story-nav" aria-label="Previous and next story">
              {previous ? (
                <StoryLink storyId={previous.id} onClick={clearForNavigation} aria-label="Previous story" title={previous.title.display} data-testid="previous-story"><ChevronLeftIcon /><span className="story-nav-label">Prev</span></StoryLink>
              ) : (
                <button type="button" disabled aria-label="Previous story" data-testid="previous-story"><ChevronLeftIcon /><span className="story-nav-label">Prev</span></button>
              )}
              {next ? (
                <StoryLink storyId={next.id} onClick={clearForNavigation} aria-label="Next story" title={next.title.display} data-testid="next-story"><span className="story-nav-label">Next</span><ChevronRightIcon /></StoryLink>
              ) : (
                <button type="button" disabled aria-label="Next story" data-testid="next-story"><span className="story-nav-label">Next</span><ChevronRightIcon /></button>
              )}
            </nav>
          </div>
        </header>

        <p className="sr-only" role="status" aria-live="polite">{mode === "listen" ? "Listen mode" : "Read mode"}. Story position preserved.</p>

        <div id="story-garden-reader" className={`garden-reader${!experience ? " with-cover" : ""}`} aria-label={`${mode === "listen" ? "Listen" : "Read"} story reader`}>
          {!experience && (
            <figure className="garden-cover">
              <StoryArtwork story={story} eager />
              {coverCaption && <figcaption>{coverCaption}</figcaption>}
            </figure>
          )}
          {demo ? (
            <DemoExperience key={story.id} demo={demo} experience={experience} mode={mode} />
          ) : (
            <NarrationPlayer key={story.id} storyId={story.id} mode={mode} />
          )}
        </div>
      </div>
    </section>
  );
}

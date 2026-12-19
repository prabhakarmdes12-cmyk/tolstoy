import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { getCoverArtwork, stories } from "../lib/content";
import { isInteractiveTarget, hasKeyboardModifier } from "../lib/keyboard";
import { usePlayer } from "../lib/playerContext";
import type { DemoRetelling, Story, StoryExperience } from "../lib/types";
import { DemoExperience } from "./DemoExperience";
import { IntroMusicControls } from "./IntroMusicProvider";
import { NarrationPlayer } from "./NarrationPlayer";
import { StoryArtwork } from "./StoryCover";

type Props = {
  story: Story;
  demo?: DemoRetelling;
  experience?: StoryExperience;
  coverCaption?: string;
  statusLabel?: string;
};

/**
 * The route-level shell for the two views. PlayerProvider remains above this
 * component. StoryIntroProvider inside the router supplies one route-aware
 * provider to this shell and the mini-player without resetting on a mode switch.
 */
export function StoryGarden({ story, demo, experience, coverCaption, statusLabel }: Props) {
  const player = usePlayer();
  const { mode, setMode } = player;
  const headingRef = useRef<HTMLHeadingElement>(null);
  const storyIndex = stories.findIndex((item) => item.id === story.id);
  const previous = storyIndex > 0 ? stories[storyIndex - 1] : undefined;
  const next = storyIndex >= 0 ? stories[storyIndex + 1] : undefined;
  const artwork = experience?.cover || getCoverArtwork(story.id);

  useEffect(() => {
    headingRef.current?.focus({ preventScroll: true });
  }, [story.id]);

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

  const clearForNavigation = () => player.clearStory();
  const title = story.title.display;

  return (
    <section className={`story-garden ${mode}-mode`} aria-label={`${title} story experience`} data-mode={mode}>
        {!experience && artwork && (
          <div className="garden-backdrop" aria-hidden="true" style={{ backgroundImage: `url("${artwork.src}")` }} />
        )}
        <div className="garden-scrim" aria-hidden="true" />
        <div className="garden-inner">
          <header className="garden-topbar">
            <div className="garden-heading">
              <Link to="/stories" className="garden-all-stories">← All stories</Link>
              <span className="eyebrow">{story.collection} · {mode === "listen" ? "Cinematic Listen" : "Illustrated Read"}</span>
              <h1 ref={headingRef} tabIndex={-1} className="garden-title" lang={story.language}>{title}</h1>
              <div className="card-meta garden-meta" aria-label="Story details summary">
                <span className="pill">{story.language === "hi" ? "Hindi" : "English"}</span>
                <span className="pill">{story.theme}</span>
                <span className="pill">{story.readingMinutesEstimate} min</span>
              </div>
              <p className="garden-mode-note">
                {mode === "listen" ? "Full-screen art, live narration highlighting, and bottom-docked controls." : "A calm, scrollable book with illustrations and clear scene breaks."}
                {" "}Switching modes keeps this story position.
              </p>
              {statusLabel && <span className="garden-status-pill">{statusLabel}</span>}
              <p className="garden-draft-note">{experience ? "AI-generated artwork and synthetic narration are unreviewed drafts unless clearance is recorded below." : coverCaption}</p>
            </div>
            <div className="garden-actions">
              <div className="mode-switch" role="group" aria-label="Reading mode">
                <button type="button" className={mode === "listen" ? "active" : ""} aria-pressed={mode === "listen"} aria-keyshortcuts="M" aria-controls="story-garden-reader" onClick={() => setMode("listen")}>Listen</button>
                <button type="button" className={mode === "read" ? "active" : ""} aria-pressed={mode === "read"} aria-keyshortcuts="M" aria-controls="story-garden-reader" onClick={() => setMode("read")}>Read</button>
              </div>
              <nav className="garden-story-nav" aria-label="Previous and next story">
                {previous ? (
                  <Link to={`/stories/${previous.id}`} onClick={clearForNavigation} aria-label="Previous story" title={previous.title.display} data-testid="previous-story">← Previous story</Link>
                ) : (
                  <button type="button" disabled aria-label="Previous story" data-testid="previous-story">← Previous story</button>
                )}
                {next ? (
                  <Link to={`/stories/${next.id}`} onClick={clearForNavigation} aria-label="Next story" title={next.title.display} data-testid="next-story">Next story →</Link>
                ) : (
                  <button type="button" disabled aria-label="Next story" data-testid="next-story">Next story →</button>
                )}
              </nav>
            </div>
          </header>

          <div className="garden-utility-bar">
            <IntroMusicControls />
            <span className="garden-shortcut-hint"><kbd>M</kbd> switch mode · <kbd>Space</kbd> play/pause</span>
          </div>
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

import { useEffect, useRef } from "react";
import { usePlayer } from "../lib/playerContext";
import { useIntroMusic } from "../lib/introMusicContext";
import { usePlaybackQueue } from "../lib/playbackQueueContext";
import { getStory, getExperience, stories } from "../lib/content";
import { getNarrationText, splitNarrationText } from "../lib/narrationText";
import {
  ChevronDownIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  PauseIcon,
  PlayIcon,
  ReplayIcon,
  SkipBackIcon,
  SkipForwardIcon,
} from "./ControlIcons";
import { BackgroundMusicQuickControl } from "./IntroMusicProvider";
import { ChunkContent } from "./NarrationPlayer";
import { QueueOrderToggle } from "./QueueOrderToggle";
import { StoryArtwork } from "./StoryCover";
import { StoryLink } from "./StoryLink";

type Props = { open: boolean; onClose: () => void };

/**
 * Spotify-style full-screen Now Playing: large artwork, the current sentence
 * as a karaoke line (the same follow-along the page uses), transport, listening
 * controls, and an "Up next" peek. Esc or the backdrop closes it.
 */
export function FullScreenPlayer({ open, onClose }: Props) {
  const p = usePlayer();
  const intro = useIntroMusic();
  const queue = usePlaybackQueue();
  const closeRef = useRef<HTMLButtonElement | null>(null);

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

  if (!open) return null;

  const storyId = queue && queue.status !== "idle" && queue.storyId ? queue.storyId : p.storyId;
  if (!storyId) return null;
  const story = getStory(storyId);
  if (!story) return null;

  const experience = getExperience(storyId);
  const isCurrent = p.storyId === storyId;
  const localChunks = splitNarrationText(getNarrationText(storyId));
  const chunks = isCurrent && p.chunks.length ? p.chunks : localChunks;
  const cursor = isCurrent ? p.cursor : 0;
  const state = isCurrent ? p.state : "idle";
  const captionIndex = chunks.length ? Math.min(Math.max(cursor, 0), chunks.length - 1) : -1;
  const captionChunk = captionIndex >= 0 ? chunks[captionIndex] : undefined;
  const lang = story.language || "en";
  const storyIndex = stories.findIndex((item) => item.id === storyId);
  const previousStory = storyIndex > 0 ? stories[storyIndex - 1] : undefined;
  const nextStory = storyIndex >= 0 && storyIndex < stories.length - 1 ? stories[storyIndex + 1] : undefined;

  const transitioning = queue?.status === "transitioning";
  const introActive = Boolean(intro?.isPlaying && (intro.storyId === storyId || intro.transitionStoryId === storyId));
  const queued = Boolean(queue && queue.status !== "idle" && queue.storyId === storyId);
  const scenePosition = queued && experience
    ? `Scene ${queue!.sceneIndex + 1} of ${experience.scenes.length}`
    : null;

  const playText = queued
    ? queue!.status === "playing" || transitioning
      ? "Pause"
      : queue!.status === "paused"
        ? "Resume"
        : queue!.status === "ended"
          ? "Play again"
          : "Play all"
    : introActive
      ? "Cancel intro"
      : state === "playing"
        ? "Pause"
        : state === "paused"
          ? "Resume"
          : "Play";

  function togglePlayback() {
    if (queued && queue) {
      if (queue.status === "playing" || queue.status === "transitioning") queue.pause();
      else if (queue.status === "paused") queue.resume();
      else queue.start(queue.storyId!, 0);
      return;
    }
    if (introActive) {
      intro?.cancelIntro();
      return;
    }
    if (state === "playing") p.pause();
    else p.playStory(storyId!, { restart: state === "ended" });
  }

  const experienceScenes = experience ? experience.scenes.length : 0;
  // While a queue walks an experience, prev/next step scenes first, then stories.
  const sceneJourney = Boolean(queue && experience);
  const previousDisabled = sceneJourney
    ? queue!.sceneIndex <= 0 && storyIndex <= 0
    : storyIndex <= 0;
  const nextDisabled = sceneJourney
    ? queue!.sceneIndex >= experienceScenes - 1 && storyIndex >= stories.length - 1
    : storyIndex >= stories.length - 1;

  const position = [
    scenePosition || (chunks.length ? `Sentence ${Math.min(cursor + 1, chunks.length)} of ${chunks.length}` : "No narration position"),
    `${isCurrent ? p.percent : 0}%`,
  ].join(" · ");

  const transport = (
    <div className="fsp-transport" role="group" aria-label="Playback controls">
      {queued && queue ? (
        <>
          <button type="button" className="btn btn-secondary" onClick={queue.previous} disabled={previousDisabled} aria-label={experience ? "Previous scene or story" : "Previous story"}>
            <ChevronLeftIcon />Prev
          </button>
          <button type="button" className="btn btn-secondary" onClick={queue.next} disabled={nextDisabled} aria-label={experience ? "Next scene or story" : "Next story"}>
            Next<ChevronRightIcon />
          </button>
        </>
      ) : (
        <>
          {previousStory ? (
            <StoryLink storyId={previousStory.id} className="btn btn-secondary" aria-label="Previous story" title={previousStory.title.display} onClick={() => { onClose(); p.clearStory(); }}>
              <ChevronLeftIcon />Prev
            </StoryLink>
          ) : (
            <button type="button" className="btn btn-secondary" disabled aria-label="Previous story"><ChevronLeftIcon />Prev</button>
          )}
          {nextStory ? (
            <StoryLink storyId={nextStory.id} className="btn btn-secondary" aria-label="Next story" title={nextStory.title.display} onClick={() => { onClose(); p.clearStory(); }}>
              Next<ChevronRightIcon />
            </StoryLink>
          ) : (
            <button type="button" className="btn btn-secondary" disabled aria-label="Next story">Next<ChevronRightIcon /></button>
          )}
        </>
      )}
      <button type="button" className="btn btn-secondary" onClick={p.previousSentence} disabled={!isCurrent || cursor === 0 || introActive} aria-label="Previous sentence">
        <SkipBackIcon />Sentence back
      </button>
      <button type="button" className="btn btn-secondary" onClick={p.replaySentence} disabled={!isCurrent || introActive} aria-label="Replay sentence">
        <ReplayIcon />Replay
      </button>
      <button type="button" className="btn fsp-play" onClick={togglePlayback} disabled={!experience && !p.supported} aria-label={playText}>
        {playText === "Pause" ? <PauseIcon /> : <PlayIcon />}
        {playText}
      </button>
      <button type="button" className="btn btn-secondary" onClick={p.nextSentence} disabled={!isCurrent || cursor >= chunks.length - 1 || introActive} aria-label="Next sentence">
        Sentence next<SkipForwardIcon />
      </button>
    </div>
  );

  // Upcoming stories only — the queue's next stop (or the next catalog entry).
  const upNextList = [nextStory, stories[storyIndex + 2]].filter(Boolean) as typeof stories;

  return (
    <div className="full-screen-player" role="dialog" aria-modal="true" aria-label="Now playing" data-testid="full-screen-player">
      <button type="button" className="fsp-backdrop" tabIndex={-1} aria-hidden="true" onClick={onClose} />
      <div className="fsp-panel">
        <header className="fsp-head">
          <span className="eyebrow">Now playing</span>
          <button ref={closeRef} type="button" className="btn btn-secondary btn-sm" onClick={onClose} aria-label="Close full-screen player">
            <ChevronDownIcon />Close
          </button>
        </header>

        <div className="fsp-art">
          <StoryArtwork story={story} eager decorative />
        </div>

        <div className={`fsp-karaoke${state === "playing" || state === "paused" ? " is-active" : ""}`}>
          <span className="fsp-karaoke-label">{state === "playing" ? "Now playing" : state === "paused" ? "Paused" : "Begin the story"}</span>
          {captionChunk ? (
            <p lang={lang}><ChunkContent text={captionChunk.text} wordCursor={isCurrent && p.highlight ? p.wordCursor : null} /></p>
          ) : (
            <p>{story.title.display} — narration text is unavailable on this device. Open the story to read it.</p>
          )}
        </div>

        <p className="small fsp-position" role="status">{position}{intro?.backgroundEnabled ? ` · ${intro.backgroundProfile?.label || "Story"} music` : ""}</p>

        <label className="field fsp-seek">
          <span className="sr-only">Story position</span>
          <input
            type="range"
            min="0"
            max={Math.max(0, chunks.length - 1)}
            step="1"
            value={Math.min(cursor, Math.max(0, chunks.length - 1))}
            disabled={!chunks.length}
            onChange={(event) => p.seekStory(storyId!, Number(event.target.value))}
            aria-label="Narration position"
            aria-valuetext={chunks.length ? `Sentence ${Math.min(cursor + 1, chunks.length)} of ${chunks.length}` : "No narration position"}
          />
        </label>

        {transport}

        <div className="fsp-settings">
          <label className="field">
            <span>Speed: {p.rate.toFixed(2)}×</span>
            <input type="range" min={0.5} max={2} step={0.05} value={p.rate} onChange={(event) => p.setRate(Number(event.target.value))} disabled={!p.supported} aria-label="Playback speed" />
          </label>
          <label className="field">
            <span>Sleep timer{p.sleepRemaining !== null ? ` · ${Math.ceil(p.sleepRemaining / 60)} min left` : ""}</span>
            <select value={p.sleepMinutes} onChange={(event) => p.setSleepMinutes(Number(event.target.value))}>
              <option value={0}>Off</option>
              <option value={5}>5 minutes</option>
              <option value={15}>15 minutes</option>
              <option value={30}>30 minutes</option>
              <option value={45}>45 minutes</option>
            </select>
          </label>
          <div className="fsp-settings-actions">
            {queued && <QueueOrderToggle />}
            <BackgroundMusicQuickControl />
          </div>
        </div>

        {upNextList.length > 0 && (
          <div className="fsp-up-next">
            <span className="fsp-karaoke-label">Up next</span>
            <ul>
              {upNextList.map((item) => (
                <li key={item.id}>
                  {queued && queue ? (
                    <button type="button" className="btn btn-secondary btn-sm" onClick={() => { queue.start(item.id, 0); }}>
                      {item.title.display}
                    </button>
                  ) : (
                    <StoryLink storyId={item.id} className="btn btn-secondary btn-sm" onClick={onClose}>
                      {item.title.display}
                    </StoryLink>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}
        <p className="small fsp-note">Browser speech synthesis, not a recorded narrator. Preferences stay on this device.</p>
      </div>
    </div>
  );
}

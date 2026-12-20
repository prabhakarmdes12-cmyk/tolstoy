import { useLocation, useNavigate } from "react-router-dom";
import { usePlayer } from "../lib/playerContext";
import { getExperience, getStory, stories } from "../lib/content";
import { useIntroMusic } from "../lib/introMusicContext";
import { usePlaybackQueue } from "../lib/playbackQueueContext";
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  ChevronUpIcon,
  PauseIcon,
  PlayIcon,
  ReplayIcon,
  SkipBackIcon,
  SkipForwardIcon,
  StopIcon,
} from "./ControlIcons";
import { BackgroundMusicQuickControl } from "./IntroMusicProvider";
import { QueueOrderToggle } from "./QueueOrderToggle";
import { StoryArtwork } from "./StoryCover";
import { StoryLink } from "./StoryLink";

type ExpandProps = { onExpand: () => void; label?: string };

function ExpandPlayerButton({ onExpand, label = "Open the player" }: ExpandProps) {
  return (
    <button className="btn btn-secondary btn-sm" type="button" onClick={onExpand} aria-label={label} title={label}>
      <ChevronUpIcon />
    </button>
  );
}

/**
 * The global mini-player. On the story route it floats as a compact card
 * (Read mode); during Listen the full-screen surface owns playback and the
 * bar steps aside. While browsing away it carries the full transport.
 */
export function NowPlayingBar() {
  const p = usePlayer();
  const intro = useIntroMusic();
  const queue = usePlaybackQueue();
  const location = useLocation();
  const navigate = useNavigate();
  const compact = p.fullTransport;
  const onStoryRoute = location.pathname.startsWith("/stories/");
  const listeningOnStory = onStoryRoute && p.mode === "listen";

  const continueAfterMusicError = () => {
    intro?.cancelIntro();
    if (queue && queue.status !== "idle" && queue.storyId) queue.resume();
    else if (p.storyId) p.playStory(p.storyId, { skipIntro: true });
  };
  const musicRecovery = intro?.error ? (
    <div className="music-recovery">
      <span className="small" role="status">{intro.error}</span>
      <button type="button" className="btn btn-secondary btn-sm" onClick={continueAfterMusicError}>Continue narration</button>
    </div>
  ) : null;

  /** Read mode: expand means "show the full player" (Listen surface). */
  const expandToPlayer = () => p.setMode("listen");
  /** Browsing: expand means "take me to the story's player". */
  const expandToStory = (storyId: string) => {
    p.setMode("listen");
    navigate(`/stories/${encodeURIComponent(storyId)}`);
  };

  if (listeningOnStory) return null;

  if (queue && queue.status !== "idle" && queue.storyId) {
    const story = getStory(queue.storyId);
    const experience = getExperience(queue.storyId);
    const storyIndex = stories.findIndex((item) => item.id === queue.storyId);
    const hasPrevious = experience ? queue.sceneIndex > 0 || storyIndex > 0 : storyIndex > 0;
    const hasNext = experience
      ? queue.sceneIndex < experience.scenes.length - 1 || storyIndex < stories.length - 1
      : storyIndex >= 0 && storyIndex < stories.length - 1;
    const position = experience ? `Scene ${queue.sceneIndex + 1} of ${experience.scenes.length}` : `${p.percent}%`;
    const transitioning = queue.status === "transitioning";
    const stateLabel = transitioning ? "Intro" : queue.status === "playing" ? "Playing" : queue.status === "paused" ? "Paused" : "Finished";
    const playText = !experience && !p.supported ? "Unavailable" : queue.status === "playing" || transitioning ? "Pause" : queue.status === "paused" ? "Resume" : "Play again";
    const playIcon = playText === "Pause" ? <PauseIcon /> : <PlayIcon />;
    const queuePlayToggle = (
      <button className="btn btn-sm mini-play" type="button" disabled={!experience && !p.supported} onClick={() => {
        if (queue.status === "playing" || queue.status === "transitioning") queue.pause();
        else if (queue.status === "paused") queue.resume();
        else queue.start(queue.storyId!, 0);
      }} aria-label={playText}>{playIcon}</button>
    );

    if (compact) {
      return (
        <div className="now-playing queue-now-playing now-playing-compact mini-player" role="region" aria-label="Continuous playback">
          <div className="shell now-playing-inner">
            <StoryArtwork story={story!} decorative className="mini-art" />
            <div className="now-playing-meta">
              <StoryLink storyId={queue.storyId} className="now-playing-title">{story?.title.display || queue.storyId}</StoryLink>
              <div className="mini-progress" role="progressbar" aria-label="Story progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={p.percent}>
                <div className="mini-progress-fill" style={{ width: `${p.percent}%` }} />
              </div>
              <span className="small mini-sub">{stateLabel} · {position}</span>
            </div>
            <div className="now-playing-controls" role="group" aria-label="Playback shortcuts">
              {queuePlayToggle}
              <button className="btn btn-secondary btn-sm" type="button" onClick={queue.next} disabled={!hasNext} aria-label="Next story"><ChevronRightIcon /></button>
              <ExpandPlayerButton onExpand={expandToPlayer} label="Open the player" />
            </div>
          </div>
          <span className="sr-only" role="status">{queue.message}</span>
        </div>
      );
    }

    return (
      <div className="now-playing queue-now-playing" role="region" aria-label="Continuous playback">
        <div className="shell now-playing-inner">
          <div className="now-playing-meta">
            <span className="now-playing-state" role="status" aria-live="polite" aria-atomic="true">{stateLabel}</span>
            <StoryLink storyId={queue.storyId} className="now-playing-title">{story?.title.display || queue.storyId}</StoryLink>
            <span className="small">{position}{intro?.backgroundEnabled ? ` · ${intro.backgroundProfile?.label || "Story"} music` : ""}</span>
          </div>
          <div className="now-playing-controls" role="group" aria-label="Continuous playback controls">
            <button className="btn btn-secondary btn-sm" type="button" onClick={queue.previous} disabled={!hasPrevious} aria-label={experience ? "Previous scene or story" : "Previous story"}><ChevronLeftIcon />Prev</button>
            {queuePlayToggle}
            <button className="btn btn-secondary btn-sm" type="button" onClick={queue.next} disabled={!hasNext} aria-label={experience ? "Next scene or story" : "Next story"}>Next<ChevronRightIcon /></button>
            <button className="btn btn-secondary btn-sm" type="button" onClick={queue.stop}><StopIcon />Stop</button>
            <QueueOrderToggle />
            <BackgroundMusicQuickControl />
            <ExpandPlayerButton onExpand={() => expandToStory(queue.storyId!)} label="Open the player" />
          </div>
          {musicRecovery}
        </div>
        <span className="sr-only" role="status">{queue.message}</span>
      </div>
    );
  }

  if (!p.storyId) return null;
  const story = getStory(p.storyId);
  const introActive = Boolean(intro?.isPlaying && (intro.storyId === p.storyId || intro.transitionStoryId === p.storyId));
  const stateLabel = introActive ? "Intro" : p.state === "playing" ? "Listening" : p.state === "paused" ? "Paused" : p.state === "ended" ? "Finished" : "Stopped";
  const storyIndex = stories.findIndex((item) => item.id === p.storyId);
  const previous = storyIndex > 0 ? stories[storyIndex - 1] : undefined;
  const next = storyIndex >= 0 && storyIndex < stories.length - 1 ? stories[storyIndex + 1] : undefined;

  const skipTo = (target: typeof previous) => {
    if (!target) return;
    navigate(`/stories/${encodeURIComponent(target.id)}`);
    p.playStory(target.id, { restart: true });
  };

  if (compact) {
    return (
      <div className="now-playing now-playing-compact mini-player" role="region" aria-label="Now playing">
        <div className="shell now-playing-inner">
          {story && <StoryArtwork story={story} decorative className="mini-art" />}
          <div className="now-playing-meta">
            <StoryLink storyId={p.storyId} className="now-playing-title">{story?.title.display || p.storyId}</StoryLink>
            <div className="mini-progress" role="progressbar" aria-label="Story progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={p.percent}>
              <div className="mini-progress-fill" style={{ width: `${p.percent}%` }} />
            </div>
            <span className="small mini-sub">
              {introActive || p.state === "playing" || p.state === "paused" ? `${p.percent}%${p.sleepRemaining !== null ? ` · sleep ${Math.ceil(p.sleepRemaining / 60)} min` : ""}` : "Listen as you read"}
            </span>
          </div>
          <div className="now-playing-controls" role="group" aria-label="Playback shortcuts">
            <button
              className="btn btn-sm mini-play"
              type="button"
              onClick={() => {
                if (introActive) intro?.cancelIntro();
                else if (p.state === "playing") p.pause();
                else p.playStory(p.storyId!);
              }}
              aria-label={introActive ? "Cancel intro" : p.state === "playing" ? "Pause" : p.state === "paused" ? "Resume" : "Play"}
            >
              {p.state === "playing" && !introActive ? <PauseIcon /> : <PlayIcon />}
            </button>
            <button className="btn btn-secondary btn-sm" type="button" onClick={() => skipTo(next)} disabled={!next} aria-label="Next story"><ChevronRightIcon /></button>
            <ExpandPlayerButton onExpand={expandToPlayer} label="Open the player" />
          </div>
          {musicRecovery}
        </div>
      </div>
    );
  }

  return (
    <div className="now-playing" role="region" aria-label="Now playing">
      <div className="shell now-playing-inner">
        <div className="now-playing-meta">
          <span className="pill pill-forest" role="status" aria-live="polite" aria-atomic="true">{stateLabel}</span>
          <StoryLink storyId={p.storyId} className="now-playing-title">{story?.title.display || p.storyId}</StoryLink>
          <span className="small">{p.percent}%{p.sleepRemaining !== null ? ` · sleep ${Math.ceil(p.sleepRemaining / 60)} min` : ""}</span>
        </div>
        <div className="now-playing-controls" role="group" aria-label="Mini-player controls">
          <button className="btn btn-secondary btn-sm" type="button" onClick={p.previousSentence} disabled={introActive || p.cursor === 0} aria-label="Previous sentence"><SkipBackIcon />Prev</button>
          <button className="btn btn-secondary btn-sm" type="button" onClick={p.replaySentence} disabled={introActive}><ReplayIcon />Replay</button>
          {introActive ? (
            <button className="btn btn-sm" type="button" onClick={intro?.cancelIntro}><StopIcon />Cancel intro</button>
          ) : p.state === "playing" ? (
            <button className="btn btn-sm" type="button" onClick={p.pause}><PauseIcon />Pause</button>
          ) : (
            <button className="btn btn-sm" type="button" onClick={() => p.playStory(p.storyId!)}><PlayIcon />{p.state === "paused" ? "Resume" : "Play"}</button>
          )}
          <button className="btn btn-secondary btn-sm" type="button" onClick={p.nextSentence} disabled={introActive || p.cursor >= p.chunks.length - 1} aria-label="Next sentence">Next<SkipForwardIcon /></button>
          <button className="btn btn-secondary btn-sm" type="button" onClick={p.stop}><StopIcon />Stop</button>
          <BackgroundMusicQuickControl />
          <ExpandPlayerButton onExpand={() => expandToStory(p.storyId!)} label="Open the player" />
        </div>
        {musicRecovery}
      </div>
    </div>
  );
}

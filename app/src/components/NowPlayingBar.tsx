import { usePlayer } from "../lib/playerContext";
import { getExperience, getStory, stories } from "../lib/content";
import { useIntroMusic } from "../lib/introMusicContext";
import { usePlaybackQueue } from "../lib/playbackQueueContext";
import { BackgroundMusicQuickControl } from "./IntroMusicProvider";
import { StoryLink } from "./StoryLink";

export function NowPlayingBar() {
  const p = usePlayer();
  const intro = useIntroMusic();
  const queue = usePlaybackQueue();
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
    const playText = !experience && !p.supported ? "Unavailable" : queue.status === "playing" || transitioning ? "Pause" : queue.status === "paused" ? "Resume" : "Play again";
    return (
      <div className="now-playing queue-now-playing" role="region" aria-label="Continuous playback">
        <div className="shell now-playing-inner">
          <div className="now-playing-meta">
            <span className="now-playing-state" role="status" aria-live="polite" aria-atomic="true">{transitioning ? "Intro" : queue.status === "playing" ? "Playing" : queue.status === "paused" ? "Paused" : "Finished"}</span>
            <StoryLink storyId={queue.storyId} className="now-playing-title">{story?.title.display || queue.storyId}</StoryLink>
            <span className="small">{position}{intro?.backgroundEnabled ? ` · ${intro.backgroundProfile?.label || "Story"} music` : ""}</span>
          </div>
          <div className="now-playing-controls" role="group" aria-label="Continuous playback controls">
            <button className="btn btn-secondary btn-sm" type="button" onClick={queue.previous} disabled={!hasPrevious} aria-label={experience ? "Previous scene or story" : "Previous story"}>←</button>
            <button className="btn btn-sm queue-play-toggle" type="button" disabled={!experience && !p.supported} onClick={() => {
              if (queue.status === "playing" || queue.status === "transitioning") queue.pause();
              else if (queue.status === "paused") queue.resume();
              else queue.start(queue.storyId!, 0);
            }}>{playText}</button>
            <button className="btn btn-secondary btn-sm" type="button" onClick={queue.next} disabled={!hasNext} aria-label={experience ? "Next scene or story" : "Next story"}>→</button>
            <button className="btn btn-secondary btn-sm" type="button" onClick={queue.stop}>Stop</button>
            <BackgroundMusicQuickControl />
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

  return (
    <div className="now-playing" role="region" aria-label="Now playing">
      <div className="shell now-playing-inner">
        <div className="now-playing-meta">
          <span className="pill pill-forest" role="status" aria-live="polite" aria-atomic="true">{stateLabel}</span>
          <StoryLink storyId={p.storyId} className="now-playing-title">{story?.title.display || p.storyId}</StoryLink>
          <span className="small">{p.percent}%{p.sleepRemaining !== null ? ` · sleep ${Math.ceil(p.sleepRemaining / 60)} min` : ""}</span>
        </div>
        <div className="now-playing-controls" role="group" aria-label="Mini-player controls">
          <button className="btn btn-secondary btn-sm" type="button" onClick={p.previousSentence} disabled={introActive || p.cursor === 0} aria-label="Previous sentence">− sentence</button>
          <button className="btn btn-secondary btn-sm" type="button" onClick={p.replaySentence} disabled={introActive} aria-label="Replay current sentence">Replay</button>
          {introActive ? (
            <button className="btn btn-sm" type="button" onClick={intro?.cancelIntro}>Cancel intro</button>
          ) : p.state === "playing" ? (
            <button className="btn btn-sm" type="button" onClick={p.pause}>Pause</button>
          ) : (
            <button className="btn btn-sm" type="button" onClick={() => p.playStory(p.storyId!)}>{p.state === "paused" ? "Resume" : "Play"}</button>
          )}
          <button className="btn btn-secondary btn-sm" type="button" onClick={p.nextSentence} disabled={introActive || p.cursor >= p.chunks.length - 1} aria-label="Next sentence">+ sentence</button>
          <button className="btn btn-secondary btn-sm" type="button" onClick={p.stop}>Stop</button>
          <BackgroundMusicQuickControl />
        </div>
        {musicRecovery}
      </div>
    </div>
  );
}

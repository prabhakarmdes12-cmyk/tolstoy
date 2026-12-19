import { Link } from "react-router-dom";
import { usePlayer } from "../lib/playerContext";
import { getStory } from "../lib/content";
import { useIntroMusic } from "../lib/introMusicContext";

export function NowPlayingBar() {
  const p = usePlayer();
  const intro = useIntroMusic();
  if (!p.storyId) return null;
  const story = getStory(p.storyId);
  const introActive = intro?.storyId === p.storyId && intro.isPlaying;
  const stateLabel = introActive ? "Intro" : p.state === "playing" ? "Listening" : p.state === "paused" ? "Paused" : p.state === "ended" ? "Finished" : "Stopped";

  return (
    <div className="now-playing" role="region" aria-label="Now playing">
      <div className="shell now-playing-inner">
        <div className="now-playing-meta">
          <span className="pill pill-forest" role="status" aria-live="polite" aria-atomic="true">{stateLabel}</span>
          <Link to={`/stories/${p.storyId}`} className="now-playing-title">{story?.title.display || p.storyId}</Link>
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
        </div>
      </div>
    </div>
  );
}

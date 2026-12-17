import { Link } from "react-router-dom";
import { usePlayer } from "../lib/player";
import { getStory } from "../lib/content";

export function NowPlayingBar() {
  const p = usePlayer();
  if (!p.storyId) return null;
  const story = getStory(p.storyId);
  return (
    <div className="now-playing" role="region" aria-label="Now playing">
      <div className="shell now-playing-inner">
        <div className="now-playing-meta">
          <span className="pill pill-forest">Listening</span>
          <Link to={`/stories/${p.storyId}`} className="now-playing-title">{story?.title.display || p.storyId}</Link>
          <span className="small">{p.percent}% {p.state === "playing" ? "· playing" : p.state === "paused" ? "· paused" : p.state === "ended" ? "· finished" : ""}</span>
        </div>
        <div className="now-playing-controls">
          <button className="btn btn-secondary btn-sm" onClick={p.prevStory}>Prev</button>
          {p.state === "playing" ? <button className="btn btn-sm" onClick={p.pause}>Pause</button> : <button className="btn btn-sm" onClick={() => p.playStory(p.storyId!)}>{p.state==="paused"?"Resume":"Play"}</button>}
          <button className="btn btn-secondary btn-sm" onClick={p.stop}>Stop</button>
          <button className="btn btn-secondary btn-sm" onClick={p.nextStory}>Next</button>
        </div>
      </div>
    </div>
  );
}

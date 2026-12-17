import { Link } from "react-router-dom";
import type { Story } from "../lib/types";
import { getDemo } from "../lib/content";

export function StoryCard({ story }: { story: Story }) {
  const demo = getDemo(story.id);
  return (
    <Link to={`/stories/${story.id}`} className="card card-link story-card">
      <div className="card-meta">
        <span className="pill">{story.language === "hi" ? "Hindi" : "English"}</span>
        <span className="pill">{story.readingMinutesEstimate} min</span>
        {demo ? <span className="pill pill-forest">Demo experience</span> : <span className="pill pill-gold">Catalog draft</span>}
      </div>
      <div className="theme">{story.theme}</div>
      <h3>{story.title.display}</h3>
      <p>{story.author.startsWith("Leo Tolstoy") ? "From the Tolstoy collection" : story.author}</p>
      <div className="meta-row">
        <span className="small">Source: p. {story.source.printedPageStart}{story.source.printedPageEnd !== story.source.printedPageStart ? `–${story.source.printedPageEnd}` : ""}</span>
        <span className="small">· {story.editorial.publishReady ? "Approved" : "Not reviewed"}</span>
      </div>
    </Link>
  );
}

export function Notice({ kind = "info", children }: { kind?: "info" | "warn"; children: React.ReactNode }) {
  return <div className={`notice ${kind === "warn" ? "notice-warn" : "notice-info"}`} role="note">{children}</div>;
}

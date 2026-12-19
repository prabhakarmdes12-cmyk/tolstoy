import { Link } from "react-router-dom";
import type { Story } from "../lib/types";
import {
  getDemo,
  getExperience,
  hasDemoClearance,
  hasEditorialApproval,
  hasExperienceClearance,
  isPublished,
  languageLabel,
} from "../lib/content";
import { StoryArtwork } from "./StoryCover";

export function StoryCard({ story }: { story: Story }) {
  const demo = getDemo(story.id);
  const experience = getExperience(story.id);
  const published = isPublished(story);
  const approved = hasEditorialApproval(story);
  const demoCleared = hasDemoClearance(demo);
  const experienceCleared = hasExperienceClearance(experience);
  const sourceLabel = story.source.commit
    ? `Digital edition · ${story.source.commit.slice(0, 7)}`
    : story.source.printedPageStart
      ? `Source: p. ${story.source.printedPageStart}${story.source.printedPageEnd !== story.source.printedPageStart ? `–${story.source.printedPageEnd}` : ""}`
      : `Source: ${story.source.file}`;

  let statusLabel = approved
    ? "Approved · release pending"
    : story.editorial.literaryReviewRequired || story.editorial.culturalReviewRequired
      ? "Sourcing candidate · review pending"
      : "Catalog preview";
  if (published) {
    statusLabel = "Published";
  } else if (experience) {
    statusLabel = experienceCleared ? "Experience cleared" : "Illustrated draft";
  } else if (demo) {
    statusLabel = demoCleared ? "Adaptation cleared" : "Adaptation draft";
  }

  return (
    <Link to={`/stories/${story.id}`} className="card card-link story-card">
      <StoryArtwork story={story} decorative />
      <div className="story-card-body">
        <div className="card-meta">
          <span className="pill">{languageLabel(story.language)}</span>
          <span className="pill">~{story.readingMinutesEstimate} min</span>
          <span className={`pill ${published ? "pill-forest" : "pill-gold"}`}>{statusLabel}</span>
        </div>
        <div className="theme">{story.theme}</div>
        <h3 lang={story.language}>{story.title.display}</h3>
        <p>{story.author.startsWith("Leo Tolstoy") ? "From the Tolstoy collection" : story.author}</p>
        <div className="meta-row">
          <span className="small">{sourceLabel}</span>
        </div>
      </div>
    </Link>
  );
}

export function Notice({ kind = "info", children }: { kind?: "info" | "warn"; children: React.ReactNode }) {
  return <div className={`notice ${kind === "warn" ? "notice-warn" : "notice-info"}`} role="note">{children}</div>;
}

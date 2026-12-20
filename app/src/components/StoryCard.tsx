import type { Story } from "../lib/types";
import { StoryLink } from "./StoryLink";
import {
  getCoverArtwork,
  getExperience,
  hasCoverClearance,
  hasExperienceClearance,
  isPublished,
  languageLabel,
} from "../lib/content";
import { StoryArtwork } from "./StoryCover";

export function StoryCard({ story }: { story: Story }) {
  const experience = getExperience(story.id);
  const experienceCleared = hasExperienceClearance(experience);
  const generatedCover = getCoverArtwork(story.id);
  const coverCleared = hasCoverClearance(generatedCover);
  const published = isPublished(story);
  const artLabel = experience
    ? experienceCleared ? "Experience art" : "Draft art"
    : generatedCover
      ? coverCleared ? "Cover art" : "Draft cover"
      : "Placeholder art";

  return (
    <StoryLink storyId={story.id} className="card card-link story-card" aria-label={`${story.title.display} — ${languageLabel(story.language)}`}>
      <div className="story-card-art">
        <StoryArtwork story={story} decorative />
        <span className="story-art-label">{artLabel}</span>
      </div>
      <div className="story-card-body">
        <div className="card-meta">
          {story.featured && <span className="featured-badge" data-testid="featured-badge">Featured</span>}
          <span>{languageLabel(story.language)}</span>
          <span aria-hidden="true">·</span>
          <span>{story.readingMinutesEstimate} min</span>
        </div>
        <h3 lang={story.language}>{story.title.display}</h3>
        <p className="story-card-author">{story.author}</p>
        <div className="story-card-footer">
          <span>{story.theme}</span>
          <span className={`preview-label${published ? " is-published" : ""}`}>{published ? "Published" : "Preview"}</span>
        </div>
      </div>
    </StoryLink>
  );
}

export function Notice({ kind = "info", children }: { kind?: "info" | "warn"; children: React.ReactNode }) {
  return <div className={`notice ${kind === "warn" ? "notice-warn" : "notice-info"}`} role="note">{children}</div>;
}

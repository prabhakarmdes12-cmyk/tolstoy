import originalsData from "../content/originals.canonical.json";
import storiesData from "../content/stories.canonical.json";
import demoData from "../content/demo-retellings.canonical.json";
import worldData from "../content/world-fables.canonical.json";
import globalData from "../content/global-stories.canonical.json";
import experienceData from "../content/experience-pilots.json";
import coverData from "../content/experience-covers.json";
import type { StoriesData, DemoData, Story, DemoRetelling, ExperienceData, StoryExperience, CoverData, CoverArtwork } from "./types";

const originals = (originalsData as StoriesData).stories;
const tolstoy = (storiesData as StoriesData).stories;
const world = (worldData as StoriesData).stories;
const globalCandidates = (globalData as StoriesData).stories;
// Originals first: featured originals top the catalog and default shelves.
export const stories = [...originals, ...tolstoy, ...world, ...globalCandidates];
export const demos = (demoData as DemoData).items;
export const demoNote = (demoData as DemoData).note;
export const demoByStoryId = new Map<string, DemoRetelling>(demos.map((demo) => [demo.storyId, demo]));
export const experiences = (experienceData as ExperienceData).items;
export const experienceByStoryId = new Map<string, StoryExperience>(experiences.map((experience) => [experience.storyId, experience]));
export const coverArtwork = (coverData as CoverData).items;
export const coverByStoryId = new Map<string, CoverArtwork>(coverArtwork.map((cover) => [cover.storyId, cover]));

export function getStory(id: string): Story | undefined {
  return stories.find((story) => story.id === id);
}

export function getDemo(storyId: string): DemoRetelling | undefined {
  return demoByStoryId.get(storyId);
}

export function getExperience(storyId: string): StoryExperience | undefined {
  return experienceByStoryId.get(storyId);
}

export function getCoverArtwork(storyId: string): CoverArtwork | undefined {
  return coverByStoryId.get(storyId);
}

function nonEmpty(value: string | null | undefined): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

const languageDisplayNames = new Intl.DisplayNames(["en"], { type: "language" });
export function languageLabel(language: string): string {
  if (language === "hi") return "Hindi";
  if (language === "en") return "English";
  try {
    return languageDisplayNames.of(language) || language;
  } catch {
    return language;
  }
}

export function hasTextApproval(story: Story): boolean {
  return Boolean(
    story.text.status === "approved" &&
    nonEmpty(story.text.approvedText) &&
    nonEmpty(story.editorial.reviewedBy) &&
    nonEmpty(story.editorial.reviewedAt)
  );
}

export function hasSensitivityApproval(story: Story): boolean {
  const ageRange = story.ageRange;
  const validAgeRange = Boolean(
    ageRange &&
    Number.isInteger(ageRange.min) &&
    Number.isInteger(ageRange.max) &&
    ageRange.min > 0 &&
    ageRange.max >= ageRange.min
  );
  return Boolean(
    story.editorial.ageGuidanceApproved === true &&
    validAgeRange &&
    nonEmpty(story.editorial.sensitivityReviewedBy) &&
    nonEmpty(story.editorial.sensitivityReviewedAt)
  );
}

export function hasLiteraryApproval(story: Story): boolean {
  return Boolean(
    nonEmpty(story.editorial.literaryReviewedBy) &&
    nonEmpty(story.editorial.literaryReviewedAt)
  );
}

export function hasCulturalApproval(story: Story): boolean {
  return Boolean(
    nonEmpty(story.editorial.culturalReviewedBy) &&
    nonEmpty(story.editorial.culturalReviewedAt)
  );
}

export function hasRequiredSpecialistReviews(story: Story): boolean {
  return Boolean(
    (story.editorial.literaryReviewRequired !== true || hasLiteraryApproval(story)) &&
    (story.editorial.culturalReviewRequired !== true || hasCulturalApproval(story))
  );
}

export function hasEditorialApproval(story: Story): boolean {
  return Boolean(
    story.editorial.publishReady === true &&
    hasTextApproval(story) &&
    hasSensitivityApproval(story) &&
    hasRequiredSpecialistReviews(story)
  );
}

export function hasRightsClearance(story: Story): boolean {
  return Boolean(
    story.rights.publishCleared === true &&
    nonEmpty(story.rights.reviewedBy) &&
    nonEmpty(story.rights.reviewedAt) &&
    nonEmpty(story.rights.jurisdiction) &&
    nonEmpty(story.rights.clearanceBasis)
  );
}

export function hasClearedAudio(story: Story): boolean {
  const audio = story.media.audio;
  return Boolean(audio?.status === "cleared" && nonEmpty(audio.src));
}

export function hasClearedIllustrations(story: Story): boolean {
  const illustrations = story.media.illustrations;
  const items = illustrations.items;
  return Boolean(
    illustrations.status === "cleared" &&
    Array.isArray(items) &&
    items.length > 0 &&
    items.every(nonEmpty)
  );
}

export function hasDemoClearance(demo: DemoRetelling | undefined): boolean {
  return Boolean(
    demo?.publicationCleared === true &&
    demo.status === "approved" &&
    nonEmpty(demo.reviewedBy) &&
    nonEmpty(demo.reviewedAt) &&
    nonEmpty(demo.clearanceBasis)
  );
}

export function hasExperienceClearance(experience: StoryExperience | undefined): boolean {
  return Boolean(
    experience?.publicationCleared === true &&
    experience.status === "approved" &&
    nonEmpty(experience.reviewedBy) &&
    nonEmpty(experience.reviewedAt) &&
    nonEmpty(experience.clearanceBasis)
  );
}

export function hasCoverClearance(cover: CoverArtwork | undefined): boolean {
  return Boolean(
    cover?.publicationCleared === true &&
    cover.status === "approved" &&
    nonEmpty(cover.reviewedBy) &&
    nonEmpty(cover.reviewedAt) &&
    nonEmpty(cover.clearanceBasis) &&
    cover.altReviewStatus === "approved"
  );
}

/** Automated evidence only; manual VISION.md release gates remain mandatory. */
export function hasPublicationClearance(
  story: Story,
  demo: DemoRetelling | undefined,
  experience: StoryExperience | undefined
): boolean {
  return Boolean(
    story.availability === "published" &&
    hasEditorialApproval(story) &&
    hasRightsClearance(story) &&
    hasClearedAudio(story) &&
    hasClearedIllustrations(story) &&
    (!demo || hasDemoClearance(demo)) &&
    (!experience || hasExperienceClearance(experience))
  );
}

export function isPublished(story: Story): boolean {
  return hasPublicationClearance(story, getDemo(story.id), getExperience(story.id));
}

/** Source text remains visible as a labeled preview until approved text exists. */
export function getDisplayText(story: Story): string {
  return hasEditorialApproval(story) ? story.text.approvedText! : story.text.sourceText;
}

/**
 * Short vs long shelf label. The threshold is five minutes of reading:
 * short stories are quick picks, long ones are settle-in reads.
 */
export type StoryLength = "short" | "long";
export const SHORT_STORY_MAX_MINUTES = 5;
export function storyLength(story: Story): StoryLength {
  return story.readingMinutesEstimate <= SHORT_STORY_MAX_MINUTES ? "short" : "long";
}

export const THEMES = Array.from(new Set(stories.map((story) => story.theme))).sort((a, b) => a.localeCompare(b, "hi"));
export const LANGUAGES = Array.from(new Set(stories.map((story) => story.language)));
export const COLLECTIONS = Array.from(new Set(stories.map((story) => story.collection)));

export const STORY_STATUS = {
  imported: (_story: Story) => true,
  sourcePresent: (story: Story) => Boolean(story.text.sourceText.trim()),
  demo: (story: Story) => demoByStoryId.has(story.id),
  approved: hasEditorialApproval,
  published: isPublished,
};

export function stats() {
  return {
    total: stories.length,
    imported: stories.filter(STORY_STATUS.imported).length,
    sourcePresent: stories.filter(STORY_STATUS.sourcePresent).length,
    demo: stories.filter(STORY_STATUS.demo).length,
    illustratedPrototypes: experiences.length,
    approved: stories.filter(STORY_STATUS.approved).length,
    rightsCleared: stories.filter(hasRightsClearance).length,
    published: stories.filter(STORY_STATUS.published).length,
  };
}

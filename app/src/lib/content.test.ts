import { describe, expect, it } from "vitest";
import manifestData from "../../../content/production/manifest.json";
import {
  getDemo,
  getExperience,
  getStory,
  hasClearedAudio,
  hasClearedIllustrations,
  hasDemoClearance,
  hasEditorialApproval,
  hasExperienceClearance,
  hasPublicationClearance,
  hasRightsClearance,
  hasSensitivityApproval,
  hasTextApproval,
  isPublished,
  SHORT_STORY_MAX_MINUTES,
  stories,
  storyLength,
} from "./content";

type ManifestRecord = {
  id: string;
  title: string;
  language: string;
  collection: string;
  source_file: string;
  availability: string;
  experience: unknown;
  pipeline: {
    imported: boolean;
    source_text_present: boolean;
    source_type: string;
    text_approved: boolean;
    adaptation_written: boolean;
    adaptation_cleared: boolean | null;
    sensitivity_reviewed: boolean;
    rights_cleared: boolean;
    illustrations_cleared: boolean;
    audio_cleared: boolean;
    editorial_approved: boolean;
    experience_cleared: boolean | null;
    published: boolean;
  };
};

const manifest = manifestData as { count: number; stories: ManifestRecord[] };

function fullyClearedCanonicalStory(id: string) {
  const source = getStory(id);
  if (!source) throw new Error(`Missing test story ${id}`);
  return {
    ...source,
    availability: "published" as const,
    ageRange: { min: 5, max: 10, note: "Test range only" },
    text: { ...source.text, status: "approved" as const, approvedText: "Approved test text" },
    editorial: {
      ...source.editorial,
      publishReady: true,
      reviewedBy: "Test editor",
      reviewedAt: "2026-12-18",
      sensitivityReviewedBy: "Test reviewer",
      sensitivityReviewedAt: "2026-12-18",
      ageGuidanceApproved: true,
    },
    rights: {
      ...source.rights,
      publishCleared: true,
      reviewedBy: "Test rights reviewer",
      reviewedAt: "2026-12-18",
      jurisdiction: "Test jurisdiction",
      clearanceBasis: "Test basis",
    },
    media: {
      audio: { status: "cleared", src: "/media/test.mp3", note: "Test" },
      illustrations: { status: "cleared", items: ["/media/test.webp"], note: "Test" },
    },
  };
}

describe("publication gates", () => {
  it("does not treat a draft demo or prototype experience as cleared", () => {
    const story = fullyClearedCanonicalStory("TOL-027");
    expect(hasDemoClearance(undefined)).toBe(false);
    expect(hasExperienceClearance(undefined)).toBe(false);
    expect(isPublished(story)).toBe(false);
  });

  it("requires complete canonical evidence, including every media item", () => {
    const story = fullyClearedCanonicalStory("WLD-001");
    expect(isPublished(story)).toBe(true);
    expect(isPublished({ ...story, rights: { ...story.rights, reviewedBy: null } })).toBe(false);
    expect(isPublished({ ...story, editorial: { ...story.editorial, sensitivityReviewedBy: " " } })).toBe(false);
    expect(isPublished({ ...story, text: { ...story.text, approvedText: "" } })).toBe(false);
    expect(isPublished({ ...story, media: { ...story.media, audio: { status: "missing", note: "Test" } } })).toBe(false);
    expect(isPublished({ ...story, media: { ...story.media, audio: { ...story.media.audio, src: " " } } })).toBe(false);
    expect(isPublished({ ...story, media: { ...story.media, illustrations: { ...story.media.illustrations, items: [] } } })).toBe(false);
    expect(isPublished({ ...story, media: { ...story.media, illustrations: { ...story.media.illustrations, items: ["/media/test.webp", " "] } } })).toBe(false);
  });

  it("enforces specialist reviews and assessed age guidance flagged by global candidates", () => {
    const story = fullyClearedCanonicalStory("GLB-001");
    expect(isPublished(story)).toBe(false);

    const literaryReviewed = {
      ...story,
      editorial: {
        ...story.editorial,
        literaryReviewedBy: "Test literary reviewer",
        literaryReviewedAt: "2026-12-19",
      },
    };
    expect(isPublished(literaryReviewed)).toBe(false);

    const fullyReviewed = {
      ...literaryReviewed,
      editorial: {
        ...literaryReviewed.editorial,
        culturalReviewedBy: "Test cultural reviewer",
        culturalReviewedAt: "2026-12-19",
      },
    };
    expect(isPublished(fullyReviewed)).toBe(true);
    expect(isPublished({ ...fullyReviewed, ageRange: null })).toBe(false);
  });

  it("requires clearance for each selected adaptation independently", () => {
    const story = fullyClearedCanonicalStory("TOL-027");
    const demo = getDemo(story.id);
    const experience = getExperience(story.id);
    if (!demo || !experience) throw new Error("Pilot adaptations are missing");
    const clearedDemo = {
      ...demo,
      status: "approved",
      publicationCleared: true,
      reviewedBy: "Adaptation reviewer",
      reviewedAt: "2026-12-18",
      clearanceBasis: "Test adaptation review",
    };
    const clearedExperience = {
      ...experience,
      status: "approved",
      publicationCleared: true,
      reviewedBy: "Experience reviewer",
      reviewedAt: "2026-12-18",
      clearanceBasis: "Test experience review",
    };

    expect(hasPublicationClearance(story, clearedDemo, clearedExperience)).toBe(true);
    expect(hasPublicationClearance(story, demo, clearedExperience)).toBe(false);
    expect(hasPublicationClearance(story, clearedDemo, experience)).toBe(false);
    expect(hasPublicationClearance(story, clearedDemo, { ...clearedExperience, reviewedBy: " " })).toBe(false);
  });

  it("matches the derived manifest for every browser catalog record", () => {
    const records = new Map(manifest.stories.map((record) => [record.id, record]));
    expect(manifest.count).toBe(stories.length);
    expect(records.size).toBe(stories.length);

    for (const story of stories) {
      const record = records.get(story.id);
      expect(record, `Missing manifest record ${story.id}`).toBeDefined();
      if (!record) continue;
      const demo = getDemo(story.id);
      const experience = getExperience(story.id);
      expect(record.title, `${story.id} title parity`).toBe(story.title.display);
      expect(record.language, `${story.id} language parity`).toBe(story.language);
      expect(record.collection, `${story.id} collection parity`).toBe(story.collection);
      expect(record.source_file, `${story.id} source-file parity`).toBe(story.source.file);
      expect(record.availability, `${story.id} availability parity`).toBe(story.availability);
      expect(record.pipeline.imported, `${story.id} imported parity`).toBe(true);
      expect(record.pipeline.source_text_present, `${story.id} source-presence parity`).toBe(Boolean(story.text.sourceText.trim()));
      expect(record.pipeline.source_type, `${story.id} source-type parity`).toBe(story.text.sourceType);
      expect(hasTextApproval(story), `${story.id} text-approval parity`).toBe(record.pipeline.text_approved);
      expect(record.pipeline.adaptation_written, `${story.id} adaptation-presence parity`).toBe(Boolean(demo));
      expect(demo ? hasDemoClearance(demo) : null, `${story.id} demo parity`).toBe(record.pipeline.adaptation_cleared);
      expect(hasSensitivityApproval(story), `${story.id} sensitivity parity`).toBe(record.pipeline.sensitivity_reviewed);
      expect(hasRightsClearance(story), `${story.id} rights parity`).toBe(record.pipeline.rights_cleared);
      expect(hasClearedIllustrations(story), `${story.id} illustration parity`).toBe(record.pipeline.illustrations_cleared);
      expect(hasClearedAudio(story), `${story.id} audio parity`).toBe(record.pipeline.audio_cleared);
      expect(hasEditorialApproval(story), `${story.id} editorial parity`).toBe(record.pipeline.editorial_approved);
      expect(experience ? hasExperienceClearance(experience) : null, `${story.id} experience parity`).toBe(record.pipeline.experience_cleared);
      expect(record.experience, `${story.id} experience-metadata parity`).toEqual(experience ? { ...experience, clearanceValid: hasExperienceClearance(experience) } : null);
      expect(isPublished(story), `${story.id} publication parity`).toBe(record.pipeline.published);
    }
  });
});

describe("featured and short/long shelves", () => {
  it("tops the catalog with the editor-featured original", () => {
    const featured = stories.find((story) => story.featured);
    expect(featured?.id).toBe("GVN-001");
    expect(stories[0]?.id).toBe("GVN-001");
    expect(featured?.collection).toBe("कहानी का पेड़");
    expect(featured?.availability).toBe("catalog_only");
  });

  it("labels stories short at five minutes or less, long above", () => {
    const short = stories.filter((story) => story.readingMinutesEstimate <= SHORT_STORY_MAX_MINUTES);
    const long = stories.filter((story) => story.readingMinutesEstimate > SHORT_STORY_MAX_MINUTES);
    expect(short.length).toBeGreaterThan(0);
    expect(long.length).toBeGreaterThan(0);
    expect(short.every((story) => storyLength(story) === "short")).toBe(true);
    expect(long.every((story) => storyLength(story) === "long")).toBe(true);
    const featured = getStory("GVN-001");
    if (!featured) throw new Error("GVN-001 is missing");
    expect(storyLength(featured)).toBe("long");
  });
});

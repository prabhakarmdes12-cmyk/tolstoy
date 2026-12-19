export type SourceType = "ocr_transcription" | "digital_import";
export type TextStatus = "ocr_draft_unverified" | "imported_text_unreviewed" | "editorial_draft" | "approved";
export type Availability = "catalog_only" | "demo_available" | "published";

export interface StorySource {
  file: string;
  origin?: string;
  printedPageStart: number | null;
  printedPageEnd: number | null;
  pdfPages: number[];
}

export interface StoryText {
  /** Preserved source material; never implies editorial or rights approval. */
  sourceText: string;
  sourceType: SourceType;
  status: TextStatus;
  /** Populated only after named human editorial review. */
  approvedText: string | null;
}

export interface StoryRights {
  status: string;
  publishCleared: boolean;
  note: string;
  reviewedBy: string | null;
  reviewedAt: string | null;
  jurisdiction: string | null;
  clearanceBasis: string | null;
}

export interface StoryEditorial {
  status: string;
  publishReady: boolean;
  reviewedBy: string | null;
  reviewedAt: string | null;
  sensitivityReviewedBy: string | null;
  sensitivityReviewedAt: string | null;
  ageGuidanceApproved: boolean;
}

export interface Story {
  id: string;
  title: { native: string; display: string };
  author: string;
  language: "hi" | "en" | string;
  collection: string;
  source: StorySource;
  theme: string;
  summary: string | null;
  ageRange: { min: number; max: number; note: string };
  readingMinutesEstimate: number;
  text: StoryText;
  media: {
    audio: { status: string; note: string; src?: string };
    illustrations: { status: string; note: string; items?: string[] };
  };
  rights: StoryRights;
  editorial: StoryEditorial;
  interactive: { status: string; template: string | null; demoScriptId?: string };
  availability: Availability;
}

export interface DemoRetelling {
  storyId: string;
  title: string;
  scenes: string[];
  question: string;
  choices: string[];
  correct: number;
  activity: string;
  lesson: string;
  status: string;
  publicationCleared: boolean;
  reviewedBy: string | null;
  reviewedAt: string | null;
  clearanceBasis: string | null;
}

export interface StoriesData {
  schemaVersion: string;
  count: number;
  stories: Story[];
}

export interface DemoData {
  schemaVersion: string;
  note: string;
  items: DemoRetelling[];
}

export interface ExperienceImage {
  src: string;
  alt: string;
}

export interface ExperienceScene {
  demoSceneIndex: number;
  image: ExperienceImage;
  audio: {
    src: string;
    transcript: string;
    status: string;
  };
}

export interface StoryExperience {
  storyId: string;
  language: string;
  status: string;
  publicationCleared: boolean;
  reviewedBy: string | null;
  reviewedAt: string | null;
  clearanceBasis: string | null;
  artCredit: string;
  cover: ExperienceImage;
  narrator: {
    voiceId: string;
    label: string;
    selection: string;
    note: string;
  };
  scenes: ExperienceScene[];
  noticePrompts: string[];
  imagination: {
    prompt: string;
    choices: { label: string; result: string }[];
    disclaimer: string;
  };
}

export interface ExperienceData {
  schemaVersion: string;
  status: string;
  note: string;
  items: StoryExperience[];
}

export interface CoverArtwork {
  storyId: string;
  src: string;
  alt: string;
  source: string;
  promptFile?: string;
  status: string;
  altReviewStatus?: string;
  proofCheck?: string;
  publicationCleared: boolean;
  reviewedBy: string | null;
  reviewedAt: string | null;
  clearanceBasis: string | null;
}

export interface CoverData {
  schemaVersion: string;
  status: string;
  note: string;
  items: CoverArtwork[];
}

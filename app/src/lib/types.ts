export type SourceType = "ocr_transcription" | "digital_import";
export type TextStatus = "ocr_draft_unverified" | "imported_text_unreviewed" | "editorial_draft" | "approved";
export type Availability = "catalog_only" | "demo_available" | "published";

export interface StorySource {
  file: string;
  origin?: string;
  printedPageStart: number | null;
  printedPageEnd: number | null;
  pdfPages: number[];
  /** Immutable digital-edition provenance, when supplied by the importer. */
  repository?: string;
  commit?: string;
  path?: string;
  sha256?: string;
  licenseFile?: string;
  licenseOrigin?: string;
  licenseSha256?: string;
  licenseNote?: string;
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
  literaryReviewRequired?: boolean;
  literaryReviewedBy?: string | null;
  literaryReviewedAt?: string | null;
  culturalReviewRequired?: boolean;
  culturalReviewedBy?: string | null;
  culturalReviewedAt?: string | null;
  reviewNote?: string;
  reviewFlags?: string[];
}

export interface StoryPlate {
  /** Chapter number whose heading is followed by this plate (अध्याय headings). */
  afterChapter: number;
  /** Browser asset path, e.g. /media/plates/GVN-001-01.webp. */
  src: string;
  /** Preserved source JPEG under content/experiences/source-art/plates/. */
  source: string;
  alt: string;
}

export interface Story {
  id: string;
  title: { native: string; display: string };
  author: string;
  language: "hi" | "en" | string;
  languageNote?: string;
  collection: string;
  region?: string;
  tradition?: string;
  source: StorySource;
  theme: string;
  summary: string | null;
  /** Null means no numeric age range has been assessed or approved. */
  ageRange: { min: number; max: number; note: string } | null;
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
  /** Editor-selected hero treatment for the home shelf and catalog top. */
  featured?: boolean;
  /** Optional chapter plates, rendered right after their chapter heading. */
  plates?: StoryPlate[];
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

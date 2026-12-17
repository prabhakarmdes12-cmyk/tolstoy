export type TextStatus = "ocr_draft_unverified" | "editorial_draft" | "approved";
export type Availability = "catalog_only" | "demo_available" | "published";
export interface Story {
  id: string;
  title: { native: string; display: string };
  author: string;
  language: "hi" | "en" | string;
  collection: string;
  source: { file: string; printedPageStart: number; printedPageEnd: number; pdfPages: number[] };
  theme: string;
  summary: string | null;
  ageRange: { min: number; max: number; note: string };
  readingMinutesEstimate: number;
  text: { ocrDraft: string; status: TextStatus; approvedText: string | null };
  media: { audio: { status: string; note: string; src?: string }; illustrations: { status: string; note: string; items?: string[] } };
  rights: { status: string; publishCleared: boolean; note: string };
  editorial: { status: string; publishReady: boolean; reviewedBy: string | null; reviewedAt: string | null };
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
}
export interface StoriesData { schemaVersion: string; stories: Story[]; }
export interface DemoData { schemaVersion: string; note: string; items: DemoRetelling[]; }

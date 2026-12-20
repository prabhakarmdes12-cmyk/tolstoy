import { getDemo, getDisplayText, getExperience, getStory } from "./content";
import { splitNarrationText } from "./narrationText";

/**
 * Chapter navigation scaffold for long-form reading. Chapter data exists where
 * the content actually has divisions: experience/demo scenes, and text-embedded
 * `अध्याय N — Title` headings in canonical records. Plain stories render no
 * chapter UI at all (never fake chapters). This selector is the single place
 * the reader learns about them.
 */
export type Chapter = {
  /** Zero-based chapter index. */
  index: number;
  title: string;
  /** Scene index to select when the chapter is chosen (experience stories). */
  scene?: number;
  /** First narration chunk of the chapter (text-embedded chapters). */
  chunk?: number;
};

/** Chapter heading paragraph shape used by originals (अध्याय N — Title). */
const CHAPTER_HEADING = /^अध्याय\s+(\d+)\s+[—-]\s*(.+)$/;

export function isChapterHeading(text: string): boolean {
  return CHAPTER_HEADING.test(text);
}

export function getChapters(storyId: string): Chapter[] {
  const experience = getExperience(storyId);
  if (experience && experience.scenes.length > 1) {
    const demo = getDemo(storyId);
    return experience.scenes.map((scene, index) => ({
      index,
      title: demo?.scenes[index] || `Scene ${index + 1}`,
      scene: scene.demoSceneIndex ?? index,
    }));
  }
  return getTextChapters(storyId);
}

/** Chapters carried in the story text itself (front matter stays intro). */
function getTextChapters(storyId: string): Chapter[] {
  const story = getStory(storyId);
  if (!story) return [];
  const chunks = splitNarrationText(getDisplayText(story));
  const chapters: Chapter[] = [];
  chunks.forEach((chunk, chunkIndex) => {
    if (!chunk.paragraphStart) return;
    const match = chunk.text.match(CHAPTER_HEADING);
    if (!match) return;
    chapters.push({ index: chapters.length, title: match[2], chunk: chunkIndex });
  });
  return chapters;
}

/** The chapter containing a narration chunk — undefined before the first heading. */
export function chapterAt(chapters: Chapter[], chunkIndex: number): Chapter | undefined {
  let current: Chapter | undefined;
  for (const chapter of chapters) {
    if (chapter.chunk === undefined || chapter.chunk > chunkIndex) break;
    current = chapter;
  }
  return current;
}

/** Full heading label for surfaces that want `अध्याय N — Title`. */
export function chapterHeadingLabel(chapter: Chapter): string {
  return `अध्याय ${chapter.index + 1} — ${chapter.title}`;
}

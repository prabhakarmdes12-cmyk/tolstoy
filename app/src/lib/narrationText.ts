import { getDemo, getDisplayText, stories } from "./content";

export type NarrationChunk = {
  text: string;
  paragraphStart: boolean;
};

/**
 * Split once for both speech and the visible reader. Paragraph boundaries are
 * retained as metadata so highlighting never changes the story's wording.
 */
export function splitNarrationText(text: string): NarrationChunk[] {
  const paragraphs = text.replace(/\r\n?/g, "\n").split(/\n\s*\n/);
  const chunks: NarrationChunk[] = [];

  for (const paragraph of paragraphs) {
    const normalized = paragraph.replace(/\s+/g, " ").trim();
    if (!normalized) continue;
    const sentences = normalized.match(/[^.!?।]+[.!?।]*/g) || [normalized];
    let paragraphStart = true;

    for (const sentence of sentences) {
      let remaining = sentence.trim();
      while (remaining.length > 180) {
        let splitAt = remaining.lastIndexOf(" ", 180);
        if (splitAt < 40) splitAt = 180;
        const part = remaining.slice(0, splitAt).trim();
        if (part) chunks.push({ text: part, paragraphStart });
        paragraphStart = false;
        remaining = remaining.slice(splitAt).trim();
      }
      if (remaining) chunks.push({ text: remaining, paragraphStart });
      paragraphStart = false;
    }
  }

  return chunks;
}

export function getNarrationText(storyId: string): string {
  const demo = getDemo(storyId);
  if (demo) return demo.scenes.join("\n\n");
  const story = stories.find((item) => item.id === storyId);
  return story ? getDisplayText(story) : "";
}

export function getNarrationLanguage(storyId: string): string {
  return stories.find((item) => item.id === storyId)?.language || "en";
}

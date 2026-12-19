import type { NarrationChunk } from "./narrationText";

export type FollowAlongPosition = {
  chunkIndex: number;
  wordIndex: number;
};

/**
 * Draft follow-along for recorded clips without alignment metadata.
 * It is deliberately an estimate, not a claim of sample-accurate word timing.
 */
export function estimateFollowAlong(
  chunks: NarrationChunk[],
  currentTime: number,
  duration: number,
): FollowAlongPosition {
  if (!chunks.length) return { chunkIndex: -1, wordIndex: -1 };
  const weights = chunks.map((chunk) => Math.max(1, chunk.text.length));
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  const progress = duration > 0 && Number.isFinite(duration)
    ? Math.max(0, Math.min(1, currentTime / duration))
    : 0;
  const target = progress * total;
  let start = 0;
  for (let index = 0; index < chunks.length; index += 1) {
    const weight = weights[index];
    const end = start + weight;
    if (target < end || index === chunks.length - 1) {
      const words = chunks[index].text.split(/\s+/).filter(Boolean);
      const local = Math.max(0, Math.min(1, (target - start) / weight));
      const wordIndex = words.length
        ? Math.min(words.length - 1, Math.floor(local * words.length))
        : -1;
      return { chunkIndex: index, wordIndex };
    }
    start = end;
  }
  return { chunkIndex: chunks.length - 1, wordIndex: -1 };
}

import { describe, expect, it } from "vitest";
import { chapterAt, getChapters } from "./chapters";

describe("chapter scaffold (gated on real data)", () => {
  it("surfaces experience scenes as chapters with their scene labels", () => {
    const chapters = getChapters("TOL-027");
    expect(chapters.length).toBeGreaterThan(1);
    expect(chapters[0].scene).toBe(0);
    expect(chapters.map((chapter) => chapter.scene)).toEqual(chapters.map((_, index) => index));
    // Labels come from the demo's scene list — never invented titles.
    expect(chapters[0].title.length).toBeGreaterThan(0);
    expect(chapters[0].title).not.toMatch(/^Scene \d+$/);
  });

  it("returns nothing for plain stories (no fake chapters)", () => {
    expect(getChapters("WLD-001")).toEqual([]);
    expect(getChapters("YAV-001")).toEqual([]);
  });
});

describe("text-embedded chapters (originals)", () => {
  it("reads the featured original's अध्याय headings as real chapters", () => {
    const chapters = getChapters("GVN-001");
    expect(chapters).toHaveLength(12);
    expect(chapters[0]?.title).toBe("जब ज्ञानवृक्ष रूप हो गया");
    expect(chapters[11]?.title).toBe("ज्ञानवृक्ष के नीचे फिर सुबह");
    // Real narration-chunk offsets, strictly increasing; front matter intro
    // precedes chapter 1. No experience scenes behind text chapters.
    const starts = chapters.map((chapter) => chapter.chunk);
    expect(starts.every((chunk) => typeof chunk === "number")).toBe(true);
    expect(starts[0]!).toBeGreaterThan(0);
    expect(chapters.every((chapter) => chapter.scene === undefined)).toBe(true);
    for (let index = 1; index < starts.length; index += 1) {
      expect(starts[index]!).toBeGreaterThan(starts[index - 1]!);
    }
  });

  it("locates the chapter containing a chunk, and the intro before chapter 1", () => {
    const chapters = getChapters("GVN-001");
    const first = chapters[0]!.chunk!;
    expect(chapterAt(chapters, 0)).toBeUndefined();
    expect(chapterAt(chapters, first - 1)).toBeUndefined();
    expect(chapterAt(chapters, first)?.index).toBe(0);
    expect(chapterAt(chapters, chapters[11]!.chunk!)?.index).toBe(11);
  });
});

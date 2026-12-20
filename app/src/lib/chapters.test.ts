import { describe, expect, it } from "vitest";
import { getChapters } from "./chapters";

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

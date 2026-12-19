import { describe, expect, it } from "vitest";
import { getNarrationText, splitNarrationText } from "./narrationText";

describe("narration text", () => {
  it("keeps paragraph boundaries while splitting sentences", () => {
    const chunks = splitNarrationText("First sentence. Second sentence!\n\nNext paragraph? Final line.");
    expect(chunks.map((chunk) => chunk.text)).toEqual(["First sentence.", "Second sentence!", "Next paragraph?", "Final line."]);
    expect(chunks.map((chunk) => chunk.paragraphStart)).toEqual([true, false, true, false]);
  });

  it("splits long sentences without dropping words", () => {
    const text = Array.from({ length: 70 }, (_, index) => `word${index}`).join(" ");
    const chunks = splitNarrationText(text);
    expect(chunks.length).toBeGreaterThan(1);
    expect(chunks.map((chunk) => chunk.text).join(" ")).toBe(text);
    expect(chunks.every((chunk) => chunk.text.length <= 180)).toBe(true);
  });

  it("uses the demo adaptation when one exists", () => {
    expect(getNarrationText("TOL-027")).toContain("दोपहर की धूप");
    expect(getNarrationText("YAV-001")).toContain("chick");
  });
});

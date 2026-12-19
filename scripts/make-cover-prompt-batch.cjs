const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const batchNumber = Number(process.argv[2] || 1);
const batchSize = Number(process.argv[3] || 12);
if (!Number.isInteger(batchNumber) || batchNumber < 1 || !Number.isInteger(batchSize) || batchSize < 1 || batchSize > 24) {
  throw new Error("Usage: node scripts/make-cover-prompt-batch.cjs <batch-number> [1-24 stories]");
}
const read = (file) => JSON.parse(fs.readFileSync(path.join(root, file), "utf8"));
const stories = [
  ...read("content/canonical/stories.canonical.json").stories,
  ...read("content/canonical/world-fables.canonical.json").stories,
];
const covers = read("content/experiences/covers.json").items;
const covered = new Set(covers.map((item) => item.storyId));
const missing = stories.filter((story) => !covered.has(story.id));
const selected = missing.slice(0, batchSize);
if (!selected.length) throw new Error("No missing cover commissions remain");
const outDir = path.join(root, "content/experiences/cover-prompts");
fs.mkdirSync(outDir, { recursive: true });
const outFile = path.join(outDir, `batch-${String(batchNumber).padStart(2, "0")}.json`);
if (fs.existsSync(outFile)) throw new Error(`Refusing to overwrite ${outFile}`);
const items = selected.map((story) => {
  const excerpt = story.text.sourceText.replace(/\s+/g, " ").trim().slice(0, 620);
  const prompt = `One original wide children’s storybook cover illustration, 16:10 landscape composition. Warm gouache and colored-pencil texture on paper, expressive characters, cinematic soft light, and a calm forest-green, terracotta, cream, and gold palette. Illustrate this specific fable rather than a generic landscape. Title: ${story.title.display}. Theme: ${story.theme}. Source excerpt: ${excerpt} Choose one clear story moment with the main character or characters and setting visible. Child-safe, non-graphic, culturally respectful composition; no blood, injury, sexual content, words, letters, logo, watermark, border, collage, or multiple panels. Leave a quiet area of sky in the upper third for a separately added HTML title.`;
  return {
    storyId: story.id,
    title: story.title.display,
    prompt,
    alt: `Generated cover draft for ${story.title.display}, illustrating ${story.theme}; visual description pending review.`,
    altReviewStatus: "pending_visual_review",
  };
});
fs.writeFileSync(outFile, JSON.stringify({ batchNumber, items }, null, 2) + "\n");
console.log(JSON.stringify({ outFile: path.relative(root, outFile), remainingBefore: missing.length, ids: items.map((item) => item.storyId) }, null, 2));

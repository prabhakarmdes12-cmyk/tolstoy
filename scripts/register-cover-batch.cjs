const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const batchNumber = Number(process.argv[2]);
if (!Number.isInteger(batchNumber) || batchNumber < 1) throw new Error("Usage: node scripts/register-cover-batch.cjs <batch-number>");
const batchPath = path.join(root, `content/experiences/cover-prompts/batch-${String(batchNumber).padStart(2, "0")}.json`);
const batch = JSON.parse(fs.readFileSync(batchPath, "utf8"));
const manifestPath = path.join(root, "content/experiences/covers.json");
const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
const byId = new Map(manifest.items.map((item) => [item.storyId, item]));
const registered = [];
const skipped = [];
const allowProvisionalDraft = process.argv.includes("--allow-provisional-draft");
for (const commission of batch.items) {
  if (commission.status === "blocked_pending_reviews" && !allowProvisionalDraft) {
    throw new Error(`${commission.storyId} cover commission is blocked pending literary, cultural, age, sensitivity, accessibility, and rights review. Do not register it without an explicit --allow-provisional-draft decision; that flag still creates only an uncleared draft.`);
  }
}

for (const commission of batch.items) {
  const id = commission.storyId;
  const source = `content/experiences/source-art/covers/${id}.jpg`;
  const derivative = `app/public/media/covers/${id}.webp`;
  if (!fs.existsSync(path.join(root, source))) {
    skipped.push(id);
    continue;
  }
  if (!fs.existsSync(path.join(root, derivative))) throw new Error(`${id} has a source but no optimized derivative; optimize it before registration`);
  byId.set(id, {
    storyId: id,
    src: `/media/covers/${id}.webp`,
    alt: commission.alt,
    source,
    promptFile: path.relative(root, batchPath),
    status: "generated_draft",
    publicationCleared: false,
    reviewedBy: null,
    reviewedAt: null,
    clearanceBasis: null,
    altReviewStatus: "pending_human_review",
    proofCheck: "agent_visual_check_only",
  });
  registered.push(id);
}

manifest.items = [...byId.values()].sort((a, b) => a.storyId.localeCompare(b.storyId));
manifest.note = "Generated raster cover drafts for preview only. Source JPEGs are preserved under content/experiences/source-art/covers; browser WebPs are derivatives. Agent visual checks are not human approval. Every entry requires human art, editorial, cultural, accessibility, alt-text, and rights review. These records do not change canonical story media or publication clearance.";
fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + "\n");
console.log(JSON.stringify({ registered, skipped, total: manifest.items.length }, null, 2));

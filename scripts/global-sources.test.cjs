const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawnSync } = require("node:child_process");
const { extractXhtmlParagraphs, extractXhtmlTitle } = require("./xhtml-source.cjs");

const repositoryRoot = path.resolve(__dirname, "..");

function fixture(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "story-garden-global-import-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  fs.mkdirSync(path.join(root, "scripts"), { recursive: true });
  for (const script of ["build-global-stories.cjs", "xhtml-source.cjs"]) {
    fs.copyFileSync(path.join(repositoryRoot, "scripts", script), path.join(root, "scripts", script));
  }
  fs.mkdirSync(path.join(root, "content/sources"), { recursive: true });
  fs.cpSync(path.join(repositoryRoot, "content/sources/global"), path.join(root, "content/sources/global"), { recursive: true });
  return root;
}

function importSources(root) {
  return spawnSync(process.execPath, [path.join(root, "scripts/build-global-stories.cjs")], { cwd: root, encoding: "utf8" });
}

function output(result) {
  return `${result.stdout}\n${result.stderr}`;
}

test("XHTML extraction preserves story paragraphs and excludes titles and notes", () => {
  const raw = `<?xml version="1.0"?><html><head><title>Ignored</title></head><body>
    <h2 epub:type="title">A &amp; B</h2>
    <p>Hello <span>world</span>.</p>
    <blockquote epub:type="z3998:song"><p>First line<br/>second line</p></blockquote>
    <section epub:type="endnotes"><p>Editorial note, not story text.</p></section>
  </body></html>`;
  assert.equal(extractXhtmlTitle(raw), "A & B");
  assert.deepEqual(extractXhtmlParagraphs(raw), ["Hello world.", "First line second line"]);
});

test("every preserved global source round-trips its exact title and paragraphs", () => {
  const source = JSON.parse(fs.readFileSync(path.join(repositoryRoot, "content/sources/global/stories.json"), "utf8"));
  for (const story of source.stories) {
    const raw = fs.readFileSync(path.join(repositoryRoot, story.source.file));
    assert.equal(extractXhtmlTitle(raw), story.title.display, story.id);
    assert.deepEqual(extractXhtmlParagraphs(raw), story.paragraphs, story.id);
  }
});

test("the offline importer creates only provisional, unapproved catalog candidates", (t) => {
  const root = fixture(t);
  const result = importSources(root);
  assert.equal(result.status, 0, output(result));
  const canonical = JSON.parse(fs.readFileSync(path.join(root, "content/canonical/global-stories.canonical.json"), "utf8"));
  const source = JSON.parse(fs.readFileSync(path.join(root, "content/sources/global/stories.json"), "utf8"));
  assert.equal(canonical.count, 10);
  assert.equal(canonical.stories.length, source.stories.length);
  assert.match(canonical.sourceNote, /provisional/i);
  for (const [index, story] of canonical.stories.entries()) {
    assert.match(story.id, /^GLB-\d{3}$/);
    assert.equal(story.ageRange, null);
    assert.equal(story.text.sourceText, source.stories[index].paragraphs.join("\n\n"));
    assert.equal(story.text.approvedText, null);
    assert.equal(story.editorial.publishReady, false);
    assert.equal(story.editorial.ageGuidanceApproved, false);
    assert.equal(story.editorial.literaryReviewRequired, true);
    assert.equal(story.editorial.culturalReviewRequired, true);
    assert.equal(story.editorial.literaryReviewedBy, null);
    assert.equal(story.editorial.culturalReviewedBy, null);
    assert.equal(story.rights.publishCleared, false);
    assert.equal(story.rights.reviewedBy, null);
    assert.equal(story.availability, "catalog_only");
    assert.equal(story.media.audio.status, "not_available");
    assert.equal(story.media.illustrations.status, "not_available");
  }
  const zuni = canonical.stories.find((story) => story.id === "GLB-007");
  assert.match(zuni.languageNote, /Zuni-language songs preserved without verified inline language markup/);
});

test("the importer refuses a raw-source hash mismatch before writing output", (t) => {
  const root = fixture(t);
  const source = JSON.parse(fs.readFileSync(path.join(root, "content/sources/global/stories.json"), "utf8"));
  fs.appendFileSync(path.join(root, source.stories[0].source.file), "\n<!-- tamper -->\n");
  const result = importSources(root);
  assert.equal(result.status, 1, output(result));
  assert.match(output(result), /GLB-001 raw-source SHA-256 differs/);
  assert.equal(fs.existsSync(path.join(root, "content/canonical/global-stories.canonical.json")), false);
});

test("blocked cover commissions fail closed and explicit draft registration never clears rights", (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "story-garden-cover-gate-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  fs.mkdirSync(path.join(root, "scripts"), { recursive: true });
  fs.mkdirSync(path.join(root, "content/experiences/cover-prompts"), { recursive: true });
  fs.copyFileSync(path.join(repositoryRoot, "scripts/register-cover-batch.cjs"), path.join(root, "scripts/register-cover-batch.cjs"));
  const batch = { batchNumber: 24, items: [{ storyId: "GLB-001", title: "Test", status: "blocked_pending_reviews", alt: "Draft alt", altReviewStatus: "pending_visual_review" }] };
  fs.writeFileSync(path.join(root, "content/experiences/cover-prompts/batch-24.json"), JSON.stringify(batch));
  const manifestPath = path.join(root, "content/experiences/covers.json");
  fs.writeFileSync(manifestPath, JSON.stringify({ schemaVersion: "1.0.0", status: "draft", note: "Test", items: [] }, null, 2) + "\n");
  const register = (...args) => spawnSync(process.execPath, [path.join(root, "scripts/register-cover-batch.cjs"), "24", ...args], { cwd: root, encoding: "utf8" });

  const before = fs.readFileSync(manifestPath, "utf8");
  const refused = register();
  assert.equal(refused.status, 1, output(refused));
  assert.match(output(refused), /blocked pending/);
  assert.equal(fs.readFileSync(manifestPath, "utf8"), before);

  fs.mkdirSync(path.join(root, "content/experiences/source-art/covers"), { recursive: true });
  fs.mkdirSync(path.join(root, "app/public/media/covers"), { recursive: true });
  fs.writeFileSync(path.join(root, "content/experiences/source-art/covers/GLB-001.jpg"), Buffer.from([0xFF, 0xD8, 0xFF]));
  fs.writeFileSync(path.join(root, "app/public/media/covers/GLB-001.webp"), Buffer.from("RIFF1234WEBP"));
  const registered = register("--allow-provisional-draft");
  assert.equal(registered.status, 0, output(registered));
  const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
  assert.equal(manifest.items[0].status, "generated_draft");
  assert.equal(manifest.items[0].publicationCleared, false);
  assert.equal(manifest.items[0].reviewedBy, null);
  assert.equal(manifest.items[0].altReviewStatus, "pending_human_review");
});

test("the importer refuses to overwrite named review work without an explicit force flag", (t) => {
  const root = fixture(t);
  const first = importSources(root);
  assert.equal(first.status, 0, output(first));
  const outputPath = path.join(root, "content/canonical/global-stories.canonical.json");
  const canonical = JSON.parse(fs.readFileSync(outputPath, "utf8"));
  canonical.stories[0].editorial.culturalReviewedBy = "Named reviewer";
  fs.writeFileSync(outputPath, JSON.stringify(canonical, null, 2) + "\n");
  const before = fs.readFileSync(outputPath, "utf8");

  const result = importSources(root);
  assert.equal(result.status, 1, output(result));
  assert.match(output(result), /Refusing to overwrite editorial, cultural, literary, rights, or media work/);
  assert.equal(fs.readFileSync(outputPath, "utf8"), before);
});

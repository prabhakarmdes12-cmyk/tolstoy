const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");
const { isDeepStrictEqual } = require("node:util");
const { extractXhtmlParagraphs, extractXhtmlTitle } = require("./xhtml-source.cjs");
const { CANONICAL_COLLECTIONS, readCanonicalCollections, allCanonicalStories } = require("./canonical-collections.cjs");

const root = path.resolve(__dirname, "..");
const readJson = (relativePath) => JSON.parse(fs.readFileSync(path.join(root, relativePath), "utf8"));
const errors = [];
const check = (condition, message) => { if (!condition) errors.push(message); };
const {
  nonEmpty,
  hasTextApproval,
  hasSensitivityApproval,
  hasLiteraryApproval,
  hasCulturalApproval,
  hasEditorialApproval,
  hasRightsClearance,
  hasClearedAudio,
  hasClearedIllustrations,
  hasDemoClearance,
  hasExperienceClearance,
  isPublished: hasPublicationClearance,
} = require("./release-gates.cjs");
const { columns: manifestCsvColumns, csvValue, manifestCsvRow, deriveManifestBlockers } = require("./production-manifest-utils.cjs");
const sameIds = (left, right) => {
  const leftIds = [...left];
  const rightIds = [...right];
  const rightSet = new Set(rightIds);
  return leftIds.length === rightIds.length && new Set(leftIds).size === leftIds.length && rightSet.size === rightIds.length && leftIds.every((id) => rightSet.has(id));
};

function parseCsv(text) {
  const rows = [];
  let row = [];
  let value = "";
  let quoted = false;
  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    const next = text[index + 1];
    if (quoted) {
      if (char === '"' && next === '"') { value += '"'; index += 1; }
      else if (char === '"') quoted = false;
      else value += char;
    } else if (char === '"') quoted = true;
    else if (char === ",") { row.push(value); value = ""; }
    else if (char === "\n") { row.push(value); rows.push(row); row = []; value = ""; }
    else if (char !== "\r") value += char;
  }
  if (value.length || row.length) { row.push(value); rows.push(row); }
  return rows.filter((cells) => cells.some((cell) => cell.length > 0));
}

const inventory = readJson("content/inventory.json");
const rawTolstoy = readJson("stories.json");
const collections = readCanonicalCollections(root);
const { originals, tolstoy, world, global: globalStories } = collections;
const globalSource = readJson("content/sources/global/stories.json");
const demoData = readJson("content/canonical/demo-retellings.canonical.json");
const experienceData = readJson("content/experiences/pilots.json");
const coverData = readJson("content/experiences/covers.json");
const aesopSource = readJson("content/aesopFables.json");
const manifest = readJson("content/production/manifest.json");
const allStories = allCanonicalStories(collections);
const allIds = new Set();
const storyById = new Map();
const demoByStoryId = new Map(demoData.items.map((demo) => [demo.storyId, demo]));
const experienceByStoryId = new Map(experienceData.items.map((experience) => [experience.storyId, experience]));
const isPublished = (story) => hasPublicationClearance(
  story,
  demoByStoryId.get(story.id),
  experienceByStoryId.get(story.id)
);

check(originals.schemaVersion === "2.0.0", "Originals canonical schema must be 2.0.0");
check(tolstoy.schemaVersion === "2.0.0", "Tolstoy canonical schema must be 2.0.0");
check(world.schemaVersion === "2.0.0", "World canonical schema must be 2.0.0");
check(globalStories.schemaVersion === "2.0.0", "Global canonical schema must be 2.0.0");
check(globalSource.schemaVersion === "1.0.0", "Global preserved-source schema must be 1.0.0");
check(nonEmpty(globalStories.sourceNote) && nonEmpty(globalSource.note), "Global collections need explicit provisional-source notes");
check(demoData.schemaVersion === "2.0.0", "Demo canonical schema must be 2.0.0");
check(experienceData.schemaVersion === "1.0.0", "Experience manifest schema must be 1.0.0");
check(nonEmpty(experienceData.status) && nonEmpty(experienceData.note), "Experience manifest needs status and provenance notes");
check(coverData.schemaVersion === "1.0.0", "Cover manifest schema must be 1.0.0");
check(nonEmpty(coverData.status) && nonEmpty(coverData.note), "Cover manifest needs status and provenance notes");
check(manifest.schemaVersion === "2.0.0", "Production manifest schema must be 2.0.0");
check(originals.count === originals.stories.length, "Originals count does not match its records");
check(originals.stories.length > 0, "Originals collection must not be empty");
check(tolstoy.count === tolstoy.stories.length, "Tolstoy count does not match its records");
check(world.count === world.stories.length, "World count does not match its records");
check(globalStories.count === globalStories.stories.length, "Global count does not match its records");
check(globalSource.count === globalSource.stories.length, "Global preserved-source count does not match its records");
check(manifest.count === manifest.stories.length, "Manifest count does not match its records");
check(manifest.experienceCount === experienceData.items.length, "Manifest experience count does not match the experience manifest");
check(inventory.total === inventory.stories.length, "Inventory total does not match its records");
check(rawTolstoy.count === rawTolstoy.stories.length, "Raw Tolstoy count does not match its records");
check(tolstoy.stories.length === inventory.total, "Canonical Tolstoy records must match the source inventory");
check(world.stories.length > 0 && world.stories.length <= aesopSource.stories.length, "World import count is outside the preserved source range");
check(globalStories.stories.length > 0, "Global candidate collection must not be empty");
check(sameIds(globalStories.stories.map((story) => story.id), globalSource.stories.map((story) => story.id)), "Global canonical IDs differ from preserved-source IDs");
check(manifest.stories.length === allStories.length, "Production manifest must cover every canonical story");

for (const filename of [...CANONICAL_COLLECTIONS.map(({ file }) => file), "demo-retellings.canonical.json"]) {
  const canonical = fs.readFileSync(path.join(root, "content/canonical", filename), "utf8");
  const appCopy = fs.readFileSync(path.join(root, "app/src/content", filename), "utf8");
  check(canonical === appCopy, `App content copy is stale: ${filename}; run scripts/sync-content-outputs.cjs`);
}
check(
  fs.readFileSync(path.join(root, "content/experiences/pilots.json"), "utf8") === fs.readFileSync(path.join(root, "app/src/content/experience-pilots.json"), "utf8"),
  "App experience manifest is stale; run scripts/sync-content-outputs.cjs"
);
check(
  fs.readFileSync(path.join(root, "content/experiences/covers.json"), "utf8") === fs.readFileSync(path.join(root, "app/src/content/experience-covers.json"), "utf8"),
  "App cover manifest is stale; run scripts/sync-content-outputs.cjs"
);

const rawById = new Map(rawTolstoy.stories.map((story) => [story.id, story]));
const inventoryIds = new Set(inventory.stories.map((story) => story.id));
check(sameIds(tolstoy.stories.map((story) => story.id), inventoryIds), "Canonical Tolstoy IDs differ from inventory IDs");
check(sameIds(rawTolstoy.stories.map((story) => story.id), inventoryIds), "Raw source IDs differ from inventory IDs");

for (const story of tolstoy.stories) {
  const raw = rawById.get(story.id);
  check(Boolean(raw), `${story.id} is missing from stories.json`);
  if (raw) {
    check(story.text.sourceText === (raw.text_ocr_draft || "").trim(), `${story.id} sourceText differs from the preserved OCR source`);
    check(story.source.file === raw.source_file, `${story.id} source file differs from stories.json`);
  }
}

for (const [index, story] of world.stories.entries()) {
  const source = aesopSource.stories[index];
  check(Boolean(source), `${story.id} has no corresponding preserved source record`);
  if (source) {
    check(story.title.native === source.title, `${story.id} native title differs from its digital source`);
    check(story.text.sourceText === (source.story || []).join("\n\n").trim(), `${story.id} sourceText differs from its digital source`);
  }
  check(story.source.file === "content/aesopFables.json", `${story.id} must point to the preserved local source`);
  check(nonEmpty(story.source.origin), `${story.id} is missing origin provenance`);
  check(story.text.sourceType === "digital_import", `${story.id} must be typed as a digital import`);
}

function preservedSourcePath(relativePath, directory, label) {
  if (!nonEmpty(relativePath)) {
    check(false, `${label} is missing a preserved file path`);
    return null;
  }
  const base = path.join(root, directory);
  const filename = path.resolve(root, relativePath);
  const relative = path.relative(base, filename);
  const inside = Boolean(relative) && !relative.startsWith("..") && !path.isAbsolute(relative);
  check(inside, `${label} escapes ${directory}`);
  return inside ? filename : null;
}

const globalSourceById = new Map(globalSource.stories.map((story) => [story.id, story]));
for (const story of globalStories.stories) {
  const curated = globalSourceById.get(story.id);
  check(Boolean(curated), `${story.id} is missing from the preserved global-source manifest`);
  if (!curated) continue;

  check(isDeepStrictEqual(story.title, curated.title), `${story.id} title differs from its curation record`);
  for (const key of ["author", "language", "collection", "region", "tradition", "theme"]) {
    check(story[key] === curated[key] && nonEmpty(story[key]), `${story.id} ${key} differs from its curation record`);
  }
  check(nonEmpty(story.languageNote), `${story.id} must distinguish its digital-edition language from native-language representation or an approved translation`);
  if (nonEmpty(curated.languageNote)) check(story.languageNote === curated.languageNote, `${story.id} language/inline-markup note differs from its curation record`);
  check(story.editorial?.literaryReviewRequired === true, `${story.id} must require named literary-quality review`);
  check(story.editorial?.culturalReviewRequired === true, `${story.id} must require named cultural review`);
  check(nonEmpty(story.editorial?.reviewNote) && Array.isArray(story.editorial?.reviewFlags), `${story.id} needs explicit age/sensitivity review notes and flags`);
  if (story.editorial?.ageGuidanceApproved) {
    check(Boolean(story.ageRange) && hasSensitivityApproval(story), `${story.id} approved age guidance needs a range and named sensitivity evidence`);
  } else {
    check(story.ageRange === null, `${story.id} must not infer a numeric age range before approval`);
  }

  const curatedSource = curated.source || {};
  const { printedPageStart, printedPageEnd, pdfPages, ...digitalSource } = story.source || {};
  check(isDeepStrictEqual(digitalSource, curated.source), `${story.id} digital-source provenance differs from its curation record`);
  check(printedPageStart === null && printedPageEnd === null && Array.isArray(pdfPages) && pdfPages.length === 0, `${story.id} digital import must not invent print/PDF pagination`);
  check(/^[a-f0-9]{40}$/.test(curatedSource.commit || ""), `${story.id} source commit must be a full immutable SHA`);
  check(nonEmpty(curatedSource.repository) && nonEmpty(curatedSource.path) && !curatedSource.path.includes(".."), `${story.id} source repository/path is invalid`);
  check(curatedSource.origin === `https://github.com/${curatedSource.repository}/blob/${curatedSource.commit}/${curatedSource.path}`, `${story.id} source origin is not pinned to its commit and path`);
  check(curatedSource.licenseOrigin === `https://github.com/${curatedSource.repository}/blob/${curatedSource.commit}/LICENSE.md`, `${story.id} license origin is not pinned to its commit`);
  check(nonEmpty(curatedSource.licenseNote), `${story.id} needs an explicit, non-clearance license note`);

  const rawPath = preservedSourcePath(curatedSource.file, "content/sources/global/raw", story.id);
  const licensePath = preservedSourcePath(curatedSource.licenseFile, "content/sources/global/licenses", `${story.id} license`);
  if (rawPath && fs.existsSync(rawPath)) {
    const raw = fs.readFileSync(rawPath);
    const digest = crypto.createHash("sha256").update(raw).digest("hex");
    check(digest === curatedSource.sha256, `${story.id} raw-source SHA-256 differs from its curation record`);
    const paragraphs = extractXhtmlParagraphs(raw);
    check(isDeepStrictEqual(paragraphs, curated.paragraphs), `${story.id} normalized paragraphs differ from the preserved XHTML`);
    check(story.text?.sourceText === paragraphs.join("\n\n"), `${story.id} sourceText differs from the preserved XHTML paragraphs`);
    check(extractXhtmlTitle(raw) === story.title?.native && extractXhtmlTitle(raw) === story.title?.display, `${story.id} title differs from the preserved XHTML`);
  } else {
    check(false, `${story.id} raw XHTML source is missing`);
  }
  if (licensePath && fs.existsSync(licensePath) && fs.statSync(licensePath).size > 0) {
    const digest = crypto.createHash("sha256").update(fs.readFileSync(licensePath)).digest("hex");
    check(digest === curatedSource.licenseSha256, `${story.id} license SHA-256 differs from its curation record`);
  } else {
    check(false, `${story.id} preserved license is missing or empty`);
  }
}

const individualDir = path.join(root, "content/canonical/stories");
const individualFiles = fs.readdirSync(individualDir).filter((filename) => filename.endsWith(".json"));
check(individualFiles.length === tolstoy.stories.length, "Per-story view count differs from the Tolstoy canonical aggregate");
for (const story of tolstoy.stories) {
  const filename = path.join(individualDir, `${story.id}.json`);
  check(fs.existsSync(filename), `Missing per-story view ${story.id}.json`);
  if (fs.existsSync(filename)) {
    check(isDeepStrictEqual(readJson(path.relative(root, filename)), story), `Per-story view is stale: ${story.id}.json`);
  }
}

for (const story of allStories) {
  check(!allIds.has(story.id), `Duplicate story ID across collections: ${story.id}`);
  allIds.add(story.id);
  storyById.set(story.id, story);

  for (const key of ["id", "title", "author", "language", "collection", "source", "text", "rights", "editorial", "media", "interactive", "availability"]) {
    check(key in story, `${story.id} missing ${key}`);
  }
  for (const key of ["sourceText", "sourceType", "status", "approvedText"]) check(key in (story.text || {}), `${story.id} text missing schema field ${key}`);
  for (const key of ["reviewedBy", "reviewedAt", "jurisdiction", "clearanceBasis"]) check(key in (story.rights || {}), `${story.id} rights missing evidence field ${key}`);
  for (const key of ["reviewedBy", "reviewedAt", "sensitivityReviewedBy", "sensitivityReviewedAt", "ageGuidanceApproved"]) check(key in (story.editorial || {}), `${story.id} editorial missing evidence field ${key}`);
  check(typeof story.rights?.publishCleared === "boolean", `${story.id} rights.publishCleared must be boolean`);
  check(typeof story.editorial?.publishReady === "boolean", `${story.id} editorial.publishReady must be boolean`);
  check(typeof story.editorial?.ageGuidanceApproved === "boolean", `${story.id} ageGuidanceApproved must be boolean`);
  check(story.ageRange === null || (Number.isInteger(story.ageRange?.min) && Number.isInteger(story.ageRange?.max) && story.ageRange.min > 0 && story.ageRange.max >= story.ageRange.min && nonEmpty(story.ageRange.note)), `${story.id} ageRange must be null or a valid range with a note`);
  for (const kind of ["literary", "cultural"]) {
    const reviewedBy = story.editorial?.[`${kind}ReviewedBy`];
    const reviewedAt = story.editorial?.[`${kind}ReviewedAt`];
    check(Boolean(nonEmpty(reviewedBy)) === Boolean(nonEmpty(reviewedAt)), `${story.id} ${kind} reviewer and date must be supplied together`);
    if (story.editorial?.[`${kind}ReviewRequired`] !== undefined) check(typeof story.editorial[`${kind}ReviewRequired`] === "boolean", `${story.id} ${kind}ReviewRequired must be boolean`);
  }
  if (story.editorial?.reviewFlags !== undefined) check(Array.isArray(story.editorial.reviewFlags) && story.editorial.reviewFlags.every(nonEmpty), `${story.id} editorial reviewFlags must be non-empty strings`);
  check(nonEmpty(story.title?.display) && nonEmpty(story.title?.native), `${story.id} needs native and display titles`);
  check(nonEmpty(story.source?.file), `${story.id} needs a source file`);
  check(nonEmpty(story.text?.sourceText), `${story.id} has empty sourceText`);
  check(!Object.hasOwn(story.text || {}, "ocrDraft"), `${story.id} uses retired ocrDraft field; preserve sourceText with an explicit sourceType`);
  check(["ocr_transcription", "digital_import"].includes(story.text?.sourceType), `${story.id} has invalid sourceType`);
  check(["ocr_draft_unverified", "imported_text_unreviewed", "editorial_draft", "approved"].includes(story.text?.status), `${story.id} has invalid text status`);
  check(story.text?.approvedText === null || nonEmpty(story.text?.approvedText), `${story.id} approvedText must be null or non-empty text`);
  if (story.text?.sourceType === "ocr_transcription") check(story.text.status !== "imported_text_unreviewed", `${story.id} OCR cannot be labeled as a digital import`);
  if (story.text?.sourceType === "digital_import") check(story.text.status !== "ocr_draft_unverified", `${story.id} digital import cannot be labeled as OCR`);

  if (story.text?.approvedText !== null || story.text?.status === "approved") {
    check(hasTextApproval(story), `${story.id} approved text requires approved status, non-empty approvedText, reviewer, and review date`);
  }
  if (story.editorial?.publishReady) {
    check(hasEditorialApproval(story), `${story.id} editorial publishReady requires text, named editorial review, sensitivity review, and approved age guidance`);
  }
  if (story.editorial?.ageGuidanceApproved) {
    check(hasSensitivityApproval(story), `${story.id} approved age guidance requires a valid range, sensitivity reviewer, and date`);
  }
  if (story.rights?.publishCleared) {
    check(hasRightsClearance(story), `${story.id} rights clearance requires reviewer, date, jurisdiction, and clearance basis`);
  }
  if (story.media?.audio?.status === "cleared") check(nonEmpty(story.media.audio.src), `${story.id} cleared audio needs a source`);
  if (story.media?.illustrations?.status === "cleared") check(Array.isArray(story.media.illustrations.items) && story.media.illustrations.items.length > 0, `${story.id} cleared illustrations need assets`);

  check(["catalog_only", "demo_available", "published"].includes(story.availability), `${story.id} has invalid availability`);
  if (story.availability === "published") {
    check(isPublished(story), `${story.id} is published without editorial, sensitivity, rights, narration, and illustration gates`);
    const demo = demoByStoryId.get(story.id);
    if (demo) check(hasDemoClearance(demo), `${story.id} is published but its selected demo adaptation is not cleared`);
    const experience = experienceByStoryId.get(story.id);
    if (experience) check(hasExperienceClearance(experience), `${story.id} is published but its selected illustrated experience is not cleared`);
  }
}

const coverPromptDir = path.join(root, "content/experiences/cover-prompts");
if (fs.existsSync(coverPromptDir)) {
  for (const filename of fs.readdirSync(coverPromptDir).filter((name) => /^batch-\d+\.json$/.test(name))) {
    const batch = readJson(path.join("content/experiences/cover-prompts", filename));
    check(Number.isInteger(batch.batchNumber) && filename === `batch-${String(batch.batchNumber).padStart(2, "0")}.json`, `${filename} batch number does not match its filename`);
    for (const commission of batch.items || []) {
      const story = storyById.get(commission.storyId);
      check(Boolean(story), `${filename} references unknown story ${commission.storyId}`);
      if (!story) continue;
      const specialistReviewPending = (story.editorial.literaryReviewRequired === true && !hasLiteraryApproval(story)) || (story.editorial.culturalReviewRequired === true && !hasCulturalApproval(story));
      if (specialistReviewPending) {
        check(commission.status === "blocked_pending_reviews", `${filename} ${commission.storyId} commission must remain blocked pending specialist review`);
        check(Array.isArray(commission.requiredReviews) && commission.requiredReviews.includes("literary_quality_pending") && commission.requiredReviews.includes("cultural_review_pending"), `${filename} ${commission.storyId} commission is missing explicit review flags`);
      }
    }
  }
}

for (const demo of demoData.items) {
  const story = storyById.get(demo.storyId);
  for (const key of ["reviewedBy", "reviewedAt", "clearanceBasis"]) check(key in demo, `${demo.storyId} demo missing evidence field ${key}`);
  check(typeof demo.publicationCleared === "boolean", `${demo.storyId} demo publicationCleared must be boolean`);
  check(Boolean(story), `Demo references missing story ${demo.storyId}`);
  check(Array.isArray(demo.scenes) && demo.scenes.length >= 2 && demo.scenes.every(nonEmpty), `${demo.storyId} demo scenes are invalid`);
  check(nonEmpty(demo.question) && Array.isArray(demo.choices) && demo.choices.length >= 2, `${demo.storyId} demo question/choices are invalid`);
  check(Number.isInteger(demo.correct) && demo.correct >= 0 && demo.correct < demo.choices.length, `${demo.storyId} demo correct answer is out of range`);
  check(nonEmpty(demo.activity) && nonEmpty(demo.lesson), `${demo.storyId} demo activity/lesson is missing`);
  if (demo.publicationCleared) {
    check(hasDemoClearance(demo), `${demo.storyId} demo clearance requires approved status, reviewer, date, and basis`);
  }
}

function checkPublicAsset(src, label, kind) {
  if (!nonEmpty(src) || !src.startsWith("/media/")) {
    check(false, `${label} must use a root-relative /media/ path`);
    return null;
  }
  const publicRoot = path.resolve(root, "app/public");
  const filename = path.resolve(publicRoot, `.${src}`);
  const relative = path.relative(publicRoot, filename);
  if (!relative || relative.startsWith("..") || path.isAbsolute(relative)) {
    check(false, `${label} escapes app/public`);
    return null;
  }
  if (!fs.existsSync(filename)) {
    check(false, `${label} is missing: ${src}`);
    return null;
  }
  check(fs.statSync(filename).size > 100, `${label} is empty or too small: ${src}`);
  const bytes = fs.readFileSync(filename).subarray(0, 12);
  if (kind === "image") {
    const png = bytes.length >= 8 && bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
    const webp = bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP";
    check(png || webp, `${label} is not a valid PNG or WebP image: ${src}`);
  } else {
    const id3 = bytes.toString("ascii", 0, 3) === "ID3";
    const frameSync = bytes[0] === 0xFF && (bytes[1] & 0xE0) === 0xE0;
    check(id3 || frameSync, `${label} is not a valid MP3 stream: ${src}`);
  }
  return filename;
}

const coverIds = new Set();
for (const cover of coverData.items) {
  const id = cover.storyId;
  check(nonEmpty(id) && storyById.has(id), `Cover references unknown story ${id || "(missing ID)"}`);
  check(!coverIds.has(id), `Duplicate cover for ${id}`);
  coverIds.add(id);
  check(nonEmpty(cover.alt), `${id} cover needs alt text`);
  check(nonEmpty(cover.altReviewStatus), `${id} cover needs an alt-text review state`);
  check(typeof cover.publicationCleared === "boolean", `${id} cover publicationCleared must be boolean`);
  check(cover.src === `/media/covers/${id}.webp`, `${id} cover must use its conventional WebP path`);
  check(cover.source === `content/experiences/source-art/covers/${id}.jpg`, `${id} cover must preserve its conventional JPEG source`);
  checkPublicAsset(cover.src, `${id} generated cover`, "image");
  const sourceRoot = path.resolve(root, "content/experiences/source-art/covers");
  const sourceFile = path.resolve(root, cover.source || "");
  const sourceRelative = path.relative(sourceRoot, sourceFile);
  const sourceInside = Boolean(sourceRelative) && !sourceRelative.startsWith("..") && !path.isAbsolute(sourceRelative);
  check(sourceInside, `${id} cover source escapes the source-art directory`);
  if (sourceInside && fs.existsSync(sourceFile) && fs.statSync(sourceFile).isFile()) {
    const bytes = fs.readFileSync(sourceFile).subarray(0, 3);
    check(bytes.length === 3 && bytes[0] === 0xFF && bytes[1] === 0xD8 && bytes[2] === 0xFF, `${id} cover source is not a JPEG`);
    check(fs.statSync(sourceFile).size > 100, `${id} cover source is empty or too small`);
  } else {
    check(false, `${id} cover source is missing: ${cover.source}`);
  }
  const clearanceValid = cover.publicationCleared === true && cover.status === "approved" && nonEmpty(cover.reviewedBy) && nonEmpty(cover.reviewedAt) && nonEmpty(cover.clearanceBasis) && cover.altReviewStatus === "approved";
  if (cover.publicationCleared || cover.status === "approved") check(clearanceValid, `${id} cover clearance requires approved status, named review, date, basis, and approved alt text`);
}

// Chapter plates follow the same asset discipline as covers: conventional
// paths, preserved JPEG sources, real alt text, and honest draft state.
for (const story of allStories) {
  if (story.plates === undefined) continue;
  check(Array.isArray(story.plates) && story.plates.length > 0, `${story.id} plates must be a non-empty array`);
  if (!Array.isArray(story.plates)) continue;
  const chapterNumbers = new Set(
    story.text.sourceText
      .split(/\n\s*\n/)
      .map((paragraph) => paragraph.trim().match(/^अध्याय\s+(\d+)/))
      .filter(Boolean)
      .map((match) => Number(match[1]))
  );
  const plateIds = new Set();
  for (const [plateIndex, plate] of story.plates.entries()) {
    const nn = String(plateIndex + 1).padStart(2, "0");
    const label = `${story.id} plate ${nn}`;
    check(!plateIds.has(nn), `${label} is duplicated`);
    plateIds.add(nn);
    check(Number.isInteger(plate.afterChapter) && plate.afterChapter >= 1, `${label} needs a positive afterChapter`);
    if (Number.isInteger(plate.afterChapter) && chapterNumbers.size > 0) {
      check(chapterNumbers.has(plate.afterChapter), `${label} afterChapter ${plate.afterChapter} has no matching chapter heading`);
    }
    check(nonEmpty(plate.alt), `${label} needs alt text`);
    check(plate.src === `/media/plates/${story.id}-${nn}.webp`, `${label} must use its conventional WebP path`);
    check(plate.source === `content/experiences/source-art/plates/${story.id}-${nn}.jpg`, `${label} must preserve its conventional JPEG source`);
    checkPublicAsset(plate.src, label, "image");
    const plateSourceFile = path.resolve(root, plate.source || "");
    const platesRoot = path.resolve(root, "content/experiences/source-art/plates");
    const plateRelative = path.relative(platesRoot, plateSourceFile);
    const plateInside = Boolean(plateRelative) && !plateRelative.startsWith("..") && !path.isAbsolute(plateRelative);
    check(plateInside, `${label} source escapes the source-art directory`);
    if (plateInside && fs.existsSync(plateSourceFile) && fs.statSync(plateSourceFile).isFile()) {
      const bytes = fs.readFileSync(plateSourceFile).subarray(0, 3);
      check(bytes.length === 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff, `${label} source is not a JPEG`);
      check(fs.statSync(plateSourceFile).size > 100, `${label} source is empty or too small`);
    } else {
      check(false, `${label} source is missing: ${plate.source}`);
    }
  }
}

const experienceIds = new Set();
let narrationClipCount = 0;
for (const experience of experienceData.items) {
  const id = experience.storyId;
  const story = storyById.get(id);
  const demo = demoByStoryId.get(id);
  check(!experienceIds.has(id), `Duplicate experience for ${id}`);
  experienceIds.add(id);
  check(Boolean(story), `Experience references unknown story ${id}`);
  check(Boolean(demo), `Illustrated experience ${id} requires a demo script with matching scenes`);
  for (const key of ["reviewedBy", "reviewedAt", "clearanceBasis"]) check(key in experience, `${id} experience missing evidence field ${key}`);
  check(typeof experience.publicationCleared === "boolean", `${id} experience publicationCleared must be boolean`);
  check(nonEmpty(experience.status) && nonEmpty(experience.artCredit), `${id} experience needs status and art credit`);
  check(nonEmpty(experience.language), `${id} experience needs a language tag`);
  check(nonEmpty(experience.cover?.alt), `${id} experience cover needs alt text`);
  checkPublicAsset(experience.cover?.src, `${id} cover`, "image");
  for (const key of ["voiceId", "label", "selection", "note"]) check(nonEmpty(experience.narrator?.[key]), `${id} narrator missing ${key}`);

  const scenes = Array.isArray(experience.scenes) ? experience.scenes : [];
  check(scenes.length > 0 && scenes.length === (demo?.scenes.length || 0), `${id} experience scenes must match the demo script`);
  const sceneIndices = new Set();
  const imageSources = new Set();
  for (const scene of scenes) {
    const sceneIndex = scene.demoSceneIndex;
    const validIndex = Number.isInteger(sceneIndex) && sceneIndex >= 0 && sceneIndex < (demo?.scenes.length || 0);
    check(validIndex, `${id} has invalid demoSceneIndex ${sceneIndex}`);
    check(!sceneIndices.has(sceneIndex), `${id} duplicates scene index ${sceneIndex}`);
    sceneIndices.add(sceneIndex);
    check(nonEmpty(scene.image?.alt), `${id} scene ${sceneIndex} needs image alt text`);
    check(nonEmpty(scene.audio?.status), `${id} scene ${sceneIndex} needs audio status`);
    if (demo && validIndex) check(scene.audio?.transcript === demo.scenes[sceneIndex], `${id} scene ${sceneIndex} transcript differs from the demo script`);
    checkPublicAsset(scene.image?.src, `${id} scene ${sceneIndex} image`, "image");
    checkPublicAsset(scene.audio?.src, `${id} scene ${sceneIndex} audio`, "audio");
    imageSources.add(scene.image?.src);
  }
  check(imageSources.has(experience.cover?.src), `${id} cover must reuse a validated scene image`);
  narrationClipCount += scenes.length;

  check(Array.isArray(experience.noticePrompts) && experience.noticePrompts.length > 0 && experience.noticePrompts.every(nonEmpty), `${id} needs at least one notice/wonder prompt`);
  const choices = Array.isArray(experience.imagination?.choices) ? experience.imagination.choices : [];
  check(nonEmpty(experience.imagination?.prompt) && nonEmpty(experience.imagination?.disclaimer), `${id} imagination prompt/disclaimer is missing`);
  check(choices.length >= 2 && choices.every((choice) => nonEmpty(choice.label) && nonEmpty(choice.result)), `${id} needs at least two complete imagined possibilities`);

  if (experience.publicationCleared) {
    check(hasExperienceClearance(experience), `${id} experience clearance requires approved status, reviewer, date, and basis`);
  }
  if (story?.availability === "published") check(hasExperienceClearance(experience), `${id} is published with an uncleared selected experience`);
}

const manifestIds = new Set();
for (const record of manifest.stories) {
  check(!manifestIds.has(record.id), `Duplicate manifest ID ${record.id}`);
  manifestIds.add(record.id);
  const story = storyById.get(record.id);
  check(Boolean(story), `Manifest references unknown story ${record.id}`);
  if (!story) continue;
  const demo = demoByStoryId.get(record.id);
  const experience = experienceByStoryId.get(record.id);
  check(record.title === story.title.display, `${record.id} manifest title differs from canonical record`);
  check(record.language === story.language, `${record.id} manifest language differs from canonical record`);
  check(record.collection === story.collection, `${record.id} manifest collection differs from canonical record`);
  check(record.source_file === story.source.file, `${record.id} manifest source file differs from canonical record`);
  check(record.availability === story.availability, `${record.id} manifest availability differs from canonical record`);
  check(record.pipeline?.imported === true, `${record.id} manifest imported flag is stale`);
  check(record.pipeline?.source_text_present === Boolean(story.text.sourceText?.trim()), `${record.id} manifest source-presence flag is stale`);
  check(record.pipeline?.source_type === story.text.sourceType, `${record.id} manifest source type differs from canonical record`);
  check(record.pipeline?.text_approved === hasTextApproval(story), `${record.id} manifest text-approval flag is stale`);
  check(record.pipeline?.adaptation_written === Boolean(demo), `${record.id} manifest adaptation-presence flag is stale`);
  check(record.pipeline?.adaptation_cleared === (demo ? hasDemoClearance(demo) : null), `${record.id} manifest adaptation clearance is stale`);
  check(record.pipeline?.sensitivity_reviewed === hasSensitivityApproval(story), `${record.id} manifest sensitivity flag is stale`);
  check(record.pipeline?.rights_cleared === hasRightsClearance(story), `${record.id} manifest rights flag is stale`);
  check(record.pipeline?.illustrations_cleared === hasClearedIllustrations(story), `${record.id} manifest illustration flag is stale`);
  check(record.pipeline?.audio_cleared === hasClearedAudio(story), `${record.id} manifest audio flag is stale`);
  check(record.pipeline?.editorial_approved === hasEditorialApproval(story), `${record.id} manifest editorial flag is stale`);
  check(record.pipeline?.experience_cleared === (experience ? hasExperienceClearance(experience) : null), `${record.id} manifest experience clearance is stale`);
  const expectedExperience = experience ? { ...experience, clearanceValid: hasExperienceClearance(experience) } : null;
  check(isDeepStrictEqual(record.experience, expectedExperience), `${record.id} manifest experience metadata is stale; run scripts/build-production-manifest.cjs`);
  check(record.pipeline?.published === isPublished(story), `${record.id} manifest published flag fails the release gate`);
  check(nonEmpty(record.priority) && Array.isArray(record.blockers), `${record.id} manifest priority/blockers are invalid`);
  check(isDeepStrictEqual(record.blockers, deriveManifestBlockers(story, demo, experience)), `${record.id} manifest blockers are stale; run scripts/build-production-manifest.cjs`);
}
check(sameIds([...manifestIds], allIds), "Manifest IDs differ from canonical story IDs");

const csvRows = parseCsv(fs.readFileSync(path.join(root, "content/production/manifest.csv"), "utf8"));
const csvHeader = csvRows[0] || [];
const csvIdIndex = csvHeader.indexOf("id");
const csvHeaderMatches = JSON.stringify(csvHeader) === JSON.stringify(manifestCsvColumns);
check(csvIdIndex >= 0, "Manifest CSV is missing an id column");
check(csvHeaderMatches, "Manifest CSV columns differ from the production schema");
check(csvRows.length - 1 === allStories.length, "Manifest CSV row count differs from canonical stories");
const csvDataRows = csvRows.slice(1);
const csvIds = csvIdIndex >= 0 ? csvDataRows.map((row) => row[csvIdIndex]) : [];
check(new Set(csvIds).size === csvIds.length, "Manifest CSV contains duplicate story IDs");
check(sameIds(csvIds, allIds), "Manifest CSV IDs differ from canonical story IDs");

if (csvHeaderMatches) {
  const manifestById = new Map(manifest.stories.map((record) => [record.id, record]));
  for (const row of csvDataRows) {
    const id = row[csvIdIndex];
    check(row.length === manifestCsvColumns.length, `${id || "Unknown CSV row"} has the wrong column count`);
    const record = manifestById.get(id);
    if (!record) continue;
    const expected = manifestCsvRow(record);
    for (const [index, column] of manifestCsvColumns.entries()) {
      check(row[index] === csvValue(expected[column]), `${id} manifest CSV ${column} differs from the JSON manifest`);
    }
  }
}

console.log("checks:", {
  originals: originals.stories.length,
  sourcePackage: tolstoy.stories.length,
  worldImports: world.stories.length,
  globalCandidates: globalStories.stories.length,
  total: allStories.length,
  demos: demoData.items.length,
  illustratedPrototypes: experienceData.items.length,
  narrationClips: narrationClipCount,
  coverDrafts: coverData.items.length,
  coverCoverageComplete: coverIds.size === allStories.length,
  approved: allStories.filter(hasEditorialApproval).length,
  rightsCleared: allStories.filter(hasRightsClearance).length,
  published: allStories.filter(isPublished).length,
});

if (errors.length) {
  console.error(`FAIL (${errors.length} problems)\n${errors.map((error) => `- ${error}`).join("\n")}`);
  process.exit(1);
}
console.log("OK — provenance, derived copies, experience assets, review evidence, and release gates are consistent");

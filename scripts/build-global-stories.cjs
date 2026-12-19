const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");
const { extractXhtmlParagraphs, extractXhtmlTitle } = require("./xhtml-source.cjs");

const root = path.resolve(__dirname, "..");
const sourcePath = path.join(root, "content/sources/global/stories.json");
const outputPath = path.join(root, "content/canonical/global-stories.canonical.json");
const source = JSON.parse(fs.readFileSync(sourcePath, "utf8"));
const force = process.argv.includes("--force-reimport");

function sha256(filename) {
  return crypto.createHash("sha256").update(fs.readFileSync(filename)).digest("hex");
}

function protectedWork(story) {
  return Boolean(
    story.text?.approvedText ||
    story.editorial?.publishReady ||
    story.editorial?.reviewedBy ||
    story.editorial?.sensitivityReviewedBy ||
    story.editorial?.culturalReviewedBy ||
    story.editorial?.literaryReviewedBy ||
    story.rights?.publishCleared ||
    story.rights?.reviewedBy ||
    story.media?.audio?.status !== "not_available" ||
    story.media?.illustrations?.status !== "not_available"
  );
}

if (fs.existsSync(outputPath) && !force) {
  const existing = JSON.parse(fs.readFileSync(outputPath, "utf8"));
  if ((existing.stories || []).some(protectedWork)) {
    throw new Error("Refusing to overwrite editorial, cultural, literary, rights, or media work during reimport. Review the migration deliberately; use --force-reimport only when resetting that work is intended.");
  }
}

if (source.schemaVersion !== "1.0.0" || !Array.isArray(source.stories) || source.count !== source.stories.length || source.stories.length === 0) {
  throw new Error("The preserved global-source manifest is invalid or empty");
}

const ids = new Set();
const stories = source.stories.map((curated) => {
  if (!/^GLB-\d{3}$/.test(curated.id) || ids.has(curated.id)) throw new Error(`Invalid or duplicate global source ID: ${curated.id}`);
  ids.add(curated.id);
  if (!/^[a-f0-9]{40}$/.test(curated.source?.commit || "")) throw new Error(`${curated.id} needs an immutable full source commit`);
  if (!Array.isArray(curated.paragraphs) || curated.paragraphs.length === 0 || curated.paragraphs.some((paragraph) => typeof paragraph !== "string" || !paragraph.trim())) {
    throw new Error(`${curated.id} has no preserved story paragraphs`);
  }

  const rawPath = path.resolve(root, curated.source.file);
  const licensePath = path.resolve(root, curated.source.licenseFile);
  const rawRelative = path.relative(path.join(root, "content/sources/global/raw"), rawPath);
  const licenseRelative = path.relative(path.join(root, "content/sources/global/licenses"), licensePath);
  if (!rawRelative || rawRelative.startsWith("..") || path.isAbsolute(rawRelative)) throw new Error(`${curated.id} raw source escapes its preservation directory`);
  if (!licenseRelative || licenseRelative.startsWith("..") || path.isAbsolute(licenseRelative)) throw new Error(`${curated.id} license escapes its preservation directory`);
  if (!fs.existsSync(rawPath) || !fs.existsSync(licensePath)) throw new Error(`${curated.id} is missing its raw source or license`);
  if (sha256(rawPath) !== curated.source.sha256) throw new Error(`${curated.id} raw-source SHA-256 differs from the curation manifest`);
  if (sha256(licensePath) !== curated.source.licenseSha256) throw new Error(`${curated.id} license SHA-256 differs from the curation manifest`);

  const raw = fs.readFileSync(rawPath);
  const paragraphs = extractXhtmlParagraphs(raw);
  const title = extractXhtmlTitle(raw);
  if (JSON.stringify(paragraphs) !== JSON.stringify(curated.paragraphs)) throw new Error(`${curated.id} normalized paragraphs differ from the preserved XHTML`);
  if (title !== curated.title.native || title !== curated.title.display) throw new Error(`${curated.id} title differs from the preserved XHTML`);
  const expectedOrigin = `https://github.com/${curated.source.repository}/blob/${curated.source.commit}/${curated.source.path}`;
  const expectedLicenseOrigin = `https://github.com/${curated.source.repository}/blob/${curated.source.commit}/LICENSE.md`;
  if (curated.source.origin !== expectedOrigin || curated.source.licenseOrigin !== expectedLicenseOrigin) throw new Error(`${curated.id} origin is not pinned to its recorded commit and path`);

  const sourceText = paragraphs.join("\n\n");
  const wordCount = sourceText.split(/\s+/).filter(Boolean).length;
  return {
    id: curated.id,
    title: curated.title,
    author: curated.author,
    language: curated.language,
    languageNote: curated.languageNote || (curated.language === "en"
      ? "English-language digital edition; not represented as a native-language edition of the featured tradition or an approved translation."
      : `Digital edition tagged ${curated.language}; not represented as a native-language edition of the featured tradition or an approved translation.`),
    collection: curated.collection,
    region: curated.region,
    tradition: curated.tradition,
    source: {
      ...curated.source,
      printedPageStart: null,
      printedPageEnd: null,
      pdfPages: [],
    },
    theme: curated.theme,
    summary: null,
    // No numeric range is inferred for a new cultural/literary import.
    ageRange: null,
    readingMinutesEstimate: Math.max(1, Math.round(wordCount / 120)),
    text: {
      sourceText,
      sourceType: "digital_import",
      status: "imported_text_unreviewed",
      approvedText: null,
    },
    media: {
      audio: {
        status: "not_available",
        note: "No recorded narration provided; browser speech synthesis is an unreviewed prototype aid, not cleared narration.",
      },
      illustrations: {
        status: "not_available",
        note: "No original or cleared illustrations provided; any catalog placeholder is not story-specific art.",
      },
    },
    rights: {
      status: "source_license_preserved_rights_unverified",
      publishCleared: false,
      note: "The preserved Standard Ebooks license records believed US public-domain source material and a CC0 contributor dedication. It is not named legal clearance for this project, every jurisdiction, or any new translation, artwork, or narration. Asset- and jurisdiction-specific review remains required.",
      reviewedBy: null,
      reviewedAt: null,
      jurisdiction: null,
      clearanceBasis: null,
    },
    editorial: {
      status: "sourcing_candidate_needs_literary_cultural_age_and_sensitivity_review",
      publishReady: false,
      reviewedBy: null,
      reviewedAt: null,
      sensitivityReviewedBy: null,
      sensitivityReviewedAt: null,
      ageGuidanceApproved: false,
      literaryReviewRequired: true,
      literaryReviewedBy: null,
      literaryReviewedAt: null,
      culturalReviewRequired: true,
      culturalReviewedBy: null,
      culturalReviewedAt: null,
      reviewNote: curated.ageNote,
      reviewFlags: ["literary_quality_pending", "cultural_review_pending", "age_review_pending", "sensitivity_review_pending", "rights_review_pending", "accessibility_review_pending"],
    },
    interactive: { status: "not_started", template: null },
    availability: "catalog_only",
  };
});

const output = {
  schemaVersion: "2.0.0",
  generatedAt: new Date().toISOString(),
  project: "World Story Pilot — provisional sourcing candidates",
  sourceNote: `${source.stories.length} provisional multi-source digital-import candidates pinned to immutable source commits, with raw XHTML, license files, and SHA-256 hashes preserved. Titles are not editorially finalized and no ‘Tolstoy level’, cultural suitability, age appropriateness, accessibility, or rights clearance is claimed. Digital-edition language tags do not establish native-language representation or approved translation. Every record remains unapproved, rights-unverified, and unpublished.`,
  count: stories.length,
  stories,
};

fs.mkdirSync(path.dirname(outputPath), { recursive: true });
fs.writeFileSync(outputPath, JSON.stringify(output, null, 2) + "\n");
console.log(`Wrote ${output.count} provisional global-story candidates to ${path.relative(root, outputPath)}; approved=0 rightsCleared=0 published=0`);

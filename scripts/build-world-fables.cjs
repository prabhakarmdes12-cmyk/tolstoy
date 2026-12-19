const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const sourcePath = path.join(root, "content/aesopFables.json");
const outputPath = path.join(root, "content/canonical/world-fables.canonical.json");
const aes = JSON.parse(fs.readFileSync(sourcePath, "utf8"));

if (fs.existsSync(outputPath) && !process.argv.includes("--force-reimport")) {
  const existing = JSON.parse(fs.readFileSync(outputPath, "utf8"));
  const hasProtectedWork = (existing.stories || []).some((story) =>
    story.text?.approvedText ||
    story.editorial?.publishReady ||
    story.editorial?.reviewedBy ||
    story.editorial?.sensitivityReviewedBy ||
    story.rights?.publishCleared ||
    story.rights?.reviewedBy ||
    story.media?.audio?.status !== "not_available" ||
    story.media?.illustrations?.status !== "not_available"
  );
  if (hasProtectedWork) {
    throw new Error("Refusing to overwrite editorial, rights, or media work during reimport. Review the migration deliberately; use --force-reimport only when resetting that work is intended.");
  }
}

if (!Array.isArray(aes.stories) || aes.stories.length < 120) {
  throw new Error("Expected at least 120 source fables in content/aesopFables.json");
}

function titleCase(value) {
  return value
    .toLowerCase()
    .replace(/(^|[\s"'(])([a-z])/g, (_, prefix, letter) => prefix + letter.toUpperCase())
    .replace(/\bAnd\b/g, "and")
    .replace(/\bThe\b/g, (_, offset) => (offset === 0 ? "The" : "the"))
    .replace(/\bOf\b/g, "of")
    .replace(/\bIn\b/g, "in")
    .replace(/\bTo\b/g, "to")
    .replace(/\bA\b(?=\s)/g, (_, offset) => (offset === 0 ? "A" : "a"));
}

// This is an import preview, not a rights or editorial clearance workflow.
// Traditional authorship does not establish rights in this specific wording/edition.
const stories = aes.stories.slice(0, 120).map((sourceStory, index) => {
  const id = `WLD-${String(index + 1).padStart(3, "0")}`;
  const sourceText = (sourceStory.story || []).join("\n\n").trim();

  return {
    id,
    title: {
      native: sourceStory.title,
      display: titleCase(sourceStory.title),
    },
    author: "Aesop (traditional)",
    language: "en",
    collection: "World Fables",
    source: {
      file: "content/aesopFables.json",
      origin: "itayniv/aesop-fables-stories/public/aesopFables.json",
      printedPageStart: null,
      printedPageEnd: null,
      pdfPages: [],
    },
    theme: "Moral fable (suggested)",
    summary: null,
    ageRange: {
      min: 5,
      max: 10,
      note: "Suggested range only; editorial age and sensitivity review required. Some fables include predators, cruelty, or death.",
    },
    readingMinutesEstimate: Math.max(1, Math.round(sourceText.split(/\s+/).length / 120)),
    text: {
      sourceText,
      sourceType: "digital_import",
      status: "imported_text_unreviewed",
      approvedText: null,
    },
    media: {
      audio: {
        status: "not_available",
        note: "No recorded narration provided; browser speech synthesis is an unreviewed prototype aid.",
      },
      illustrations: {
        status: "not_available",
        note: "No original or cleared illustrations provided.",
      },
    },
    rights: {
      status: "source_edition_and_rights_unverified",
      publishCleared: false,
      note: "Traditional origin does not establish rights in this specific imported wording or edition. Verify provenance, license, and jurisdiction before publication.",
      reviewedBy: null,
      reviewedAt: null,
      jurisdiction: null,
      clearanceBasis: null,
    },
    editorial: {
      status: "imported_text_needs_editorial_and_sensitivity_review",
      publishReady: false,
      reviewedBy: null,
      reviewedAt: null,
      sensitivityReviewedBy: null,
      sensitivityReviewedAt: null,
      ageGuidanceApproved: false,
    },
    interactive: {
      status: "not_started",
      template: null,
    },
    availability: "catalog_only",
  };
});

const output = {
  schemaVersion: "2.0.0",
  generatedAt: new Date().toISOString(),
  project: "World Fables import preview",
  sourceNote: "120 of 147 records imported from content/aesopFables.json, whose origin is labeled itayniv/aesop-fables-stories/public/aesopFables.json. The specific wording, source edition, license, and jurisdiction-specific rights are unverified. Every record is an unreviewed catalog preview; none is approved or published.",
  count: stories.length,
  stories,
};

fs.mkdirSync(path.dirname(outputPath), { recursive: true });
fs.writeFileSync(outputPath, JSON.stringify(output, null, 2) + "\n");
console.log(`Wrote ${output.count} unreviewed world-fable catalog records to ${path.relative(root, outputPath)}`);

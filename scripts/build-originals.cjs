const fs = require("node:fs");
const path = require("node:path");

// Build the originals canonical collection from the preserved transcription.
// source.txt is the record of truth: front matter (इस यात्रा के साथी) followed
// by the twelve chapters, transcribed page-by-page from the source PDF renders.
// The builder only parses and packages — it never invents text.

const root = path.resolve(__dirname, "..");
const sourceDir = path.join(root, "content/sources/originals/gyaan-ka-van");
const sourceTextPath = path.join(sourceDir, "source.txt");
const outputPath = path.join(root, "content/canonical/originals.canonical.json");

const CHAPTER_HEADING = /^अध्याय\s+(\d+)\s+[—-]\s*(.+)$/;

const PLATES = [
  { afterChapter: 1, file: "GVN-001-01", alt: "A crow balances on the rim of a clay water pot beneath a fruiting tree." },
  { afterChapter: 2, file: "GVN-001-02", alt: "Songbirds and partridges gather in a green meadow beside a lake under an open sky." },
  { afterChapter: 3, file: "GVN-001-03", alt: "A small mouse stands alert on a dirt path at the edge of the forest." },
  { afterChapter: 4, file: "GVN-001-04", alt: "A rabbit leaps past a steady tortoise on a winding forest path." },
  { afterChapter: 5, file: "GVN-001-05", alt: "A fox offers a shallow bowl to a tall crane beside a thatched hut." },
  { afterChapter: 6, file: "GVN-001-06", alt: "A wolf and a collar-wearing dog face each other at a wooden village gate at sunset." },
  { afterChapter: 7, file: "GVN-001-07", alt: "A mouse gnaws the ropes of a net in which a lion is trapped." },
  { afterChapter: 8, file: "GVN-001-08", alt: "Frogs and a tortoise at the last pool of a cracked, drying lakebed." },
  { afterChapter: 9, file: "GVN-001-09", alt: "A girl in an orange tunic hugs a notebook on a village path." },
  { afterChapter: 10, file: "GVN-001-10", alt: "A woodcutter kneels at a river as a glowing water spirit offers back his axe." },
  { afterChapter: 10, file: "GVN-001-11", alt: "A dove, an ant carrying a seed, and bees around a honeycomb among pink blossoms." },
  { afterChapter: 11, file: "GVN-001-12", alt: "Villagers and animals work together to repair a rocky dam as water flows through." },
  { afterChapter: 12, file: "GVN-001-13", alt: "The animal friends rest together under a banyan tree as the sun rises over the river valley." },
];

function fail(message) {
  console.error(`build-originals: ${message}`);
  process.exit(1);
}

const raw = fs.readFileSync(sourceTextPath, "utf8");
const sourceText = raw.replace(/\r\n?/g, "\n").replace(/[ \t]+$/gm, "").trim();
if (!sourceText) fail("source.txt is empty");

const paragraphs = sourceText.split(/\n\s*\n/).map((paragraph) => paragraph.trim()).filter(Boolean);
const headings = paragraphs.filter((paragraph) => CHAPTER_HEADING.test(paragraph));
if (headings.length !== 12) {
  fail(`expected 12 chapter headings in source.txt, found ${headings.length}`);
}
const headingNumbers = headings.map((heading) => Number(heading.match(CHAPTER_HEADING)[1]));
for (let index = 0; index < headingNumbers.length; index += 1) {
  if (headingNumbers[index] !== index + 1) {
    fail(`chapter headings are not sequential: ${headingNumbers.join(", ")}`);
  }
}

const words = sourceText.split(/\s+/).filter(Boolean).length;
const readingMinutesEstimate = Math.max(1, Math.round(words / 120));

for (const plate of PLATES) {
  const jpg = path.join(root, "content/experiences/source-art/plates", `${plate.file}.jpg`);
  const webp = path.join(root, "app/public/media/plates", `${plate.file}.webp`);
  if (!fs.existsSync(jpg)) fail(`missing plate source ${plate.file}.jpg`);
  if (!fs.existsSync(webp)) fail(`missing plate webp ${plate.file}.webp`);
}
if (!fs.existsSync(path.join(root, "content/experiences/source-art/covers/GVN-001.jpg"))) {
  fail("missing cover source GVN-001.jpg");
}
if (!fs.existsSync(path.join(root, "app/public/media/covers/GVN-001.webp"))) {
  fail("missing cover webp GVN-001.webp");
}

const story = {
  id: "GVN-001",
  title: { native: "ज्ञान का वन", display: "ज्ञान का वन" },
    author: "प्रभाकर",
  language: "hi",
  collection: "कहानी का पेड़",
  source: {
    file: "content/sources/originals/gyaan-ka-van/gyaan-ka-van.pdf",
    printedPageStart: 2,
    printedPageEnd: 29,
    pdfPages: Array.from({ length: 29 }, (_value, index) => index + 1),
  },
  theme: "ज्ञान और मित्रता (suggested)",
  summary: null,
  ageRange: null,
  readingMinutesEstimate,
  text: {
    sourceText,
    sourceType: "ocr_transcription",
    status: "ocr_draft_unverified",
    approvedText: null,
  },
  media: {
    audio: { status: "not_available", note: "No recorded narration; browser speech only." },
    illustrations: {
      status: "source_draft",
      note: "Chapter plates extracted from the source PDF artwork; pending art, alt-text, and rights review.",
    },
  },
  rights: {
    status: "rights_pending",
    publishCleared: false,
    note: "Source PDF supplied for ingestion; translation, scan, and illustration rights have not been reviewed.",
    reviewedBy: null,
    reviewedAt: null,
    jurisdiction: null,
    clearanceBasis: null,
  },
  editorial: {
    status: "needs_proofreading_against_source_pdf",
    publishReady: false,
    reviewedBy: null,
    reviewedAt: null,
    sensitivityReviewedBy: null,
    sensitivityReviewedAt: null,
    ageGuidanceApproved: false,
    reviewNote:
      "Transcribed from the source PDF page renders and cross-checked against the text layer; needs proofreading against the source PDF before any publication decision.",
  },
  interactive: { status: "not_started", template: null },
  availability: "catalog_only",
  featured: true,
  plates: PLATES.map(({ afterChapter, file, alt }) => ({
    afterChapter,
    src: `/media/plates/${file}.webp`,
    source: `content/experiences/source-art/plates/${file}.jpg`,
    alt,
  })),
};

const collection = {
  schemaVersion: "2.0.0",
  count: 1,
  stories: [story],
};

fs.writeFileSync(outputPath, `${JSON.stringify(collection, null, 2)}\n`);
console.log(
  `Wrote ${path.relative(root, outputPath)} — GVN-001 · ${paragraphs.length} paragraphs · ${words} words · ${readingMinutesEstimate} min · ${PLATES.length} plates`
);

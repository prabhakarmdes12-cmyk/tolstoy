const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const canonicalDir = path.join(root, "content/canonical");
const outputDir = path.join(root, "content/production");
const manifestPath = path.join(outputDir, "manifest.json");
const csvPath = path.join(outputDir, "manifest.csv");
const readJson = (file) => JSON.parse(fs.readFileSync(file, "utf8"));
const {
  nonEmpty,
  hasTextApproval,
  hasSensitivityApproval,
  hasEditorialApproval,
  hasRightsClearance,
  hasClearedAudio,
  hasClearedIllustrations,
  hasDemoClearance,
  hasExperienceClearance,
  isPublished: hasPublicationClearance,
} = require("./release-gates.cjs");
const { serializeManifestCsv } = require("./production-manifest-utils.cjs");

const tolstoy = readJson(path.join(canonicalDir, "stories.canonical.json"));
const world = readJson(path.join(canonicalDir, "world-fables.canonical.json"));
const demos = readJson(path.join(canonicalDir, "demo-retellings.canonical.json"));
const experienceData = readJson(path.join(root, "content/experiences/pilots.json"));
const demoByStoryId = new Map(demos.items.map((demo) => [demo.storyId, demo]));
const experienceByStoryId = new Map(experienceData.items.map((experience) => [experience.storyId, experience]));
const stories = [...tolstoy.stories, ...world.stories];

const isPublished = (story) => hasPublicationClearance(
  story,
  demoByStoryId.get(story.id),
  experienceByStoryId.get(story.id)
);

// Priority is a human planning label, not a derived clearance state. Preserve it
// when regenerating the technical fields; new records default to the backlog.
const previousPriorities = new Map();
if (fs.existsSync(manifestPath)) {
  const previous = readJson(manifestPath);
  for (const story of previous.stories || []) {
    if (story.id && story.priority) previousPriorities.set(story.id, story.priority);
  }
}

const records = stories.map((story) => {
  const demo = demoByStoryId.get(story.id);
  const experience = experienceByStoryId.get(story.id);
  const textApproved = hasTextApproval(story);
  const sensitivityReviewed = hasSensitivityApproval(story);
  const rightsCleared = hasRightsClearance(story);
  const editorialApproved = hasEditorialApproval(story);
  const audioCleared = hasClearedAudio(story);
  const illustrationsCleared = hasClearedIllustrations(story);
  const demoCleared = demo ? hasDemoClearance(demo) : null;
  const experienceCleared = experience ? hasExperienceClearance(experience) : null;
  const published = isPublished(story);

  if (story.availability === "published" && !published) {
    throw new Error(`${story.id} is marked published without every release gate`);
  }

  const blockers = [];
  if (!rightsCleared) blockers.push(story.rights.status);
  if (!textApproved) blockers.push("approved_text_missing");
  if (!editorialApproved) blockers.push(story.editorial.status);
  if (!sensitivityReviewed) blockers.push("sensitivity_and_age_review_required");
  if (!audioCleared) blockers.push("narration_not_cleared");
  if (!illustrationsCleared) blockers.push("illustrations_not_cleared");
  if (demo && !demoCleared) blockers.push("selected_adaptation_not_cleared");
  if (experience && !experienceCleared) blockers.push("selected_experience_not_cleared");

  return {
    id: story.id,
    title: story.title.display,
    language: story.language,
    collection: story.collection,
    source_file: story.source.file,
    priority: previousPriorities.get(story.id) || (demo ? "pilot_demo" : "backlog"),
    pipeline: {
      imported: true,
      source_text_present: Boolean(story.text.sourceText?.trim()),
      source_type: story.text.sourceType,
      text_approved: textApproved,
      adaptation_written: Boolean(demo),
      adaptation_cleared: demoCleared,
      sensitivity_reviewed: sensitivityReviewed,
      rights_cleared: rightsCleared,
      illustrations_cleared: illustrationsCleared,
      audio_cleared: audioCleared,
      editorial_approved: editorialApproved,
      experience_cleared: experienceCleared,
      published,
    },
    // Additive derived metadata only. This block never changes canonical media
    // status or the canonical story's rights/editorial evidence.
    experience: experience ? { ...experience, clearanceValid: experienceCleared } : null,
    availability: story.availability,
    blockers: [...new Set(blockers.filter(Boolean))],
  };
});

const output = {
  generatedAt: new Date().toISOString(),
  schemaVersion: "2.0.0",
  note: "Derived from canonical schema 2.0.0 records and the separate experience manifest. Catalog, import, demo, and prototype availability are not publication. experience.clearanceValid requires named evidence; canonical clearance and publication flags remain independently gated. Priorities are human planning labels.",
  count: records.length,
  experienceCount: records.filter((record) => record.experience).length,
  stories: records,
};

const csv = serializeManifestCsv(records);

fs.mkdirSync(outputDir, { recursive: true });
fs.writeFileSync(manifestPath, JSON.stringify(output, null, 2) + "\n");
fs.writeFileSync(csvPath, csv);
console.log(`Wrote ${records.length} production records and ${output.experienceCount} experience metadata blocks; ${records.filter((record) => record.pipeline.published).length} published`);

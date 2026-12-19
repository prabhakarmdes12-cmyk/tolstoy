const {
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
} = require("./release-gates.cjs");

const columns = [
  "id", "title", "language", "collection", "source_file", "priority", "availability",
  "imported", "source_text_present", "source_type", "text_approved", "adaptation_written",
  "adaptation_cleared", "sensitivity_reviewed", "rights_cleared", "illustrations_cleared", "audio_cleared",
  "editorial_approved", "experience_cleared", "published", "experience_status", "experience_scene_count",
  "experience_cover", "experience_artwork", "experience_narration", "experience_clearance_valid", "blockers",
];

function csvValue(value) {
  return Array.isArray(value) ? value.join(";") : String(value ?? "");
}

function csvCell(value) {
  const text = csvValue(value);
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

function manifestCsvRow(record) {
  return {
    id: record.id,
    title: record.title,
    language: record.language,
    collection: record.collection,
    source_file: record.source_file,
    priority: record.priority,
    availability: record.availability,
    ...record.pipeline,
    experience_status: record.experience?.status || "",
    experience_scene_count: record.experience?.scenes.length || "",
    experience_cover: record.experience?.cover.src || "",
    experience_artwork: record.experience?.scenes.map((scene) => scene.image.src) || [],
    experience_narration: record.experience?.scenes.map((scene) => scene.audio.src) || [],
    experience_clearance_valid: record.experience?.clearanceValid ?? "",
    blockers: record.blockers,
  };
}

function serializeManifestCsv(records) {
  return [columns, ...records.map((record) => {
    const row = manifestCsvRow(record);
    return columns.map((column) => row[column]);
  })]
    .map((row) => row.map(csvCell).join(","))
    .join("\n") + "\n";
}

function deriveManifestBlockers(story, demo, experience) {
  const blockers = [];
  if (!hasRightsClearance(story)) blockers.push(story.rights.status);
  if (!hasTextApproval(story)) blockers.push("approved_text_missing");
  if (!hasEditorialApproval(story)) blockers.push(story.editorial.status);
  if (!hasSensitivityApproval(story)) blockers.push("sensitivity_and_age_review_required");
  if (story.editorial.literaryReviewRequired === true && !hasLiteraryApproval(story)) blockers.push("literary_quality_review_required");
  if (story.editorial.culturalReviewRequired === true && !hasCulturalApproval(story)) blockers.push("cultural_review_required");
  if (!hasClearedAudio(story)) blockers.push("narration_not_cleared");
  if (!hasClearedIllustrations(story)) blockers.push("illustrations_not_cleared");
  if (demo && !hasDemoClearance(demo)) blockers.push("selected_adaptation_not_cleared");
  if (experience && !hasExperienceClearance(experience)) blockers.push("selected_experience_not_cleared");
  return [...new Set(blockers.filter(Boolean))];
}

module.exports = { columns, csvValue, csvCell, manifestCsvRow, serializeManifestCsv, deriveManifestBlockers };

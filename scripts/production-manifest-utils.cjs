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

module.exports = { columns, csvValue, csvCell, manifestCsvRow, serializeManifestCsv };

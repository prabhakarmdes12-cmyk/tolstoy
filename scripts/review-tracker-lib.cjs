const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");
const {
  nonEmpty,
  hasTextApproval,
  hasSensitivityApproval,
  hasRequiredSpecialistReviews,
  hasEditorialApproval,
  hasRightsClearance,
  hasClearedAudio,
  hasClearedIllustrations,
  hasDemoClearance,
  hasExperienceClearance,
  isPublished: canonicalIsPublished,
} = require("./release-gates.cjs");
const { CANONICAL_COLLECTIONS, readCanonicalCollections } = require("./canonical-collections.cjs");

const SCHEMA_VERSION = "1.0.0";
const REGISTRY_RELATIVE_PATH = "content/review/index.json";
const REVIEW_DIRECTORY = "content/review";
// This is deliberately explicit scope, not an inferred approval. Add another
// pilot only through a reviewed registry and policy change.
const REQUIRED_PILOT_IDS = Object.freeze(["TOL-027"]);
const ADMINISTRATIVE_KEYS = new Set([
  "status", "availability", "editorial", "rights", "publishReady", "publishCleared",
  "publicationCleared", "reviewedBy", "reviewedAt", "clearanceBasis",
  "sensitivityReviewedBy", "sensitivityReviewedAt", "ageGuidanceApproved",
  "literaryReviewedBy", "literaryReviewedAt", "culturalReviewedBy", "culturalReviewedAt",
  "literaryReviewRequired", "culturalReviewRequired", "altReviewStatus", "proofCheck",
]);
// Music review evidence must say what was actually listened to. The dramatic
// intro is a one-shot transition cue (played once, faded ends); the five mood
// beds loop forever in the background and need a seam-free loop-boundary
// listen. They are separate review targets with separate fingerprints.
const MUSIC_ASSETS = Object.freeze([
  { id: "music.transition", label: "Dramatic transition cue (one-shot)", role: "transition", path: "app/public/media/intro/dramatic-intro.wav" },
  { id: "music.wonder", label: "Wonder loop", role: "mood_loop", path: "app/public/media/music/wonder.wav" },
  { id: "music.adventure", label: "Adventure loop", role: "mood_loop", path: "app/public/media/music/adventure.wav" },
  { id: "music.wisdom", label: "Wisdom loop", role: "mood_loop", path: "app/public/media/music/wisdom.wav" },
  { id: "music.tender", label: "Tenderness loop", role: "mood_loop", path: "app/public/media/music/tender.wav" },
  { id: "music.mystery", label: "Mystery loop", role: "mood_loop", path: "app/public/media/music/mystery.wav" },
]);

function isNonEmpty(value) {
  return nonEmpty(value);
}

function sortValue(value) {
  if (value === undefined) return null;
  if (Array.isArray(value)) return value.map(sortValue);
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.keys(value).sort().map((key) => [key, sortValue(value[key])]));
  }
  return value;
}

function stableStringify(value) {
  return JSON.stringify(sortValue(value));
}

function hashValue(value) {
  return crypto.createHash("sha256").update(stableStringify(value)).digest("hex");
}

function hashFile(filename) {
  return crypto.createHash("sha256").update(fs.readFileSync(filename)).digest("hex");
}

function resolveInside(root, relativePath) {
  if (!isNonEmpty(relativePath)) throw new Error("A non-empty repository-relative path is required");
  const absolute = path.resolve(root, relativePath);
  const relative = path.relative(root, absolute);
  if (!relative || relative.startsWith("..") || path.isAbsolute(relative)) {
    throw new Error(`Path escapes the repository: ${relativePath}`);
  }
  return absolute;
}

function readJson(root, relativePath) {
  return JSON.parse(fs.readFileSync(resolveInside(root, relativePath), "utf8"));
}

function writeJsonAtomic(root, relativePath, value) {
  const filename = resolveInside(root, relativePath);
  fs.mkdirSync(path.dirname(filename), { recursive: true });
  const temporary = `${filename}.${process.pid}.tmp`;
  fs.writeFileSync(temporary, `${JSON.stringify(value, null, 2)}\n`);
  fs.renameSync(temporary, filename);
}

function contentProjection(value) {
  if (Array.isArray(value)) return value.map(contentProjection);
  if (!value || typeof value !== "object") return value;
  return Object.fromEntries(
    Object.entries(value)
      .filter(([key]) => !ADMINISTRATIVE_KEYS.has(key))
      .map(([key, child]) => [key, contentProjection(child)])
  );
}

function publicRelativePath(publicPath) {
  if (!isNonEmpty(publicPath) || !publicPath.startsWith("/media/") || publicPath.includes("..")) {
    throw new Error(`Invalid public media path: ${publicPath}`);
  }
  return `app/public${publicPath}`;
}

function walkFiles(root, relativeDirectory, output = [], seen = new Set()) {
  const absolute = resolveInside(root, relativeDirectory);
  if (!fs.existsSync(absolute)) return output;
  const real = fs.realpathSync(absolute);
  if (seen.has(real)) return output;
  seen.add(real);
  const stat = fs.statSync(absolute);
  if (stat.isFile()) {
    output.push(relativeDirectory);
    return output;
  }
  if (!stat.isDirectory()) return output;
  for (const entry of fs.readdirSync(absolute, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    if (["node_modules", "dist", "__pycache__", ".cache"].includes(entry.name)) continue;
    walkFiles(root, path.join(relativeDirectory, entry.name), output, seen);
  }
  return output;
}

function codeInputs(root) {
  const files = new Set();
  for (const directory of ["app/src", "app/scripts", "scripts"]) {
    for (const filename of walkFiles(root, directory)) files.add(filename);
  }
  for (const filename of [
    "app/index.html", "app/package.json", "app/package-lock.json", "app/vite.config.ts",
    "app/vitest.config.ts", "app/tsconfig.json", "app/tsconfig.app.json", "app/tsconfig.node.json",
    "VISION.md", "docs/REVIEW_WORKFLOW.md",
  ]) {
    if (fs.existsSync(resolveInside(root, filename))) files.add(filename);
  }
  return [...files].sort().map((filename) => ({
    path: filename,
    sha256: hashFile(resolveInside(root, filename)),
  }));
}

function findStory(root, storyId) {
  const collections = readCanonicalCollections(root);
  for (const { key, file } of CANONICAL_COLLECTIONS) {
    const story = (collections[key]?.stories || []).find((item) => item.id === storyId);
    if (story) return { story, collectionKey: key, canonicalPath: `content/canonical/${file}` };
  }
  throw new Error(`Unknown canonical story: ${storyId}`);
}

function assetSnapshot(asset) {
  return {
    id: asset.id,
    kind: asset.kind,
    role: asset.role ?? null,
    path: asset.path,
    present: asset.present,
    hash: asset.hash,
    required: asset.required,
    rightsRequired: asset.rightsRequired,
  };
}

function buildInventory(root, storyId) {
  const { story, canonicalPath } = findStory(root, storyId);
  const demoData = readJson(root, "content/canonical/demo-retellings.canonical.json");
  const experienceData = readJson(root, "content/experiences/pilots.json");
  const coverData = readJson(root, "content/experiences/covers.json");
  const demo = demoData.items.find((item) => item.storyId === storyId) || null;
  const experience = experienceData.items.find((item) => item.storyId === storyId) || null;
  const cover = coverData.items.find((item) => item.storyId === storyId) || null;
  const storyProjection = contentProjection(story);
  const demoProjection = contentProjection(demo);
  const experienceProjection = contentProjection(experience);
  const coverProjection = contentProjection(cover);
  const assets = [];
  const assetById = new Map();
  const fileIds = new Map();
  const rightsIds = new Set();
  const artworkIds = new Set();
  const narrationIds = new Set();
  const musicIds = new Set();
  const musicTransitionIds = [];
  const musicLoopIds = [];

  function addValueAsset({ id, label, kind, value, present = true, required = true, rightsRequired = true, mirrorOf = null, basis = null }) {
    if (assetById.has(id)) throw new Error(`Duplicate review asset ID: ${id}`);
    const asset = {
      id, label, kind, path: canonicalPath, present: Boolean(present && isNonEmpty(value?.text ?? value)),
      hash: null, required, rightsRequired, hashBasis: "canonical-content", mirrorOf, basis, aliases: [],
    };
    // Value assets may be objects; their caller supplies an explicit presence
    // flag for nullable approved text. Empty objects are still valid content.
    if (present === undefined) asset.present = true;
    asset.present = Boolean(present);
    asset.hash = asset.present ? hashValue(value) : null;
    assets.push(asset);
    assetById.set(id, asset);
    if (rightsRequired) rightsIds.add(id);
    return asset;
  }

  function addFileAsset({ id, label, kind, relativePath, publicPath = null, required = true, rightsRequired = true, group = null, role = null }) {
    const normalizedPath = publicPath ? publicRelativePath(publicPath) : relativePath;
    const absolute = resolveInside(root, normalizedPath);
    if (fileIds.has(normalizedPath)) {
      const existing = assetById.get(fileIds.get(normalizedPath));
      if (!existing.aliases.includes(id)) existing.aliases.push(id);
      if (group === "artwork") artworkIds.add(existing.id);
      if (group === "narration") narrationIds.add(existing.id);
      if (group === "music") musicIds.add(existing.id);
      if (rightsRequired) rightsIds.add(existing.id);
      return existing.id;
    }
    const present = fs.existsSync(absolute) && fs.statSync(absolute).isFile();
    const asset = {
      id, label, kind, role, path: normalizedPath, publicPath, present,
      hash: present ? hashFile(absolute) : null, required, rightsRequired,
      hashBasis: "file-bytes", mirrorOf: null, basis: null, aliases: [],
    };
    assets.push(asset);
    assetById.set(id, asset);
    fileIds.set(normalizedPath, id);
    if (rightsRequired) rightsIds.add(id);
    if (group === "artwork") artworkIds.add(id);
    if (group === "narration") narrationIds.add(id);
    if (group === "music") musicIds.add(id);
    return id;
  }

  const sourceText = story.text?.sourceText || "";
  const approvedText = story.text?.approvedText || "";
  const proposedText = approvedText || sourceText;
  const textProjection = (text) => ({ storyId, title: story.title, language: story.language, text });
  addValueAsset({
    id: "text.source", label: "Preserved source text and edition", kind: "text",
    value: { storyId, title: story.title, author: story.author, language: story.language, source: story.source, text: { sourceText, sourceType: story.text?.sourceType } },
    present: isNonEmpty(sourceText),
  });
  addValueAsset({
    id: "text.proposed", label: "Exact text submitted for editorial review", kind: "text",
    value: textProjection(proposedText), present: isNonEmpty(proposedText), basis: approvedText ? "approvedText" : "sourceText",
  });
  addValueAsset({
    id: "text.approved", label: "Canonical approved text mirror", kind: "text",
    value: textProjection(approvedText), present: isNonEmpty(approvedText), rightsRequired: false, mirrorOf: "text.proposed",
  });
  if (demo) {
    addValueAsset({ id: "adaptation.script", label: "Adaptation, activity, and lesson script", kind: "text", value: demoProjection });
  }
  if (experience) {
    addValueAsset({ id: "experience.content", label: "Experience copy, transcripts, credits, and interactions", kind: "experience", value: experienceProjection });
  }

  if (experience) {
    for (const [index, scene] of (experience.scenes || []).entries()) {
      if (scene.image?.src) {
        addFileAsset({
          id: `artwork.pilot.scene-${index + 1}`, label: `Pilot scene ${index + 1} artwork`, kind: "artwork",
          publicPath: scene.image.src, group: "artwork",
        });
      }
      if (scene.audio?.src) {
        addFileAsset({
          id: `narration.scene-${index + 1}`, label: `Scene ${index + 1} narration`, kind: "narration",
          publicPath: scene.audio.src, group: "narration",
        });
      }
    }
    if (experience.cover?.src) {
      addFileAsset({ id: "artwork.pilot.cover", label: "Pilot cover artwork", kind: "artwork", publicPath: experience.cover.src, group: "artwork" });
    }
  }
  if (cover) {
    if (cover.src) addFileAsset({ id: "artwork.catalog-cover", label: "Catalog cover derivative", kind: "artwork", publicPath: cover.src, group: "artwork" });
    if (cover.source) addFileAsset({ id: "artwork.catalog-cover-source", label: "Catalog cover preserved source", kind: "artwork", relativePath: cover.source, group: "artwork" });
  }
  if (story.media?.audio?.src) {
    addFileAsset({ id: "canonical.audio", label: "Canonical narration media", kind: "narration", publicPath: story.media.audio.src, group: "narration" });
  }
  for (const [index, src] of (story.media?.illustrations?.items || []).entries()) {
    if (isNonEmpty(src)) addFileAsset({ id: `canonical.illustration-${index + 1}`, label: `Canonical illustration ${index + 1}`, kind: "artwork", publicPath: src, group: "artwork" });
  }
  for (const { id, label, role, path: relativePath } of MUSIC_ASSETS) {
    const addedId = addFileAsset({ id, label, role, relativePath, kind: "music", group: "music" });
    if (role === "transition") musicTransitionIds.push(addedId);
    else musicLoopIds.push(addedId);
  }

  const orderedAssets = assets.map(assetSnapshot);
  const code = codeInputs(root);
  const candidateHash = hashValue({
    schema: "story-garden-review-candidate-v1",
    storyId,
    content: { story: storyProjection, demo: demoProjection, experience: experienceProjection, cover: coverProjection },
    assets: orderedAssets,
    code,
  });
  const scopeHashes = {
    story: hashValue({ story: storyProjection, demo: demoProjection }),
    experience: hashValue({ experience: experienceProjection, cover: coverProjection }),
    candidate: candidateHash,
  };
  const inventory = {
    story, demo, experience, cover, canonicalPath, assets, assetById,
    candidateHash, scopeHashes, codeInputs: code,
    artworkIds: [...artworkIds], narrationIds: [...narrationIds], musicIds: [...musicIds],
    musicTransitionIds, musicLoopIds,
    rightsIds: [...rightsIds].filter((id) => assetById.get(id)?.rightsRequired),
  };
  inventory.gates = buildGates(inventory);
  return inventory;
}

function buildGates(inventory) {
  const gates = [
    { id: "provenance", kind: "approval", label: "Source, edition, and provenance review", fingerprint: "asset", assetIds: ["text.source"], acceptedDecision: "approved" },
    { id: "editorial.text", kind: "approval", label: "Exact text editorial approval", fingerprint: "asset", assetIds: ["text.proposed"], acceptedDecision: "approved", mirrorAssetId: "text.approved" },
    { id: "literary", kind: "approval", label: "Literary quality review", fingerprint: "scope", scope: "story", acceptedDecision: "approved" },
    { id: "cultural", kind: "approval", label: "Cultural and community review", fingerprint: "scope", scope: "story", acceptedDecision: "approved" },
    { id: "sensitivity_age", kind: "approval", label: "Sensitivity and age-guidance review", fingerprint: "scope", scope: "story", acceptedDecision: "approved" },
  ];
  const adaptationIds = ["adaptation.script", "experience.content"].filter((id) => inventory.assetById.has(id));
  if (adaptationIds.length) {
    gates.push({ id: "editorial.adaptation", kind: "approval", label: "Adaptation and experience editorial approval", fingerprint: "asset", assetIds: adaptationIds, acceptedDecision: "approved" });
  }
  if (inventory.artworkIds.length) {
    gates.push({ id: "artwork", kind: "approval", label: "Artwork, alt-text, and artistic review", fingerprint: "asset", assetIds: inventory.artworkIds, acceptedDecision: "approved" });
  }
  if (inventory.narrationIds.length) {
    gates.push({ id: "narration", kind: "approval", label: "Narration listening, pronunciation, and pacing review", fingerprint: "asset", assetIds: inventory.narrationIds, acceptedDecision: "approved" });
  }
  if (inventory.musicTransitionIds.length) {
    gates.push({ id: "music.transition", kind: "approval", label: "One-shot transition cue listening review (entrance, level under narration, clean faded ending)", fingerprint: "asset", assetIds: inventory.musicTransitionIds, acceptedDecision: "approved" });
  }
  if (inventory.musicLoopIds.length) {
    gates.push({ id: "music.loops", kind: "approval", label: "Mood-loop listening review (seam-free loop boundary and clarity beneath narration)", fingerprint: "asset", assetIds: inventory.musicLoopIds, acceptedDecision: "approved" });
  }
  gates.push(
    { id: "accessibility", kind: "approval", label: "Accessibility and language-markup review", fingerprint: "candidate", scope: "experience", acceptedDecision: "approved" },
    {
      id: "audience_quality", kind: "approval", label: "Child, parent, teacher, artist/narrator, and maintainer quality review",
      fingerprint: "candidate", scope: "experience", acceptedDecision: "approved",
      requiredRoles: ["child_feedback", "parent", "teacher", "artist_narrator", "maintainer"],
    },
    { id: "rights", kind: "rights", label: "Asset-specific rights clearance", fingerprint: "asset", assetIds: inventory.rightsIds, acceptedDecision: "cleared" },
    { id: "verification", kind: "verification", label: "Current automated verification", fingerprint: "candidate", scope: "candidate", acceptedDecision: "passed" }
  );
  return gates;
}

function normalizeRole(role) {
  return String(role || "").trim().toLowerCase().replace(/[\s-]+/g, "_");
}

function validDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(value || ""))) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function validHash(value) {
  return /^[a-f0-9]{64}$/.test(String(value || ""));
}

function gateById(inventory, gateId) {
  return inventory.gates.find((gate) => gate.id === gateId) || null;
}

function targetFingerprint(inventory, gate, assetId) {
  if (gate.fingerprint === "asset") return inventory.assetById.get(assetId)?.hash || null;
  if (gate.fingerprint === "scope") return inventory.scopeHashes[gate.scope] || null;
  return inventory.candidateHash;
}

function decisionIsPositive(gate, decision) {
  return decision === gate.acceptedDecision;
}

function decisionIsNegative(gate, decision) {
  if (gate.kind === "rights") return ["not_cleared", "changes_requested", "rejected"].includes(decision);
  if (gate.kind === "verification") return decision === "failed";
  return ["changes_requested", "rejected", "not_cleared"].includes(decision);
}

function allowedDecisions(gate) {
  if (gate.kind === "rights") return ["cleared", "not_cleared", "changes_requested", "rejected"];
  if (gate.kind === "verification") return ["passed", "failed"];
  return ["approved", "changes_requested", "rejected"];
}

function evaluateTarget(inventory, gate, assetId, events) {
  const asset = assetId ? inventory.assetById.get(assetId) : null;
  const currentFingerprint = targetFingerprint(inventory, gate, assetId);
  const relevant = events.filter((event) => event.type === "review" && event.gateId === gate.id && (event.assetId || null) === (assetId || null));
  const base = {
    assetId: assetId || null,
    assetLabel: asset?.label || (gate.scope ? `${gate.scope} scope` : gate.label),
    currentFingerprint,
    latestEventId: relevant.at(-1)?.id || null,
    requiredRoles: gate.requiredRoles || [],
  };
  if (asset && !asset.present) return { ...base, state: "missing", blockers: [`Asset is missing: ${asset.path}`] };
  if (!currentFingerprint) return { ...base, state: "missing", blockers: ["The exact review fingerprint is unavailable"] };
  if (!relevant.length) return { ...base, state: "pending", blockers: ["No review evidence has been recorded for the current version"] };
  const latest = relevant.at(-1);
  if (latest.fingerprint !== currentFingerprint) {
    return { ...base, state: "stale", blockers: [`Latest evidence ${latest.id} fingerprints a different version; record a fresh review`] };
  }
  if (decisionIsNegative(gate, latest.decision)) {
    return { ...base, state: "blocked", blockers: [`Latest decision is ${latest.decision}: ${latest.notes || "no notes supplied"}`] };
  }
  if (!decisionIsPositive(gate, latest.decision)) {
    return { ...base, state: "blocked", blockers: [`Decision ${latest.decision} does not satisfy ${gate.id}`] };
  }
  const roleStates = [];
  for (const role of gate.requiredRoles || []) {
    const roleEvents = relevant.filter((event) => normalizeRole(event.role) === role);
    const roleLatest = roleEvents.at(-1);
    if (!roleLatest) {
      roleStates.push({ role, state: "pending" });
      continue;
    }
    if (roleLatest.fingerprint !== currentFingerprint) roleStates.push({ role, state: "stale", eventId: roleLatest.id });
    else if (!decisionIsPositive(gate, roleLatest.decision)) roleStates.push({ role, state: "blocked", eventId: roleLatest.id, decision: roleLatest.decision });
    else roleStates.push({ role, state: "satisfied", eventId: roleLatest.id });
  }
  if (roleStates.some((role) => role.state !== "satisfied")) {
    return { ...base, state: roleStates.some((role) => role.state === "stale") ? "stale" : roleStates.some((role) => role.state === "blocked") ? "blocked" : "pending", roleStates, blockers: ["Every required perspective must approve the current candidate"] };
  }
  if (gate.mirrorAssetId) {
    const mirror = inventory.assetById.get(gate.mirrorAssetId);
    const proposed = inventory.assetById.get(assetId);
    if (!mirror?.present || !proposed?.present || mirror.hash !== proposed.hash) {
      return { ...base, state: "waiting_for_canonical_text", blockers: ["Canonical approvedText must contain the exact reviewed text; this tracker does not edit it"] };
    }
  }
  return { ...base, state: "satisfied", roleStates, blockers: [] };
}

function evaluateGate(inventory, gate, events) {
  const assetIds = gate.assetIds || [null];
  const targets = assetIds.map((assetId) => evaluateTarget(inventory, gate, assetId, events));
  const state = targets.every((target) => target.state === "satisfied")
    ? "satisfied"
    : targets.some((target) => target.state === "missing") ? "missing"
      : targets.some((target) => target.state === "stale") ? "stale"
        : targets.some((target) => target.state === "blocked") ? "blocked"
          : targets.some((target) => target.state === "waiting_for_canonical_text") ? "waiting_for_canonical_text" : "pending";
  return { ...gate, state, satisfied: state === "satisfied", targets };
}

function canonicalStatus(inventory) {
  const { story, demo, experience } = inventory;
  const checks = {
    text_approval: hasTextApproval(story),
    editorial_approval: hasEditorialApproval(story),
    sensitivity_and_age: hasSensitivityApproval(story),
    specialist_reviews: hasRequiredSpecialistReviews(story),
    rights_clearance: hasRightsClearance(story),
    narration_media: hasClearedAudio(story),
    illustration_media: hasClearedIllustrations(story),
    adaptation_clearance: demo ? hasDemoClearance(demo) : true,
    experience_clearance: experience ? hasExperienceClearance(experience) : true,
  };
  const blockers = Object.entries(checks).filter(([, passed]) => !passed).map(([name]) => name);
  return {
    availability: story.availability,
    checks,
    blockers,
    prepublicationReady: blockers.length === 0,
    canonicalPublished: canonicalIsPublished(story, demo, experience),
  };
}

function validateEventStructure(event, inventory, index) {
  const errors = [];
  const prefix = `Event ${index + 1}${event?.id ? ` (${event.id})` : ""}`;
  if (!event || typeof event !== "object") return [`${prefix} is not an object`];
  for (const field of ["id", "type", "gateId", "decision", "reviewer", "role", "reviewedAt", "evidence", "fingerprintType", "fingerprint", "createdAt"]) {
    if (!isNonEmpty(event[field])) errors.push(`${prefix} missing ${field}`);
  }
  if (!validDate(event.reviewedAt)) errors.push(`${prefix} has an invalid reviewedAt date`);
  if (!validHash(event.fingerprint)) errors.push(`${prefix} has an invalid fingerprint`);
  if (Number.isNaN(Date.parse(event.createdAt))) errors.push(`${prefix} has an invalid createdAt timestamp`);
  if (!["review", "verification", "attestation"].includes(event.type)) errors.push(`${prefix} has an invalid type`);
  if (event.type === "attestation") {
    if (event.gateId !== "release" || !["go", "no-go"].includes(event.decision)) errors.push(`${prefix} is not a valid release attestation`);
    if (normalizeRole(event.role) !== "release_manager") errors.push(`${prefix} attestation role must be release_manager`);
    if (event.fingerprintType !== "candidate") errors.push(`${prefix} attestation must fingerprint the candidate`);
    if (!isNonEmpty(event.notes)) errors.push(`${prefix} attestation needs notes`);
    return errors;
  }
  const gate = gateById(inventory, event.gateId);
  if (!gate) {
    errors.push(`${prefix} references unknown gate ${event.gateId}`);
    return errors;
  }
  if (event.type === "verification" && gate.kind !== "verification") errors.push(`${prefix} verification event targets a non-verification gate`);
  if (event.type === "review" && !['approval', 'rights'].includes(gate.kind)) errors.push(`${prefix} review event targets an invalid gate`);
  if (!allowedDecisions(gate).includes(event.decision)) errors.push(`${prefix} decision ${event.decision} is invalid for ${gate.id}`);
  if (event.fingerprintType !== gate.fingerprint) errors.push(`${prefix} fingerprint type differs from gate ${gate.id}`);
  if (gate.assetIds) {
    if (!isNonEmpty(event.assetId) || !gate.assetIds.includes(event.assetId)) errors.push(`${prefix} asset is not valid for ${gate.id}`);
  } else if (event.assetId) {
    errors.push(`${prefix} scope gate must not have an asset ID`);
  }
  if (gate.kind === "rights" && (!isNonEmpty(event.jurisdiction) || !isNonEmpty(event.basis))) {
    errors.push(`${prefix} rights clearance needs jurisdiction and basis`);
  }
  if (gate.requiredRoles && !gate.requiredRoles.includes(normalizeRole(event.role))) {
    errors.push(`${prefix} role is not one of the required perspectives`);
  }
  if (event.type === "verification" && (!Array.isArray(event.checks) || !event.checks.length)) {
    errors.push(`${prefix} verification event needs command results`);
  }
  if (decisionIsNegative(gate, event.decision) && !isNonEmpty(event.notes)) errors.push(`${prefix} negative decision needs notes`);
  return errors;
}

function validateLedgerStructure(ledger, inventory) {
  const errors = [];
  if (!ledger || ledger.schemaVersion !== SCHEMA_VERSION) errors.push(`Ledger schema must be ${SCHEMA_VERSION}`);
  if (ledger?.storyId !== inventory.story.id) errors.push("Ledger storyId differs from the requested story");
  if (!Array.isArray(ledger?.events)) return [...errors, "Ledger events must be an array"];
  const ids = new Set();
  ledger.events.forEach((event, index) => {
    if (event?.id && ids.has(event.id)) errors.push(`Duplicate event ID: ${event.id}`);
    if (event?.id) ids.add(event.id);
    errors.push(...validateEventStructure(event, inventory, index));
  });
  return errors;
}

function evaluateLedger(root, storyId, ledger) {
  const inventory = buildInventory(root, storyId);
  const events = Array.isArray(ledger?.events) ? ledger.events : [];
  const structuralErrors = validateLedgerStructure(ledger, inventory);
  const gates = inventory.gates.map((gate) => evaluateGate(inventory, gate, events));
  const canonical = canonicalStatus(inventory);
  const readyForAttestation = structuralErrors.length === 0 && gates.every((gate) => gate.satisfied) && canonical.prepublicationReady;
  const attestationEvents = events.filter((event) => event.type === "attestation");
  const latestAttestation = attestationEvents.at(-1) || null;
  let attestation = { state: "missing", eventId: null, decision: null, fingerprint: null };
  if (latestAttestation) {
    attestation = {
      state: latestAttestation.fingerprint !== inventory.candidateHash ? "stale"
        : latestAttestation.decision === "no-go" ? "no_go"
          : !readyForAttestation ? "blocked" : "go",
      eventId: latestAttestation.id,
      decision: latestAttestation.decision,
      fingerprint: latestAttestation.fingerprint,
      reviewer: latestAttestation.reviewer,
      reviewedAt: latestAttestation.reviewedAt,
      evidence: latestAttestation.evidence,
      notes: latestAttestation.notes,
    };
  }
  const publicationApproved = Boolean(
    inventory.story.availability === "published" && canonical.canonicalPublished &&
    readyForAttestation && attestation.state === "go"
  );
  let state = "blocked";
  if (structuralErrors.length) state = "invalid";
  else if (publicationApproved) state = "published_with_attestation";
  else if (attestation.state === "no_go") state = "no_go";
  else if (attestation.state === "stale") state = "attestation_stale";
  else if (attestation.state === "go" && inventory.story.availability !== "published") state = "attested_pending_publication";
  else if (attestation.state === "go") state = "attestation_go_but_publication_blocked";
  else if (readyForAttestation) state = "ready_for_attestation";
  const blockers = [
    ...structuralErrors,
    ...gates.flatMap((gate) => gate.targets.filter((target) => target.state !== "satisfied").map((target) => `${gate.id}/${target.assetId || gate.scope || "candidate"}: ${target.state}`)),
    ...canonical.blockers.map((blocker) => `canonical:${blocker}`),
  ];
  let nextAction = "Resolve the listed evidence and canonical blockers, then rerun verification after every change.";
  if (readyForAttestation && attestation.state !== "go") nextAction = "Record a named release-manager go/no-go attestation; do not treat readiness as publication.";
  if (attestation.state === "go" && inventory.story.availability !== "published") nextAction = "A human must intentionally update canonical availability through the normal reviewed content workflow, regenerate derived outputs, validate, and deploy separately.";
  if (publicationApproved) nextAction = "The tracker records evidence only. Deployment and post-publication monitoring remain separate human operations.";
  return {
    schemaVersion: SCHEMA_VERSION,
    storyId,
    title: inventory.story.title?.display || storyId,
    generatedAt: new Date().toISOString(),
    candidateHash: inventory.candidateHash,
    state,
    readyForAttestation,
    publicationApproved,
    structuralErrors,
    blockers: [...new Set(blockers)],
    nextAction,
    gates,
    canonical,
    attestation,
    assets: inventory.assets.map((asset) => ({ ...assetSnapshot(asset), aliases: asset.aliases, basis: asset.basis })),
    codeInputCount: inventory.codeInputs.length,
    events,
  };
}

function createLedger(storyId, now = new Date().toISOString()) {
  return {
    schemaVersion: SCHEMA_VERSION,
    storyId,
    createdAt: now,
    updatedAt: now,
    note: "Operational evidence only. No event grants canonical approval, rights clearance, publication, or deployment by itself. Evidence references point to privately stored human review records; never put contracts, releases, or child personal data in this ledger.",
    events: [],
  };
}

function registryTemplate() {
  return {
    schemaVersion: SCHEMA_VERSION,
    note: "Local operational review scope. Canonical aggregates remain the source of truth for content and publication flags; ledgers contain evidence events, not publication buttons.",
    pilots: [],
  };
}

function loadRegistry(root) {
  const filename = resolveInside(root, REGISTRY_RELATIVE_PATH);
  return fs.existsSync(filename) ? readJson(root, REGISTRY_RELATIVE_PATH) : registryTemplate();
}

function ledgerRelativePath(storyId) {
  if (!/^[A-Z0-9-]+$/.test(storyId)) throw new Error(`Invalid story ID for ledger: ${storyId}`);
  return `${REVIEW_DIRECTORY}/${storyId}.json`;
}

function loadLedger(root, storyId) {
  const relativePath = ledgerRelativePath(storyId);
  if (!fs.existsSync(resolveInside(root, relativePath))) throw new Error(`No review ledger for ${storyId}; run init --story ${storyId} first`);
  return readJson(root, relativePath);
}

function initTracker(root, storyId, now = new Date().toISOString()) {
  buildInventory(root, storyId); // Fail before writing if the story/assets cannot be read.
  const relativePath = ledgerRelativePath(storyId);
  if (fs.existsSync(resolveInside(root, relativePath))) throw new Error(`Refusing to overwrite existing ledger ${relativePath}`);
  const registry = loadRegistry(root);
  if (!Array.isArray(registry.pilots)) throw new Error("Review registry pilots must be an array");
  if (registry.pilots.some((pilot) => pilot.storyId === storyId)) throw new Error(`${storyId} is already registered`);
  const ledger = createLedger(storyId, now);
  writeJsonAtomic(root, relativePath, ledger);
  registry.pilots.push({ storyId, ledger: relativePath });
  registry.pilots.sort((a, b) => a.storyId.localeCompare(b.storyId));
  writeJsonAtomic(root, REGISTRY_RELATIVE_PATH, registry);
  return { ledger, relativePath };
}

function eventIdentity() {
  return `evt-${crypto.randomUUID()}`;
}

function recordReview(root, storyId, input, now = new Date().toISOString()) {
  const inventory = buildInventory(root, storyId);
  const ledger = loadLedger(root, storyId);
  const gate = gateById(inventory, input.gateId);
  if (!gate) throw new Error(`Unknown gate: ${input.gateId}`);
  if (!['approval', 'rights'].includes(gate.kind)) throw new Error(`Gate ${gate.id} does not accept manual review events`);
  let assetId = input.assetId || null;
  if (gate.assetIds) {
    if (!assetId && gate.assetIds.length === 1) assetId = gate.assetIds[0];
    if (!assetId) throw new Error(`--asset is required for ${gate.id}; choose one of: ${gate.assetIds.join(", ")}`);
    if (!gate.assetIds.includes(assetId)) throw new Error(`Asset ${assetId} is not valid for ${gate.id}`);
    if (!inventory.assetById.get(assetId)?.present) throw new Error(`Cannot review missing asset ${assetId}; add the exact file/content first`);
  } else if (assetId) {
    throw new Error(`Gate ${gate.id} is scope-based and does not take --asset`);
  }
  if (!allowedDecisions(gate).includes(input.decision)) throw new Error(`Invalid decision ${input.decision} for ${gate.id}`);
  const role = normalizeRole(input.role);
  if (!role) throw new Error("--role is required");
  if (gate.requiredRoles && !gate.requiredRoles.includes(role)) throw new Error(`Role must be one of: ${gate.requiredRoles.join(", ")}`);
  if (!isNonEmpty(input.reviewer) || !isNonEmpty(input.evidence)) throw new Error("--reviewer and --evidence are required");
  if (!validDate(input.reviewedAt)) throw new Error("--date must be a real YYYY-MM-DD date");
  if (gate.kind === "rights" && (!isNonEmpty(input.jurisdiction) || !isNonEmpty(input.basis))) {
    throw new Error("Rights events require --jurisdiction and --basis");
  }
  if (decisionIsNegative(gate, input.decision) && !isNonEmpty(input.notes)) throw new Error("Negative decisions require --notes");
  const event = {
    id: eventIdentity(), type: "review", gateId: gate.id, assetId,
    decision: input.decision, reviewer: String(input.reviewer).trim(), role,
    reviewedAt: input.reviewedAt, evidence: String(input.evidence).trim(),
    jurisdiction: isNonEmpty(input.jurisdiction) ? String(input.jurisdiction).trim() : null,
    basis: isNonEmpty(input.basis) ? String(input.basis).trim() : null,
    notes: isNonEmpty(input.notes) ? String(input.notes).trim() : "",
    fingerprintType: gate.fingerprint,
    fingerprint: targetFingerprint(inventory, gate, assetId),
    createdAt: now,
  };
  const errors = validateEventStructure(event, inventory, ledger.events.length);
  if (errors.length) throw new Error(errors.join("; "));
  ledger.events.push(event);
  ledger.updatedAt = now;
  writeJsonAtomic(root, ledgerRelativePath(storyId), ledger);
  return { event, report: evaluateLedger(root, storyId, ledger) };
}

function attestTracker(root, storyId, input, now = new Date().toISOString()) {
  const inventory = buildInventory(root, storyId);
  const ledger = loadLedger(root, storyId);
  const report = evaluateLedger(root, storyId, ledger);
  const decision = input.decision;
  if (!["go", "no-go"].includes(decision)) throw new Error("Attestation decision must be go or no-go");
  if (normalizeRole(input.role) !== "release_manager") throw new Error("Attestation requires --role release_manager");
  if (!isNonEmpty(input.reviewer) || !isNonEmpty(input.evidence) || !isNonEmpty(input.notes)) {
    throw new Error("Attestation requires --reviewer, --evidence, and --notes");
  }
  if (!validDate(input.reviewedAt)) throw new Error("--date must be a real YYYY-MM-DD date");
  if (decision === "go" && !report.readyForAttestation) {
    throw new Error(`Refusing go attestation while blockers remain:\n- ${report.blockers.slice(0, 20).join("\n- ")}`);
  }
  const event = {
    id: eventIdentity(), type: "attestation", gateId: "release", assetId: null,
    decision, reviewer: String(input.reviewer).trim(), role: "release_manager",
    reviewedAt: input.reviewedAt, evidence: String(input.evidence).trim(),
    jurisdiction: null, basis: null, notes: String(input.notes).trim(),
    fingerprintType: "candidate", fingerprint: inventory.candidateHash, createdAt: now,
  };
  const errors = validateEventStructure(event, inventory, ledger.events.length);
  if (errors.length) throw new Error(errors.join("; "));
  ledger.events.push(event);
  ledger.updatedAt = now;
  writeJsonAtomic(root, ledgerRelativePath(storyId), ledger);
  return { event, report: evaluateLedger(root, storyId, ledger) };
}

function defaultVerificationCommands() {
  return [
    { label: "app test (content, SSR, interaction)", command: "npm", args: ["--prefix", "app", "test"] },
    { label: "lint", command: "npm", args: ["--prefix", "app", "run", "lint"] },
    { label: "production build", command: "npm", args: ["--prefix", "app", "run", "build"] },
  ];
}

function verifyTracker(root, storyId, options = {}) {
  const ledger = loadLedger(root, storyId);
  const before = buildInventory(root, storyId);
  const commands = options.commands || defaultVerificationCommands();
  const results = [];
  for (const check of commands) {
    const started = Date.now();
    const result = options.spawnSync
      ? options.spawnSync(check.command, check.args, { cwd: root, encoding: "utf8", maxBuffer: 16 * 1024 * 1024 })
      : require("node:child_process").spawnSync(check.command, check.args, { cwd: root, encoding: "utf8", maxBuffer: 16 * 1024 * 1024 });
    results.push({
      label: check.label,
      command: [check.command, ...check.args].join(" "),
      exitCode: result.status === null ? 1 : result.status,
      durationMs: Date.now() - started,
      output: `${result.stdout || ""}${result.stderr || ""}`.slice(-12000),
    });
  }
  const after = buildInventory(root, storyId);
  const changedDuringVerification = before.candidateHash !== after.candidateHash;
  const passed = !changedDuringVerification && results.every((result) => result.exitCode === 0);
  const now = new Date().toISOString();
  const event = {
    id: eventIdentity(), type: "verification", gateId: "verification", assetId: null,
    decision: passed ? "passed" : "failed", reviewer: "Story Garden automation", role: "automated_check",
    reviewedAt: now.slice(0, 10), evidence: "local:automated-verification",
    jurisdiction: null, basis: null,
    notes: changedDuringVerification ? "Release inputs changed during verification; rerun after the candidate is stable." : "Automated checks only; this is not human approval or rights clearance.",
    fingerprintType: "candidate", fingerprint: after.candidateHash, createdAt: now,
    checks: results.map(({ output, ...result }) => result),
  };
  const errors = validateEventStructure(event, after, ledger.events.length);
  if (errors.length) throw new Error(errors.join("; "));
  ledger.events.push(event);
  ledger.updatedAt = now;
  writeJsonAtomic(root, ledgerRelativePath(storyId), ledger);
  return { event, results, changedDuringVerification, report: evaluateLedger(root, storyId, ledger) };
}

function validateReviewLedgers(root) {
  const errors = [];
  const registryPath = resolveInside(root, REGISTRY_RELATIVE_PATH);
  if (!fs.existsSync(registryPath)) return [`Missing ${REGISTRY_RELATIVE_PATH}; tracked pilots cannot bypass review evidence`];
  let registry;
  try { registry = readJson(root, REGISTRY_RELATIVE_PATH); } catch (error) { return [`Invalid review registry: ${error.message}`]; }
  if (registry.schemaVersion !== SCHEMA_VERSION || !Array.isArray(registry.pilots)) return ["Review registry schema/pilots are invalid"];
  const entries = new Map();
  for (const pilot of registry.pilots) {
    if (!pilot || !isNonEmpty(pilot.storyId) || !isNonEmpty(pilot.ledger)) {
      errors.push("Every review registry pilot needs storyId and ledger");
      continue;
    }
    if (entries.has(pilot.storyId)) errors.push(`Duplicate review registry story: ${pilot.storyId}`);
    entries.set(pilot.storyId, pilot);
    const resolved = path.resolve(root, pilot.ledger);
    const relative = path.relative(path.resolve(root, REVIEW_DIRECTORY), resolved);
    if (!relative || relative.startsWith("..") || path.isAbsolute(relative) || !relative.endsWith(".json")) {
      errors.push(`${pilot.storyId} ledger must be a JSON file inside ${REVIEW_DIRECTORY}`);
    }
  }
  for (const storyId of REQUIRED_PILOT_IDS) {
    if (!entries.has(storyId)) errors.push(`Required pilot ${storyId} is missing from the review registry`);
  }
  for (const [storyId, pilot] of entries) {
    try {
      const ledger = readJson(root, pilot.ledger);
      const report = evaluateLedger(root, storyId, ledger);
      errors.push(...report.structuralErrors.map((error) => `${storyId} review ledger: ${error}`));
      if (report.availability === "published" && !report.publicationApproved) {
        errors.push(`${storyId} is published without a current go attestation and every tracked release gate`);
      }
    } catch (error) {
      errors.push(`${storyId} review ledger could not be evaluated: ${error.message}`);
    }
  }
  const reviewDir = resolveInside(root, REVIEW_DIRECTORY);
  if (fs.existsSync(reviewDir)) {
    for (const filename of fs.readdirSync(reviewDir).filter((name) => name.endsWith(".json") && name !== "index.json")) {
      const relative = `${REVIEW_DIRECTORY}/${filename}`;
      if (![...entries.values()].some((pilot) => pilot.ledger === relative)) errors.push(`Unregistered review ledger: ${relative}`);
    }
  }
  return errors;
}

function markdownValue(value) {
  return String(value ?? "").replace(/\|/g, "\\|").replace(/\n/g, " ");
}

function formatMarkdown(report) {
  const lines = [
    `# Review tracker — ${report.storyId}`,
    "",
    `**State:** ${report.state}  `,
    `**Candidate:** \`${report.candidateHash}\`  `,
    `**Generated:** ${report.generatedAt}`,
    "",
    "> Evidence tracking only. This report does not grant approval, rights clearance, publication, or deployment. Canonical flags and deployment remain separate human actions.",
    "",
    `**Next action:** ${report.nextAction}`,
    "",
    "## Gates",
    "",
    "| Gate | Kind | State | Targets |",
    "| --- | --- | --- | --- |",
    ...report.gates.map((gate) => `| ${markdownValue(gate.id)} | ${gate.kind} | ${gate.state} | ${gate.targets.map((target) => `${markdownValue(target.assetId || gate.scope || "candidate")}: ${target.state}`).join("<br>")} |`),
    "",
    "## Canonical publication checks",
    "",
    "| Check | Passed |",
    "| --- | --- |",
    ...Object.entries(report.canonical.checks).map(([name, passed]) => `| ${name} | ${passed ? "yes" : "no"} |`),
    "",
    `Canonical availability: **${report.canonical.availability}**. Prepublication evidence ready: **${report.canonical.prepublicationReady ? "yes" : "no"}**.`,
    "",
    "## Assets",
    "",
    "| Asset | Kind | Role | Present | SHA-256 | Path |",
    "| --- | --- | --- | --- | --- | --- |",
    ...report.assets.map((asset) => `| ${markdownValue(asset.id)} | ${asset.kind} | ${markdownValue(asset.role || "—")} | ${asset.present ? "yes" : "no"} | ${asset.hash ? `\`${asset.hash}\`` : "—"} | ${markdownValue(asset.path)} |`),
    "",
    "## Latest release attestation",
    "",
    report.attestation.eventId
      ? `${report.attestation.decision} — ${report.attestation.state}; event \`${report.attestation.eventId}\`; reviewer ${markdownValue(report.attestation.reviewer)}; date ${report.attestation.reviewedAt}; evidence ${markdownValue(report.attestation.evidence)}.`
      : "None recorded.",
    "",
    "## Blockers",
    "",
    ...(report.blockers.length ? report.blockers.map((blocker) => `- ${markdownValue(blocker)}`) : ["- None"]),
    "",
    "## Evidence events",
    "",
    `${report.events.length} append-only event(s) in the local ledger. Evidence references are pointers, not embedded contracts or releases.`,
    "",
  ];
  return lines.join("\n");
}

module.exports = {
  SCHEMA_VERSION,
  REGISTRY_RELATIVE_PATH,
  REVIEW_DIRECTORY,
  REQUIRED_PILOT_IDS,
  stableStringify,
  hashValue,
  hashFile,
  contentProjection,
  buildInventory,
  buildGates,
  evaluateLedger,
  validateLedgerStructure,
  validateReviewLedgers,
  createLedger,
  registryTemplate,
  loadRegistry,
  loadLedger,
  ledgerRelativePath,
  initTracker,
  recordReview,
  attestTracker,
  verifyTracker,
  formatMarkdown,
  normalizeRole,
  validDate,
  defaultVerificationCommands,
};

"use strict";
/**
 * Story Editor core — the protected, GUI-only editorial workflow for a solo
 * founder. All mutations snapshot a version, regenerate derived outputs,
 * re-run content validation, and roll back on failure, so the editor can
 * never leave the repository inconsistent or bypass a release gate.
 *
 * States: draft → in_review → approved → published → unpublished.
 * Publishing is enforced with the same release-gates.cjs checks the content
 * validator applies; there is no path around them.
 */
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const { execFileSync } = require("node:child_process");
const { CANONICAL_COLLECTIONS } = require("./canonical-collections.cjs");
const gates = require("./release-gates.cjs");
const { deriveManifestBlockers } = require("./production-manifest-utils.cjs");

const STATES = Object.freeze(["draft", "in_review", "approved", "published", "unpublished"]);
const STATE_LABELS = Object.freeze({
  draft: "Draft",
  in_review: "In Review",
  approved: "Approved",
  published: "Published",
  unpublished: "Unpublished",
});
const CHECKLIST = Object.freeze([
  { id: "text", label: "Text reviewed", help: "The story text reads well against the preserved source, or an approved edit is recorded." },
  { id: "age_sensitivity", label: "Age and sensitivity guidance", help: "Age range and sensitivity notes are set and appropriate for the audience." },
  { id: "cultural", label: "Cultural and community considerations", help: "Traditions, names, and cultural context have been considered respectfully." },
  { id: "rights", label: "Source and rights recorded", help: "Source provenance and rights notes are recorded; clearance itself gates publishing." },
  { id: "media", label: "Illustration and narration status reviewed", help: "Cover, scenes, and narration are cleared or explicitly marked unavailable." },
  { id: "accessibility", label: "Language and accessibility checked", help: "Language tag, titles, and transcript or reading aids look right." },
]);
const TEXT_STATUSES = Object.freeze(["ocr_draft_unverified", "imported_text_unreviewed", "editorial_draft", "approved"]);
const COLLECTION_BY_PREFIX = Object.freeze({ GVN: "originals", TOL: "tolstoy", WLD: "world", GLB: "global" });
const MAX_VERSIONS = 30;
const MAX_HISTORY = 200;
const MAX_APPROVED_TEXT = 500_000;

class EditorError extends Error {
  constructor(message, status = 400, details = undefined) {
    super(message);
    this.name = "EditorError";
    this.status = status;
    if (details !== undefined) this.details = details;
  }
}

function today() {
  return new Date().toISOString().slice(0, 10);
}

function readJsonIfPresent(file, fallback) {
  if (!fs.existsSync(file)) return fallback;
  return JSON.parse(fs.readFileSync(file, "utf8"));
}

function writeJson(file, data) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, `${JSON.stringify(data, null, 2)}\n`);
}

function nonEmpty(value) {
  return typeof value === "string" && value.trim().length > 0;
}

function createEditorStore(options = {}) {
  const root = options.root || path.resolve(__dirname, "..");
  const passphrase = options.passphrase || process.env.STORY_EDITOR_PASSPHRASE || "story-garden-editor";
  const now = options.now || (() => new Date().toISOString());

  const runScript = (relative) => {
    execFileSync(process.execPath, [path.join(root, relative)], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
  };
  const regenerate = options.regenerate || (() => {
    runScript("scripts/sync-content-outputs.cjs");
    runScript("scripts/build-production-manifest.cjs");
  });
  const validate = options.validate || (() => {
    try {
      runScript("scripts/validate-content.cjs");
      return { ok: true, errors: [] };
    } catch (error) {
      const output = `${error.stdout || ""}${error.stderr || ""}`;
      const lines = output.split("\n").filter((line) => line.startsWith("- ") || line.startsWith("FAIL"));
      return { ok: false, errors: lines.length ? lines : [output.trim().slice(0, 2000)] };
    }
  });

  const editorialDir = path.join(root, "content/editorial");
  const workflowPath = path.join(editorialDir, "workflow.json");
  const historyPath = (id) => path.join(editorialDir, "history", `${id}.json`);
  const versionsPath = (id) => path.join(editorialDir, "versions", `${id}.json`);

  function readWorkflow() {
    return readJsonIfPresent(workflowPath, { version: 1, stories: {} });
  }

  function writeWorkflow(doc) {
    writeJson(workflowPath, doc);
  }

  function workflowFor(doc, id) {
    return doc.stories[id] || { state: "draft", checklist: {} };
  }

  function editWorkflow(id, patch) {
    const doc = readWorkflow();
    const current = workflowFor(doc, id);
    const next = { ...current, ...patch, updatedAt: now() };
    doc.stories[id] = next;
    writeWorkflow(doc);
    return next;
  }

  function appendHistory(id, event) {
    const file = historyPath(id);
    const list = readJsonIfPresent(file, []);
    list.push({ at: now(), ...event });
    while (list.length > MAX_HISTORY) list.shift();
    writeJson(file, list);
  }

  function appendVersion(id, record, kind, note) {
    const file = versionsPath(id);
    const doc = readJsonIfPresent(file, { storyId: id, versions: [] });
    const last = doc.versions[doc.versions.length - 1];
    const n = (last ? last.n : 0) + 1;
    doc.versions.push({ n, at: now(), kind, note: note || "", record: structuredClone(record) });
    while (doc.versions.length > MAX_VERSIONS) doc.versions.shift();
    writeJson(file, doc);
    return n;
  }

  function locate(id) {
    const key = COLLECTION_BY_PREFIX[String(id).slice(0, 3)];
    if (!key) throw new EditorError(`Unknown story ${id}`, 404);
    const collection = CANONICAL_COLLECTIONS.find((entry) => entry.key === key);
    const file = path.join(root, "content/canonical", collection.file);
    if (!fs.existsSync(file)) throw new EditorError(`Canonical collection missing for ${id}`, 500);
    const raw = fs.readFileSync(file, "utf8");
    const data = JSON.parse(raw);
    const index = (data.stories || []).findIndex((story) => story.id === id);
    if (index < 0) throw new EditorError(`Story ${id} not found`, 404);
    return { file, raw, data, index };
  }

  function readRecord(id) {
    const loc = locate(id);
    return structuredClone(loc.data.stories[loc.index]);
  }

  function demoFor(id) {
    const file = path.join(root, "content/canonical/demo-retellings.canonical.json");
    const doc = readJsonIfPresent(file, { items: [] });
    return (doc.items || []).find((demo) => demo.storyId === id);
  }

  function experienceFor(id) {
    const file = path.join(root, "content/experiences/pilots.json");
    const doc = readJsonIfPresent(file, { items: [] });
    return (doc.items || []).find((item) => item.storyId === id);
  }

  /** The same clearance checks the validator applies when availability is published. */
  function publicationReady(record, demo, experience) {
    return Boolean(
      gates.hasEditorialApproval(record) &&
      gates.hasRightsClearance(record) &&
      gates.hasPublishedMedia(record) &&
      (!demo || gates.hasDemoClearance(demo)) &&
      (!experience || gates.hasExperienceClearance(experience))
    );
  }

  function blockersFor(record) {
    return deriveManifestBlockers(record, demoFor(record.id), experienceFor(record.id));
  }

  function fallbackAvailability(record) {
    return demoFor(record.id) || experienceFor(record.id) ? "demo_available" : "catalog_only";
  }

  /**
   * Write a mutated record: snapshot the previous version, persist the
   * canonical aggregate, regenerate derived outputs, re-run validation, and
   * roll everything back if validation fails.
   */
  function commit(id, nextRecord, meta) {
    const loc = locate(id);
    const original = structuredClone(loc.data.stories[loc.index]);
    loc.data.stories[loc.index] = nextRecord;
    fs.writeFileSync(loc.file, `${JSON.stringify(loc.data, null, 2)}\n`);
    try {
      regenerate(root);
      const result = validate(root);
      if (!result.ok) {
        throw new EditorError(
          `Save rejected — content validation failed:\n${result.errors.join("\n")}`,
          422,
          result.errors
        );
      }
    } catch (error) {
      fs.writeFileSync(loc.file, loc.raw);
      try {
        regenerate(root);
      } catch {
        /* rollback regeneration is best-effort; canonical is restored */
      }
      if (error instanceof EditorError) throw error;
      throw new EditorError(`Save failed while regenerating derived outputs: ${error.message}`, 500);
    }
    appendVersion(id, original, meta.kind, meta.note);
    if (meta.workflow) editWorkflow(id, meta.workflow);
    appendHistory(id, { event: meta.event || meta.kind, state: (meta.workflow && meta.workflow.state) || undefined, note: meta.note || "" });
  }

  function requireState(id, allowed) {
    const doc = readWorkflow();
    const wf = workflowFor(doc, id);
    const state = STATES.includes(wf.state) ? wf.state : "draft";
    if (!allowed.includes(state)) {
      throw new EditorError(
        `This action is only available from: ${allowed.map((s) => STATE_LABELS[s]).join(", ")} (current: ${STATE_LABELS[state]}).`,
        409
      );
    }
    return { doc, wf, state };
  }

  function normalizedChecklist(checklist) {
    const normalized = {};
    for (const item of CHECKLIST) normalized[item.id] = Boolean(checklist && checklist[item.id]);
    return normalized;
  }

  function editorialGaps(record) {
    const gaps = [];
    if (!gates.hasTextApproval(record)) gaps.push("Approved text with reviewer and date (text status “approved”).");
    if (!gates.hasSensitivityApproval(record)) gaps.push("Age range and sensitivity review recorded.");
    if (!gates.hasRequiredSpecialistReviews(record)) gaps.push("Required literary / cultural specialist reviews recorded.");
    if (!gates.hasEditorialApproval(record)) gaps.push("Editorial publish-ready flag set.");
    return gaps;
  }

  function applyReviewFields(record, fields) {
    const editorial = record.editorial;
    if (nonEmpty(fields.reviewedBy)) editorial.reviewedBy = fields.reviewedBy.trim();
    if (nonEmpty(fields.reviewedAt)) editorial.reviewedAt = fields.reviewedAt.trim();
    else if (nonEmpty(fields.reviewedBy) && !nonEmpty(editorial.reviewedAt)) editorial.reviewedAt = today();
    if (typeof fields.publishReady === "boolean") editorial.publishReady = fields.publishReady;
    if (fields.textStatus !== undefined) {
      if (!TEXT_STATUSES.includes(fields.textStatus)) throw new EditorError(`Invalid text status ${fields.textStatus}`, 422);
      record.text.status = fields.textStatus;
    }
    if (typeof fields.approvedText === "string") {
      const trimmed = fields.approvedText.trim();
      if (!trimmed) throw new EditorError("Approved text cannot be empty.", 422);
      if (trimmed.length > MAX_APPROVED_TEXT) throw new EditorError("Approved text is too long.", 422);
      record.text.approvedText = fields.approvedText;
    }
    if (typeof fields.ageGuidanceApproved === "boolean") editorial.ageGuidanceApproved = fields.ageGuidanceApproved;
    if (fields.ageMin !== undefined || fields.ageMax !== undefined || fields.ageNote !== undefined) {
      const min = Number(fields.ageMin);
      const max = Number(fields.ageMax);
      const note = nonEmpty(fields.ageNote) ? fields.ageNote.trim() : "";
      if (!Number.isInteger(min) || min <= 0 || !Number.isInteger(max) || max < min || !note) {
        throw new EditorError("Age range needs a positive minimum, a maximum ≥ minimum, and a note.", 422);
      }
      record.ageRange = { min, max, note };
    }
    for (const kind of ["sensitivity", "literary", "cultural"]) {
      const byKey = kind === "sensitivity" ? "sensitivityReviewedBy" : `${kind}ReviewedBy`;
      const atKey = kind === "sensitivity" ? "sensitivityReviewedAt" : `${kind}ReviewedAt`;
      const by = fields[byKey];
      const at = fields[atKey];
      if (by !== undefined || at !== undefined) {
        if (!nonEmpty(by)) throw new EditorError(`${byKey} must be supplied with its date.`, 422);
        editorial[byKey] = by.trim();
        editorial[atKey] = nonEmpty(at) ? at.trim() : today();
      }
    }
  }

  // ---- API ----------------------------------------------------------------

  function login(candidate) {
    const a = crypto.createHash("sha256").update(String(candidate || "")).digest();
    const b = crypto.createHash("sha256").update(passphrase).digest();
    return crypto.timingSafeEqual(a, b);
  }

  function verify(token) {
    if (!login(token)) throw new EditorError("Invalid editor passphrase.", 401);
  }

  function meta() {
    return {
      states: STATES.map((id) => ({ id, label: STATE_LABELS[id] })),
      checklist: CHECKLIST.map((item) => ({ ...item })),
      textStatuses: [...TEXT_STATUSES],
    };
  }

  function listStories() {
    const workflow = readWorkflow();
    const { readCanonicalCollections, allCanonicalStories } = require("./canonical-collections.cjs");
    const stories = allCanonicalStories(readCanonicalCollections(root));
    return stories.map((story) => {
      const wf = workflowFor(workflow, story.id);
      const state = STATES.includes(wf.state) ? wf.state : "draft";
      const blockers = publicationReady(story, demoFor(story.id), experienceFor(story.id)) ? [] : blockersFor(story);
      return {
        id: story.id,
        title: story.title.display,
        author: story.author,
        language: story.language,
        collection: story.collection,
        availability: story.availability,
        state,
        stateLabel: STATE_LABELS[state],
        blockers,
        updatedAt: wf.updatedAt || null,
      };
    });
  }

  function getStory(id) {
    const record = readRecord(id);
    const workflow = readWorkflow();
    const wf = workflowFor(workflow, id);
    const state = STATES.includes(wf.state) ? wf.state : "draft";
    const demo = demoFor(id);
    const experience = experienceFor(id);
    const ready = publicationReady(record, demo, experience);
    const versionsDoc = readJsonIfPresent(versionsPath(id), { storyId: id, versions: [] });
    const history = readJsonIfPresent(historyPath(id), []);
    const displayText = gates.hasEditorialApproval(record) && nonEmpty(record.text.approvedText)
      ? record.text.approvedText
      : record.text.sourceText;
    return {
      record,
      displayText,
      workflow: {
        state,
        stateLabel: STATE_LABELS[state],
        checklist: normalizedChecklist(wf.checklist),
        reviewDraft: wf.reviewDraft || null,
        previousAvailability: wf.previousAvailability || null,
        updatedAt: wf.updatedAt || null,
      },
      gates: {
        text: gates.hasTextApproval(record),
        sensitivity: gates.hasSensitivityApproval(record),
        literary: gates.hasLiteraryApproval(record),
        cultural: gates.hasCulturalApproval(record),
        requiredSpecialists: gates.hasRequiredSpecialistReviews(record),
        editorial: gates.hasEditorialApproval(record),
        rights: gates.hasRightsClearance(record),
        audio: gates.hasClearedAudio(record),
        illustrations: gates.hasClearedIllustrations(record),
        demo: demo ? gates.hasDemoClearance(demo) : null,
        experience: experience ? gates.hasExperienceClearance(experience) : null,
        publicationReady: ready,
      },
      blockers: ready ? [] : blockersFor(record),
      editorialGaps: editorialGaps(record),
      requirements: {
        literaryReviewRequired: record.editorial.literaryReviewRequired === true,
        culturalReviewRequired: record.editorial.culturalReviewRequired === true,
      },
      versions: versionsDoc.versions.map(({ n, at, kind, note }) => ({ n, at, kind, note })),
      history: [...history].reverse(),
    };
  }

  function getVersion(id, n) {
    const versionsDoc = readJsonIfPresent(versionsPath(id), { storyId: id, versions: [] });
    const version = versionsDoc.versions.find((entry) => entry.n === Number(n));
    if (!version) throw new EditorError(`Version ${n} not found for ${id}`, 404);
    return version;
  }

  /**
   * Save edited story text as a complete, validator-consistent bundle:
   * approvedText + text status "approved" + named reviewer + date, together,
   * because content validation requires that exact evidence combination.
   */
  function saveText(id, { approvedText, note, reviewedBy, reviewedAt } = {}) {
    const { wf, state } = requireState(id, ["draft", "in_review", "approved"]);
    if (!nonEmpty(approvedText)) throw new EditorError("Approved text cannot be empty.", 422);
    if (approvedText.length > MAX_APPROVED_TEXT) throw new EditorError("Approved text is too long.", 422);
    const record = readRecord(id);
    const reviewer = nonEmpty(reviewedBy) ? reviewedBy.trim() : record.editorial.reviewedBy;
    if (!nonEmpty(reviewer)) {
      throw new EditorError("Name the reviewer for this edit before saving the text.", 422);
    }
    record.text.approvedText = approvedText;
    record.text.status = "approved";
    record.editorial.reviewedBy = reviewer;
    record.editorial.reviewedAt = nonEmpty(reviewedAt) ? reviewedAt.trim() : today();
    const nextState = state === "approved" ? "in_review" : state;
    const noteText = note || "Approved text saved";
    commit(id, record, {
      kind: "text_saved",
      note: noteText,
      event: "text_saved",
      workflow: { state: nextState, checklist: wf.checklist || {}, reviewDraft: null },
    });
    return { state: nextState, stateLabel: STATE_LABELS[nextState], demoted: state === "approved" };
  }

  /**
   * Source annotations (origin link, license note) are editable provenance —
   * the validator still enforces pinned origins for curated records and the
   * usual rollback applies if a change conflicts with a preservation check.
   * Structural provenance (file, pages, hashes, commit pins) stays immutable.
   */
  function saveSource(id, patch = {}) {
    const allowed = ["origin", "licenseNote"];
    for (const key of Object.keys(patch)) {
      if (!allowed.includes(key)) throw new EditorError(`Unknown source field ${key}`, 422);
    }
    const record = readRecord(id);
    const next = { ...record.source };
    for (const [key, value] of Object.entries(patch)) {
      if (value !== null && typeof value !== "string") throw new EditorError(`Invalid value for source.${key}`, 422);
      next[key] = typeof value === "string" ? value.trim() || null : null;
    }
    record.source = next;
    commit(id, record, {
      kind: "source_saved",
      note: "Source annotations updated",
      event: "source_saved",
      workflow: {},
    });
    return { state: (readWorkflow().stories[id] || {}).state || "draft" };
  }

  function saveRights(id, patch = {}) {
    const { wf } = requireState(id, STATES);
    const record = readRecord(id);
    const allowed = ["status", "publishCleared", "reviewedBy", "reviewedAt", "jurisdiction", "clearanceBasis", "note"];
    for (const key of Object.keys(patch)) {
      if (!allowed.includes(key)) throw new EditorError(`Unknown rights field ${key}`, 422);
    }
    const next = { ...record.rights };
    for (const [key, value] of Object.entries(patch)) {
      if (key === "publishCleared") {
        if (typeof value !== "boolean") throw new EditorError("publishCleared must be true or false.", 422);
        next.publishCleared = value;
      } else if (value === null) {
        next[key] = null;
      } else if (typeof value === "string") {
        next[key] = value.trim() || null;
      } else {
        throw new EditorError(`Invalid value for rights.${key}`, 422);
      }
    }
    if (next.publishCleared) {
      for (const key of ["reviewedBy", "reviewedAt", "jurisdiction", "clearanceBasis"]) {
        if (!nonEmpty(next[key])) throw new EditorError(`Rights clearance needs ${key}.`, 422);
      }
    }
    record.rights = next;
    let nextState = wf.state || "draft";
    let autoUnpublished = false;
    if (record.availability === "published" && !publicationReady(record, demoFor(id), experienceFor(id))) {
      record.availability = wf.previousAvailability || fallbackAvailability(record);
      nextState = "unpublished";
      autoUnpublished = true;
    }
    commit(id, record, {
      kind: "rights_saved",
      note: autoUnpublished ? "Rights updated; story auto-unpublished because clearance no longer holds." : "Rights information saved",
      event: autoUnpublished ? "auto_unpublished" : "rights_saved",
      workflow: { state: nextState, ...(autoUnpublished ? { previousAvailability: null } : {}) },
    });
    return { state: nextState, stateLabel: STATE_LABELS[nextState], autoUnpublished };
  }

  function startReview(id) {
    const { wf, state } = requireState(id, ["draft", "unpublished", "approved", "in_review"]);
    if (state === "in_review") return { state, stateLabel: STATE_LABELS[state] };
    editWorkflow(id, { state: "in_review", checklist: wf.checklist || {} });
    appendHistory(id, { event: "review_started", state: "in_review", note: state === "approved" ? "Approved review reopened" : "Review started" });
    return { state: "in_review", stateLabel: STATE_LABELS.in_review };
  }

  /**
   * Review saves come in two flavours. Progress saves keep every partial
   * answer in the internal workflow sidecar — they never write canonical
   * fields, because content validation requires complete evidence bundles.
   * Approving merges the draft with the submitted fields and commits the
   * whole bundle to the canonical record in one validated snapshot.
   */
  function recordReview(id, { checklist, fields = {}, note = "", approve = false } = {}) {
    const { wf, state } = requireState(id, ["draft", "in_review", "approved", "unpublished"]);
    const normalized = normalizedChecklist(checklist);
    const unchecked = CHECKLIST.filter((item) => !normalized[item.id]).map((item) => item.label);

    // Malformed input (bad age range, unpaired reviewer) fails fast either way.
    const trial = readRecord(id);
    applyReviewFields(trial, { ...(wf.reviewDraft?.fields || {}), ...fields });
    const gaps = editorialGaps(trial);

    if (!approve) {
      const nextState = state === "approved" ? "in_review" : state === "draft" || state === "unpublished" ? "in_review" : state;
      editWorkflow(id, {
        state: nextState,
        checklist: normalized,
        reviewDraft: { fields: { ...(wf.reviewDraft?.fields || {}), ...fields }, note: note || wf.reviewDraft?.note || "" },
      });
      appendHistory(id, { event: "review_saved", state: nextState, note: `Review progress saved${note ? ` — ${note}` : ""}` });
      return { state: nextState, stateLabel: STATE_LABELS[nextState], unchecked, gaps };
    }

    if (unchecked.length) {
      throw new EditorError("Complete the review checklist before approving.", 422, { unchecked, gaps });
    }
    if (gaps.length) {
      throw new EditorError("Record the editorial review details before approving.", 422, { unchecked, gaps });
    }
    const record = readRecord(id);
    applyReviewFields(record, { ...(wf.reviewDraft?.fields || {}), ...fields });
    if (editorialGaps(record).length) {
      throw new EditorError("Record the editorial review details before approving.", 422, {
        unchecked,
        gaps: editorialGaps(record),
      });
    }
    commit(id, record, {
      kind: "review_approved",
      note: `Review approved${note ? ` — ${note}` : ""}`,
      event: "review_approved",
      workflow: { state: "approved", checklist: normalized, reviewDraft: null },
    });
    return { state: "approved", stateLabel: STATE_LABELS.approved, unchecked, gaps: [] };
  }

  function publish(id) {
    const { wf, state } = requireState(id, ["approved"]);
    const record = readRecord(id);
    const demo = demoFor(id);
    const experience = experienceFor(id);
    if (record.availability === "published") throw new EditorError("Story is already published.", 409);
    const blockers = deriveManifestBlockers(record, demo, experience);
    if (!publicationReady(record, demo, experience)) {
      throw new EditorError(
        "Publishing is blocked until every clearance gate passes. The blockers are listed with the story.",
        422,
        { blockers }
      );
    }
    const previousAvailability = record.availability;
    record.availability = "published";
    commit(id, record, {
      kind: "published",
      note: `Published (from ${previousAvailability})`,
      event: "published",
      workflow: { state: "published", previousAvailability },
    });
    return { state: "published", stateLabel: STATE_LABELS.published, availability: record.availability };
  }

  function unpublish(id) {
    const { wf, state } = requireState(id, ["published"]);
    const record = readRecord(id);
    if (record.availability !== "published") throw new EditorError("Story is not published.", 409);
    record.availability = wf.previousAvailability || fallbackAvailability(record);
    commit(id, record, {
      kind: "unpublished",
      note: `Unpublished (availability restored to ${record.availability})`,
      event: "unpublished",
      workflow: { state: "unpublished", previousAvailability: null },
    });
    return { state: "unpublished", stateLabel: STATE_LABELS.unpublished, availability: record.availability };
  }

  function restoreVersion(id, n) {
    const { wf, state } = requireState(id, ["draft", "in_review", "approved", "unpublished"]);
    const version = getVersion(id, n);
    const record = structuredClone(version.record);
    if (record.id !== id) throw new EditorError("Version belongs to a different story.", 422);
    const nextState = state === "approved" ? "in_review" : state;
    commit(id, record, {
      kind: "version_restored",
      note: `Restored version ${version.n} from ${version.at}`,
      event: "version_restored",
      workflow: { state: nextState, checklist: wf.checklist || {} },
    });
    return { state: nextState, stateLabel: STATE_LABELS[nextState] };
  }

  return {
    root,
    STATES,
    STATE_LABELS,
    CHECKLIST,
    EditorError,
    login,
    verify,
    meta,
    listStories,
    getStory,
    getVersion,
    saveText,
    saveSource,
    saveRights,
    startReview,
    recordReview,
    publish,
    unpublish,
    restoreVersion,
    publicationReady,
    editorialGaps,
  };
}

module.exports = { createEditorStore, EditorError, STATES, STATE_LABELS, CHECKLIST };

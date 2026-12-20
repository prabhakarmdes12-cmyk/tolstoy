"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { createEditorStore, EditorError, STATE_LABELS, CHECKLIST } = require("./editor-store.cjs");

function baseStory(id, overrides = {}) {
  return {
    id,
    title: { native: "Test Tale", display: "Test Tale" },
    author: "Test Author",
    language: "en",
    collection: "Test Collection",
    source: {
      file: "test.pdf",
      printedPageStart: 1,
      printedPageEnd: 2,
      pdfPages: [1, 2],
      origin: "https://example.org/test.pdf",
      license: "CC0",
      licenseNote: "Public domain test fixture.",
      sha256: "0".repeat(64),
    },
    theme: "Testing",
    summary: null,
    ageRange: null,
    readingMinutesEstimate: 1,
    text: {
      sourceText: "Once upon a time there was a test story.",
      sourceType: "digital_import",
      status: "imported_text_unreviewed",
      approvedText: null,
    },
    media: {
      audio: { status: "not_available", note: "No narration yet." },
      illustrations: { status: "not_available", note: "No art yet." },
      items: [],
    },
    rights: {
      status: "rights_not_verified",
      publishCleared: false,
      note: "",
      reviewedBy: null,
      reviewedAt: null,
      jurisdiction: null,
      clearanceBasis: null,
    },
    editorial: {
      status: "pending",
      publishReady: false,
      reviewedBy: null,
      reviewedAt: null,
      sensitivityReviewedBy: null,
      sensitivityReviewedAt: null,
      ageGuidanceApproved: false,
      literaryReviewRequired: false,
      culturalReviewRequired: false,
    },
    interactive: { status: "none" },
    availability: "catalog_only",
    ...overrides,
  };
}

function clearedStory(id) {
  return baseStory(id, {
    availability: "demo_available",
    ageRange: { min: 6, max: 10, note: "General audience test fixture." },
    text: {
      sourceText: "Once upon a time there was a test story.",
      sourceType: "digital_import",
      status: "approved",
      approvedText: "Once upon a time there was a polished test story.",
    },
    media: {
      audio: { status: "cleared", src: "/media/test.mp3", note: "Cleared test narration." },
      illustrations: { status: "cleared", items: ["/media/test.webp"], note: "Cleared test art." },
    },
    rights: {
      status: "rights_cleared",
      publishCleared: true,
      note: "Fixture clearance.",
      reviewedBy: "Founder",
      reviewedAt: "2026-12-18",
      jurisdiction: "Testland",
      clearanceBasis: "Own work, CC0.",
    },
    editorial: {
      status: "approved",
      publishReady: true,
      reviewedBy: "Founder",
      reviewedAt: "2026-12-18",
      sensitivityReviewedBy: "Founder",
      sensitivityReviewedAt: "2026-12-18",
      ageGuidanceApproved: true,
      literaryReviewRequired: false,
      culturalReviewRequired: false,
    },
  });
}

function makeFixture(t, { stories } = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "story-editor-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  fs.mkdirSync(path.join(root, "content/canonical"), { recursive: true });
  const list = stories || [baseStory("TOL-001"), clearedStory("TOL-002")];
  fs.writeFileSync(
    path.join(root, "content/canonical/stories.canonical.json"),
    `${JSON.stringify({ schemaVersion: "2.0.0", count: list.length, stories: list }, null, 2)}\n`
  );
  fs.writeFileSync(
    path.join(root, "content/canonical/world-fables.canonical.json"),
    `${JSON.stringify({ schemaVersion: "2.0.0", count: 0, stories: [] }, null, 2)}\n`
  );
  fs.writeFileSync(
    path.join(root, "content/canonical/global-stories.canonical.json"),
    `${JSON.stringify({ schemaVersion: "2.0.0", count: 0, stories: [] }, null, 2)}\n`
  );
  fs.writeFileSync(
    path.join(root, "content/canonical/originals.canonical.json"),
    `${JSON.stringify({ schemaVersion: "2.0.0", count: 0, stories: [] }, null, 2)}\n`
  );
  return root;
}

function makeStore(root, extra = {}) {
  const counters = { regenerate: 0 };
  const store = createEditorStore({
    root,
    passphrase: "test-passphrase",
    regenerate: () => { counters.regenerate += 1; },
    validate: () => ({ ok: true, errors: [] }),
    ...extra,
  });
  return { store, counters };
}

const fullChecklist = Object.fromEntries(CHECKLIST.map((item) => [item.id, true]));
const fullEditorialFields = {
  reviewedBy: "Founder",
  reviewedAt: "2026-12-18",
  publishReady: true,
  textStatus: "approved",
  approvedText: "Once upon a time there was a polished test story.",
  ageGuidanceApproved: true,
  ageMin: 6,
  ageMax: 10,
  ageNote: "General audience test fixture.",
  sensitivityReviewedBy: "Founder",
  sensitivityReviewedAt: "2026-12-18",
};

test("editor auth accepts only the configured passphrase", (t) => {
  const root = makeFixture(t);
  const { store } = makeStore(root);
  assert.equal(store.login("test-passphrase"), true);
  assert.equal(store.login("wrong"), false);
  assert.throws(() => store.verify("nope"), (error) => error instanceof EditorError && error.status === 401);
  assert.doesNotThrow(() => store.verify("test-passphrase"));
});

test("stories default to Draft with honest publish blockers", (t) => {
  const root = makeFixture(t);
  const { store } = makeStore(root);
  const list = store.listStories();
  assert.equal(list.length, 2);
  assert.equal(list[0].state, "draft");
  assert.equal(list[0].stateLabel, STATE_LABELS.draft);
  assert.ok(list[0].blockers.length > 0, "a raw story must show blockers");
  const detail = store.getStory("TOL-001");
  assert.equal(detail.workflow.state, "draft");
  assert.equal(detail.gates.publicationReady, false);
  assert.equal(detail.displayText, detail.record.text.sourceText);
});

test("review flow: start, partial checklist, then approve with editorial evidence", (t) => {
  const root = makeFixture(t);
  const { store } = makeStore(root);
  assert.equal(store.startReview("TOL-001").state, "in_review");

  const partial = store.recordReview("TOL-001", {
    checklist: { text: true, rights: true },
    fields: { reviewedBy: "Founder" },
  });
  assert.equal(partial.state, "in_review");
  assert.ok(partial.unchecked.length === CHECKLIST.length - 2);
  const afterPartial = store.getStory("TOL-001");
  assert.equal(afterPartial.workflow.checklist.text, true);
  assert.equal(afterPartial.workflow.checklist.cultural, false);
  // Progress never writes canonical fields — the partial answers live in the
  // internal review draft until the whole bundle can be committed at once.
  assert.equal(afterPartial.record.editorial.reviewedBy, null);
  assert.equal(afterPartial.workflow.reviewDraft.fields.reviewedBy, "Founder");

  assert.throws(
    () => store.recordReview("TOL-001", { checklist: fullChecklist, fields: {}, approve: true }),
    (error) => error instanceof EditorError && error.status === 422 && error.details.gaps.length > 0
  );

  const approved = store.recordReview("TOL-001", {
    checklist: fullChecklist,
    fields: fullEditorialFields,
    approve: true,
  });
  assert.equal(approved.state, "approved");
  const detail = store.getStory("TOL-001");
  assert.equal(detail.workflow.state, "approved");
  assert.equal(detail.gates.editorial, true);
  assert.ok(detail.history.some((entry) => entry.event === "review_approved"));
});

test("publishing is impossible until every release gate passes", (t) => {
  const root = makeFixture(t);
  const { store } = makeStore(root);
  assert.throws(
    () => store.publish("TOL-001"),
    (error) => error instanceof EditorError && error.status === 409,
    "draft stories cannot publish"
  );

  store.startReview("TOL-001");
  store.recordReview("TOL-001", { checklist: fullChecklist, fields: fullEditorialFields, approve: true });
  assert.throws(
    () => store.publish("TOL-001"),
    (error) => {
      assert.equal(error.status, 422);
      assert.ok(Array.isArray(error.details.blockers));
      assert.ok(error.details.blockers.length > 0, "missing rights/media must block publishing");
      return true;
    }
  );
  assert.equal(store.getStory("TOL-001").record.availability, "catalog_only");
});

test("publish and unpublish move availability with recorded evidence", (t) => {
  const root = makeFixture(t);
  const { store } = makeStore(root);
  store.startReview("TOL-002");
  store.recordReview("TOL-002", { checklist: fullChecklist, fields: fullEditorialFields, approve: true });
  const published = store.publish("TOL-002");
  assert.equal(published.state, "published");
  const detail = store.getStory("TOL-002");
  assert.equal(detail.record.availability, "published");
  assert.equal(detail.workflow.previousAvailability, "demo_available");
  assert.ok(detail.history.some((entry) => entry.event === "published"));
  assert.throws(() => store.publish("TOL-002"), (error) => error.status === 409);

  const unpublished = store.unpublish("TOL-002");
  assert.equal(unpublished.state, "unpublished");
  const after = store.getStory("TOL-002");
  assert.equal(after.record.availability, "demo_available");
  assert.ok(after.history.some((entry) => entry.event === "unpublished"));
});

test("text edits snapshot versions, demote approvals, and are blocked while published", (t) => {
  const root = makeFixture(t);
  const { store, counters } = makeStore(root);
  // Text saves carry the named-review evidence the validator requires.
  assert.throws(
    () => store.saveText("TOL-001", { approvedText: "No reviewer yet." }),
    (error) => error.status === 422 && /reviewer/i.test(error.message)
  );
  const saved = store.saveText("TOL-001", { approvedText: "Edited draft text.", note: "first edit", reviewedBy: "Founder" });
  assert.equal(saved.state, "draft");
  assert.equal(counters.regenerate, 1);
  assert.equal(store.getStory("TOL-001").record.text.status, "approved");
  assert.equal(store.getStory("TOL-001").record.editorial.reviewedBy, "Founder");

  store.startReview("TOL-001");
  store.recordReview("TOL-001", { checklist: fullChecklist, fields: fullEditorialFields, approve: true });
  const demoted = store.saveText("TOL-001", { approvedText: "Edited again after approval." });
  assert.equal(demoted.state, "in_review");
  assert.equal(demoted.demoted, true);

  const detail = store.getStory("TOL-001");
  assert.equal(detail.record.text.approvedText, "Edited again after approval.");
  assert.equal(detail.displayText, "Edited again after approval.");
  assert.ok(detail.versions.length >= 2, "each save snapshots the previous record");
  assert.equal(detail.versions[detail.versions.length - 1].kind, "text_saved");

  // Restore the latest snapshot: the record returns to the text it had before
  // the second save (the approved text recorded during review).
  const latest = detail.versions[detail.versions.length - 1];
  const restored = store.restoreVersion("TOL-001", latest.n);
  assert.equal(restored.state, "in_review");
  assert.equal(
    store.getStory("TOL-001").record.text.approvedText,
    "Once upon a time there was a polished test story."
  );

  // Publishing first, then attempting an edit, must be refused.
  store.recordReview("TOL-001", { checklist: fullChecklist, fields: fullEditorialFields, approve: true });
  const cleared = clearedStory("TOL-001");
  const locFile = path.join(root, "content/canonical/stories.canonical.json");
  const data = JSON.parse(fs.readFileSync(locFile, "utf8"));
  data.stories[0] = { ...cleared, id: "TOL-001", text: { ...cleared.text, approvedText: "Edited again after approval." } };
  fs.writeFileSync(locFile, `${JSON.stringify(data, null, 2)}\n`);
  store.publish("TOL-001");
  assert.throws(
    () => store.saveText("TOL-001", { approvedText: "No edits while live." }),
    (error) => error.status === 409
  );
});

test("source annotations save through the same validated pipeline", (t) => {
  const root = makeFixture(t);
  const { store } = makeStore(root);
  const result = store.saveSource("TOL-001", { origin: "https://example.org/new-origin", licenseNote: "CC0, recorded by founder." });
  assert.equal(result.state, "draft");
  const detail = store.getStory("TOL-001");
  assert.equal(detail.record.source.origin, "https://example.org/new-origin");
  assert.equal(detail.record.source.licenseNote, "CC0, recorded by founder.");
  assert.equal(detail.record.source.file, "test.pdf", "structural provenance stays immutable");
  assert.ok(detail.versions.some((version) => version.kind === "source_saved"));
  assert.throws(
    () => store.saveSource("TOL-001", { file: "swapped.pdf" }),
    (error) => error.status === 422
  );
});

test("failed validation rolls the whole save back", (t) => {
  const root = makeFixture(t);
  const { store, counters } = makeStore(root, {
    validate: () => ({ ok: false, errors: ["- fixture validation failure"] }),
  });
  assert.throws(
    () => store.saveText("TOL-001", { approvedText: "This must not persist.", reviewedBy: "Founder" }),
    (error) => error instanceof EditorError && error.status === 422 && error.message.includes("fixture validation failure")
  );
  assert.equal(store.getStory("TOL-001").record.text.approvedText, null, "canonical record must be untouched");
  assert.ok(counters.regenerate >= 2, "rollback regenerates derived outputs");
  assert.equal(store.getStory("TOL-001").versions.length, 0, "failed saves leave no version");
});

test("a rights change that breaks clearance auto-unpublishes a live story", (t) => {
  const liveStory = { ...clearedStory("TOL-002"), availability: "published" };
  const root = makeFixture(t, { stories: [baseStory("TOL-001"), liveStory] });
  const workflowPath = path.join(root, "content/editorial/workflow.json");
  fs.mkdirSync(path.dirname(workflowPath), { recursive: true });
  fs.writeFileSync(
    workflowPath,
    `${JSON.stringify({
      version: 1,
      stories: { "TOL-002": { state: "published", previousAvailability: "demo_available", checklist: fullChecklist } },
    }, null, 2)}\n`
  );
  const { store } = makeStore(root);
  assert.equal(store.getStory("TOL-002").workflow.state, "published");

  const result = store.saveRights("TOL-002", { publishCleared: false, status: "rights_revoked" });
  assert.equal(result.autoUnpublished, true);
  const detail = store.getStory("TOL-002");
  assert.equal(detail.record.availability, "demo_available");
  assert.equal(detail.workflow.state, "unpublished");
  assert.ok(detail.history.some((entry) => entry.event === "auto_unpublished"));
});

test("review and restore actions refuse to run from Published", (t) => {
  const root = makeFixture(t);
  const workflowPath = path.join(root, "content/editorial/workflow.json");
  fs.mkdirSync(path.dirname(workflowPath), { recursive: true });
  fs.writeFileSync(
    workflowPath,
    `${JSON.stringify({ version: 1, stories: { "TOL-002": { state: "published" } } }, null, 2)}\n`
  );
  const { store } = makeStore(root);
  assert.throws(() => store.recordReview("TOL-002", { checklist: fullChecklist }), (error) => error.status === 409);
  assert.throws(() => store.startReview("TOL-002"), (error) => error.status === 409);
  assert.throws(() => store.restoreVersion("TOL-002", 1), (error) => error.status === 409);
});

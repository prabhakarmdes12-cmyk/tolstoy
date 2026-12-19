const assert = require("node:assert/strict");
const path = require("node:path");
const test = require("node:test");

const { buildInventory, evaluateLedger } = require("./review-tracker-lib.cjs");

const root = path.resolve(__dirname, "..");
const STORY_ID = "TOL-027";
const LOOP_IDS = ["music.wonder", "music.adventure", "music.wisdom", "music.tender", "music.mystery"];

test("inventory distinguishes the one-shot transition cue from the five looping mood beds", () => {
  const inventory = buildInventory(root, STORY_ID);

  const transition = inventory.assetById.get("music.transition");
  assert.ok(transition, "transition asset must be inventoried");
  assert.equal(transition.kind, "music");
  assert.equal(transition.role, "transition");
  assert.equal(transition.path, "app/public/media/intro/dramatic-intro.wav");
  assert.ok(transition.present, "transition asset file must exist");
  assert.match(transition.hash, /^[a-f0-9]{64}$/);

  for (const id of LOOP_IDS) {
    const loop = inventory.assetById.get(id);
    assert.ok(loop, `${id} must be inventoried`);
    assert.equal(loop.kind, "music");
    assert.equal(loop.role, "mood_loop", `${id} must be classified as a looping bed`);
    assert.ok(loop.present, `${id} file must exist`);
    assert.match(loop.hash, /^[a-f0-9]{64}$/);
    assert.notEqual(loop.hash, transition.hash, `${id} must fingerprint independently of the transition`);
  }

  assert.deepEqual(inventory.musicTransitionIds, ["music.transition"]);
  assert.deepEqual([...inventory.musicLoopIds].sort(), [...LOOP_IDS].sort());

  const gateIds = inventory.gates.map((gate) => gate.id);
  assert.ok(!gateIds.includes("music"), "the lumped music gate must be gone");
  const transitionGate = inventory.gates.find((gate) => gate.id === "music.transition");
  const loopGate = inventory.gates.find((gate) => gate.id === "music.loops");
  assert.ok(transitionGate && loopGate, "both music review gates must exist");
  assert.deepEqual(transitionGate.assetIds, ["music.transition"]);
  assert.deepEqual([...loopGate.assetIds].sort(), [...LOOP_IDS].sort());
  assert.ok(!loopGate.assetIds.includes("music.transition"), "loop gate must not include the one-shot cue");
  assert.match(transitionGate.label, /one-shot|transition/i);
  assert.match(loopGate.label, /loop boundary/i);
});

test("listening evidence for the transition does not satisfy the looping beds", () => {
  const inventory = buildInventory(root, STORY_ID);
  const transition = inventory.assetById.get("music.transition");
  const event = {
    id: "evt-test-transition-listen",
    type: "review",
    gateId: "music.transition",
    assetId: "music.transition",
    decision: "approved",
    reviewer: "Test Listener",
    role: "listener",
    reviewedAt: "2026-12-18",
    evidence: "local:listening-session-transition",
    jurisdiction: null,
    basis: null,
    notes: "",
    fingerprintType: "asset",
    fingerprint: transition.hash,
    createdAt: "2026-12-18T00:00:00.000Z",
  };
  const ledger = {
    schemaVersion: "1.0.0",
    storyId: STORY_ID,
    createdAt: "2026-12-18T00:00:00.000Z",
    updatedAt: "2026-12-18T00:00:00.000Z",
    events: [event],
  };
  const report = evaluateLedger(root, STORY_ID, ledger);
  assert.deepEqual(report.structuralErrors, []);

  const transitionGate = report.gates.find((gate) => gate.id === "music.transition");
  const loopGate = report.gates.find((gate) => gate.id === "music.loops");
  assert.equal(transitionGate.state, "satisfied");
  assert.equal(loopGate.state, "pending", "transition evidence must not clear the loop beds");
  for (const target of loopGate.targets) {
    assert.equal(target.state, "pending");
    assert.notEqual(target.currentFingerprint, transition.hash, `${target.assetId} has its own listening fingerprint`);
  }

  // A stale loop listen (fingerprint from an older file version) must read as
  // stale, not satisfied, so a regenerated bed forces a fresh listen.
  const staleLedger = {
    ...ledger,
    events: [event, {
      ...event,
      id: "evt-test-stale-loop-listen",
      gateId: "music.loops",
      assetId: "music.wonder",
      fingerprint: "f".repeat(64),
      evidence: "local:listening-session-old-wonder",
    }],
  };
  const staleReport = evaluateLedger(root, STORY_ID, staleLedger);
  assert.deepEqual(staleReport.structuralErrors, []);
  const staleLoopGate = staleReport.gates.find((gate) => gate.id === "music.loops");
  const staleWonder = staleLoopGate.targets.find((target) => target.assetId === "music.wonder");
  const pendingOthers = staleLoopGate.targets.filter((target) => target.assetId !== "music.wonder");
  assert.equal(staleWonder.state, "stale");
  assert.ok(pendingOthers.every((target) => target.state === "pending"));
  assert.equal(staleLoopGate.state, "stale");
});

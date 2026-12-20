const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawnSync } = require("node:child_process");

const repositoryRoot = path.resolve(__dirname, "..");
const scripts = [
  "validate-content.cjs",
  "release-gates.cjs",
  "production-manifest-utils.cjs",
  "canonical-collections.cjs",
  "xhtml-source.cjs",
];
const linkedPaths = [
  "stories.json",
  "content/inventory.json",
  "content/aesopFables.json",
  "content/sources/global",
  "content/canonical",
  "content/experiences",
  "app/src/content",
  "app/public",
  "content/production/manifest.csv",
];

function linkFixturePath(root, relativePath) {
  const source = path.join(repositoryRoot, relativePath);
  const destination = path.join(root, relativePath);
  fs.mkdirSync(path.dirname(destination), { recursive: true });
  fs.symlinkSync(source, destination, fs.statSync(source).isDirectory() ? "dir" : "file");
}

function fixture(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "story-garden-validation-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  fs.mkdirSync(path.join(root, "scripts"), { recursive: true });
  fs.mkdirSync(path.join(root, "content/production"), { recursive: true });
  for (const script of scripts) {
    fs.copyFileSync(path.join(repositoryRoot, "scripts", script), path.join(root, "scripts", script));
  }
  for (const relativePath of linkedPaths) linkFixturePath(root, relativePath);
  fs.copyFileSync(
    path.join(repositoryRoot, "content/production/manifest.json"),
    path.join(root, "content/production/manifest.json")
  );
  return root;
}

function materializeFixturePath(root, relativePath) {
  const source = path.join(repositoryRoot, relativePath);
  const destination = path.join(root, relativePath);
  if (!fs.lstatSync(destination).isSymbolicLink()) throw new Error(`Fixture path is not a symlink: ${relativePath}`);
  fs.unlinkSync(destination);
  fs.cpSync(source, destination, { recursive: true });
}

function validate(root) {
  const result = spawnSync(process.execPath, [path.join(root, "scripts/validate-content.cjs")], {
    cwd: root,
    encoding: "utf8",
  });
  if (result.error) throw result.error;
  return result;
}

function output(result) {
  return `${result.stdout}\n${result.stderr}`;
}

function readManifest(root) {
  return JSON.parse(fs.readFileSync(path.join(root, "content/production/manifest.json"), "utf8"));
}

function writeManifest(root, manifest) {
  fs.writeFileSync(path.join(root, "content/production/manifest.json"), JSON.stringify(manifest, null, 2) + "\n");
}

test("the isolated unmodified fixture passes the real validator", (t) => {
  const result = validate(fixture(t));
  assert.equal(result.status, 0, output(result));
  assert.match(result.stdout, /globalCandidates: 10/);
  assert.match(result.stdout, /total: 235/);
  assert.match(result.stdout, /coverCoverageComplete: false/);
  assert.match(result.stdout, /published: 0/);
});

test("the validator rejects a changed preserved global-source byte", (t) => {
  const root = fixture(t);
  materializeFixturePath(root, "content/sources/global");
  const source = JSON.parse(fs.readFileSync(path.join(root, "content/sources/global/stories.json"), "utf8"));
  fs.appendFileSync(path.join(root, source.stories[0].source.file), "\n<!-- isolated fixture tamper -->\n");

  const result = validate(root);
  assert.equal(result.status, 1, output(result));
  assert.ok(output(result).includes("GLB-001 raw-source SHA-256 differs from its curation record"), output(result));
});

test("the validator rejects a stale global app copy", (t) => {
  const root = fixture(t);
  materializeFixturePath(root, "app/src/content");
  fs.appendFileSync(path.join(root, "app/src/content/global-stories.canonical.json"), "\n");

  const result = validate(root);
  assert.equal(result.status, 1, output(result));
  assert.ok(output(result).includes("App content copy is stale: global-stories.canonical.json"), output(result));
});

test("the validator rejects removal of a required cultural blocker", (t) => {
  const root = fixture(t);
  const manifest = readManifest(root);
  const record = manifest.stories.find((item) => item.id === "GLB-001");
  assert.ok(record.blockers.includes("cultural_review_required"));
  record.blockers = record.blockers.filter((blocker) => blocker !== "cultural_review_required");
  writeManifest(root, manifest);

  const result = validate(root);
  assert.equal(result.status, 1, output(result));
  assert.ok(output(result).includes("GLB-001 manifest blockers are stale"), output(result));
});

test("the validator rejects stale JSON publication and media flags", (t) => {
  const root = fixture(t);
  const manifest = readManifest(root);
  const record = manifest.stories.find((item) => item.id === "WLD-001");
  assert.equal(record.pipeline.published, false);
  assert.equal(record.pipeline.audio_cleared, false);
  assert.equal(record.pipeline.illustrations_cleared, false);
  record.pipeline.published = true;
  record.pipeline.audio_cleared = true;
  record.pipeline.illustrations_cleared = true;
  writeManifest(root, manifest);

  const result = validate(root);
  assert.equal(result.status, 1, output(result));
  assert.ok(output(result).includes("WLD-001 manifest published flag fails the release gate"), output(result));
  assert.ok(output(result).includes("WLD-001 manifest audio flag is stale"), output(result));
  assert.ok(output(result).includes("WLD-001 manifest illustration flag is stale"), output(result));
});

test("the validator rejects stale derived experience clearance metadata", (t) => {
  const root = fixture(t);
  const manifest = readManifest(root);
  const record = manifest.stories.find((item) => item.id === "TOL-027");
  assert.equal(record.experience.clearanceValid, false);
  record.experience.clearanceValid = true;
  writeManifest(root, manifest);

  const result = validate(root);
  assert.equal(result.status, 1, output(result));
  assert.ok(output(result).includes("TOL-027 manifest experience metadata is stale"), output(result));
});

test("the validator rejects a CSV cell that differs from the JSON manifest", (t) => {
  const root = fixture(t);
  const csvPath = path.join(root, "content/production/manifest.csv");
  const realCsvPath = path.join(repositoryRoot, "content/production/manifest.csv");
  fs.rmSync(csvPath);
  const lines = fs.readFileSync(realCsvPath, "utf8").trimEnd().split("\n");
  const rowIndex = lines.findIndex((line) => line.startsWith("WLD-001,"));
  assert.ok(rowIndex > 0);
  lines[rowIndex] += ";stale_csv_value";
  fs.writeFileSync(csvPath, lines.join("\n") + "\n");

  const result = validate(root);
  assert.equal(result.status, 1, output(result));
  assert.ok(output(result).includes("WLD-001 manifest CSV blockers differs from the JSON manifest"), output(result));
});

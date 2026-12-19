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
];
const linkedPaths = [
  "stories.json",
  "content/inventory.json",
  "content/aesopFables.json",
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
  assert.match(result.stdout, /total: 224/);
  assert.match(result.stdout, /published: 0/);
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

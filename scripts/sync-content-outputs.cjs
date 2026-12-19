const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const canonicalDir = path.join(root, "content/canonical");
const appContentDir = path.join(root, "app/src/content");
const individualDir = path.join(canonicalDir, "stories");

const copies = [
  ["content/canonical/stories.canonical.json", "app/src/content/stories.canonical.json"],
  ["content/canonical/world-fables.canonical.json", "app/src/content/world-fables.canonical.json"],
  ["content/canonical/demo-retellings.canonical.json", "app/src/content/demo-retellings.canonical.json"],
  ["content/experiences/pilots.json", "app/src/content/experience-pilots.json"],
  ["content/experiences/covers.json", "app/src/content/experience-covers.json"],
];

fs.mkdirSync(appContentDir, { recursive: true });
for (const [source, target] of copies) {
  fs.copyFileSync(path.join(root, source), path.join(root, target));
}

// The aggregate Tolstoy record is canonical; per-story files are derived views.
const tolstoy = JSON.parse(fs.readFileSync(path.join(canonicalDir, "stories.canonical.json"), "utf8"));
fs.mkdirSync(individualDir, { recursive: true });
const expectedFiles = new Set();
for (const story of tolstoy.stories) {
  const filename = `${story.id}.json`;
  expectedFiles.add(filename);
  fs.writeFileSync(path.join(individualDir, filename), JSON.stringify(story, null, 2) + "\n");
}
for (const filename of fs.readdirSync(individualDir)) {
  if (filename.endsWith(".json") && !expectedFiles.has(filename)) {
    throw new Error(`Unexpected per-story output ${filename}; remove it deliberately before syncing`);
  }
}

console.log(`Synced ${copies.length} app content copies and ${expectedFiles.size} per-story views`);

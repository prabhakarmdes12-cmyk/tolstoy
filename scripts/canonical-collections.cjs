const fs = require("node:fs");
const path = require("node:path");

// Keep every multi-source catalog consumer on the same explicit collection
// list. Demo retellings and experience manifests are separate by design.
const CANONICAL_COLLECTIONS = Object.freeze([
  Object.freeze({ key: "originals", file: "originals.canonical.json" }),
  Object.freeze({ key: "tolstoy", file: "stories.canonical.json" }),
  Object.freeze({ key: "world", file: "world-fables.canonical.json" }),
  Object.freeze({ key: "global", file: "global-stories.canonical.json" }),
]);

function readCanonicalCollections(root) {
  return Object.fromEntries(CANONICAL_COLLECTIONS.map(({ key, file }) => [
    key,
    JSON.parse(fs.readFileSync(path.join(root, "content/canonical", file), "utf8")),
  ]));
}

function allCanonicalStories(collections) {
  return CANONICAL_COLLECTIONS.flatMap(({ key }) => collections[key]?.stories || []);
}

module.exports = { CANONICAL_COLLECTIONS, readCanonicalCollections, allCanonicalStories };

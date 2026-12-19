import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const appRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const distRoot = path.join(appRoot, "dist");
const assetsRoot = path.join(distRoot, "assets");
const html = fs.readFileSync(path.join(distRoot, "index.html"), "utf8");
const references = [...html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)].map((match) => match[1]);
assert.ok(references.length > 0, "Built index.html references no local assets");

for (const reference of references) {
  const filename = path.resolve(distRoot, reference.slice(1));
  assert.ok(filename.startsWith(assetsRoot + path.sep), `Asset escapes dist/assets: ${reference}`);
  assert.ok(fs.existsSync(filename), `Built index.html references a missing asset: ${reference}`);
  assert.ok(fs.statSync(filename).size > 0, `Built asset is empty: ${reference}`);
}

const javascriptChunks = fs.readdirSync(assetsRoot).filter((filename) => filename.endsWith(".js"));
const warningThreshold = 500 * 1024;
for (const filename of javascriptChunks) {
  const size = fs.statSync(path.join(assetsRoot, filename)).size;
  assert.ok(size <= warningThreshold, `${filename} is ${size} bytes; Vite's default chunk warning threshold is ${warningThreshold}`);
}

for (const prefix of ["index-", "react-vendor-", "vendor-", "catalog-tolstoy-", "catalog-world-", "catalog-global-", "catalog-pilots-"]) {
  assert.ok(javascriptChunks.some((filename) => filename.startsWith(prefix)), `Missing expected build chunk: ${prefix}*`);
}

const largest = javascriptChunks.map((filename) => ({
  filename,
  size: fs.statSync(path.join(assetsRoot, filename)).size,
})).sort((left, right) => right.size - left.size)[0];
assert.ok(largest, "No JavaScript chunks were emitted");
console.log(`BUILD OK — ${references.length} referenced assets, ${javascriptChunks.length} JS chunks; largest ${largest.filename} ${(largest.size / 1024).toFixed(2)} KiB`);

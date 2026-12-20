/**
 * Story Editor HTTP layer — a Vite dev/preview middleware that exposes
 * scripts/editor-store.cjs over /api/editor. Every mutation runs through the
 * store's snapshot → regenerate → validate → rollback pipeline, and every
 * route except /login requires the editor passphrase as an X-Editor-Token
 * header. The API only exists on the local dev/preview server; production
 * static builds never ship it.
 */
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { createEditorStore, EditorError } = require("../scripts/editor-store.cjs");

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const MAX_BODY = 2_000_000;

let storeSingleton = null;
function getStore() {
  if (!storeSingleton) storeSingleton = createEditorStore({ root: repoRoot });
  return storeSingleton;
}

function send(res, status, payload) {
  const body = JSON.stringify(payload);
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.end(body);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let data = "";
    req.on("data", (chunk) => {
      data += chunk;
      if (data.length > MAX_BODY) {
        reject(new EditorError("Request body too large.", 413));
        req.destroy();
      }
    });
    req.on("end", () => {
      if (!data) return resolve({});
      try {
        resolve(JSON.parse(data));
      } catch {
        reject(new EditorError("Request body must be JSON.", 400));
      }
    });
    req.on("error", reject);
  });
}

async function handle(req, res, next) {
  let url;
  try {
    url = new URL(req.url || "/", "http://editor.local");
  } catch {
    return next();
  }
  const segments = url.pathname.split("/").filter(Boolean);
  const method = req.method || "GET";

  try {
    const store = getStore();

    if (method === "POST" && segments.length === 1 && segments[0] === "login") {
      const body = await readBody(req);
      if (!store.login(body.passphrase)) return send(res, 401, { error: "Invalid editor passphrase." });
      return send(res, 200, { ok: true });
    }

    // Everything below is authenticated.
    try {
      store.verify(req.headers["x-editor-token"]);
    } catch (error) {
      return send(res, 401, { error: error.message });
    }

    if (method === "GET" && segments.length === 1 && segments[0] === "meta") {
      return send(res, 200, store.meta());
    }
    if (method === "GET" && segments.length === 1 && segments[0] === "stories") {
      return send(res, 200, { stories: store.listStories() });
    }
    if (method === "GET" && segments.length === 4 && segments[0] === "stories" && segments[2] === "versions") {
      return send(res, 200, store.getVersion(segments[1], segments[3]));
    }
    if (method === "GET" && segments.length === 2 && segments[0] === "stories") {
      return send(res, 200, store.getStory(segments[1]));
    }

    if (method === "POST" && segments.length === 3 && segments[0] === "stories") {
      const id = segments[1];
      const action = segments[2];
      const body = await readBody(req);
      let result;
      if (action === "text") result = store.saveText(id, body);
      else if (action === "source") result = store.saveSource(id, body);
      else if (action === "rights") result = store.saveRights(id, body);
      else if (action === "review-start") result = store.startReview(id);
      else if (action === "review") result = store.recordReview(id, body);
      else if (action === "publish") result = store.publish(id);
      else if (action === "unpublish") result = store.unpublish(id);
      else if (action === "restore") result = store.restoreVersion(id, body.n);
      else return send(res, 404, { error: `Unknown editor action ${action}.` });
      return send(res, 200, result);
    }

    return send(res, 404, { error: "Not found." });
  } catch (error) {
    if (error instanceof EditorError) {
      return send(res, error.status, { error: error.message, details: error.details });
    }
    return send(res, 500, { error: error && error.message ? error.message : "Editor request failed." });
  }
}

export function editorApiPlugin() {
  return {
    name: "story-editor-api",
    configureServer(server) {
      server.middlewares.use("/api/editor", handle);
    },
    configurePreviewServer(previewServer) {
      previewServer.middlewares.use("/api/editor", handle);
    },
  };
}

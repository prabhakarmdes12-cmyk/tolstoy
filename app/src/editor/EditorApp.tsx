import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Link, Route, Routes } from "react-router-dom";
import { editorApi } from "./editorApi";
import type { EditorMeta, StoryListItem } from "./editorApi";
import { StoryEditor } from "./StoryEditor";
import "../styles/editor.css";

function EditorLogin({ onSignedIn }: { onSignedIn: () => void }) {
  const [passphrase, setPassphrase] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await editorApi.login(passphrase);
      editorApi.setToken(passphrase);
      onSignedIn();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Sign in failed.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="section editor-login">
      <div className="shell editor-login-card">
        <span className="eyebrow">Story Garden</span>
        <h1>Story Editor</h1>
        <p className="small">
          Protected workspace for the founder. Enter the editor passphrase from your{" "}
          <code>.env</code> file (<code>STORY_EDITOR_PASSPHRASE</code>) to manage stories.
        </p>
        <form onSubmit={submit} className="editor-login-form">
          <div className="field">
            <label htmlFor="editor-passphrase">Editor passphrase</label>
            <input
              id="editor-passphrase"
              type="password"
              autoComplete="current-password"
              value={passphrase}
              onChange={(event) => setPassphrase(event.target.value)}
              required
            />
          </div>
          {error ? <p className="editor-error" role="alert">{error}</p> : null}
          <div className="btn-row">
            <button className="btn" type="submit" disabled={busy}>
              {busy ? "Checking…" : "Unlock editor"}
            </button>
            <Link className="btn btn-secondary" to="/">Back to site</Link>
          </div>
        </form>
      </div>
    </section>
  );
}

function StoryListPage() {
  const [meta, setMeta] = useState<EditorMeta | null>(null);
  const [stories, setStories] = useState<StoryListItem[]>([]);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [stateFilter, setStateFilter] = useState("all");

  useEffect(() => {
    Promise.all([editorApi.meta(), editorApi.list()])
      .then(([nextMeta, list]) => {
        setMeta(nextMeta);
        setStories(list.stories);
      })
      .catch((caught) => setError(caught instanceof Error ? caught.message : "Could not load stories."));
  }, []);

  const counts = new Map<string, number>();
  for (const story of stories) counts.set(story.state, (counts.get(story.state) || 0) + 1);

  const needle = query.trim().toLowerCase();
  const filtered = stories.filter((story) => {
    if (stateFilter !== "all" && story.state !== stateFilter) return false;
    if (!needle) return true;
    return `${story.id} ${story.title} ${story.author} ${story.collection}`.toLowerCase().includes(needle);
  });

  return (
    <div className="editor-list">
      <div className="editor-list-head">
        <div>
          <h1>Stories</h1>
          <p className="small">
            {stories.length} stories · edits, reviews, and publishing happen here — no JSON files, no commands.
          </p>
        </div>
        <div className="field editor-search">
          <label htmlFor="editor-search">Search</label>
          <input
            id="editor-search"
            type="search"
            placeholder="Title, ID, author, collection…"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </div>
      </div>

      {error ? <p className="editor-error" role="alert">{error}</p> : null}

      <div className="editor-filters" role="group" aria-label="Filter by story state">
        <button
          type="button"
          className={`chip chip-button${stateFilter === "all" ? " chip-active" : ""}`}
          onClick={() => setStateFilter("all")}
        >
          All ({stories.length})
        </button>
        {(meta?.states || []).map((state) => (
          <button
            key={state.id}
            type="button"
            className={`chip chip-${state.id}${stateFilter === state.id ? " chip-active" : ""}`}
            onClick={() => setStateFilter(state.id)}
          >
            {state.label} ({counts.get(state.id) || 0})
          </button>
        ))}
      </div>

      <ul className="editor-cards">
        {filtered.map((story) => (
          <li key={story.id}>
            <Link className="editor-card" to={`/editor/${story.id}`}>
              <span className="editor-card-top">
                <span className={`chip chip-${story.state}`}>{story.stateLabel}</span>
                <span className="editor-id">{story.id}</span>
              </span>
              <strong className="editor-card-title">{story.title}</strong>
              <span className="editor-card-meta">
                {story.author} · {story.language.toUpperCase()} · {story.collection}
              </span>
              <span className="editor-card-foot">
                {story.state === "published" ? (
                  <span className="editor-live">Published — live</span>
                ) : story.blockers.length ? (
                  <span className="editor-blockers">{story.blockers.length} publish blocker{story.blockers.length === 1 ? "" : "s"}</span>
                ) : (
                  <span className="editor-blockers">All clearance gates pass</span>
                )}
              </span>
            </Link>
          </li>
        ))}
        {filtered.length === 0 && !error ? <li className="small">No stories match.</li> : null}
      </ul>
    </div>
  );
}

export function EditorApp() {
  const [signedIn, setSignedIn] = useState(() => editorApi.hasToken());

  useEffect(() => {
    const onLogout = () => setSignedIn(false);
    window.addEventListener("editor-logout", onLogout);
    return () => window.removeEventListener("editor-logout", onLogout);
  }, []);

  if (!signedIn) return <EditorLogin onSignedIn={() => setSignedIn(true)} />;

  return (
    <div className="editor">
      <div className="editor-top">
        <span className="editor-brand">Story Editor</span>
        <span className="editor-top-note">Founder workspace · not linked from the public site</span>
        <div className="editor-top-actions">
          <Link className="btn btn-secondary" to="/">Back to site</Link>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => {
              editorApi.clearToken();
              setSignedIn(false);
            }}
          >
            Sign out
          </button>
        </div>
      </div>
      <Routes>
        <Route index element={<StoryListPage />} />
        <Route path=":id" element={<StoryEditor />} />
      </Routes>
    </div>
  );
}

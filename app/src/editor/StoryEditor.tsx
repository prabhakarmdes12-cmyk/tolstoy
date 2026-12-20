import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { editorApi, EditorRequestError, prettyBlocker } from "./editorApi";
import type { EditorMeta, StoryDetail } from "./editorApi";
import { HistoryPanel, PreviewPanel, ReviewPanel, SourceRightsPanel, TextPanel } from "./EditorPanels";
import type { RunAction } from "./EditorPanels";

type TabId = "text" | "preview" | "source" | "review" | "history";

const TABS: Array<{ id: TabId; label: string }> = [
  { id: "text", label: "Text" },
  { id: "preview", label: "Preview" },
  { id: "source", label: "Source & Rights" },
  { id: "review", label: "Review & Publish" },
  { id: "history", label: "History" },
];

function messageOf(caught: unknown): string {
  if (caught instanceof EditorRequestError) {
    const parts = [caught.message];
    const details = caught.details as
      | { gaps?: string[]; unchecked?: string[]; blockers?: string[] }
      | undefined;
    if (details?.gaps?.length) parts.push(...details.gaps.map((gap) => `• ${gap}`));
    if (details?.unchecked?.length) parts.push(...details.unchecked.map((item) => `• Not checked yet: ${item}`));
    if (details?.blockers?.length) parts.push(...details.blockers.map((blocker) => `• ${prettyBlocker(blocker)}`));
    return parts.join("\n");
  }
  if (caught instanceof Error) return caught.message;
  return "The editor request failed.";
}

export function StoryEditor() {
  const { id = "" } = useParams();
  const [meta, setMeta] = useState<EditorMeta | null>(null);
  const [detail, setDetail] = useState<StoryDetail | null>(null);
  const [tab, setTab] = useState<TabId>("text");
  const [notice, setNotice] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(() => editorApi.detail(id).then(setDetail), [id]);

  // Reset the visible story when the route id changes (render-phase adjust,
  // the React-recommended pattern instead of clearing state in an effect).
  const [loadedId, setLoadedId] = useState<string | null>(null);
  if (loadedId !== id) {
    setLoadedId(id);
    setNotice(null);
    setDetail(null);
  }

  useEffect(() => {
    let cancelled = false;
    Promise.all([editorApi.meta(), editorApi.detail(id)])
      .then(([nextMeta, nextDetail]) => {
        if (cancelled) return;
        setMeta(nextMeta);
        setDetail(nextDetail);
      })
      .catch((caught) => {
        if (cancelled) return;
        setNotice({ kind: "error", text: messageOf(caught) });
      });
    return () => {
      cancelled = true;
    };
  }, [id]);

  const run: RunAction = async (action, okText) => {
    setBusy(true);
    setNotice(null);
    try {
      const result = await action();
      const text = typeof okText === "function" ? okText(result) : okText;
      setNotice({ kind: "ok", text });
      await refresh();
    } catch (caught) {
      setNotice({ kind: "error", text: messageOf(caught) });
    } finally {
      setBusy(false);
    }
  };

  if (!detail) {
    return (
      <div className="editor-detail">
        {notice ? (
          <p className={notice.kind === "ok" ? "editor-notice" : "editor-error"} role={notice.kind === "ok" ? "status" : "alert"}>
            {notice.text}
          </p>
        ) : (
          <p className="small">Loading story…</p>
        )}
      </div>
    );
  }

  const record = detail.record;
  const state = detail.workflow.state;

  return (
    <div className="editor-detail">
      <div className="editor-detail-head">
        <div>
          <Link className="editor-back" to="/editor">← All stories</Link>
          <h1>
            {record.title.display} <span className="editor-id">{record.id}</span>
          </h1>
          <p className="small">
            {record.author} · {record.language.toUpperCase()} · {record.collection} · availability{" "}
            <code>{record.availability}</code>
          </p>
        </div>
        <span className={`chip chip-${state}`}>{detail.workflow.stateLabel}</span>
      </div>

      {notice ? (
        <p className={notice.kind === "ok" ? "editor-notice" : "editor-error"} role={notice.kind === "ok" ? "status" : "alert"}>
          {notice.text}
        </p>
      ) : null}

      <nav className="editor-tabs" aria-label="Story editor sections">
        {TABS.map((entry) => (
          <button
            key={entry.id}
            type="button"
            className={tab === entry.id ? "editor-tab active" : "editor-tab"}
            aria-current={tab === entry.id ? "page" : undefined}
            onClick={() => setTab(entry.id)}
          >
            {entry.label}
          </button>
        ))}
      </nav>

      {tab === "text" ? <TextPanel detail={detail} meta={meta} busy={busy} run={run} /> : null}
      {tab === "preview" ? <PreviewPanel detail={detail} meta={meta} busy={busy} run={run} /> : null}
      {tab === "source" ? <SourceRightsPanel detail={detail} meta={meta} busy={busy} run={run} /> : null}
      {tab === "review" ? <ReviewPanel detail={detail} meta={meta} busy={busy} run={run} /> : null}
      {tab === "history" ? <HistoryPanel detail={detail} meta={meta} busy={busy} run={run} /> : null}
    </div>
  );
}

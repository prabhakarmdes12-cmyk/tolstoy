import { useState } from "react";
import type { FormEvent } from "react";
import { getCoverArtwork, getDemo, getExperience } from "../lib/content";
import { editorApi, prettyBlocker } from "./editorApi";
import type { EditorMeta, ReviewResult, StoryDetail } from "./editorApi";

export type RunAction = (
  action: () => Promise<ReviewResult | void>,
  okText: string | ((result: ReviewResult | void) => string)
) => Promise<void>;

interface PanelProps {
  detail: StoryDetail;
  meta: EditorMeta | null;
  busy: boolean;
  run: RunAction;
}

function today() {
  return new Date().toISOString().slice(0, 10);
}

/* ------------------------------------------------------------------ Text */

export function TextPanel({ detail, busy, run }: PanelProps) {
  // Seeded at mount: the panel remounts whenever the tab reopens or a save
  // refreshes the story, so no effect is needed to keep the draft in sync.
  const [draft, setDraft] = useState(() => detail.record.text.approvedText || detail.displayText);
  const [note, setNote] = useState("");
  const [reviewer, setReviewer] = useState(() => detail.record.editorial.reviewedBy || "");

  const save = (event: FormEvent) => {
    event.preventDefault();
    void run(
      () => editorApi.saveText(detail.record.id, draft, note, reviewer),
      (result) =>
        result && "demoted" in result && result.demoted
          ? "Saved. The story returned to In Review so the change gets a fresh approval."
          : "Text saved with its reviewer record and a version snapshot."
    );
  };

  return (
    <form className="editor-panel" onSubmit={save}>
      <h2>Story text</h2>
      <p className="small">
        The preserved source is never overwritten. Your edits are stored as the approved editorial
        text, every save snapshots version history, and approvals reopen automatically so stale
        reviews cannot keep a changed story live.
      </p>
      <div className="field">
        <label htmlFor="editor-text">Editable story text</label>
        <textarea
          id="editor-text"
          className="editor-textarea"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          rows={16}
          required
        />
      </div>
      <div className="editor-form-row">
        <div className="field">
          <label htmlFor="editor-text-reviewer">Reviewed by</label>
          <input
            id="editor-text-reviewer"
            type="text"
            placeholder="Who is reviewing this text"
            value={reviewer}
            onChange={(event) => setReviewer(event.target.value)}
            required
          />
        </div>
        <div className="field">
          <label htmlFor="editor-text-note">Change note (optional)</label>
          <input
            id="editor-text-note"
            type="text"
            placeholder="What changed and why"
            value={note}
            onChange={(event) => setNote(event.target.value)}
          />
        </div>
      </div>
      <p className="small">
        Saving records the text as approved with your name and today’s date — the named-review
        evidence content validation requires. The public site only switches to this text once the
        full editorial review is approved.
      </p>
      <details className="editor-source-peek">
        <summary>Preserved source (read-only)</summary>
        <p className="small">
          {detail.record.text.sourceType} · status <code>{detail.record.text.status}</code>
        </p>
        <div className="editor-source-text">{detail.record.text.sourceText}</div>
      </details>
      <div className="btn-row">
        <button className="btn" type="submit" disabled={busy}>
          {busy ? "Saving…" : "Save text"}
        </button>
      </div>
    </form>
  );
}

/* --------------------------------------------------------------- Preview */

export function PreviewPanel({ detail }: PanelProps) {
  const record = detail.record;
  const cover = getCoverArtwork(record.id);
  const experience = getExperience(record.id);
  const demo = getDemo(record.id);
  const audioSrc = record.media.audio.src || "";
  const [speaking, setSpeaking] = useState(false);
  const speechAvailable = typeof window !== "undefined" && "speechSynthesis" in window;

  const speak = () => {
    if (!speechAvailable) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(detail.displayText.slice(0, 20_000));
    utterance.lang = record.language === "hi" ? "hi-IN" : "en-US";
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    window.speechSynthesis.speak(utterance);
    setSpeaking(true);
  };

  const stopSpeaking = () => {
    if (speechAvailable) window.speechSynthesis.cancel();
    setSpeaking(false);
  };

  return (
    <div className="editor-panel">
      <h2>Preview</h2>
      <div className="editor-preview-grid">
        <section className="card">
          <h3>Illustrations</h3>
          {cover ? (
            <figure className="editor-cover">
              <img src={cover.src} alt={cover.alt} />
              <figcaption className="small">
                Cover · {cover.status}
                {cover.publicationCleared ? " · cleared" : " · not cleared for publication"}
              </figcaption>
            </figure>
          ) : (
            <p className="small">No cover artwork is registered for this story yet.</p>
          )}
          {experience ? (
            <div className="editor-scenes">
              <h4>Pilot scenes</h4>
              <div className="editor-scene-grid">
                {experience.scenes.map((scene) => (
                  <figure key={scene.demoSceneIndex}>
                    <img src={scene.image.src} alt={scene.image.alt} />
                    <figcaption className="small">Scene {scene.demoSceneIndex + 1}</figcaption>
                  </figure>
                ))}
              </div>
              <p className="small">Experience status: {experience.status}</p>
            </div>
          ) : demo ? (
            <p className="small">Demo retelling status: {demo.status}</p>
          ) : null}
        </section>

        <section className="card">
          <h3>Narration</h3>
          <p className="small">
            Recorded audio status: <code>{record.media.audio.status}</code> — {record.media.audio.note}
          </p>
          {audioSrc ? <audio className="editor-audio" controls src={audioSrc} /> : null}
          <div className="btn-row">
            <button type="button" className="btn" onClick={speak} disabled={!speechAvailable || speaking}>
              {speaking ? "Listening…" : "Listen with device voice"}
            </button>
            <button type="button" className="btn btn-secondary" onClick={stopSpeaking} disabled={!speaking}>
              Stop
            </button>
          </div>
          {!speechAvailable ? (
            <p className="small">Device speech is not available in this browser.</p>
          ) : (
            <p className="small">Plays the text readers hear: the approved text when approved, otherwise the preserved source.</p>
          )}
        </section>
      </div>
    </div>
  );
}

/* --------------------------------------------------------- Source & Rights */

export function SourceRightsPanel({ detail, busy, run }: PanelProps) {
  const record = detail.record;
  const [rights, setRights] = useState(() => ({
    status: record.rights.status || "",
    publishCleared: record.rights.publishCleared === true,
    reviewedBy: record.rights.reviewedBy || "",
    reviewedAt: record.rights.reviewedAt || "",
    jurisdiction: record.rights.jurisdiction || "",
    clearanceBasis: record.rights.clearanceBasis || "",
    note: record.rights.note || "",
  }));
  const [source, setSource] = useState(() => ({
    origin: record.source.origin || "",
    licenseNote: record.source.licenseNote || "",
  }));

  const saveSource = (event: FormEvent) => {
    event.preventDefault();
    void run(
      () => editorApi.saveSource(record.id, source),
      "Source annotations saved with a version snapshot."
    );
  };

  const set = (key: keyof typeof rights) => (event: { target: { value: string; checked?: boolean } }) =>
    setRights((current) => ({
      ...current,
      [key]: key === "publishCleared" ? Boolean(event.target.checked) : event.target.value,
    }));

  const save = (event: FormEvent) => {
    event.preventDefault();
    void run(
      () => editorApi.saveRights(record.id, rights),
      (result) =>
        result && "autoUnpublished" in result && result.autoUnpublished
          ? "Rights saved. The story was unpublished automatically because clearance no longer holds."
          : "Rights information saved with a version snapshot."
    );
  };

  const sourceRows: Array<[string, string]> = [
    ["Source file", record.source.file],
    ["Printed pages", record.source.printedPageStart ? `${record.source.printedPageStart}–${record.source.printedPageEnd}` : "—"],
    ["PDF pages", (record.source.pdfPages || []).join(", ") || "—"],
    ["Digital origin", record.source.origin || "—"],
    ["License file", record.source.licenseFile || "—"],
    ["License origin", record.source.licenseOrigin || "—"],
    ["License note", record.source.licenseNote || "—"],
    ["Text status", record.text.status],
    ["Source type", record.text.sourceType],
  ];

  return (
    <div className="editor-panel editor-two-col">
      <section>
        <h2>Source provenance</h2>
        <p className="small">
          Structural provenance — file, pages, hashes, commit pins — is fixed at import so the
          chain of custody stays intact. Origin and license notes are editable and re-validated
          on every save.
        </p>
        <dl className="editor-facts">
          {sourceRows.map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
        <form className="editor-form" onSubmit={saveSource}>
          <div className="field">
            <label htmlFor="source-origin">Source origin (link or acquisition note)</label>
            <input
              id="source-origin"
              type="text"
              value={source.origin}
              onChange={(event) => setSource((current) => ({ ...current, origin: event.target.value }))}
              placeholder="Where this text came from"
            />
          </div>
          <div className="field">
            <label htmlFor="source-license-note">License note</label>
            <input
              id="source-license-note"
              type="text"
              value={source.licenseNote}
              onChange={(event) => setSource((current) => ({ ...current, licenseNote: event.target.value }))}
              placeholder="Non-clearance license context"
            />
          </div>
          <div className="btn-row">
            <button className="btn" type="submit" disabled={busy}>
              {busy ? "Saving…" : "Save source notes"}
            </button>
          </div>
        </form>
      </section>

      <section>
        <h2>Rights</h2>
        <p className="small">
          A hard gate: publishing stays blocked until rights clearance is complete and truthful.
          If a published story’s rights change, the editor unpublished it automatically.
        </p>
        <form className="editor-form" onSubmit={save}>
          <div className="field">
            <label htmlFor="rights-status">Rights status</label>
            <input id="rights-status" type="text" value={rights.status} onChange={set("status")} placeholder="e.g. rights_cleared" />
          </div>
          <label className="editor-check">
            <input
              type="checkbox"
              checked={rights.publishCleared}
              onChange={set("publishCleared")}
            />
            Publish cleared (I confirm the rights basis below)
          </label>
          <div className="field">
            <label htmlFor="rights-reviewed-by">Reviewed by</label>
            <input id="rights-reviewed-by" type="text" value={rights.reviewedBy} onChange={set("reviewedBy")} />
          </div>
          <div className="field">
            <label htmlFor="rights-reviewed-at">Reviewed date</label>
            <input id="rights-reviewed-at" type="date" value={rights.reviewedAt} onChange={set("reviewedAt")} />
          </div>
          <div className="field">
            <label htmlFor="rights-jurisdiction">Jurisdiction</label>
            <input id="rights-jurisdiction" type="text" value={rights.jurisdiction} onChange={set("jurisdiction")} />
          </div>
          <div className="field">
            <label htmlFor="rights-basis">Clearance basis</label>
            <input
              id="rights-basis"
              type="text"
              value={rights.clearanceBasis}
              onChange={set("clearanceBasis")}
              placeholder="License, permission, or public-domain basis"
            />
          </div>
          <div className="field">
            <label htmlFor="rights-note">Notes</label>
            <textarea id="rights-note" rows={4} value={rights.note} onChange={set("note")} />
          </div>
          <div className="btn-row">
            <button className="btn" type="submit" disabled={busy}>
              {busy ? "Saving…" : "Save rights"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}

/* ---------------------------------------------------------------- Review */

const EVENT_LABELS: Record<string, string> = {
  text_saved: "Text saved",
  source_saved: "Source annotations saved",
  rights_saved: "Rights saved",
  review_started: "Review started",
  review_saved: "Review progress saved",
  review_approved: "Review approved",
  published: "Published",
  unpublished: "Unpublished",
  auto_unpublished: "Auto-unpublished — clearance broken",
  version_restored: "Version restored",
};

export function ReviewPanel({ detail, meta, busy, run }: PanelProps) {
  const record = detail.record;
  const editorial = record.editorial;
  const state = detail.workflow.state;
  const [checklist, setChecklist] = useState<Record<string, boolean>>(() => ({ ...detail.workflow.checklist }));
  const [fields, setFields] = useState<Record<string, string | boolean>>(() => {
    // Unsaved review progress lives in the workflow sidecar and wins over the
    // canonical record until the review is approved.
    const draft = (detail.workflow.reviewDraft?.fields || {}) as Record<string, string | boolean>;
    return {
      reviewedBy: draft.reviewedBy ?? editorial.reviewedBy ?? "",
      reviewedAt: draft.reviewedAt ?? editorial.reviewedAt ?? today(),
      publishReady: draft.publishReady ?? editorial.publishReady === true,
      textStatus: draft.textStatus ?? record.text.status,
      approvedText: draft.approvedText ?? record.text.approvedText ?? detail.displayText,
      ageGuidanceApproved: draft.ageGuidanceApproved ?? editorial.ageGuidanceApproved === true,
      ageMin: draft.ageMin ?? (record.ageRange ? String(record.ageRange.min) : ""),
      ageMax: draft.ageMax ?? (record.ageRange ? String(record.ageRange.max) : ""),
      ageNote: draft.ageNote ?? (record.ageRange ? record.ageRange.note : ""),
      sensitivityReviewedBy: draft.sensitivityReviewedBy ?? editorial.sensitivityReviewedBy ?? "",
      sensitivityReviewedAt: draft.sensitivityReviewedAt ?? editorial.sensitivityReviewedAt ?? "",
      literaryReviewedBy: draft.literaryReviewedBy ?? editorial.literaryReviewedBy ?? "",
      literaryReviewedAt: draft.literaryReviewedAt ?? editorial.literaryReviewedAt ?? "",
      culturalReviewedBy: draft.culturalReviewedBy ?? editorial.culturalReviewedBy ?? "",
      culturalReviewedAt: draft.culturalReviewedAt ?? editorial.culturalReviewedAt ?? "",
    };
  });

  const setField = (key: string) => (event: { target: { value: string; checked?: boolean; type?: string } }) =>
    setFields((current) => ({
      ...current,
      [key]: event.target.type === "checkbox" ? Boolean(event.target.checked) : event.target.value,
    }));

  const toggleCheck = (id: string) =>
    setChecklist((current) => ({ ...current, [id]: !current[id] }));

  const saveReview = (approve: boolean) => (event: FormEvent) => {
    event.preventDefault();
    void run(
      () =>
        editorApi.recordReview(record.id, {
          checklist,
          fields: {
            ...fields,
            ageMin: fields.ageMin === "" ? undefined : Number(fields.ageMin),
            ageMax: fields.ageMax === "" ? undefined : Number(fields.ageMax),
          },
          approve,
        }),
      (result) => {
        if (!result) return "Review saved.";
        if ("state" in result && result.state === "approved") return "Review approved — the story is now Approved.";
        return "Review progress saved. The story stays In Review until every item is checked and the review details are complete.";
      }
    );
  };

  const gateRows: Array<[string, boolean | null]> = [
    ["Editorial approval", detail.gates.editorial],
    ["Rights clearance", detail.gates.rights],
    ["Cleared narration", detail.gates.audio],
    ["Cleared illustrations", detail.gates.illustrations],
    ...(detail.gates.demo !== null ? [["Selected demo adaptation", detail.gates.demo] as [string, boolean]] : []),
    ...(detail.gates.experience !== null ? [["Selected experience", detail.gates.experience] as [string, boolean]] : []),
  ];

  return (
    <div className="editor-panel editor-two-col">
      <section>
        <h2>Review checklist</h2>
        <p className="small">
          Six honest checks. They record your review; the clearance gates on the right decide
          whether publishing is possible — the checklist can never override them.
        </p>
        {(meta?.checklist || []).map((item) => (
          <label key={item.id} className="editor-checklist-row">
            <input
              type="checkbox"
              checked={Boolean(checklist[item.id])}
              onChange={() => toggleCheck(item.id)}
            />
            <span>
              <strong>{item.label}</strong>
              <span className="small">{item.help}</span>
            </span>
          </label>
        ))}

        <h3>Review record</h3>
        <div className="editor-form">
          <div className="field">
            <label htmlFor="reviewed-by">Reviewed by</label>
            <input id="reviewed-by" type="text" value={String(fields.reviewedBy ?? "")} onChange={setField("reviewedBy")} />
          </div>
          <div className="field">
            <label htmlFor="reviewed-at">Review date</label>
            <input id="reviewed-at" type="date" value={String(fields.reviewedAt ?? "")} onChange={setField("reviewedAt")} />
          </div>
          <label className="editor-check">
            <input type="checkbox" checked={Boolean(fields.publishReady)} onChange={setField("publishReady")} />
            Editorial publish-ready
          </label>
          <div className="field">
            <label htmlFor="text-status">Text status</label>
            <select id="text-status" value={String(fields.textStatus ?? "")} onChange={setField("textStatus")}>
              {(meta?.textStatuses || []).map((status) => (
                <option key={status} value={status}>{status}</option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="approved-text">Approved text (as reviewed)</label>
            <textarea
              id="approved-text"
              className="editor-textarea"
              rows={8}
              value={String(fields.approvedText ?? "")}
              onChange={setField("approvedText")}
            />
          </div>
          <label className="editor-check">
            <input
              type="checkbox"
              checked={Boolean(fields.ageGuidanceApproved)}
              onChange={setField("ageGuidanceApproved")}
            />
            Age guidance approved
          </label>
          <div className="editor-form-row">
            <div className="field">
              <label htmlFor="age-min">Age min</label>
              <input id="age-min" type="number" min={1} value={String(fields.ageMin ?? "")} onChange={setField("ageMin")} />
            </div>
            <div className="field">
              <label htmlFor="age-max">Age max</label>
              <input id="age-max" type="number" min={1} value={String(fields.ageMax ?? "")} onChange={setField("ageMax")} />
            </div>
          </div>
          <div className="field">
            <label htmlFor="age-note">Age guidance note</label>
            <input id="age-note" type="text" value={String(fields.ageNote ?? "")} onChange={setField("ageNote")} />
          </div>
          <div className="editor-form-row">
            <div className="field">
              <label htmlFor="sensitivity-by">Sensitivity reviewed by</label>
              <input id="sensitivity-by" type="text" value={String(fields.sensitivityReviewedBy ?? "")} onChange={setField("sensitivityReviewedBy")} />
            </div>
            <div className="field">
              <label htmlFor="sensitivity-at">Date</label>
              <input id="sensitivity-at" type="date" value={String(fields.sensitivityReviewedAt ?? "")} onChange={setField("sensitivityReviewedAt")} />
            </div>
          </div>
          {detail.requirements.literaryReviewRequired ? (
            <div className="editor-form-row">
              <div className="field">
                <label htmlFor="literary-by">Literary review by (required)</label>
                <input id="literary-by" type="text" value={String(fields.literaryReviewedBy ?? "")} onChange={setField("literaryReviewedBy")} />
              </div>
              <div className="field">
                <label htmlFor="literary-at">Date</label>
                <input id="literary-at" type="date" value={String(fields.literaryReviewedAt ?? "")} onChange={setField("literaryReviewedAt")} />
              </div>
            </div>
          ) : null}
          {detail.requirements.culturalReviewRequired ? (
            <div className="editor-form-row">
              <div className="field">
                <label htmlFor="cultural-by">Cultural review by (required)</label>
                <input id="cultural-by" type="text" value={String(fields.culturalReviewedBy ?? "")} onChange={setField("culturalReviewedBy")} />
              </div>
              <div className="field">
                <label htmlFor="cultural-at">Date</label>
                <input id="cultural-at" type="date" value={String(fields.culturalReviewedAt ?? "")} onChange={setField("culturalReviewedAt")} />
              </div>
            </div>
          ) : null}
        </div>

        <div className="btn-row">
          {(state === "draft" || state === "unpublished") ? (
            <button
              type="button"
              className="btn btn-secondary"
              disabled={busy}
              onClick={() => void run(() => editorApi.startReview(record.id), "Review started — the story is now In Review.")}
            >
              Start review
            </button>
          ) : null}
          <button type="button" className="btn btn-secondary" disabled={busy} onClick={saveReview(false)}>
            Save review progress
          </button>
          <button type="button" className="btn" disabled={busy} onClick={saveReview(true)}>
            Approve story
          </button>
        </div>
        {detail.editorialGaps.length && state !== "approved" ? (
          <p className="small editor-gaps">
            Still needed for approval: {detail.editorialGaps.join(" ")}
          </p>
        ) : null}
      </section>

      <section>
        <h2>Publishing</h2>
        <p className="small">
          State: <span className={`chip chip-${state}`}>{detail.workflow.stateLabel}</span>
          {state === "published" ? " · live on the site" : ""}
        </p>
        <ul className="editor-gates">
          {gateRows.map(([label, ok]) => (
            <li key={label} className={ok ? "gate-pass" : "gate-fail"}>
              <span aria-hidden="true">{ok ? "✓" : "✗"}</span> {label}
              <span className="small">{ok ? " passes" : " missing"}</span>
            </li>
          ))}
        </ul>
        {detail.blockers.length ? (
          <div className="editor-blocker-list" role="status">
            <strong>Publish blockers</strong>
            <ul>
              {detail.blockers.map((blocker) => (
                <li key={blocker}>{prettyBlocker(blocker)}</li>
              ))}
            </ul>
          </div>
        ) : (
          <p className="small" role="status">Every clearance gate passes for this story.</p>
        )}

        <div className="btn-row">
          {state === "published" ? (
            <button
              type="button"
              className="btn btn-secondary"
              disabled={busy}
              onClick={() => void run(() => editorApi.unpublish(record.id), "Unpublished. The story left the live state.")}
            >
              Unpublish story
            </button>
          ) : (
            <button
              type="button"
              className="btn"
              disabled={busy || state !== "approved" || !detail.gates.publicationReady}
              onClick={() => void run(() => editorApi.publish(record.id), "Published. The story now shows as live.")}
            >
              Publish story
            </button>
          )}
        </div>
        {state !== "published" && state !== "approved" ? (
          <p className="small">Publishing unlocks after the story reaches Approved with every gate passing.</p>
        ) : null}
        {state === "approved" && !detail.gates.publicationReady ? (
          <p className="small">Approved, but not publishable yet — clear the blockers listed above first.</p>
        ) : null}
      </section>
    </div>
  );
}

/* --------------------------------------------------------------- History */

export function HistoryPanel({ detail, busy, run }: PanelProps) {
  const [viewing, setViewing] = useState<{ n: number; text: string } | null>(null);
  const [armed, setArmed] = useState<number | null>(null);

  const openVersion = (n: number) => {
    setArmed(null);
    editorApi
      .version(detail.record.id, n)
      .then((version) => setViewing({ n, text: version.record.text.approvedText || version.record.text.sourceText }))
      .catch(() => setViewing(null));
  };

  return (
    <div className="editor-panel editor-two-col">
      <section>
        <h2>Version history</h2>
        <p className="small">
          Every save stores the previous record internally. Restoring is a reviewed action: it
          snapshots the current state first and reopens approvals.
        </p>
        <ul className="editor-versions">
          {detail.versions.length === 0 ? (
            <li className="small">No saved versions yet.</li>
          ) : (
            [...detail.versions].reverse().map((version) => (
              <li key={version.n}>
                <span className="editor-version-meta">
                  <strong>v{version.n}</strong> · {new Date(version.at).toLocaleString()} · {version.kind}
                </span>
                {version.note ? <span className="small">{version.note}</span> : null}
                <button type="button" className="btn btn-secondary btn-small" onClick={() => openVersion(version.n)}>
                  View
                </button>
              </li>
            ))
          )}
        </ul>
        {viewing ? (
          <div className="editor-version-view" role="region" aria-label={`Version ${viewing.n}`}>
            <div className="editor-version-head">
              <strong>Version {viewing.n}</strong>
              <button type="button" className="btn btn-secondary btn-small" onClick={() => setViewing(null)}>
                Close
              </button>
            </div>
            <div className="editor-source-text">{viewing.text}</div>
            <div className="btn-row">
              {armed === viewing.n ? (
                <button
                  type="button"
                  className="btn"
                  disabled={busy}
                  onClick={() => {
                    void run(() => editorApi.restore(detail.record.id, viewing.n), `Version ${viewing.n} restored.`).then(() => {
                      setViewing(null);
                      setArmed(null);
                    });
                  }}
                >
                  Confirm restore of v{viewing.n}
                </button>
              ) : (
                <button type="button" className="btn btn-secondary" onClick={() => setArmed(viewing.n)}>
                  Restore this version…
                </button>
              )}
            </div>
          </div>
        ) : null}
      </section>

      <section>
        <h2>Activity log</h2>
        <p className="small">Reviews, saves, and publishing decisions — kept internally as evidence.</p>
        <ul className="editor-history">
          {detail.history.length === 0 ? (
            <li className="small">No activity yet.</li>
          ) : (
            detail.history.map((event, index) => (
              <li key={`${event.at}-${index}`}>
                <span className="editor-version-meta">
                  <strong>{EVENT_LABELS[event.event] || event.event}</strong> · {new Date(event.at).toLocaleString()}
                </span>
                {event.note ? <span className="small">{event.note}</span> : null}
              </li>
            ))
          )}
        </ul>
      </section>
    </div>
  );
}

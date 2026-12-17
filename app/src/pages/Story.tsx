import { useParams, Link } from "react-router-dom";
import { getStory, getDemo } from "../lib/content";
import { DemoExperience } from "../components/DemoExperience";
import { Notice } from "../components/StoryCard";
import { NarrationPlayer } from "../components/NarrationPlayer";

function splitScenes(text: string): string[] {
  const paras = text.split(/\n\s*\n/).map(s => s.replace(/\s+/g," ").trim()).filter(Boolean);
  if (paras.length >= 2) return paras.slice(0, 6);
  const sentences = text.replace(/\s+/g," ").match(/[^.!?।]+[.!?।]?/g)?.map(s=>s.trim()).filter(Boolean) || [text];
  const chunks: string[] = [];
  for (let i=0;i<sentences.length;i+=2) chunks.push(sentences.slice(i,i+2).join(" "));
  return chunks.filter(Boolean).slice(0,6);
}

export function StoryPage() {
  const { id = "" } = useParams();
  const story = getStory(id);
  const demo = getDemo(id);
  if (!story) {
    return <section className="section"><div className="shell"><h1>Story not found</h1><p>This story ID is not in the catalog.</p><Link className="btn" to="/stories">Back to stories</Link></div></section>;
  }
  const scenes = splitScenes(story.text.ocrDraft);

  return (
    <section className="section">
      <div className="shell">
        <p><Link to="/stories">← All stories</Link></p>
        <div className="section-head">
          <div>
            <span className="eyebrow">{story.collection}</span>
            <h1 style={{fontSize:"clamp(1.8rem,4vw,2.8rem)"}}>{story.title.display}</h1>
            <div className="card-meta">
              <span className="pill">{story.language==="hi"?"Hindi":"English"}</span>
              <span className="pill">{story.theme}</span>
              <span className="pill">{story.readingMinutesEstimate} min</span>
              {demo ? <span className="pill pill-forest">Demo experience</span> : <span className="pill pill-gold">OCR draft / not reviewed</span>}
            </div>
          </div>
        </div>

        <div className="reader-layout">
          <div className="reader-panel">
            <NarrationPlayer
              text={demo ? demo.scenes.join("\n\n") : story.text.ocrDraft}
              lang={story.language}
              label={demo ? "Listen to the demo retelling" : "Listen to the draft (OCR)"}
            />
            {demo ? (
              <DemoExperience demo={demo} />
            ) : (
              <>
                <Notice kind="warn">
                  <strong>Unverified OCR draft.</strong> This text was extracted by OCR and has not been proofread or approved for publication. It may contain errors, missing words, or wrong punctuation. It is shown here only for editorial preparation.
                </Notice>
                <h2 style={{marginTop:20}}>Guided reading (draft)</h2>
                <p className="small">Read the real OCR draft in small parts. Then use the reflection prompt. This is a reading aid, not an approved children's edition.</p>
                {scenes.map((t,i)=>(
                  <div className="scene-card" key={i}>
                    <div className="scene-num">Part {i+1}</div>
                    <p className="scene-text" style={{fontSize:"1.05rem"}}>{t}</p>
                  </div>
                ))}
                <div className="card" style={{marginTop:16}}>
                  <h3>Reflect together</h3>
                  <p><strong>Theme:</strong> {story.theme}</p>
                  <p>What happened in this story? What choice did the character make? What would you do?</p>
                  <p className="small">Parent/teacher note: review this draft before reading aloud to young children. Some tales in the collection may contain upsetting events.</p>
                </div>
                <details style={{marginTop:20}}>
                  <summary style={{cursor:"pointer", fontWeight:600, color:"var(--forest)"}}>Show full OCR draft (source text)</summary>
                  <div className="notice ocr-disclaimer" style={{marginTop:12}}><strong>Source OCR draft — not approved.</strong> Language: {story.language==="hi"?"Hindi":"English"}. Editorial status: {story.editorial.status}. Rights status: {story.rights.status}.</div>
                  <div className="ocr-text">{story.text.ocrDraft}</div>
                </details>
              </>
            )}
          </div>

          <aside className="card" aria-label="Story details">
            <h2 style={{fontSize:"1.2rem"}}>Story details</h2>
            <ul className="meta-list">
              <li><strong>ID</strong>{story.id}</li>
              <li><strong>Author / credit</strong>{story.author}</li>
              <li><strong>Language</strong>{story.language === "hi" ? "Hindi" : "English"}</li>
              <li><strong>Theme (suggested)</strong>{story.theme}</li>
              <li><strong>Source</strong>{story.source.file}, printed p. {story.source.printedPageStart}{story.source.printedPageEnd!==story.source.printedPageStart?`–${story.source.printedPageEnd}`:""} (PDF p. {story.source.pdfPages.join(", ")})</li>
              <li><strong>Editorial status</strong>{story.editorial.status}</li>
              <li><strong>Rights status</strong>{story.rights.status}</li>
              <li><strong>Publication</strong>{story.editorial.publishReady ? "Approved" : "Not approved / not cleared"}</li>
              <li><strong>Audio</strong>{story.media.audio.status.replace(/_/g," ")} — {story.media.audio.note}. Device read-aloud is available on this page when supported.</li>
              <li><strong>Illustrations</strong>{story.media.illustrations.status.replace(/_/g," ")} — {story.media.illustrations.note}</li>
            </ul>
            <div className="notice notice-warn" style={{marginTop:16}}>
              Rights reminder: original Tolstoy texts may be public domain, but this translation/edition/illustrations are not rights-cleared for publication here.
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
}

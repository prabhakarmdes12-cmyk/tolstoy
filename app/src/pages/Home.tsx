import { Link } from "react-router-dom";
import { stories, stats } from "../lib/content";
import { StoryCard } from "../components/StoryCard";

export function Home() {
  const s = stats();
  const featured = ["TOL-027","TOL-034","TOL-076"].map(id => stories.find(x=>x.id===id)).filter(Boolean) as typeof stories;
  return (
    <>
      <section className="hero">
        <div className="shell hero-grid">
          <div>
            <span className="eyebrow">A reading garden for children</span>
            <h1>Tolstoy’s Story Garden</h1>
            <p className="lead">Short moral stories for gentle reading and read-aloud time. Includes the Tolstoy collection (cataloged with rights/review status) plus 120 public-domain world fables for seamless listening across the library.</p>
            <div className="btn-row">
              <Link className="btn" to="/stories">Explore the stories</Link>
              <Link className="btn btn-secondary" to="/stories?demo=1">Try demo experiences</Link>
            </div>
            <div className="stat-row" aria-label="Collection status">
              <div className="stat"><span className="stat-num">{s.total}</span><span className="stat-label">Stories available</span></div>
              <div className="stat"><span className="stat-num">{s.demo}</span><span className="stat-label">Demo experiences</span></div>
              <div className="stat"><span className="stat-num">{s.approved}</span><span className="stat-label">Approved for publish</span></div>
            </div>
          </div>
          <div className="hero-note">
            <h2 style={{fontSize:"1.25rem"}}>Built with care</h2>
            <p>Tolstoy originals are public domain, but this edition’s translation/scans/illustrations are not rights-cleared. OCR drafts are shown only as unverified source material. World fables are public-domain imports. No accounts, no ads, no tracking.</p>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="shell">
          <div className="section-head">
            <div>
              <span className="eyebrow">Start here</span>
              <h2>Demo story experiences</h2>
              <p>Three complete, child-friendly editorial demo scripts with scene-by-scene reading, a question, and a small activity. Clearly labeled as demo adaptations — not verified translations.</p>
            </div>
          </div>
          <div className="grid-3">
            {featured.map(story => <StoryCard key={story.id} story={story} />)}
          </div>
        </div>
      </section>

      <section className="section section-alt">
        <div className="shell grid-3">
          <div className="card">
            <h3>Listen seamlessly</h3>
            <p>Press Play on any story and keep listening while you browse. Device read-aloud works across the whole library (voice availability depends on your device).</p>
          </div>
          <div className="card">
            <h3>Honest content status</h3>
            <p>Every story shows whether it is a draft, imported, in review, or approved. Unavailable media is never faked.</p>
          </div>
          <div className="card">
            <h3>Growing library</h3>
            <p>A data-driven engine supports the full catalog and world-fable collection without per-story hardcoded pages.</p>
          </div>
        </div>
      </section>
    </>
  );
}

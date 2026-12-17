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
            <p className="lead">Short stories from the Leo Tolstoy collection, prepared for gentle reading, reflection, and read-aloud time. This is a careful work-in-progress: stories are cataloged and transparent about review status before publication.</p>
            <div className="btn-row">
              <Link className="btn" to="/stories">Explore the stories</Link>
              <Link className="btn btn-secondary" to="/stories?demo=1">Try demo experiences</Link>
            </div>
            <div className="stat-row" aria-label="Collection status">
              <div className="stat"><span className="stat-num">{s.total}</span><span className="stat-label">Stories cataloged</span></div>
              <div className="stat"><span className="stat-num">{s.demo}</span><span className="stat-label">Demo experiences</span></div>
              <div className="stat"><span className="stat-num">{s.approved}</span><span className="stat-label">Approved for publish</span></div>
            </div>
          </div>
          <div className="hero-note">
            <h2 style={{fontSize:"1.25rem"}}>Built with care</h2>
            <p>Original Tolstoy texts are public domain, but this edition’s translation, scans, and illustrations are not rights-cleared here. OCR drafts are shown only as unverified source material. No accounts, no ads, no tracking.</p>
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
            <h3>Read together</h3>
            <p>Large, calm text and simple navigation designed for a child and grown-up to share.</p>
          </div>
          <div className="card">
            <h3>Honest content status</h3>
            <p>Every story shows whether it is a draft, in review, or approved. Unavailable media is never faked.</p>
          </div>
          <div className="card">
            <h3>Growing library</h3>
            <p>A data-driven story engine supports the full 104-story collection as each story is reviewed and cleared.</p>
          </div>
        </div>
      </section>
    </>
  );
}

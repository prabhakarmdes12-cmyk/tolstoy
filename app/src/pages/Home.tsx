import { Link } from "react-router-dom";
import { stories, stats, experiences, getStory, hasExperienceClearance, LANGUAGES } from "../lib/content";
import { StoryCard } from "../components/StoryCard";
import { StoryArtwork } from "../components/StoryCover";

export function Home() {
  const current = stats();
  const featured = experiences.flatMap((experience) => {
    const story = getStory(experience.storyId);
    return story ? [story] : [];
  });
  const heroStory = featured[0] ?? stories[0];
  const heroExperience = experiences.find((experience) => experience.storyId === heroStory.id);
  const heroCleared = hasExperienceClearance(heroExperience);
  const draftExperienceCount = experiences.filter((experience) => !hasExperienceClearance(experience)).length;
  const globalCandidateCount = stories.filter((story) => story.collection === "World Story Pilot").length;

  return (
    <>
      <section className="hero">
        <div className="shell hero-grid">
          <div>
            <span className="eyebrow">Classic tales for curious children</span>
            <h1>Story Garden</h1>
            <p className="lead">Read, listen, and talk about classic fables—at your own pace, in Hindi or English.</p>
            <div className="btn-row">
              <Link className="btn" to="/stories">Browse stories</Link>
              <Link className="btn btn-secondary" to={`/stories/${heroStory.id}`}>{heroExperience ? "Open the illustrated pilot" : "Start reading"}</Link>
            </div>
            <div className="stat-row" role="group" aria-label="Collection summary">
              <div className="stat"><span className="stat-num">{current.total}</span><span className="stat-label">Story records</span></div>
              <div className="stat"><span className="stat-num">{LANGUAGES.length}</span><span className="stat-label">Languages</span></div>
              <div className="stat"><span className="stat-num">{current.illustratedPrototypes}</span><span className="stat-label">Illustrated pilots</span></div>
            </div>
            <p className="small hero-status">Development preview · {globalCandidateCount} provisional global sourcing candidates · {current.approved} approved · {current.rightsCleared} rights-cleared · {current.published} published</p>
          </div>
          <div className="hero-stack">
            <div className="hero-visual">
              <StoryArtwork story={heroStory} eager />
              <div className="hero-visual-caption">
                <span>{heroCleared ? "Illustrated experience" : "Illustrated draft · synthetic voice"}</span>
                <strong>{heroStory.title.display}</strong>
                <small>{heroExperience?.scenes.length ?? 0} scenes · read, listen, play</small>
              </div>
            </div>
            <div className="hero-note">
              <p><strong>{draftExperienceCount} pilot{draftExperienceCount === 1 ? "" : "s"} still in review.</strong> Draft art and synthetic narration are labeled. No accounts, ads, or tracking. <Link to="/about">Source and rights notes</Link>.</p>
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="shell">
          <div className="section-head">
            <div>
              <span className="eyebrow">Step inside a story</span>
              <h2>Illustrated pilots</h2>
              <p>Three fables with scene art, synthetic narration, activities, and conversation prompts. {draftExperienceCount} of {experiences.length} remain uncleared editorial drafts.</p>
            </div>
          </div>
          <div className="grid-3">
            {featured.map((story) => <StoryCard key={story.id} story={story} />)}
          </div>
        </div>
      </section>

      <section className="section section-alt">
        <div className="shell grid-3">
          <div className="card">
            <h3>Read at your pace</h3>
            <p>Choose a voice and speed, replay a sentence, use keyboard shortcuts, or set a sleep timer. Preferences stay on this device.</p>
          </div>
          <div className="card">
            <h3>Play with the story</h3>
            <p>Sequence pictures, solve a small activity, and imagine another ending. No points, streaks, or automatic advance.</p>
          </div>
          <div className="card">
            <h3>Know the source</h3>
            <p>Source text, adaptations, artwork, and recordings have separate review labels. <Link to="/about">See how clearance works</Link>.</p>
          </div>
        </div>
      </section>
    </>
  );
}

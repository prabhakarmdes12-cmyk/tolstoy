import { Link } from "react-router-dom";
import { stories, experiences, getStory, languageLabel } from "../lib/content";
import { usePlaybackQueue } from "../lib/playbackQueueContext";
import { PlayIcon } from "../components/ControlIcons";
import { StoryCard } from "../components/StoryCard";
import { StoryArtwork } from "../components/StoryCover";
import { StoryLink } from "../components/StoryLink";

export function Home() {
  const queue = usePlaybackQueue();
  const featured = experiences.flatMap((experience) => {
    const story = getStory(experience.storyId);
    return story ? [story] : [];
  });
  const heroStory = stories.find((story) => story.featured) ?? stories[0];

  return (
    <div className="home-page">
      <section className="home-hero">
        <div className="home-hero-art" aria-hidden="true">
          <StoryArtwork story={heroStory} eager decorative />
        </div>
        <div className="home-hero-scrim" aria-hidden="true" />
        <div className="shell home-hero-content">
          <span className="eyebrow">Story Garden · Stories worth passing on</span>
          <h1 lang={heroStory.language}>{heroStory.title.display}</h1>
          <p className="lead">{heroStory.theme} · {languageLabel(heroStory.language)} · {heroStory.readingMinutesEstimate} min</p>
          <div className="btn-row">
            {queue ? (
              <button className="btn hero-play" type="button" onClick={() => queue.start(heroStory.id)}><PlayIcon />Play all</button>
            ) : (
              <StoryLink className="btn hero-play" storyId={heroStory.id}>Open story</StoryLink>
            )}
            <Link className="btn btn-secondary" to="/stories">Explore stories</Link>
          </div>
          <p className="hero-honesty">Preview · draft artwork and narration are labeled</p>
        </div>
        <span className="home-scroll-cue" aria-hidden="true">Scroll to wander ↓</span>
      </section>

      <section className="section home-featured">
        <div className="shell">
          <div className="section-head">
            <div>
              <span className="eyebrow">Step inside a story</span>
              <h2>Illustrated stories</h2>
              <p>Scene art, narration, and room to imagine.</p>
            </div>
            <Link className="text-link" to="/stories">View the collection →</Link>
          </div>
          <div className="grid-3">
            {featured.map((story) => <StoryCard key={story.id} story={story} />)}
          </div>
        </div>
      </section>

      <section className="section section-alt home-invitation">
        <div className="shell">
          <span className="eyebrow">Read · Listen · Imagine</span>
          <h2>One story can change the shape of a day.</h2>
          <Link className="text-link" to="/stories">Find your next story →</Link>
        </div>
      </section>
    </div>
  );
}

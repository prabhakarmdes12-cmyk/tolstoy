import { Link } from "react-router-dom";
import { stories, stats, experiences, coverArtwork, hasExperienceClearance } from "../lib/content";

export function About() {
  const current = stats();
  const tolstoyCollectionCount = stories.filter((story) => story.id.startsWith("TOL-")).length;
  const worldCount = stories.filter((story) => story.collection === "World Fables").length;
  const globalCandidateCount = stories.filter((story) => story.collection === "World Story Pilot").length;
  const sourcePackageCount = current.total - worldCount - globalCandidateCount;
  const clearedExperienceCount = experiences.filter(hasExperienceClearance).length;
  const draftExperienceCount = experiences.length - clearedExperienceCount;
  const coverCoverageComplete = coverArtwork.length === current.total;
  const uncoveredCoverCount = Math.max(0, current.total - coverArtwork.length);

  return (
    <section className="section about-page">
      <div className="shell">
        <div className="about-intro">
          <span className="eyebrow">About Story Garden</span>
          <h1>Stories worth passing on.</h1>
          <p className="lead">A quiet place to read, listen, and talk about the tales that stay with us.</p>
          <p>No accounts, no ads, no tracking. Just a story and room to imagine.</p>
          <p className="about-preview">Development preview · draft media is labeled</p>
          <Link className="btn" to="/stories">Explore stories</Link>
        </div>

        <details id="notes" className="about-notes">
          <summary>Sources, rights &amp; review notes</summary>
          <div className="prose about-detail-content">
            <h2>What is here</h2>
            <p>Story Garden is a development preview for reading classic fables and provisional world-story candidates in Hindi and English. Source preservation, literary and cultural review, rights clearance, and publication are separate steps.</p>
            <ul>
              <li><strong>{current.total} story records:</strong> {sourcePackageCount} from the supplied package ({tolstoyCollectionCount} Hindi Tolstoy-collection records and Yuri Averenkov’s <strong>YAV-001</strong>), {worldCount} world-fable imports, and {globalCandidateCount} provisional global-story sourcing candidates. The candidates are not finalized as a literary pilot and are not represented as native-language editions.</li>
              <li><strong>{current.demo} demo adaptations</strong> and {current.illustratedPrototypes} illustrated listening pilots. {draftExperienceCount} experiences remain uncleared drafts; {clearedExperienceCount} have recorded experience-clearance evidence.</li>
              <li><strong>{coverArtwork.length} generated cover drafts</strong> registered across {current.total} records, with source backups and separate review metadata. {coverCoverageComplete ? "Technical file coverage is complete" : `${uncoveredCoverCount} records still need registered artwork`}; human art, alt-text, and rights review remains pending.</li>
              <li><strong>{current.approved} approved, {current.rightsCleared} rights-cleared, and {current.published} published stories.</strong> Catalog and artwork counts are not publication metrics.</li>
            </ul>

            <h2>Reading and listening</h2>
            <p>The browser reader offers voice and speed controls, sentence replay and navigation, text highlighting, keyboard shortcuts, a sleep timer, and locally saved preferences. It uses device speech synthesis, not a recorded narrator. The three pilots use labeled synthetic clips and AI-generated draft art; no recorded-narration pilot has been produced yet.</p>
            <p>Reader preferences stay in this browser. Reflection notes last only while their page is open. Continuous playback starts only from Play all and stops when you navigate away.</p>

            <h2>Source and rights</h2>
            <p>Preserved source material is stored as <code>sourceText</code>. Approved editorial text is separate and requires named human review. OCR can contain substitutions, missing words, and punctuation errors. Demo adaptations and imagined endings are new editorial drafts, not verified translations or original fable text.</p>
            <div className="notice notice-warn">
              <p><strong>Rights review is still required.</strong> Historical or traditional authorship does not clear a particular translation, transcription, edition, illustration, or recording. The supplied Hindi edition, the English translation’s copyright notice, and each import’s wording and origin need provenance, license, and jurisdiction review. Standard Ebooks license files are preserved for the global candidates, including their believed-US-public-domain and CC0-contributor statements; those statements are not named clearance for this project, every jurisdiction, or new media. This is not legal advice; do not publicly deploy previews until the applicable gates are complete.</p>
            </div>

            <h2>Children, access, and quality review</h2>
            <p>Some tales depict cruelty, death, or despair. Numeric age ranges are suggestions until named editorial and sensitivity reviewers approve them; the new global candidates have no numeric range until assessment. Their literary quality, cultural suitability, historical wording, religious material, and age appropriateness require named specialist and relevant community review. A catalog count or a “free stories” sourcing lead is not evidence of quality or clearance. Keyboard focus, semantic labels, mobile layouts, transcripts, and reduced-motion styles are starting points—not a claim of accessibility conformance. Real-browser listening, pronunciation, visual quality, and recorded-narration review remain pending.</p>
            <p><Link to="/stories">Browse the collection</Link> · <Link to="/stories?demo=1">Open the illustrated stories</Link></p>
          </div>
        </details>
      </div>
    </section>
  );
}

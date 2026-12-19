import { useParams, Link } from "react-router-dom";
import {
  getStory,
  getDemo,
  getExperience,
  getCoverArtwork,
  hasEditorialApproval,
  hasRightsClearance,
  hasDemoClearance,
  hasExperienceClearance,
  hasCoverClearance,
  isPublished,
} from "../lib/content";
import { DemoExperience } from "../components/DemoExperience";
import { Notice } from "../components/StoryCard";
import { NarrationPlayer } from "../components/NarrationPlayer";
import { StoryArtwork } from "../components/StoryCover";

export function StoryPage() {
  const { id = "" } = useParams();
  const story = getStory(id);
  const demo = getDemo(id);
  const experience = getExperience(id);

  if (!story) {
    return (
      <section className="section">
        <div className="shell">
          <h1>Story not found</h1>
          <p>This story ID is not in the catalog.</p>
          <Link className="btn" to="/stories">Back to stories</Link>
        </div>
      </section>
    );
  }

  const isOcr = story.text.sourceType === "ocr_transcription";
  const editoriallyApproved = hasEditorialApproval(story);
  const rightsCleared = hasRightsClearance(story);
  const published = isPublished(story);
  const demoCleared = hasDemoClearance(demo);
  const experienceCleared = hasExperienceClearance(experience);
  const generatedCover = getCoverArtwork(story.id);
  const coverCleared = hasCoverClearance(generatedCover);
  const statusLabel = published
    ? "Published"
    : experience
      ? (experienceCleared ? "Experience cleared · story release pending" : "Illustrated prototype · not cleared")
      : demo
        ? (demoCleared ? "Adaptation cleared · story release pending" : "Demo prototype · not cleared")
        : editoriallyApproved
          ? "Editorially approved · release pending"
          : isOcr
            ? "OCR draft · review required"
            : "Imported text · review required";
  const coverCaption = experience
    ? "Pilot scene art · see the experience credits and review status below."
    : generatedCover
      ? (coverCleared ? "Generated cover · clearance recorded; canonical story gates still apply." : "Generated cover draft · unreviewed and not publication-cleared.")
      : "Placeholder cover · generated artwork is not yet available.";

  return (
    <section className="section">
      <div className="shell">
        <p><Link to="/stories">← All stories</Link></p>
        <div className="section-head">
          <div>
            <span className="eyebrow">{story.collection}</span>
            <h1 className="story-title" lang={story.language}>{story.title.display}</h1>
            <div className="card-meta">
              <span className="pill">{story.language === "hi" ? "Hindi" : "English"}</span>
              <span className="pill">{story.theme}</span>
              <span className="pill">{story.readingMinutesEstimate} min</span>
              <span className={`pill ${published ? "pill-forest" : "pill-gold"}`}>{statusLabel}</span>
            </div>
          </div>
        </div>

        <div className="reader-layout">
          <div className="reader-panel">
            {!experience && (
              <figure className="catalog-cover-figure">
                <StoryArtwork story={story} eager />
                <figcaption>{coverCaption}</figcaption>
              </figure>
            )}
            {!experience && <NarrationPlayer storyId={story.id} />}
            {demo ? (
              <DemoExperience demo={demo} experience={experience} />
            ) : (
              <>
                {!editoriallyApproved && (
                  <Notice kind="warn">
                    <strong>{isOcr ? "Unverified OCR draft." : "Imported source text."}</strong>{" "}
                    {isOcr
                      ? "The transcription has not been proofread; editorial, rights, and age review are pending."
                      : "Editorial, rights, and age review are pending for this source preview."}
                  </Notice>
                )}
                {editoriallyApproved && !published && (
                  <Notice kind="info"><strong>Editorially approved text.</strong> Rights, media, accessibility, or release gates are still pending.</Notice>
                )}

                {(isOcr || editoriallyApproved) && (
                  <details className="source-details">
                    <summary>{editoriallyApproved ? "View preserved source text" : "Show full OCR source"}</summary>
                    <div className="notice ocr-disclaimer">
                      <strong>Preserved source, separate from editorial approval.</strong> Text: {story.text.status.replace(/_/g, " ")} · Editorial: {story.editorial.status} · Rights: {story.rights.status}.
                    </div>
                    <div className="ocr-text" lang={story.language}>{story.text.sourceText}</div>
                  </details>
                )}
              </>
            )}
          </div>

          <aside className="card story-details" aria-label="Story details">
            <h2>Source &amp; release status</h2>
            <ul className="meta-list">
              <li><strong>ID</strong>{story.id}</li>
              <li><strong>Author / credit</strong>{story.author}</li>
              <li><strong>Collection</strong>{story.collection}</li>
              <li><strong>Language</strong>{story.language === "hi" ? "Hindi" : "English"}</li>
              <li><strong>Suggested theme</strong>{story.theme}</li>
              <li>
                <strong>Source</strong>
                {story.source.file}
                {story.source.origin ? ` · ${story.source.origin}` : ""}
                {story.source.printedPageStart ? ` · printed p. ${story.source.printedPageStart}${story.source.printedPageEnd !== story.source.printedPageStart ? `–${story.source.printedPageEnd}` : ""}` : ""}
                {story.source.pdfPages.length ? ` · PDF p. ${story.source.pdfPages.join(", ")}` : ""}
              </li>
              <li><strong>Text status</strong>{story.text.sourceType.replace(/_/g, " ")} · {story.text.status.replace(/_/g, " ")}</li>
              <li><strong>Editorial status</strong>{story.editorial.status}</li>
              <li><strong>Rights status</strong>{story.rights.status} · {rightsCleared ? `cleared (${story.rights.clearanceBasis})` : "not cleared"}</li>
              <li><strong>Publication</strong>{published ? "Published" : editoriallyApproved ? "Editorially approved; release gates pending" : "Not approved / not published"}</li>
              <li><strong>Age guidance</strong>{story.ageRange.min}–{story.ageRange.max} · {story.editorial.ageGuidanceApproved ? "approved" : "suggested only; review pending"}. {story.ageRange.note}</li>
              {experience && <li><strong>{experienceCleared ? "Illustrated experience" : "Prototype experience"}</strong>{experience.scenes.length} scenes · {experienceCleared ? "experience clearance recorded; story and demo gates still apply" : "not publication-cleared"}</li>}
              <li><strong>Cover preview</strong>{generatedCover ? (coverCleared ? "Generated raster cover; clearance recorded; story gates still apply" : "Generated raster draft; review and clearance pending") : experience ? "Pilot artwork; see experience credits" : "Placeholder; generated cover pending"}</li>
              <li><strong>Publication audio</strong>{story.media.audio.status.replace(/_/g, " ")} — {story.media.audio.note}</li>
              <li><strong>Publication illustrations</strong>{story.media.illustrations.status.replace(/_/g, " ")} — {story.media.illustrations.note}</li>
            </ul>
            <div className="notice notice-warn story-rights-note">
              Clearance applies to the exact text, translation, artwork, and recording—not only the original tale. Named editorial, rights, sensitivity, media, and accessibility reviews remain separate gates.
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
}

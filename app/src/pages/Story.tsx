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
  hasLiteraryApproval,
  hasCulturalApproval,
  isPublished,
  languageLabel,
} from "../lib/content";
import { Notice } from "../components/StoryCard";
import { StoryGarden } from "../components/StoryGarden";
import { usePlayer } from "../lib/playerContext";

export function StoryPage() {
  const { mode } = usePlayer();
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
  const isSourcingCandidate = story.editorial.literaryReviewRequired === true || story.editorial.culturalReviewRequired === true;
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
          : isSourcingCandidate
            ? "Sourcing candidate · not approved"
            : isOcr
              ? "OCR draft · review required"
              : "Imported text · review required";
  const coverCaption = experience
    ? "Pilot scene art · see the experience credits and review status below."
    : generatedCover
      ? (coverCleared ? "Generated cover · clearance recorded; canonical story gates still apply." : "Generated cover draft · unreviewed and not publication-cleared.")
      : "Placeholder cover · generated artwork is not yet available.";

  return (
    <section className={`section story-page ${mode}-mode`}>
      <div className="shell">
        {mode === "read" && <p className="story-breadcrumb"><Link to="/stories">← All stories</Link></p>}

        <div className="reader-layout">
          <div className="reader-panel">
            <StoryGarden story={story} demo={demo} experience={experience} coverCaption={coverCaption} statusLabel={statusLabel} />
            {!demo && (
              <>
                {!editoriallyApproved && (
                  <Notice kind="warn">
                    <strong>{isSourcingCandidate ? "Provisional sourcing candidate." : isOcr ? "Unverified OCR draft." : "Imported source text."}</strong>{" "}
                    {isSourcingCandidate
                      ? "Literary quality, cultural suitability, age appropriateness, sensitivity, accessibility, and asset-specific rights have not been approved. Historical wording is preserved for review, not silently sanitized or recommended as child-ready."
                      : isOcr
                        ? "The transcription has not been proofread; editorial, rights, and age review are pending."
                        : "Editorial, rights, and age review are pending for this source preview."}
                    {isSourcingCandidate && story.languageNote && <div className="small">{story.languageNote}</div>}
                  </Notice>
                )}
                {editoriallyApproved && !published && (
                  <Notice kind="info"><strong>Editorially approved text.</strong> Rights, media, accessibility, or release gates are still pending.</Notice>
                )}

                {(isOcr || editoriallyApproved) && (
                  <details className="source-details">
                    <summary>{isOcr && !editoriallyApproved ? "Show full OCR source" : "View preserved source text"}</summary>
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
              {(story.region || story.tradition) && <li><strong>Region / tradition</strong>{[story.region, story.tradition].filter(Boolean).join(" · ")}</li>}
              <li><strong>Language</strong>{languageLabel(story.language)} ({story.language}){story.languageNote ? ` · ${story.languageNote}` : ""}</li>
              <li><strong>Suggested theme</strong>{story.theme}</li>
              <li>
                <strong>Source</strong>
                <code>{story.source.file}</code>
                {story.source.origin && <><br /><a href={story.source.origin} target="_blank" rel="noreferrer">Exact digital source{story.source.commit ? ` at ${story.source.commit.slice(0, 7)}` : ""}</a></>}
                {story.source.printedPageStart ? ` · printed p. ${story.source.printedPageStart}${story.source.printedPageEnd !== story.source.printedPageStart ? `–${story.source.printedPageEnd}` : ""}` : ""}
                {story.source.pdfPages.length ? ` · PDF p. ${story.source.pdfPages.join(", ")}` : ""}
                {story.source.licenseOrigin && <><br /><a href={story.source.licenseOrigin} target="_blank" rel="noreferrer">Preserved license terms</a>{story.source.licenseNote ? ` · ${story.source.licenseNote}` : ""}</>}
              </li>
              <li><strong>Text status</strong>{story.text.sourceType.replace(/_/g, " ")} · {story.text.status.replace(/_/g, " ")}</li>
              <li><strong>Editorial status</strong>{story.editorial.status}</li>
              {story.editorial.literaryReviewRequired === true && <li><strong>Literary-quality review</strong>{hasLiteraryApproval(story) ? "Named evidence recorded; manual verification still applies" : "Required · pending; no ‘Tolstoy level’ claim is made"}</li>}
              {story.editorial.culturalReviewRequired === true && <li><strong>Cultural review</strong>{hasCulturalApproval(story) ? "Named evidence recorded; community/manual verification still applies" : "Required · pending; relevant community or cultural expertise is needed"}</li>}
              <li><strong>Rights status</strong>{story.rights.status} · {rightsCleared ? `clearance evidence recorded (${story.rights.clearanceBasis})` : "not cleared"}</li>
              <li><strong>Publication</strong>{published ? "Published" : editoriallyApproved ? "Editorially approved; release gates pending" : "Not approved / not published"}</li>
              <li><strong>Age &amp; sensitivity guidance</strong>
                {story.ageRange ? `${story.ageRange.min}–${story.ageRange.max} · ` : "No numeric age range assessed · "}
                {story.editorial.ageGuidanceApproved ? "approved" : "review pending"}. {story.ageRange?.note || story.editorial.reviewNote}
              </li>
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

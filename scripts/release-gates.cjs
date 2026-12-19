const nonEmpty = (value) => typeof value === "string" && value.trim().length > 0;

function hasTextApproval(story) {
  return Boolean(
    story?.text?.status === "approved" &&
    nonEmpty(story.text.approvedText) &&
    nonEmpty(story.editorial?.reviewedBy) &&
    nonEmpty(story.editorial?.reviewedAt)
  );
}

function hasSensitivityApproval(story) {
  return Boolean(
    story?.editorial?.ageGuidanceApproved === true &&
    nonEmpty(story.editorial.sensitivityReviewedBy) &&
    nonEmpty(story.editorial.sensitivityReviewedAt)
  );
}

function hasEditorialApproval(story) {
  return Boolean(story?.editorial?.publishReady === true && hasTextApproval(story) && hasSensitivityApproval(story));
}

function hasRightsClearance(story) {
  return Boolean(
    story?.rights?.publishCleared === true &&
    nonEmpty(story.rights.reviewedBy) &&
    nonEmpty(story.rights.reviewedAt) &&
    nonEmpty(story.rights.jurisdiction) &&
    nonEmpty(story.rights.clearanceBasis)
  );
}

function hasClearedAudio(story) {
  return Boolean(story?.media?.audio?.status === "cleared" && nonEmpty(story.media.audio.src));
}

function hasClearedIllustrations(story) {
  return Boolean(
    story?.media?.illustrations?.status === "cleared" &&
    Array.isArray(story.media.illustrations.items) &&
    story.media.illustrations.items.length > 0 &&
    story.media.illustrations.items.every(nonEmpty)
  );
}

function hasPublishedMedia(story) {
  return Boolean(hasClearedAudio(story) && hasClearedIllustrations(story));
}

function hasDemoClearance(demo) {
  return Boolean(
    demo?.publicationCleared === true &&
    demo.status === "approved" &&
    nonEmpty(demo.reviewedBy) &&
    nonEmpty(demo.reviewedAt) &&
    nonEmpty(demo.clearanceBasis)
  );
}

function hasExperienceClearance(experience) {
  return Boolean(
    experience?.publicationCleared === true &&
    experience.status === "approved" &&
    nonEmpty(experience.reviewedBy) &&
    nonEmpty(experience.reviewedAt) &&
    nonEmpty(experience.clearanceBasis)
  );
}

// Automated evidence consistency only. Availability is a human release attestation;
// the manual provenance, accessibility, quality, and verification gates in VISION.md
// must be completed before that attestation or any deployment is made.
function isPublished(story, demo, experience) {
  return Boolean(
    story?.availability === "published" &&
    hasEditorialApproval(story) &&
    hasRightsClearance(story) &&
    hasPublishedMedia(story) &&
    (!demo || hasDemoClearance(demo)) &&
    (!experience || hasExperienceClearance(experience))
  );
}

module.exports = {
  nonEmpty,
  hasTextApproval,
  hasSensitivityApproval,
  hasEditorialApproval,
  hasRightsClearance,
  hasClearedAudio,
  hasClearedIllustrations,
  hasPublishedMedia,
  hasDemoClearance,
  hasExperienceClearance,
  isPublished,
};

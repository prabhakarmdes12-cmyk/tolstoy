const test = require("node:test");
const assert = require("node:assert/strict");
const {
  hasEditorialApproval,
  hasRightsClearance,
  hasClearedAudio,
  hasClearedIllustrations,
  hasDemoClearance,
  hasExperienceClearance,
  isPublished,
} = require("./release-gates.cjs");

function story() {
  return {
    id: "TEST-001",
    availability: "published",
    ageRange: { min: 5, max: 10, note: "Test range" },
    text: { status: "approved", approvedText: "Approved text" },
    editorial: {
      publishReady: true,
      reviewedBy: "Editor",
      reviewedAt: "2026-12-18",
      sensitivityReviewedBy: "Sensitivity reviewer",
      sensitivityReviewedAt: "2026-12-18",
      ageGuidanceApproved: true,
    },
    rights: {
      publishCleared: true,
      reviewedBy: "Rights reviewer",
      reviewedAt: "2026-12-18",
      jurisdiction: "IN",
      clearanceBasis: "Documented license",
    },
    media: {
      audio: { status: "cleared", src: "/media/test.mp3" },
      illustrations: { status: "cleared", items: ["/media/test.webp"] },
    },
  };
}

function adaptation() {
  return {
    publicationCleared: true,
    status: "approved",
    reviewedBy: "Reviewer",
    reviewedAt: "2026-12-18",
    clearanceBasis: "Documented review",
  };
}

test("complete encoded evidence without selected adaptations passes the automated gate", () => {
  const value = story();
  assert.equal(hasEditorialApproval(value), true);
  assert.equal(hasRightsClearance(value), true);
  assert.equal(hasClearedAudio(value), true);
  assert.equal(hasClearedIllustrations(value), true);
  assert.equal(isPublished(value, undefined, undefined), true);
});

test("canonical publication fails closed for missing or blank evidence", () => {
  const cases = [
    (value) => { value.availability = "demo_available"; },
    (value) => { value.text.approvedText = "  "; },
    (value) => { value.editorial.reviewedBy = null; },
    (value) => { value.editorial.sensitivityReviewedAt = ""; },
    (value) => { value.editorial.ageGuidanceApproved = false; },
    (value) => { value.ageRange = null; },
    (value) => { value.rights.publishCleared = false; },
    (value) => { value.rights.jurisdiction = null; },
    (value) => { value.rights.clearanceBasis = " "; },
    (value) => { value.media.audio.src = ""; },
    (value) => { value.media.illustrations.items = []; },
    (value) => { value.media.illustrations.items = [""]; },
  ];
  for (const mutate of cases) {
    const value = story();
    mutate(value);
    assert.equal(isPublished(value, undefined, undefined), false);
  }
});

test("flagged literary and cultural reviews fail closed until named evidence is complete", () => {
  const value = story();
  value.editorial.literaryReviewRequired = true;
  value.editorial.culturalReviewRequired = true;
  value.editorial.literaryReviewedBy = null;
  value.editorial.literaryReviewedAt = null;
  value.editorial.culturalReviewedBy = null;
  value.editorial.culturalReviewedAt = null;
  assert.equal(isPublished(value, undefined, undefined), false);

  value.editorial.literaryReviewedBy = "Literary reviewer";
  value.editorial.literaryReviewedAt = "2026-12-19";
  assert.equal(isPublished(value, undefined, undefined), false);
  value.editorial.culturalReviewedBy = "Cultural reviewer";
  assert.equal(isPublished(value, undefined, undefined), false);
  value.editorial.culturalReviewedAt = "2026-12-19";
  assert.equal(isPublished(value, undefined, undefined), true);
});

test("adaptation clearance requires approved status and complete named evidence", () => {
  for (const helper of [hasDemoClearance, hasExperienceClearance]) {
    assert.equal(helper(adaptation()), true);
    for (const mutate of [
      (value) => { value.publicationCleared = false; },
      (value) => { value.status = "demo_editorial_draft"; },
      (value) => { value.reviewedBy = null; },
      (value) => { value.reviewedAt = " "; },
      (value) => { value.clearanceBasis = null; },
    ]) {
      const value = adaptation();
      mutate(value);
      assert.equal(helper(value), false);
    }
  }
});

test("selected adaptations cannot be bypassed by canonical clearance", () => {
  const value = story();
  const draft = { ...adaptation(), publicationCleared: false, status: "prototype" };
  assert.equal(isPublished(value, draft, undefined), false);
  assert.equal(isPublished(value, undefined, draft), false);
  assert.equal(isPublished(value, adaptation(), adaptation()), true);
  assert.equal(isPublished(value, { ...adaptation(), reviewedBy: null }, adaptation()), false);
  assert.equal(isPublished(value, adaptation(), { ...adaptation(), clearanceBasis: "" }), false);
});

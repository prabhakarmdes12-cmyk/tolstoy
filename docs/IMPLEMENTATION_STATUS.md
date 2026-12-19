# Implementation Status

- **Updated:** 2026-12-19
- **Governing document:** [`../VISION.md`](../VISION.md)
- **Recorded-narration pathway:** [`NARRATION_PILOT.md`](NARRATION_PILOT.md) — plan only

## Current baseline

Story Garden is a working **editorial prototype**, not a published library or a completed premium listening product. It has a reusable catalog and integrated browser reader, three revised demo adaptations, three illustrated listening prototypes, schema 2.0.0 content records, derived production outputs, and automated release-evidence validation.

### Verified inventory

- 104 supplied source-package records: 103 Hindi Tolstoy-collection records and `YAV-001` by Yuri Averenkov.
- 120 world-fable import previews from a preserved 147-record local source.
- 224 total catalog records.
- 3 demo adaptation drafts: `TOL-027`, `TOL-034`, `TOL-076`.
- 3 illustrated listening prototypes using those same demo scripts.
- 9 AI-generated draft WebP scene illustrations and 9 revised synthetic MP3 clips. The clips parse as MP3 and have measured durations of approximately 10.7–13.8 seconds; this is not a listening review.
- **224 of 224 generated raster cover drafts registered**: `TOL-001`–`TOL-103`, `YAV-001`, and `WLD-001`–`WLD-120`. This includes all 104 supplied source-package records. Each has a preserved JPEG source, an optimized WebP derivative, alt text, and fail-closed review metadata. Agent contact-sheet and selected full-size inspection are not human approval.
- Generated-draft coverage is complete at 224/224. This is not human artistic, editorial, cultural, accessibility, alt-text, or rights approval; the temporary placeholder remains only as a fallback for future uncovered records.
- 0 editorially approved, 0 rights-cleared, and 0 published records.
- 0 human-recorded narration assets and 0 reviewed/cleared illustration sets. Synthetic media and generated covers do not change canonical media clearance.

## Reader and editorial refresh — implemented

- Replaced the separate narration transcript box with an integrated reading view driven by one shared sentence splitter. Paragraph boundaries and source wording are preserved.
- Added sentence replay, previous/next-sentence controls, active-sentence highlighting, automatic nearest-view scrolling, and a persistent mini-player with sentence controls.
- Added Space/K play-pause, J/Left previous sentence, L/Right next sentence, and R replay. Shortcuts ignore editable and interactive targets and retain native control behavior.
- Added 0.5–2.0× rate control, voice selection, an optional 5/15/30/45-minute sleep timer, and local browser persistence for voice, rate, highlighting, auto-next, and timer preference. Storage failure does not prevent reading or playback.
- Kept automatic next-story playback off by default and retained device-speech/scene-audio mutual exclusion and stale-utterance invalidation.
- Rewrote the three Hindi demo scripts, comprehension copy, reflection prompts, and imagined endings as more specific editorial drafts. Regenerated all nine synthetic clips and updated transcripts in the same change so script/transcript parity remains enforced.
- Localized the pilot activity instructions and feedback into Hindi. Shortened repetitive home, catalog, story, and pilot copy; moved long credits into collapsible details. Removed the generic reflection card from unedited catalog records rather than inventing editorial prompts.
- Preserved draft status, provenance, null review fields, and fail-closed clearance metadata throughout. No copy or artwork change marks a record approved or published.

## Two-mode Story Garden and intro — implemented draft experience

- Added a shared `StoryGarden` shell with cinematic full-screen **Listen** and illustrated paper-page **Read** presentations. The same player/scene state survives mode switches; Previous/Next Story links clear old device/media state and focus the new story heading.
- Listen includes scrim-covered artwork, subtle reduced-motion-aware drift/crossfades, prominent active narration, and sticky/bottom controls. Read includes cover/scene illustrations, comfortable typography, clear page/scene breaks, scrolling, and page/scene stepping.
- Both paths expose play/pause, replay, seek/scrub, speed, transcript/caption controls, keyboard shortcuts, ARIA names, and Previous/Next Story navigation. Pilots add scene dots, Back/Next scene, PageUp/PageDown, and bracket shortcuts. Generic records retain sentence/chapter-equivalent stepping.
- Device narration uses actual speech-boundary character offsets for word highlighting when supplied, with sentence fallback and a sentence-level live announcement. Recorded MP3s have no alignment metadata, so their Listen follow-along is prominently labeled **draft estimated / not word-aligned**; it is not represented as exact synchronization.
- Added `scripts/generate-intro-music.py` and the deterministic 3.2-second, 22,050 Hz mono PCM `app/public/media/intro/dramatic-intro.wav`. It uses original synthesized tones/noise rather than external samples and includes fade in/out. It starts only from user interaction, has mute/music-volume controls, coordinated narration events, cancellation tokens, and a fallback handoff timer.
- Intro/scene/device audio mutually coordinate through shared events. A route-aware provider and public player wrapper cover main-reader, mini-player, and global-shortcut device playback without remounting the mini-player during browsing; direct post-intro callbacks avoid double intros, and opt-in auto-next skips music rather than starting it from a timer. Same-scene mode changes preserve the audio element; scene changes and story navigation cancel invalid handoffs. No autoplay-on-load was added.
- Added interaction coverage for mode/position preservation, paused seeking, exact boundary highlighting, estimated recorded follow-along, main and mini-player intro handoff/cancellation, pending-intro Stop, mini-player persistence while browsing, music controls, keyboard shortcuts, scene-change invalidation, and Previous/Next Story navigation. These are jsdom checks only, not listening, real-browser visual, assistive-technology, WCAG, or human-approval evidence.

## Artwork pipeline — complete generated-draft coverage, reviewable batches

- Established a warm gouache/colored-pencil direction with expressive subjects, soft cinematic light, text-free 16:10 compositions, and room for HTML titles.
- Preserved original JPEGs in `content/experiences/source-art/covers/` and retained batch commissions in `content/experiences/cover-prompts/`.
- Added `scripts/make-cover-prompt-batch.cjs` and `scripts/register-cover-batch.cjs`. Registration requires both source and derivative; failed generation calls are skipped rather than registered.
- Browser derivatives are 1000×625 WebP at quality 76. The registered 224 covers total approximately 24 MB of WebP bytes and 86 MB of source-JPEG bytes (decimal file-size totals).
- Added cover-manifest validation for known/unique story IDs, conventional paths, source and derivative existence, JPEG/WebP signatures, alt-text review state, and named evidence before any clearance claim.
- Generation remains capped at ten image calls per turn. The TOL-030 batch-04 proof was rejected for a rodent/ant subject mismatch; its revised batch-05 proof passed agent inspection and was registered. Batch 23 completed the final five covers, WLD-116–WLD-120, after agent contact-sheet and full-size inspection; all 224 records now have registered generated drafts. No generic substitute was silently introduced.

## Verification on 2026-12-19

- `npm test` in `app/` — **PASS**.
  - 8/8 Node tests pass, including release-gate and isolated validator fixtures.
  - Canonical validation reports 104 + 120 = 224 records, 3 demos, 3 illustrated prototypes, 9 narration clips, **224 cover drafts**, `coverCoverageComplete: true`, 0 approved, 0 rights-cleared, and 0 published.
  - Explicit inventory passes: 224 unique canonical IDs and registrations, 224 JPEG sources, 224 WebPs, and no missing or extra files.
  - Server rendering passes for all three pilots, Home, `TOL-027`, and `WLD-001`, including the new reader controls.
  - 38/38 jsdom tests pass across 10 files, including all 224 browser/manifest comparisons, Listen/Read position preservation, paused seeking, exact boundary and labeled estimated highlighting, dramatic-intro handoff/cancellation, music controls, sentence/scene navigation and replay, keyboard handling, sleep-timer expiry, settings restoration, activities, speech/media handoffs, Previous/Next Story navigation, and route-level landing-page, pilot-audio, language, and skip-target semantics.
- `npm run lint` in `app/` — **PASS; 0 warnings and 0 errors**.
- `npm run build` in `app/` — **PASS**; 52 modules transformed, 12 JavaScript chunks, no size warning. The post-build guard passes for 8 HTML-referenced assets; the largest chunk remains `catalog-tolstoy` at 272.83 KiB.
- Configured-host HTTP checks — **PASS** for all five final story routes (`WLD-116`–`WLD-120`) and their WebPs, plus the WLD-106/WLD-115 regression routes and WebPs; earlier representative route, WebP, and MP3 checks also passed. HTTP 200 establishes availability only.
- Audio, landing-page, and accessibility recheck — **PASS for automated checks only**. All nine MP3s parse at approximately 10.68–13.77 seconds; pilot routes/assets return 200 and a sample audio range request returns 206. Route tests cover landing links/artwork, named audio groups/regions, Hindi language tags, and the focusable skip target. Focus-ring colors were revised after contrast calculations. No real-browser, listening, visual, or assistive-technology audit was performed.
- `git diff --check` — **PASS**.

These checks do not establish real-browser rendering, device-voice availability, actual audio playback, pronunciation, listening quality, accessibility conformance, artistic approval, or rights clearance.

## Known limitations and risks

- Original Tolstoy PDFs/scans are absent; OCR cannot be fully verified in this workspace.
- Rights and source-edition provenance are unverified for every record, including world-fable imports and generated media.
- The live app is an editorial development preview. Public deployment requires the applicable rights, editorial, sensitivity, media, accessibility, and quality reviews.
- Pilot illustrations, generated covers, and narration are AI-generated/synthetic drafts. Pronunciation, pacing, expressiveness, cultural interpretation, character consistency, alt-text quality, artistic quality, usage terms, and rights remain unreviewed.
- The synthetic voice was automatically assigned as `voice-00` after the earlier audition was skipped; it is not a user-selected human narrator.
- Only three records have custom scene art. All 224 records have generated cover drafts; these remain unreviewed drafts, not approved illustrations.
- Browser speech synthesis is device/network dependent and is not a cleared narration track. Save/restore and timer tests use jsdom mocks, not real browsers or assistive technology.
- No browser executable is available here. Real-browser end-to-end, screen-reader, low-vision, responsive-device, multilingual, child/parent/teacher/artist, listening, and offline reviews remain unperformed.
- Duplicate titles still require editorial comparison: `TOL-023`/`TOL-096`, `WLD-024`/`WLD-056`, and `WLD-075`/`WLD-102`. Do not silently deduplicate them.
- Only 120 of 147 preserved world-fable source records are imported; no complete-collection claim is made.
- Catalog JSON is split into separate chunks but remains eagerly imported and module-preloaded. Entry/chunk size improved, while total eager bytes are broadly unchanged; true lazy content loading remains future work.
- All age guidance and sensitivity decisions remain pending named human review.

## Next prioritized backlog

1. **Review the completed generated-draft catalog.** All 224 records have registered drafts; obtain human art, cultural, accessibility, alt-text, editorial, and rights review separately. Do not generate more catalog covers unless a record is added or a proof is deliberately revised.
2. **Listen and look before expanding.** Have Hindi-speaking children, parents, teachers, and artists review the pilots and covers. Record findings without silently changing draft status.
3. **Execute the recorded-narration plan one scene at a time.** Start with `TOL-027` after script/rights approval and voice selection; follow `docs/NARRATION_PILOT.md`. Do not claim recorded narration until masters, releases, listening review, and clearance evidence exist.
4. **Complete one exceptional pilot.** Perform source comparison, literary edit, sensitivity/age review, art direction, human narration, accessible interaction, transcripts, and child/parent/teacher review before publication.
5. **Strengthen engineering quality.** Add real-browser interaction, media playback, accessibility, and end-to-end tests; measure production network and runtime behavior rather than inferring them from chunk sizes.
6. **Prepare for scale.** Lazy-load story text and media, add responsive artwork and versioned manifests, and preserve source/review history before adding more records.
7. **Resolve editorial duplicates and provenance deliberately.** Keep distinct IDs until named reviewers compare the actual texts and sources.

Significant decisions are recorded in `VISION.md`, `ARCHITECTURE.md`, `CONTENT_AUDIT.md`, and `NARRATION_PILOT.md`; unfinished work remains explicit.

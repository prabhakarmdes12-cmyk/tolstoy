# Implementation Status

- **Updated:** 2026-12-19
- **Governing document:** [`../VISION.md`](../VISION.md)
- **Recorded-narration pathway:** [`NARRATION_PILOT.md`](NARRATION_PILOT.md) — plan only

## Current baseline

Story Garden is a working **editorial prototype**, not a published library or a completed premium listening product. It has a reusable catalog and integrated browser reader, three revised demo adaptations, three illustrated listening prototypes, schema 2.0.0 content records, derived production outputs, and automated release-evidence validation.

### Verified inventory

- 104 supplied source-package records: 103 Hindi Tolstoy-collection records and `YAV-001` by Yuri Averenkov.
- 120 world-fable import previews from a preserved 147-record local source.
- 10 provisional global-story candidates in a separate `GLB-*` aggregate; exact XHTML/licenses/hashes preserved, English digital editions (`GLB-007` also preserves Zuni songs without verified inline markup), all literary/cultural/age/sensitivity/rights reviews pending. This is 10 of 100 requested additions; 90 remain unsourced and titles are not finalized.
- 234 total catalog records.
- 3 demo adaptation drafts: `TOL-027`, `TOL-034`, `TOL-076`.
- 3 illustrated listening prototypes using those same demo scripts.
- 9 AI-generated draft WebP scene illustrations and 9 revised synthetic MP3 clips. The clips parse as MP3 and have measured durations of approximately 10.7–13.8 seconds; this is not a listening review.
- **224 of 234 generated raster cover drafts registered**: `TOL-001`–`TOL-103`, `YAV-001`, and `WLD-001`–`WLD-120`. Each has a preserved JPEG source, an optimized WebP derivative, alt text, and fail-closed review metadata. Agent contact-sheet and selected full-size inspection are not human approval.
- The ten global candidates use labeled placeholders and blocked batch-24 commissions; no new cover was generated or registered. Coverage is incomplete at 224/234. This is not human artistic, editorial, cultural, accessibility, alt-text, or rights approval.
- 0 editorially approved, 0 rights-cleared, and 0 published records.
- 0 human-recorded narration assets and 0 reviewed/cleared illustration sets. Synthetic media and generated covers do not change canonical media clearance.

## Global candidate sourcing increment — implemented provisional import

- Added `content/sources/global/` with ten curated records, unchanged Standard Ebooks XHTML, license files, full commit-pinned origins, and SHA-256 hashes. Added a networked refuse-to-overwrite preservation script and an offline importer that verifies sources before writing a separate canonical aggregate.
- Added `scripts/canonical-collections.cjs` so sync, cover planning, validation, and production outputs include Tolstoy, world-fable, and global collections explicitly. The Aesop source and aggregate are unchanged.
- Added exact title/paragraph extraction checks, source/license tamper fixtures, stale app-copy fixtures, protected-review reimport refusal, nullable age guidance, and required literary/cultural reviewer-plus-date gates in both Node and browser helpers. Approved age guidance now also requires a valid range.
- Added specific content warnings for violence, domestic abuse, decapitation, misogynistic/class/caste wording, colonial labels, skin-color plot logic, religious material, and choking. These are review flags, not exhaustive assessments or silent sanitization.
- Added global catalog/search/language labels, exact source/license links, region/tradition and review status to the app. New candidates are labeled provisional and unpublished; no numeric age or “Tolstoy level” claim is presented.
- Added blocked cover commissions and registration refusal. Even an explicit provisional-draft registration remains `generated_draft`, rights-uncleared, and pending human review.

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

## Artwork pipeline — existing generated-draft catalog and blocked global commissions

- Established a warm gouache/colored-pencil direction with expressive subjects, soft cinematic light, text-free 16:10 compositions, and room for HTML titles.
- Preserved original JPEGs in `content/experiences/source-art/covers/` and retained batch commissions in `content/experiences/cover-prompts/`.
- Added `scripts/make-cover-prompt-batch.cjs` and `scripts/register-cover-batch.cjs`. Registration requires both source and derivative; failed generation calls are skipped rather than registered.
- Browser derivatives are 1000×625 WebP at quality 76. The registered 224 covers total approximately 24 MB of WebP bytes and 86 MB of source-JPEG bytes (decimal file-size totals).
- Added cover-manifest validation for known/unique story IDs, conventional paths, source and derivative existence, JPEG/WebP signatures, alt-text review state, and named evidence before any clearance claim.
- Generation remains capped at ten image calls per turn. The TOL-030 batch-04 proof was rejected for a rodent/ant subject mismatch; its revised batch-05 proof passed agent inspection and was registered. At the earlier batch-23 milestone, the final five existing-catalog covers, WLD-116–WLD-120, completed 224 registered drafts after agent contact-sheet and full-size inspection. No generic substitute was silently introduced.
- The subsequent global increment added ten records without generating art. Batch 24 contains blocked commissions for `GLB-001`–`GLB-010`; registration refuses them by default, and the explicit draft-only flag cannot set clearance. Current coverage is therefore 224/234 with ten labeled placeholders.

## Verification on 2026-12-19

- `npm test` in `app/` — **PASS**.
  - 18/18 Node tests pass, covering release gates, exact global-source round-trips, offline import, source-hash tampering, protected-review reimport refusal, blocked cover registration, stale app copies, derived blockers, and isolated JSON/CSV corruption.
  - Canonical validation reports 104 supplied + 120 world-fable + 10 global = **234 records**, 3 demos, 3 illustrated prototypes, 9 narration clips, **224 cover drafts**, `coverCoverageComplete: false`, 0 approved, 0 rights-cleared, and 0 published.
  - Server rendering passes for all three illustrated pilots, Home, `TOL-027`, `WLD-001`, `GLB-001`, and `GLB-007`, including global placeholder, source/license links, null-age messaging, specialist-review labels, and the Zuni inline-language warning.
  - 39/39 jsdom tests pass across 10 files, including all 234 browser/manifest comparisons, specialist/age gates, Listen/Read position preservation, paused seeking, exact boundary and labeled estimated highlighting, dramatic-intro handoff/cancellation, music controls, sentence/scene navigation and replay, keyboard handling, sleep-timer expiry, settings restoration, activities, speech/media handoffs, Previous/Next Story navigation, and route-level landing-page, pilot-audio, language, and skip-target semantics.
- `cd app && npx tsc -b --pretty false` — **PASS**.
- `npm run lint` in `app/` — **PASS; 0 warnings and 0 errors**.
- `npm run build` in `app/` — **PASS**; 53 modules transformed, 13 JavaScript chunks, no size warning. The post-build guard passes for 9 HTML-referenced assets. The largest chunk is `catalog-tolstoy` at 272.83 KiB; `catalog-global` is 88.46 kB (26.97 kB gzip). The guard initially caught a broad Tolstoy regex misrouting the global chunk; the match was tightened and the build rerun successfully.
- `git diff --check` — **PASS**.

No real-browser, device-listening, pronunciation, visual, assistive-technology, literary, cultural, accessibility-conformance, artistic, or rights review was performed in this increment. Earlier configured-host HTTP and audio checks are historical and are not evidence for the new global routes or candidates. These automated checks do not establish real-browser rendering, device-voice availability, actual audio playback, listening quality, accessibility conformance, artistic approval, cultural suitability, or rights clearance.

## Known limitations and risks

- Original Tolstoy PDFs/scans are absent; OCR cannot be fully verified in this workspace.
- Rights and source-edition provenance are unverified for every record, including world-fable imports, global candidates, and generated media. Preserved Standard Ebooks license statements are not named legal clearance.
- The ten global candidates are provisional English editions, not a finalized or representative world collection. Specific literary/cultural/age/sensitivity warnings remain for named reviewers and relevant communities; 90 of the requested 100 additions remain unsourced.
- The live app is an editorial development preview. Public deployment requires the applicable rights, editorial, sensitivity, media, accessibility, and quality reviews.
- Pilot illustrations, generated covers, and narration are AI-generated/synthetic drafts. Pronunciation, pacing, expressiveness, cultural interpretation, character consistency, alt-text quality, artistic quality, usage terms, and rights remain unreviewed.
- The synthetic voice was automatically assigned as `voice-00` after the earlier audition was skipped; it is not a user-selected human narrator.
- Only three records have custom scene art. Existing records have 224 generated cover drafts; ten global candidates have labeled placeholders and blocked commissions. All remain unreviewed, not approved illustrations.
- Browser speech synthesis is device/network dependent and is not a cleared narration track. Save/restore and timer tests use jsdom mocks, not real browsers or assistive technology.
- No browser executable is available here. Real-browser end-to-end, screen-reader, low-vision, responsive-device, multilingual, child/parent/teacher/artist, listening, and offline reviews remain unperformed.
- Duplicate titles still require editorial comparison: `TOL-023`/`TOL-096`, `WLD-024`/`WLD-056`, and `WLD-075`/`WLD-102`. Do not silently deduplicate them.
- Only 120 of 147 preserved world-fable source records are imported; no complete-collection claim is made.
- Catalog JSON is split into separate chunks but remains eagerly imported and module-preloaded. The global increment adds approximately 88.46 kB (26.97 kB gzip), so total eager bytes increase; true lazy content loading remains future work.
- All age guidance, literary quality, cultural suitability, and sensitivity decisions remain pending named human review. Global candidates have no numeric age range until assessment.

## Next prioritized backlog

1. **Complete one exceptional pilot before scale.** Select deliberately from the existing pilots or global candidates only after a viable rights pathway. Perform source comparison, named literary edit, relevant cultural/community review, sensitivity/age review, art direction, human narration, accessible interaction, transcripts, and child/parent/teacher review before publication.
2. **Review the global candidate register, not the count.** Named reviewers must decide whether to retain, replace, or adapt each `GLB-*` candidate using the specific warnings in `docs/GLOBAL_STORY_PILOT.md`. Do not generate its blocked cover until literary, cultural, age/sensitivity, rights, and art-direction decisions exist.
3. **Listen and look before expanding.** Have relevant-language speakers, children, parents, teachers, artists, and cultural reviewers examine actual playback and visuals in real browsers and with assistive technology. Record findings without silently changing draft status.
4. **Execute the recorded-narration plan one scene at a time.** Start with `TOL-027` after script/rights approval and voice selection; follow `docs/NARRATION_PILOT.md`. Do not claim recorded narration until masters, releases, listening review, and clearance evidence exist.
5. **Strengthen engineering quality.** Add real-browser interaction, media playback, accessibility, and end-to-end tests; measure production network and runtime behavior rather than inferring them from chunk sizes.
6. **Prepare for the remaining 90 only after the workflow repeats.** Lazy-load story text and media, add responsive artwork and versioned review/publication manifests, prioritize underrepresented regions and native-language expertise, and never bulk-generate stories to reach 100.
7. **Resolve editorial duplicates and provenance deliberately.** Keep distinct IDs until named reviewers compare the actual texts and sources.

Significant decisions are recorded in `VISION.md`, `ARCHITECTURE.md`, `CONTENT_AUDIT.md`, `GLOBAL_STORY_PILOT.md`, and `NARRATION_PILOT.md`; unfinished work remains explicit.

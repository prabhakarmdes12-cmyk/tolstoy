# Implementation Status

- **Updated:** 2026-12-18 — listening-feedback pass: spoken story title/writer, icon controls, shuffle/sequential order, compact story-page bar; cinematic UI, explicit Play all, and story-change/mood music drafts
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
- Added 0.5–2.0× rate control, voice selection, an optional 5/15/30/45-minute sleep timer, and local browser persistence for voice, rate, highlighting, and timer preference. Storage failure does not prevent reading or playback.
- Kept manual playback non-advancing and retained device-speech/scene-audio mutual exclusion and stale-utterance invalidation. The later cinematic increment replaced the old auto-next preference with one explicit Play all queue.
- Rewrote the three Hindi demo scripts, comprehension copy, reflection prompts, and imagined endings as more specific editorial drafts. Regenerated all nine synthetic clips and updated transcripts in the same change so script/transcript parity remains enforced.
- Localized the pilot activity instructions and feedback into Hindi. Shortened repetitive home, catalog, story, and pilot copy; moved long credits into collapsible details. Removed the generic reflection card from unedited catalog records rather than inventing editorial prompts.
- Preserved draft status, provenance, null review fields, and fail-closed clearance metadata throughout. No copy or artwork change marks a record approved or published.

## Two-mode Story Garden and intro — implemented draft experience

- Added a shared `StoryGarden` shell with cinematic full-screen **Listen** and illustrated paper-page **Read** presentations. The same player/scene state survives mode switches; Previous/Next Story links clear old device/media state and focus the new story heading.
- Listen includes scrim-covered artwork, reduced-motion-aware camera drift/crossfades, prominent active narration, and compact bottom controls. Read includes cover/scene illustrations, warm editorial typography, clear page/scene breaks, scrolling, and page/scene stepping. The later cinematic increment enlarged the active text and moved secondary chrome into drawers.
- Both paths expose play/pause, replay, seek/scrub, speed, transcript/caption controls, keyboard shortcuts, ARIA names, and Previous/Next Story navigation. Pilots add scene dots, Back/Next scene, PageUp/PageDown, and bracket shortcuts. Generic records retain sentence/chapter-equivalent stepping.
- Device narration uses actual speech-boundary character offsets for word highlighting when supplied, with sentence fallback and a sentence-level live announcement. Recorded MP3s have no alignment metadata, so their Listen follow-along is prominently labeled **draft estimated / not word-aligned**; it is not represented as exact synchronization.
- Added `scripts/generate-intro-music.py` and the deterministic 3.2-second, 22,050 Hz mono PCM `app/public/media/intro/dramatic-intro.wav`. It uses original synthesized tones/noise rather than external samples and includes fade in/out. It is a one-shot transition cue (played once, ended by the audio element's `ended` event), not a looping bed, so its faded ending is intentional. It starts only from user interaction, has mute/music-volume controls, coordinated narration events, cancellation tokens, and a fallback handoff timer.
- Intro/scene/device audio mutually coordinate through shared events. A route-aware provider and public player wrapper cover main-reader, mini-player, and global-shortcut device playback without remounting the mini-player during browsing; direct post-intro callbacks avoid double intros. Same-scene mode changes preserve the audio element; scene changes and story navigation cancel invalid handoffs. No autoplay-on-load was added. The later music increment adds explicit story-change transitions and a separate optional background bed.
- Added interaction coverage for mode/position preservation, paused seeking, exact boundary highlighting, estimated recorded follow-along, main and mini-player intro handoff/cancellation, pending-intro Stop, mini-player persistence while browsing, music controls, keyboard shortcuts, scene-change invalidation, and Previous/Next Story navigation. These are jsdom checks only, not listening, real-browser visual, assistive-technology, WCAG, or human-approval evidence.

## Cinematic UI and explicit Play all — implemented prototype

- Reworked Home, catalog, story, About, shared navigation, footer, and not-found presentation. Home now leads with one full-bleed story and Play all; the catalog is cover-led with concealed filters; About leads with the mission and collapses the full audit; technical IDs/paths/hashes/review checklists moved into the story Details drawer.
- Preserved concise honesty labels in the primary UI: Preview, Draft art/cover/adaptation, synthetic narration, Device voice, Placeholder art, and estimated/not-word-aligned follow-along. Exact sources, licenses, nullable age guidance, specialist review, rights, and publication states remain available in Details; no content gate or canonical record changed.
- Added dark cinematic Listen and warm editorial Read styling, oversized active passages, full-bleed cover/placeholder camera movement, recorded-scene crossfades, hover/focus-only catalog movement, responsive layouts, and a compact persistent transport. Transform/opacity animations pause while the document is hidden and are disabled for reduced motion.
- Added `PlaybackQueueProvider` and `playbackQueueContext.ts`. Play all is always explicit; no audio starts on render. One queue coordinates device narration, recorded scene clips, scene index, mini-player, route, and explicit story-change transitions. It removes the former independent auto-next preference/timer and cancels on manual navigation.
- Blocked media playback and device narration errors pause with visible Resume; an eight-second no-`onstart` watchdog catches browsers that neither play nor report an error. Unsupported device narration fails closed to reading. Queue-aware capture shortcuts prevent the manual player from intercepting Space, replay, or navigation while the queue is active. Manual readers outside the queue retain their non-advancing behavior.
- Added continuous-play acceptance coverage for no autoplay-on-load, device/route synchronization, recorded scene advancement and scene-to-device handoff, manual-navigation and pending-transition cancellation, blocked-music fallback, blocked-play recovery, and unsupported-narration fallback. Updated SSR and existing interaction coverage for the new UI and Details drawer.

## Story-change and optional story-mood music — implemented synthetic drafts

- Added `StoryLink` explicit-navigation transitions. Manual story selection and Play all story changes play the existing 3.2-second synthesized dramatic transition before narration; direct loads, same-story links, modified clicks, and scene changes remain silent. Queue handoffs use cancellation tokens, forced fresh transitions for each queue story change (including return navigation), and a bounded fallback so blocked audio cannot prevent narration.
- Added `storyMusic.ts` broad keyword mapping to five non-cultural moods—wonder, adventure, wisdom, tender, and mystery—and `generate-story-music.py` deterministic sample-free synthesis. Five local 8-second, 22,050 Hz, 16-bit mono PCM WAV loops are each 352,844 bytes. Because the beds loop, each file is regenerated as exactly one period: frequencies are quantized to the 1/8 Hz loop grid, components start in phase at zero amplitude, and no fade is applied, removing the former fade-to-silence dip and click risk at the loop point. Format and boundary checks do not establish listening approval.
- The optional bed starts **off**, uses duck multiplier 0.18 beneath narration, and has visible Music enable/disable, mute, and volume controls in the reader and mini-player. Pause/Stop/navigation/sleep-timer/page-visibility cleanup and visible blocked-audio retry are implemented. It never starts merely because a page loaded; returning to a visible page does not auto-resume it.
- Added explicit-link, mood-mapping, idle-silence, per-element ducking, Pause/Resume/Stop, disable, blocked-bed retry, page-visibility, queue-transition-cancellation, return-navigation transition, and blocked-music-fallback tests. Added WAV RIFF/WAVE/mono/rate/depth/duration checks, sample-level loop-boundary assertions (junction step, zero start, edge-RMS no-dip), one-shot-intro faded-end assertions, and review-tracker tests that keep transition listening evidence separate from looping-bed evidence. SSR asserts the optional controls. Corrected the test spy to define element-owned media mocks because spying on the shared prototype counted both elements.
- These are unverified synthesized draft assets. Automated checks assert sample-level loop-boundary continuity (no junction click, no fade-to-silence dip) and a clean one-shot intro ending, but no claim is made about native-language fidelity, cultural suitability, perceived seam quality, speech masking, listening approval, publication rights, or real-device autoplay behavior.

## Listening-feedback pass — spoken titles, icon controls, shuffle — implemented prototype

- Every story now opens with its title and writer spoken in audio before the first sentence. Device-voice stories announce through `storyTitle.ts` in `playStoryDirect` only at natural story starts (never on resume, sentence replay, or a live position), and recorded-scene stories speak the same title line before scene 1 audio begins; a failed or cancelled title never blocks narration (an 8-second safety timeout releases it).
- Transport and queue controls were deduplicated and switched to icons with text: play/pause, previous/next story, sentence replay, stop, and home/demo chevrons use shared `ControlIcons`, while accessible names stay as text via aria-labels. The bottom bar no longer repeats the story page's full player: `StoryGarden` registers the visible full transport and the bar collapses to status, title/position, Stop, the order switch, and a music quick control (`now-playing-compact`), regaining full transport only while browsing away.
- The Play all collection gains a **sequential / shuffle** order switch (`QueueOrderToggle`, exposed as `orderMode`/`setOrderMode` on the queue context). Shuffle rebuilds a Fisher–Yates bag of every other story at run start and on mode change, consumes it on auto-advance/Next, keeps Previous in canonical order, and labels end-of-run and mode-change messages accordingly.
- The single collection-start button stays labeled **Play all** on every surface; isolated queue-less renders may show a truthful **Play**. New jsdom coverage: spoken title/writer pre-roll (device and scene), shuffled next-story selection, and compact-vs-full bar behavior. jsdom mocks only — no real-browser listening was performed.

## Artwork pipeline — existing generated-draft catalog and blocked global commissions

- Established a warm gouache/colored-pencil direction with expressive subjects, soft cinematic light, text-free 16:10 compositions, and room for HTML titles.
- Preserved original JPEGs in `content/experiences/source-art/covers/` and retained batch commissions in `content/experiences/cover-prompts/`.
- Added `scripts/make-cover-prompt-batch.cjs` and `scripts/register-cover-batch.cjs`. Registration requires both source and derivative; failed generation calls are skipped rather than registered.
- Browser derivatives are 1000×625 WebP at quality 76. The registered 224 covers total approximately 24 MB of WebP bytes and 86 MB of source-JPEG bytes (decimal file-size totals).
- Added cover-manifest validation for known/unique story IDs, conventional paths, source and derivative existence, JPEG/WebP signatures, alt-text review state, and named evidence before any clearance claim.
- Generation remains capped at ten image calls per turn. The TOL-030 batch-04 proof was rejected for a rodent/ant subject mismatch; its revised batch-05 proof passed agent inspection and was registered. At the earlier batch-23 milestone, the final five existing-catalog covers, WLD-116–WLD-120, completed 224 registered drafts after agent contact-sheet and full-size inspection. No generic substitute was silently introduced.
- The subsequent global increment added ten records without generating art. Batch 24 contains blocked commissions for `GLB-001`–`GLB-010`; registration refuses them by default, and the explicit draft-only flag cannot set clearance. Current coverage is therefore 224/234 with ten labeled placeholders.

## Latest verification — cinematic and music increment

- `npm test` in `app/` — **PASS**.
  - 22/22 Node tests pass, covering release gates, exact global-source round-trips, offline import, source-hash tampering, protected-review reimport refusal, blocked cover registration, stale app copies, derived blockers, isolated JSON/CSV corruption, all five WAV loop drafts (format, zero start, junction-step continuity, edge-RMS no-dip), the one-shot intro's faded ends, and review-tracker music inventory/evidence separation.
  - Canonical validation reports 104 supplied + 120 world-fable + 10 global = **234 records**, 3 demos, 3 illustrated prototypes, 9 narration clips, **224 cover drafts**, `coverCoverageComplete: false`, 0 approved, 0 rights-cleared, and 0 published.
  - Server rendering passes for all three illustrated pilots, Home, `TOL-027`, `WLD-001`, `GLB-001`, and `GLB-007`, including global placeholder, source/license links, null-age messaging, specialist-review labels, and the Zuni inline-language warning.
  - **62/62 jsdom tests pass across 13 files**, including all 234 browser/manifest comparisons, specialist/age gates, Listen/Read position preservation, paused seeking, exact boundary and labeled estimated highlighting, transition handoff/cancellation, five-mood mapping, optional-bed idle silence/ducking/Pause/Resume/Stop/disable/retry/visibility cleanup, sentence/scene navigation and replay, keyboard handling, sleep-timer expiry, settings restoration, activities, speech/media handoffs, Previous/Next Story navigation, explicit Play all device/scene/route handoffs, pending-transition and manual-navigation cancellation, blocked-music fallback, blocked-play recovery, unsupported-narration fallback, spoken title/writer pre-roll on device and scene stories, sequential/shuffle queue order, compact-vs-full persistent bar, and route-level semantics.
- `cd app && npx tsc -b --pretty false` — **PASS**.
- `npm run lint` in `app/` — **PASS; 0 warnings and 0 errors**.
- `npm run build` in `app/` — **PASS**; 58 modules transformed, 13 JavaScript chunks, no size warning. The post-build guard passes for 9 HTML-referenced assets. The largest chunk is `catalog-tolstoy` at 272.83 KiB; `catalog-global` is 88.46 kB (26.97 kB gzip). The emitted CSS is 66.94 kB (13.24 kB gzip). The five loop drafts total approximately 1.69 MiB and are separate from the JavaScript chunks; this is not a real-network performance measurement.
- Live-preview availability — the exact configured preview host returned HTTP 200 for Home and `/stories/TOL-027` after adding that host to Vite’s explicit allowlist. This verifies routing/host acceptance only.
- `git diff --check` — **PASS**.

No real-browser, device-listening, pronunciation, visual, autoplay-policy, assistive-technology, literary, cultural, accessibility-conformance, artistic, or rights review was performed in this increment. The configured preview host and story route returned HTTP 200, but no browser executable or browser-automation package is available here; HTTP availability is not evidence of layout, animation, actual audio playback, or listening quality. These automated checks do not establish real-browser rendering, device-voice availability, browser autoplay behavior, accessibility conformance, artistic approval, cultural suitability, or rights clearance.

## Known limitations and risks

- Original Tolstoy PDFs/scans are absent; OCR cannot be fully verified in this workspace.
- Rights and source-edition provenance are unverified for every record, including world-fable imports, global candidates, and generated media. Preserved Standard Ebooks license statements are not named legal clearance.
- The ten global candidates are provisional English editions, not a finalized or representative world collection. Specific literary/cultural/age/sensitivity warnings remain for named reviewers and relevant communities; 90 of the requested 100 additions remain unsourced.
- The live app is an editorial development preview. Public deployment requires the applicable rights, editorial, sensitivity, media, accessibility, and quality reviews.
- Pilot illustrations, generated covers, and narration are AI-generated/synthetic drafts. Pronunciation, pacing, expressiveness, cultural interpretation, character consistency, alt-text quality, artistic quality, usage terms, and rights remain unreviewed.
- The synthetic voice was automatically assigned as `voice-00` after the earlier audition was skipped; it is not a user-selected human narrator.
- Only three records have custom scene art. Existing records have 224 generated cover drafts; ten global candidates have labeled placeholders and blocked commissions. All remain unreviewed, not approved illustrations.
- Browser speech synthesis is device/network dependent and is not a cleared narration track. Save/restore and timer tests use jsdom mocks, not real browsers or assistive technology.
- No browser executable is available here. Real-browser end-to-end, transition/background listening, loop-seam and speech-masking review, autoplay-policy, screen-reader, low-vision, responsive-device, motion-performance, multilingual, child/parent/teacher/artist, and offline reviews remain unperformed.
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

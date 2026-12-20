# Architecture

## Purpose and scope

Story Garden is a static, data-driven prototype for preserving, reviewing, and eventually publishing children’s stories. It begins with the supplied Tolstoy package, a separate world-fable import preview, and a distinct provisional global-story candidate aggregate. Importing a candidate does not finalize the literary pilot or complete an experience.

The governing requirements are in [`../VISION.md`](../VISION.md). The architecture must keep source preservation, editorial production, rights review, media production, rendering, interaction, and publication distinct. Importing a record is not completing an experience.

## Current stack

- Vite + React + TypeScript single-page application in `app/`.
- React Router for client-side routes.
- Canonical JSON copied into `app/src/content/` at development/build time.
- Browser speech synthesis for general catalog read-aloud plus synthetic MP3 scene narration in three clearly labeled pilots; no human narration service.
- No backend, accounts, advertising, analytics, or tracking in this version.

## Routes

- `/` — honest collection counts and demo prototypes.
- `/stories` — searchable/filterable catalog with URL-synced filters.
- `/stories/:id` — data-driven story record, source preview, or separate demo adaptation.
- `/about` — current inventory, rights, sensitivity, privacy, and accessibility status.

Unknown story IDs render a not-found state. No per-story page components are used.

## Content sources and derived outputs

| Layer | Files | Rule |
| --- | --- | --- |
| Preserved raw input | `stories.json`, `catalog.csv`, `all-stories.md`, `demo-retellings.json`, `content/aesopFables.json`, `content/sources/global/` | Do not silently rewrite historical/source material; global raw XHTML, licenses, commits, and hashes remain distinct |
| Source inventory | `content/inventory.json` | Derived audit of the 104-record supplied package only |
| Canonical aggregates | `content/canonical/stories.canonical.json`, `world-fables.canonical.json`, `global-stories.canonical.json`, `demo-retellings.canonical.json` | Schema 2.0.0 source of truth for app/status workflows; a shared registry prevents collection omissions |
| Derived per-story views | `content/canonical/stories/*.json` | Generated from the Tolstoy aggregate |
| Experience production | `content/experiences/pilots.json` | Separate draft art, revised synthetic narration, transcripts, credits, language tags, and interaction prompts; never changes canonical clearance |
| Cover production | `content/experiences/covers.json`, `source-art/covers/`, `cover-prompts/` | Generated-cover drafts for 224 existing records; ten global candidates have placeholders and blocked batch-24 commissions, with fail-closed review/clearance metadata |
| Prototype media | `app/public/media/pilots/`, `app/public/media/covers/`, `app/public/media/intro/` | Optimized WebP images, synthetic MP3 clips, and the original sample-free synthesized intro WAV; all remain draft/uncleared |
| Derived app copies | `app/src/content/*.json` | Byte-for-byte copies of canonical aggregates and the experience/cover manifests |
| Derived production manifest | `content/production/manifest.json`, `.csv` | Covers every canonical story; technical flags derived from evidence |

Run the derived-output workflow from the repository root:

```bash
node scripts/sync-content-outputs.cjs
node scripts/build-production-manifest.cjs
node scripts/validate-content.cjs
```

The world-fable and global-story reimport scripts are separate and guarded against overwriting recorded editorial, rights, specialist-review, or media work. The global importer works offline from preserved inputs and verifies exact commits, source/license hashes, titles, and paragraphs; its networked preservation script is a deliberate curation step, not a routine build. `scripts/canonical-collections.cjs` supplies the same explicit collection list to sync, cover planning, validation, and production-manifest generation. Manifest planning priorities are preserved from the existing manifest; clearance, blockers, and publication fields are derived rather than human-edited in the derived file.

## Schema 2.0.0

### Source and editorial text

```text
text.sourceText   preserved source material
text.sourceType   ocr_transcription | digital_import
text.status       ocr_draft_unverified | imported_text_unreviewed | editorial_draft | approved
text.approvedText separate approved text, or null
```

The retired `ocrDraft` field is rejected by validation. A born-digital import must not be labeled OCR, and preserved source text must not be copied into `approvedText` without named editorial review.

Global digital imports additionally carry `source.repository`, full `source.commit`, `source.path`, `source.sha256`, `licenseFile`, `licenseOrigin`, `licenseSha256`, and a non-clearance `licenseNote`. Validation resolves paths inside the preservation directories, hashes the actual files, and compares extracted titles/paragraphs with both the curation manifest and canonical `sourceText`. `ageRange` may be `null`, meaning no numeric range has been assessed; global candidates use null rather than inheriting the older suggested 5–10 range.

### Review evidence

- Text approval requires approved status, non-empty `approvedText`, `editorial.reviewedBy`, and `reviewedAt`.
- Editorial `publishReady` additionally requires named sensitivity review, review date, `ageGuidanceApproved: true`, and a valid assessed age range.
- When `literaryReviewRequired` or `culturalReviewRequired` is true, editorial/publication approval also requires the corresponding named reviewer and date. Missing or half-complete specialist evidence fails closed in both browser and Node helpers.
- Rights `publishCleared` requires `rights.reviewedBy`, `reviewedAt`, `jurisdiction`, and `clearanceBasis`.
- Demo and experience publication clearance independently require approved status, reviewer, date, and basis. A selected demo and experience must each pass their own helper before the parent story can pass the automated publication-evidence helper.
- Cleared audio requires a nonblank source; cleared illustrations require a non-empty asset list and a nonblank path for every item.

These fields record evidence; they do not automate or replace human judgment.

### Availability and computed status

`availability` is `catalog_only`, `demo_available`, or `published`. App status helpers independently calculate:

- source present;
- demo draft present;
- editorially approved;
- rights-cleared;
- published.

`published` requires published availability, editorial and sensitivity approval with a valid age range and any flagged literary/cultural evidence, rights clearance, cleared narration with a nonblank source, cleared illustrations with nonblank asset paths, and clearance for each selected demo/experience. Validation applies the same automated evidence policy to canonical data, browser helpers, and the derived manifest.

This technical result is not proof that every gate in `VISION.md` has passed. Complete provenance, accessibility conformance, artistic quality, and manual release approval still require human review; `availability: "published"` must not be set or used as deployment authorization until those reviews are complete.

## Story rendering

- `StoryPage` resolves any record by ID and supplies full source/release metadata to the shared `StoryGarden` information drawer. The primary reading surface keeps only concise preview, draft-media, synthetic-voice, placeholder-art, and estimated-follow-along labels; IDs, paths, hashes, review checklists, and production counts remain one tap away rather than being deleted.
- `StoryGarden` provides one stable story heading and focus target, minimal Listen/Read controls, Previous/Next Story links, a moving cover or labeled-placeholder backdrop, and an info drawer containing detailed notes and intro controls. `StoryIntroProvider` sits inside the router and above `PlayerProvider`, so the route and mini-player share one intro state. `PlaybackQueueProvider` sits inside `PlayerProvider` and the router. Story ID changes reset route-scoped intro state and clean up audio without remounting the player during ordinary browsing. Mode changes alter presentation without remounting the reader or resetting its position; story navigation explicitly clears the old device player and unmounts old media. When the full reader is visible, `StoryGarden` registers the full transport so the persistent `NowPlayingBar` collapses to status, Stop, and order controls instead of repeating the story page's transport, restoring full controls only while browsing away.
- Listen uses a full-viewport illustration backdrop, cinematic scrim, transform/opacity camera movement, scene crossfades, prominent active text, and compact bottom transport controls. Read uses warm paper-like pages, oversized editorial titles, comfortable typography, cover/scene illustrations, clear scene breaks, and scrolling/page controls. Animations pause while the document is hidden and have reduced-motion alternatives; catalog covers move only on hover/focus rather than all drifting at once.
- A separate demo script renders `DemoExperience`; its adaptation label and clearance state come from data. Read renders all illustrated scene pages while Listen retains the current scene and crossfading backdrops.
- `StoryArtwork` uses validated pilot covers or registered generated-cover drafts when present. Existing records have 224 registered generated-cover drafts; the ten global candidates use an explicit temporary placeholder and blocked commissions. Generated-draft coverage is 224/234 and is neither complete nor human approval/publication clearance.
- Illustrated demos add scene images, direct scene and PageUp/PageDown/[ ] navigation, `SceneAudio`, picture sequencing, specific reflection prompts, and imagined-ending choices. Manual audio offers play/pause, replay, seeking, speed, transcripts, and keyboard shortcuts without automatic advancement. The explicit Play all queue additionally advances scenes and stories.
- Non-demo records render the complete selected display text through the integrated reader; the previous six-part truncation and separate duplicate transcript have been removed. Both views share sentence position, scrubbing, rate, replay, transcript/caption visibility, and story navigation.
- Until editorial approval, `getDisplayText` returns preserved `sourceText`, with OCR/import-specific warnings.
- Preserved source remains available separately from approved text where applicable.
- Story details expose source/origin, exact commit and license links where available, region/tradition, language-edition notes, text status, editorial/status warnings, flagged literary and cultural review state, rights evidence state, assessed or null age guidance, media availability, and publication state. Global candidates are labeled provisional sourcing candidates, not child-ready or “Tolstoy level” approvals.
- Interaction templates are selected by activity ID. New templates should be reusable components, not story-specific pages.

## Narration and calm defaults

`PlayerProvider` uses browser `speechSynthesis`; availability and voice quality depend on the device. It is not a recorded-narration pipeline and may require network voices.

Manual browser-speech playback does not auto-advance and can continue across client-side browsing through the mini-player unless a story link explicitly clears it. Both device and recorded-scene playback open with the story title and writer spoken from `storyTitle.ts` before the first sentence; resume, sentence replay, and live position changes never re-announce it, and a failed or cancelled title never blocks narration. Continuous playback is separate and opt-in: **Play all** starts `PlaybackQueueProvider`, which synchronizes the queue story, device player, recorded scene index, and browser route. It advances after a short cinematic hold, cancels on manual route navigation, and never starts on page load. The queue exposes a sequential/shuffle order switch: shuffle rebuilds a Fisher–Yates bag of the remaining collection at run start and on mode change, consumes it on auto-advance and Next, and keeps Previous in canonical story order. The former independent auto-next setting and timer were removed so saved preferences cannot bypass the queue. A blocked media handoff or device error pauses with a visible Resume action through explicit scene callbacks and device-pause events; an eight-second no-`onstart` watchdog covers silent speech-start failure. Unsupported device narration fails closed to reading. Queue-aware capture shortcuts prevent the older manual shortcut handler from desynchronizing Pause or navigation. The integrated reader shares `narrationText.ts` between speech and visible text, and adds sentence replay/navigation, paused seeking, active sentence highlighting, real `onboundary` character-offset word highlighting when the device supplies it, keyboard shortcuts, a sleep timer, and locally persisted voice/rate/highlight/timer preferences. A separate sentence-level live announcement avoids announcing every word. The provider and its context/hook are separate modules (`player.tsx` and `playerContext.ts`), preserving Fast Refresh boundaries. Jsdom tests cover stale callbacks, sentence controls, shortcuts, timer expiry, settings restoration, mode/position preservation, next/previous navigation, device/route handoff, scene/scene/device handoff, blocked-play recovery, unsupported narration, and navigation cancellation. These mocks do not verify real device voices, autoplay policy, or browser playback.

Pilot `SceneAudio` uses local revised synthetic MP3 clips rather than device speech. Each scene has independent manual playback, replay, seeking, rate controls, a matching transcript, keyboard shortcuts, and an explicit finished state; changing scenes stops the previous clip and manual playback does not auto-advance. When the explicit queue owns the scene, registered play/pause/end/error callbacks advance the scene index and eventually hand off to the next route’s device or recorded player. Shared events stop device speech when scene audio starts and pause scene audio when device speech starts. Since these MP3s have no word-alignment metadata, Listen offers a visible **estimated follow-along** driven by clip progress; its sentence/phrase/word emphasis is explicitly labeled not word-aligned and is not represented as exact synchronization. The transcript remains the authoritative text.

`IntroMusicProvider` coordinates explicit dramatic story-change transitions and an optional story-mood bed. `StoryLink` calls `playTransition(storyId, undefined, true)` only for explicit unmodified story navigation; same-route, modified, new-tab, and download activations are excluded. Explicit **Play all** entry and story changes use the queue-coordinated transition path with a forced fresh transition for each queue story change (including returning to a previously completed story), plus a bounded fallback handoff so blocked or unsupported music never prevents narration. Direct page loads and scene changes do not start music. Ordinary manual narration still uses the existing player intro path; `skipIntro` is reserved for internal post-transition callbacks, not a blanket queue bypass.

`storyMusic.ts` maps broad theme/summary/title keywords into five non-cultural mood profiles: wonder, adventure, wisdom, tender, and mystery. `scripts/generate-story-music.py` deterministically synthesizes five local 8-second, 22,050 Hz, 16-bit mono PCM loops without samples or network access. Because those beds loop forever in the background, each file is generated as exactly one period of a periodic waveform—every frequency is quantized to the 1/8 Hz loop grid, components start in phase at zero amplitude, and no fade is applied—so the loop junction has no click and no fade-to-silence dip; automated tests assert the boundary step and edge RMS, and human listening review still remains required. The optional bed starts **off**, is never enabled by page load, ducks to multiplier 0.18 beneath narration, and has visible Music enable/disable, mute, and volume controls. Pause, Stop, story changes, navigation cancellation, page hiding, and sleep-timer expiry pause/cancel the bed as appropriate. A rejected audio start exposes a visible retry action and does not block narration.

The deterministic transition generator also uses synthesized tones/noise rather than external samples and includes fades. The transition asset is a **one-shot** cue—the app plays it once and ends on the audio element's `ended` event—so its faded ending is intentional; only the five `media/music` mood beds loop, and those are generated without fades. Provider tokens and timers invalidate cancelled handoffs; device pause, Stop, and story clearing cancel matching pending transitions. Scene changes cancel stale callbacks, while same-scene mode switches preserve the audio element. Transition start pauses competing narration, and transition end invokes the intended narration callback without overlapping the two. Transition and background mute/volume are separate from narration.

All music and narration remain synthetic, unreviewed, and uncleared. Mood labels are product heuristics, not claims of native-language fidelity, cultural suitability, or listening approval. Jsdom tests cover per-element media calls, event/state transitions, cancellation, theme mapping, offline silence, ducking, and failure fallback, not actual browser playback or listening. WAV-signature tests establish format only. `docs/NARRATION_PILOT.md` defines the future human-produced narration, consent, master-preservation, listening-review, and media-clearance pathway; no recorded narration or cleared music exists yet.

## Validation and release policy

`scripts/validate-content.cjs` checks:

- schema versions and count consistency;
- globally unique story IDs and exact source/package ID sets;
- Tolstoy source text against `stories.json`;
- world-fable text/title against the preserved local digital source;
- global curated metadata, exact XHTML titles/paragraphs, full commit-pinned origins, preservation-path containment, and raw-source/license SHA-256 hashes;
- canonical, per-story, experience, cover, blocked-commission, and app-copy freshness;
- experience references, language tags, alt text, credits, transcripts, assets, file signatures, and clearance evidence;
- generated-cover known/unique IDs, preserved JPEG sources, optimized WebP derivatives, file signatures, alt-text review state, and fail-closed clearance evidence;
- demo references, answers, and clearance evidence;
- text, editorial, sensitivity, rights, and media evidence;
- every derived manifest base/pipeline/blocker field against canonical evidence, experience metadata freshness, and every CSV cell against its JSON record;
- every `availability: "published"` record against the encoded publication-evidence gates;
- negative release-gate fixtures and isolated stale JSON/CSV rejection tests through `npm test`.

Run it together with:

```bash
cd app
npm test
npm run lint
npm run build
```

Automated checks cannot establish complete provenance, literary quality, legal clearance, cultural suitability, accessibility conformance, artistic quality, or manual release approval by themselves. Manual release review remains mandatory. The jsdom interaction suite supplements these checks but is not a real-browser or assistive-technology audit.

The protected Story Editor (`/editor`, `app/src/editor/`) is a founder-only GUI over the same content pipeline: a Vite dev/preview middleware (`app/editor-api.mjs`) routes `/api/editor/*` to `scripts/editor-store.cjs` behind a passphrase header. Workflow states (Draft, In Review, Approved, Published, Unpublished), the six-item review checklist, and unsaved review progress live in the internal sidecar `content/editorial/workflow.json`; version snapshots and the activity log live beside it and are never shipped to readers. Every canonical mutation is an atomically consistent bundle — text edits carry status plus named reviewer and date, approvals commit the full editorial evidence, publishing reuses `release-gates.cjs` — and each save snapshots the previous record, regenerates derived outputs (app copies, per-story views, production manifest), re-runs `validate-content`, and rolls back on failure, so the editor cannot bypass a release gate or leave the repository inconsistent. The production static build ships no editor API.

## Target boundaries for scale

The production build separates React, router/vendor, Tolstoy, world-fable, global-candidate, and pilot modules into distinct chunks. The entry is small and no chunk exceeds Vite’s default warning threshold, but static catalog imports still cause the catalog chunks to be module-preloaded. The global increment adds a separate approximately 88.46 kB chunk (26.97 kB gzip), so eager bytes increase rather than remaining unchanged. `app/scripts/check-build.mjs` verifies HTML asset references, expected chunks—including `catalog-global`—and the size threshold after every build; a broad Tolstoy filename match was corrected after this guard caught the global chunk being misrouted.

Before expanding through the remaining 90 requested additions or toward thousands of records, introduce true lazy loading and the following boundaries:

1. collection/story content manifests and lazy-loaded text;
2. separate media manifests and responsive, lazy-loaded assets;
3. versioned editorial/rights review interfaces with audit history;
4. real-browser interaction, media playback, and accessibility tests alongside the existing jsdom/release tests;
5. offline story packs and caching with explicit version updates;
6. a publication service or static publishing pipeline that consumes only validated release candidates.

These are planned boundaries, not implemented claims. See `IMPLEMENTATION_STATUS.md` for the prioritized backlog.

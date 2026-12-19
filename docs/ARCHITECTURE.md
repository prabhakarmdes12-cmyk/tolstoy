# Architecture

## Purpose and scope

Story Garden is a static, data-driven prototype for preserving, reviewing, and eventually publishing children’s stories. It begins with the supplied Tolstoy package and currently includes a separate world-fable import preview.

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
| Preserved raw input | `stories.json`, `catalog.csv`, `all-stories.md`, `demo-retellings.json`, `content/aesopFables.json` | Do not silently rewrite historical/source material |
| Source inventory | `content/inventory.json` | Derived audit of the 104-record supplied package only |
| Canonical aggregates | `content/canonical/stories.canonical.json`, `world-fables.canonical.json`, `demo-retellings.canonical.json` | Schema 2.0.0 source of truth for app/status workflows |
| Derived per-story views | `content/canonical/stories/*.json` | Generated from the Tolstoy aggregate |
| Experience production | `content/experiences/pilots.json` | Separate draft art, revised synthetic narration, transcripts, credits, language tags, and interaction prompts; never changes canonical clearance |
| Cover production | `content/experiences/covers.json`, `source-art/covers/`, `cover-prompts/` | Generated-cover drafts for all 224 records with preserved JPEGs, reproducible commissions, alt-text review state, and fail-closed clearance metadata |
| Prototype media | `app/public/media/pilots/`, `app/public/media/covers/` | Optimized WebP images and MP3 clips referenced by the experience/cover manifests |
| Derived app copies | `app/src/content/*.json` | Byte-for-byte copies of canonical aggregates and the experience/cover manifests |
| Derived production manifest | `content/production/manifest.json`, `.csv` | Covers every canonical story; technical flags derived from evidence |

Run the derived-output workflow from the repository root:

```bash
node scripts/sync-content-outputs.cjs
node scripts/build-production-manifest.cjs
node scripts/validate-content.cjs
```

The world-fable reimport script is separate and guarded against overwriting recorded editorial, rights, or media work. Manifest planning priorities are preserved from the existing manifest; clearance and publication fields are not human-edited in the derived file.

## Schema 2.0.0

### Source and editorial text

```text
text.sourceText   preserved source material
text.sourceType   ocr_transcription | digital_import
text.status       ocr_draft_unverified | imported_text_unreviewed | editorial_draft | approved
text.approvedText separate approved text, or null
```

The retired `ocrDraft` field is rejected by validation. A born-digital import must not be labeled OCR, and preserved source text must not be copied into `approvedText` without named editorial review.

### Review evidence

- Text approval requires approved status, non-empty `approvedText`, `editorial.reviewedBy`, and `reviewedAt`.
- Editorial `publishReady` additionally requires named sensitivity review, review date, and `ageGuidanceApproved: true`.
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

`published` requires published availability, editorial and sensitivity approval, rights clearance, cleared narration with a nonblank source, cleared illustrations with nonblank asset paths, and clearance for each selected demo/experience. Validation applies the same automated evidence policy to canonical data, browser helpers, and the derived manifest.

This technical result is not proof that every gate in `VISION.md` has passed. Complete provenance, accessibility conformance, artistic quality, and manual release approval still require human review; `availability: "published"` must not be set or used as deployment authorization until those reviews are complete.

## Story rendering

- `StoryPage` resolves any record by ID.
- A separate demo script renders `DemoExperience`; its adaptation label and clearance state come from data.
- `StoryArtwork` uses validated pilot covers or registered generated-cover drafts when present. All 224 records currently have registered generated-cover drafts; any future uncovered record uses an explicit temporary placeholder. Generated-draft coverage is not human approval or publication clearance.
- Illustrated demos add scene images, direct scene navigation, `SceneAudio`, picture sequencing, specific reflection prompts, and imagined-ending choices. Audio offers play/pause, replay, seeking, speed, transcripts, and no automatic advancement.
- Non-demo records render the complete selected display text through the integrated reader; the previous six-part truncation and separate duplicate transcript have been removed.
- Until editorial approval, `getDisplayText` returns preserved `sourceText`, with OCR/import-specific warnings.
- Preserved source remains available separately from approved text where applicable.
- Story details expose source/origin, text status, editorial status, rights evidence state, age-guidance state, media availability, and publication state.
- Interaction templates are selected by activity ID. New templates should be reusable components, not story-specific pages.

## Narration and calm defaults

`PlayerProvider` uses browser `speechSynthesis`; availability and voice quality depend on the device. It is not a recorded-narration pipeline and may require network voices.

Browser-speech playback can continue across client-side navigation. Automatic next-story playback is off by default to avoid an endless-consumption default. The integrated reader shares `narrationText.ts` between speech and visible text, and adds sentence replay/navigation, highlighting, keyboard shortcuts, a sleep timer, and locally persisted preferences. The provider and its context/hook are separate modules (`player.tsx` and `playerContext.ts`), preserving Fast Refresh boundaries. The context value is built from the current render rather than an incomplete memo, and story-ID ref synchronization occurs in an effect; jsdom tests cover stale callbacks, sentence controls, shortcuts, timer expiry, settings restoration, and next/previous navigation. These mocks do not verify real device voices or browser playback.

Pilot `SceneAudio` uses local revised synthetic MP3 clips rather than device speech. Each scene has independent playback, replay, seeking, rate controls, a matching transcript, and an explicit finished state; changing scenes stops the previous clip and nothing auto-advances. Shared events stop device speech when scene audio starts and pause scene audio when device speech starts. Generation tokens invalidate stale speech callbacks, and keyed source changes remount the scene player to reset its state. Jsdom tests cover these event/state transitions, not actual browser playback. The assigned synthetic voice and all pronunciation/pacing require human review. `docs/NARRATION_PILOT.md` defines the future human-produced narration, consent, master-preservation, listening-review, and media-clearance pathway; no recorded narration exists yet.

## Validation and release policy

`scripts/validate-content.cjs` checks:

- schema versions and count consistency;
- globally unique story IDs and exact source/package ID sets;
- Tolstoy source text against `stories.json`;
- world-fable text/title against the preserved local digital source;
- canonical, per-story, experience, cover, and app-copy freshness;
- experience references, language tags, alt text, credits, transcripts, assets, file signatures, and clearance evidence;
- generated-cover known/unique IDs, preserved JPEG sources, optimized WebP derivatives, file signatures, alt-text review state, and fail-closed clearance evidence;
- demo references, answers, and clearance evidence;
- text, editorial, sensitivity, rights, and media evidence;
- every derived manifest base/pipeline field against canonical evidence, experience metadata freshness, and every CSV cell against its JSON record;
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

## Target boundaries for scale

The production build separates React, router/vendor, Tolstoy, world-fable, and pilot modules into distinct chunks. The entry is small and no chunk exceeds Vite’s default warning threshold, but static catalog imports still cause the catalog chunks to be module-preloaded; total initial bytes are broadly unchanged. `app/scripts/check-build.mjs` verifies HTML asset references, expected chunks, and the size threshold after every build.

Before expanding toward thousands of records, introduce true lazy loading and the following boundaries:

1. collection/story content manifests and lazy-loaded text;
2. separate media manifests and responsive, lazy-loaded assets;
3. versioned editorial/rights review interfaces with audit history;
4. real-browser interaction, media playback, and accessibility tests alongside the existing jsdom/release tests;
5. offline story packs and caching with explicit version updates;
6. a publication service or static publishing pipeline that consumes only validated release candidates.

These are planned boundaries, not implemented claims. See `IMPLEMENTATION_STATUS.md` for the prioritized backlog.

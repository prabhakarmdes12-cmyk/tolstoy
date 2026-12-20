# Story Garden

A prototype children’s literary library beginning with the supplied Tolstoy collection and growing toward a multilingual, accessible home for stories worth passing on.

**[VISION.md](VISION.md) is the governing product, editorial, and engineering document.** Read it before changing content states, publication behavior, architecture, or design.

## Current status — 2026-12-18

This is an editorial and engineering prototype, **not a published library**.

| Measure | Count |
| --- | ---: |
| Supplied source-package records | 104 |
| World-fable import previews | 120 |
| Provisional global-story candidates | 10 |
| Featured original transcription drafts | 1 |
| Total catalog records | 235 |
| Demo adaptation drafts | 3 |
| Illustrated listening prototypes | 3 |
| Draft scene images / synthetic narration clips | 9 / 9 |
| Generated cover drafts registered | 225 / 235 (10 labeled placeholders; all reviews pending) |
| Editorially approved | 0 |
| Rights-cleared | 0 |
| Published | 0 |

The 104 source-package records comprise 103 Hindi Tolstoy-collection entries and `YAV-001`, separately credited to Yuri Averenkov. The world-fable file imports 120 of the 147 records preserved in `content/aesopFables.json`; it is not represented as a complete or rights-cleared Aesop edition. Ten separate `GLB-*` records are provisional candidates toward the requested 100 additional world stories; 90 remain unsourced. Their titles are not finalized, all are English digital editions rather than native-language editions (`GLB-007` also preserves Zuni songs without verified inline language markup), and none has established “Tolstoy level” quality, cultural suitability, age appropriateness, or rights clearance. See [the global candidate register](docs/GLOBAL_STORY_PILOT.md).

Three pilots include nine AI-generated draft WebP illustrations and nine revised synthetic MP3 narration clips with matching transcripts, seeking, replay, and speed controls. These are not human-reviewed or rights-cleared production assets. Existing records have 225 registered generated raster cover drafts with preserved JPEG sources and optimized WebPs; the ten new candidates use labeled placeholders and blocked cover commissions. Coverage is therefore 225/235, not complete. Every cover still requires human art, editorial, cultural, accessibility, alt-text, and rights review; this is not publication clearance. The browser reader now has distinct cinematic **Listen** (full-screen story artwork under a minimal frosted-glass bottom HUD with identity, karaoke sentence, transport, and progress) and illustrated book-style **Read** views with shared story position, sentence/seek controls, keyboard shortcuts, transcripts, and Previous/Next Story navigation. An original sample-free synthesized transition plays on explicit story selection and Play all story changes, then hands off to narration through coordinated audio events; direct page loads remain silent. Five optional, quiet story-mood loop drafts are **off by default**, duck under narration, and have separate Music enable/mute/volume controls. Device speech uses real boundary events for word highlighting when available. Recorded pilots label their progress-based follow-along as estimated and not word-aligned. Manual playback does not advance; **Play all** is explicit.

## Repository map

- `VISION.md` — mission, responsibilities, release gates, architecture principles, and milestones.
- `catalog.csv`, `stories.json`, `all-stories.md` — supplied Tolstoy-package catalog and preserved source material.
- `demo-retellings.json` — three supplied editorial demo adaptations.
- `content/aesopFables.json` — preserved local source for the world-fable import preview.
- `content/sources/global/` — curated global-candidate metadata, immutable raw XHTML, license files, and SHA-256 provenance.
- `content/inventory.json` — derived audit of the 104-record supplied package.
- `content/canonical/` — schema 2.0.0 canonical aggregates and derived per-story views, including the separate global-candidate aggregate.
- `content/production/` — derived JSON/CSV production manifest covering all 235 records.
- `content/editorial/` — internal Story Editor state: workflow states/checklist/review drafts (`workflow.json`), version snapshots, and the activity log; never shipped to readers.
- `content/experiences/pilots.json` — separate prototype art, narration, transcript, credit, and interaction manifest.
- `content/experiences/covers.json` — fail-closed generated-cover draft manifest; sources and review states remain separate from canonical clearance.
- `content/experiences/source-art/covers/` and `cover-prompts/` — durable JPEG masters and reproducible batch commissions.
- `scripts/` — import, derived-output, artwork-batch, manifest, validation, and deterministic original WAV synthesis tools (`generate-intro-music.py`, `generate-story-music.py`).
- `app/` — Vite, React, and TypeScript prototype; optimized media is in `app/public/media/`, including the labeled synthetic `media/intro/dramatic-intro.wav` one-shot transition cue and five seamless-looping `media/music/` story-mood loop drafts.
- `docs/` — architecture, content audit, implementation status, `GLOBAL_STORY_PILOT.md` (provisional source/review register), and `NARRATION_PILOT.md` (recorded-narration plan only).

## Run and check

```bash
node scripts/validate-content.cjs
cd app
npm ci
npm test
npm run lint
npm run build
npm run dev
```

The content validator checks source fidelity, unique IDs, canonical/app/per-story copy freshness, global XHTML/title/paragraph and SHA-256 license/source correspondence, blocked cover commissions, demo references, experience assets and transcripts, generated-cover sources/derivatives and review states, manifest consistency, and the encoded publication-evidence gates. `npm test` runs 32 Node tests (including negative gates, source/import/corruption fixtures, local WAV format and loop-boundary checks, one-shot intro checks, review-tracker music-inventory/evidence tests, and Story Editor workflow/gate tests), server-rendered smoke checks, and **84 jsdom interaction tests across 16 files**. Coverage includes browser/manifest parity for all 235 records, Listen/Read position preservation, boundary/estimated highlighting, transition/music handoff and cancellation, optional-bed defaults/ducking/controls/retry, queue cancellation, visibility cleanup, and blocked-music fallback, keyboard controls, Previous/Next Story navigation, spoken title/writer pre-roll, sequential/shuffle queue order, compact-vs-full persistent bar with full-screen Now Playing (karaoke sentence, transport, Up next), PDF-reader controls (text size/spacing/width/theme, persisted), text-embedded अध्याय chapter headings with plate figures, chapter jump nav and intro skip, the featured hero and short/long length filter, Story Editor authentication/listing/publishing flows, and route-level semantics. These tests do not replace real-browser playback, listening, visual, motion, or assistive-technology review. Synthesis does not establish listening approval or rights clearance. Lint reports zero warnings and zero errors; see `docs/IMPLEMENTATION_STATUS.md` for the remaining backlog.

## Story Editor (founder workflow)

The entire editorial and publishing workflow runs from a graphical interface — no JSON edits, no CLI commands, no source changes:

```bash
cd app
npm run dev        # the editor API exists only on the dev/preview server
# open http://localhost:5173/editor
```

- **Sign in** with the editor passphrase (`STORY_EDITOR_PASSPHRASE` in `.env`, see `.env.example`; development default `story-garden-editor`). The route is not linked from public navigation.
- **Open any of the 235 stories** and work in five states: **Draft → In Review → Approved → Published**, plus **Unpublished** when a live story is pulled back.
- **Tabs:** edit the story text (with reviewer name — the preserved source is never overwritten), preview illustrations/scenes/narration and listen with the device voice, enter source provenance (read-only) and rights information, work the six-item review checklist and record your review, and browse version history with restore plus an internal activity log.
- **Publish Story** appears once a story is Approved, and only fires when every clearance gate passes — editorial, sensitivity/age, required specialist reviews, rights, narration, illustrations, and any selected demo/experience. Blockers are listed honestly; the server re-checks with the same logic as the content validator, so checks cannot be bypassed. A rights change that breaks clearance on a live story auto-unpublishes it.
- Provenance, version history, and review evidence are retained internally under `content/editorial/` and are never exposed to readers or children using the site.

## Content workflow

Canonical aggregates are the source of truth. Do not edit `app/src/content/` or per-story derived views independently.

After an intentional canonical or experience-manifest change:

```bash
node scripts/sync-content-outputs.cjs
node scripts/build-production-manifest.cjs
node scripts/validate-content.cjs
```

`node scripts/build-world-fables.cjs` reimports the first 120 records from the preserved Aesop source. It is not a routine build step and resets unapproved import metadata. It refuses to overwrite recorded editorial, rights, or media work unless `--force-reimport` is explicitly supplied after a deliberate migration review.

`node scripts/build-global-stories.cjs` independently rebuilds the separate global-candidate aggregate from `content/sources/global/` after verifying exact commits, source/license hashes, titles, and paragraphs. It does not alter the Aesop source or aggregate and has the same protected-work refusal. `scripts/preserve-global-sources.py` is a networked curation tool, not a routine build step. A shared collection registry keeps sync, cover planning, validation, and production-manifest generation aware of every canonical aggregate.

The production manifest preserves human planning priorities from the existing manifest and derives technical status from canonical records. Manifest inclusion, catalog availability, and demo availability do **not** imply publication.

## Literary, rights, and child-safety rules

- Preserved OCR and born-digital imports are stored as `text.sourceText` with an explicit `sourceType`; they are not approved literature.
- Approved editorial text is separate and requires named human review.
- Rights clearance requires reviewer, date, jurisdiction, and basis for the actual text/edition/media assets.
- Publication also requires sensitivity and age review, cleared narration and illustrations, accessibility review, artistic-quality review, and passing release checks. Automation checks recorded evidence; it does not grant human approval or authorize deployment.
- Historical or traditional authorship does not by itself clear a specific translation, transcription, edition, imported wording, illustration, or recording.
- The live app is an editorial development preview. Do not publicly deploy preserved source previews or adaptations until applicable rights and editorial reviews are complete.
- The original Tolstoy PDFs/scans are not present here. OCR may contain substitutions, omissions, and punctuation or line-break errors.
- Some tales depict cruelty, animal deaths, domestic abuse, decapitation, colonial-era labels, religious material, or despair. Existing numeric age ranges remain suggestions until approved by named reviewers; new global candidates have `ageRange: null` until assessment. Literary and relevant cultural/community review are separately required and fail closed when flagged.
- No accounts, ads, tracking, or manipulative rewards are enabled in this prototype. Continuous playback is opt-in through **Play all**; there is no autoplay-on-load. Manual navigation cancels the queue, and blocked or unsupported playback fails closed to a visible Resume/read alternative.

See [docs/CONTENT_AUDIT.md](docs/CONTENT_AUDIT.md) for source risks and [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for technical boundaries.

# Story Garden

A prototype children’s literary library beginning with the supplied Tolstoy collection and growing toward a multilingual, accessible home for stories worth passing on.

**[VISION.md](VISION.md) is the governing product, editorial, and engineering document.** Read it before changing content states, publication behavior, architecture, or design.

## Current status — 2026-12-19

This is an editorial and engineering prototype, **not a published library**.

| Measure | Count |
| --- | ---: |
| Supplied source-package records | 104 |
| World-fable import previews | 120 |
| Total catalog records | 224 |
| Demo adaptation drafts | 3 |
| Illustrated listening prototypes | 3 |
| Draft scene images / synthetic narration clips | 9 / 9 |
| Generated cover drafts registered | 224 / 224 (generated drafts; review pending) |
| Editorially approved | 0 |
| Rights-cleared | 0 |
| Published | 0 |

The 104 source-package records comprise 103 Hindi Tolstoy-collection entries and `YAV-001`, separately credited to Yuri Averenkov. The world-fable file imports 120 of the 147 records preserved in `content/aesopFables.json`; it is not represented as a complete or rights-cleared Aesop edition.

Three pilots include nine AI-generated draft WebP illustrations and nine revised synthetic MP3 narration clips with matching transcripts, seeking, replay, and speed controls. These are not human-reviewed or rights-cleared production assets. All 224 records have registered generated raster cover drafts with preserved JPEG sources and optimized WebPs. Generated-draft coverage is complete, but every cover still requires human art, editorial, cultural, accessibility, alt-text, and rights review; this is not publication clearance. The browser reader now has distinct cinematic **Listen** and illustrated book-style **Read** views with shared story position, sentence/seek controls, keyboard shortcuts, transcripts, and Previous/Next Story navigation. A short original sample-free synthesized intro draft starts only after user interaction and hands off to narration through coordinated audio events; music mute/volume controls are separate from narration. Device speech uses real boundary events for word highlighting when available. Recorded pilots label their progress-based follow-along as estimated and not word-aligned. Automatic advancement is off by default.

## Repository map

- `VISION.md` — mission, responsibilities, release gates, architecture principles, and milestones.
- `catalog.csv`, `stories.json`, `all-stories.md` — supplied Tolstoy-package catalog and preserved source material.
- `demo-retellings.json` — three supplied editorial demo adaptations.
- `content/aesopFables.json` — preserved local source for the world-fable import preview.
- `content/inventory.json` — derived audit of the 104-record supplied package.
- `content/canonical/` — schema 2.0.0 canonical aggregates and derived per-story views.
- `content/production/` — derived JSON/CSV production manifest covering all 224 records.
- `content/experiences/pilots.json` — separate prototype art, narration, transcript, credit, and interaction manifest.
- `content/experiences/covers.json` — fail-closed generated-cover draft manifest; sources and review states remain separate from canonical clearance.
- `content/experiences/source-art/covers/` and `cover-prompts/` — durable JPEG masters and reproducible batch commissions.
- `scripts/` — import, derived-output, artwork-batch, manifest, validation, and `generate-intro-music.py` (deterministic original WAV synthesis) tools.
- `app/` — Vite, React, and TypeScript prototype; optimized media is in `app/public/media/`, including the labeled synthetic `media/intro/dramatic-intro.wav` draft.
- `docs/` — architecture, content audit, implementation status, and `NARRATION_PILOT.md` (recorded-narration plan only).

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

The content validator checks source fidelity, unique IDs, canonical/app/per-story copy freshness, demo references, experience assets and transcripts, generated-cover sources/derivatives and review states, manifest consistency, and the encoded publication-evidence gates. `npm test` also runs negative gate fixtures, isolated JSON/CSV corruption tests, server-rendered smoke checks, and 38 jsdom interaction tests across 10 files, including browser/manifest parity for all 224 records, Listen/Read position preservation, boundary/estimated highlighting, intro handoff/cancellation, keyboard controls, Previous/Next Story navigation, and route-level landing-page, pilot-audio, language, and skip-target semantics. These tests do not replace real-browser playback, listening, visual, or assistive-technology review. Lint currently reports zero warnings and zero errors; see `docs/IMPLEMENTATION_STATUS.md` for the remaining engineering and human-review backlog.

## Content workflow

Canonical aggregates are the source of truth. Do not edit `app/src/content/` or per-story derived views independently.

After an intentional canonical or experience-manifest change:

```bash
node scripts/sync-content-outputs.cjs
node scripts/build-production-manifest.cjs
node scripts/validate-content.cjs
```

`node scripts/build-world-fables.cjs` reimports the first 120 records from the preserved Aesop source. It is not a routine build step and resets unapproved import metadata. It refuses to overwrite recorded editorial, rights, or media work unless `--force-reimport` is explicitly supplied after a deliberate migration review.

The production manifest preserves human planning priorities from the existing manifest and derives technical status from canonical records. Manifest inclusion, catalog availability, and demo availability do **not** imply publication.

## Literary, rights, and child-safety rules

- Preserved OCR and born-digital imports are stored as `text.sourceText` with an explicit `sourceType`; they are not approved literature.
- Approved editorial text is separate and requires named human review.
- Rights clearance requires reviewer, date, jurisdiction, and basis for the actual text/edition/media assets.
- Publication also requires sensitivity and age review, cleared narration and illustrations, accessibility review, artistic-quality review, and passing release checks. Automation checks recorded evidence; it does not grant human approval or authorize deployment.
- Historical or traditional authorship does not by itself clear a specific translation, transcription, edition, imported wording, illustration, or recording.
- The live app is an editorial development preview. Do not publicly deploy preserved source previews or adaptations until applicable rights and editorial reviews are complete.
- The original Tolstoy PDFs/scans are not present here. OCR may contain substitutions, omissions, and punctuation or line-break errors.
- Some tales depict cruelty, animal deaths, or despair. Numeric age ranges remain suggestions until approved by named reviewers.
- No accounts, ads, tracking, or manipulative rewards are enabled in this prototype. Automatic next-story playback is off by default.

See [docs/CONTENT_AUDIT.md](docs/CONTENT_AUDIT.md) for source risks and [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for technical boundaries.

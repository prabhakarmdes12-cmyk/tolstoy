# Architecture

## Goal
A static, data-driven children’s library for the Tolstoy collection that can grow from 3 demo experiences to 104 cataloged stories without per-story page hardcoding.

## Stack
- Vite + React + TypeScript (static SPA)
- React Router for routes
- Content bundled as JSON from `content/canonical/` into `app/src/content/`
- No backend, no accounts, no tracking in v1

## Routes
- `/` home
- `/stories` searchable/filterable catalogue
- `/stories/:id` story detail (demo experience or OCR draft reader)
- `/about` rights/editorial/about

## Content model
- Canonical story record: `content/canonical/stories.canonical.json` (schema v1.0.0)
- Demo scripts: `content/canonical/demo-retellings.canonical.json` (editorial demo only)
- Inventory/audit: `content/inventory.json`
- Production manifest: `content/production/manifest.json|csv`

Key rule: OCR text stays `ocrDraft` (unverified). `approvedText`/`publishReady`/rights clearance required before publication.

## Story engine
- Single `StoryPage` renders any story by id.
- If a demo script exists: `DemoExperience` renders scene navigation, comprehension question, feedback, and an activity component mapped by `activity` id.
- If no demo script: “Guided reading (draft)” splits OCR draft into readable parts + reflection prompt; full OCR hidden behind explicit disclosure.
- Unavailable media/approval/rights shown truthfully.

## Interaction templates (extensible)
- `drop_pebbles` (count/visual progress)
- `free_the_lion` (sequence ordering)
- `sequence_the_race` (sequence ordering)
New templates should be added as components keyed by `demo.activity`/`interactive.template`; no per-story hardcoded pages.

## Editorial workflow (intended)
import -> OCR draft present -> proofreading/adaptation -> sensitivity/age review -> rights/illustration/audio clearance -> approved -> published. Manifest tracks per-story pipeline.

## Decisions (safe defaults)
- No story marked published/approved (rights unverified).
- OCR drafts visible only with clear “unverified/not approved” labeling; demo scripts labeled “editorial adaptation/demo”.
- TOL-104 labeled as Averenkov (not Tolstoy-authored) per source metadata.
- No fabricated audio/images. No accounts/PII.

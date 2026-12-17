# Implementation Status

## Milestone 1 — Audit & canonical content (completed)
- Audited source files: `catalog.csv`, `stories.json`, `all-stories.md`, `demo-retellings.json`, `README.md`.
- Built inventory + discrepancy report.
- Established canonical JSON schema and generated per-story records + demo-retelling records.
- Built production manifest (104 stories).

**Actual counts (from content):** imported=104, OCR draft present=104, demo scripts=3, editorial-approved=0, rights-cleared=0, published=0.

## Milestone 2 — App foundation (completed)
- Scaffolded Vite React TS app (`app/`).
- Implemented design system (warm paper/forest palette, readable typography, responsive, focus styles).
- Built data-driven routes: Home, Stories catalogue, Story detail, About/Rights.
- Search/filter by text, language, theme, demo-only; URL-synced filters.
- Reusable story engine: demo experience renderer + OCR-draft guided reader (no hardcoded story pages).

## Milestone 3 — Pilot demo experiences (completed)
- 3 complete pilots using supplied demo scripts: `TOL-027` (drop_pebbles), `TOL-034` (free_the_lion sequence), `TOL-076` (sequence_the_race).
- Scene navigation, comprehension question with feedback, activity, lesson, and demo/adaptation labeling.

## Tests / build (this milestone)
- Automated tests: none yet (no test runner configured). Manual smoke via production build.
- Production build: PASS (`npm run build` in `app/`, vite). Bundle-size warning (single chunk ~548kB; contains bundled story text data).

## Known limitations / risks
- OCR text is unverified and may contain errors/missing text; shown only as draft.
- **Rights not verified** for translations/edition/illustrations (including 1973 English notice item TOL-104). Nothing publish-cleared.
- No real audio/illustrations; unavailable states shown.
- Some tales may be sensitive for younger children; editorial age/sensitivity review pending.
- TOL-023/TOL-096 share a title (distinct IDs) — editorial confirmation needed.
- No backend/CMS/editorial auth workflow yet; manifest is file-based.
- No automated unit/e2e tests yet; accessibility not audited with assistive tech.
- Large bundled JSON (all stories) causes chunk-size warning; acceptable for v1, should be code-split/lazy-loaded later.

## Next prioritized backlog
1. Add lazy-loading/code-splitting for story content and route chunks.
2. Add basic automated tests (schema validation, route smoke, content integrity) + CI script.
3. Add story shelf (localStorage), parent age/sensitivity filter, and reading settings (font size).
4. Build editorial review view (manifest-driven) and expand first 15 interactive drafts (needs new cleared scripts, not raw OCR).
5. Rights/legal review workflow + media pipeline (real audio/illustrations) before any publish.
6. Accessibility audit (screen reader/keyboard) and performance pass.

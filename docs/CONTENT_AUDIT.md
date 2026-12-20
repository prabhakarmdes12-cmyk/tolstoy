# Content Audit

- **Audit date:** 2026-12-19
- **Governing policy:** [`../VISION.md`](../VISION.md)

## Scope and method

Inspected the local raw sources, canonical aggregates, demo scripts, derived per-story views, app copies, and production manifest:

- `catalog.csv`, `stories.json`, `all-stories.md`, `demo-retellings.json`;
- `content/aesopFables.json`;
- `content/sources/global/`, including curated metadata, raw XHTML, license files, and hashes;
- `content/inventory.json` and `content/canonical/`;
- `content/production/manifest.json` and `.csv`;
- `content/experiences/pilots.json` and prototype files in `app/public/media/pilots/`;
- `content/experiences/covers.json`, `source-art/covers/`, `cover-prompts/`, and `app/public/media/covers/`;
- generated copies in `app/src/content/`.

The original Tolstoy PDFs/scans are **not present** in this workspace. Standard Ebooks source XHTML and license files were fetched for the ten global candidates and pinned to immutable commits and hashes. No legal rights clearance or independent historical/cultural verification was performed. Text-match checks establish fidelity to the preserved digital inputs, not historical accuracy, cultural approval, literary quality, or publication rights.

## Verified inventory

| Collection | Records | Detail |
| --- | ---: | --- |
| Supplied Tolstoy package | 104 | 103 Hindi records (`TOL-001`–`TOL-103`) plus English `YAV-001`, credited to Yuri Averenkov |
| World-fable import preview | 120 | First 120 of 147 records in `content/aesopFables.json` |
| Provisional global-story candidates | 10 | Separate `GLB-*` aggregate; exact Standard Ebooks XHTML/licenses preserved; all English editions and all reviews pending |
| **Total app catalog** | **235** | Catalog records, not completed experiences; 10 of 100 requested additions sourced, 90 remaining |
| Demo adaptation drafts | 3 | `TOL-027`, `TOL-034`, `TOL-076` |
| Illustrated listening prototypes | 3 | Nine draft WebP scenes and nine revised synthetic MP3 clips; uncleared |
| Generated cover drafts | 225 / 235 | Ten global candidates use labeled placeholders and blocked commissions; all existing drafts require human review/clearance |
| Editorially approved | 0 | No complete named editorial/sensitivity evidence |
| Rights-cleared | 0 | No complete named rights evidence |
| Published | 0 | No record passes the encoded publication-evidence gates; manual release gates also remain incomplete |
| Human-recorded/approved narration | 0 | Nine synthetic pilot clips are drafts; browser speech synthesis is separate prototype tooling |
| Reviewed/cleared illustration sets | 0 | Nine AI-generated pilot drafts are not reviewed or rights-cleared |

`node scripts/validate-content.cjs` verifies these relationships and reports the current counts. Inventory totals are not quality or completion metrics.

## Source fidelity and provenance

- All 104 canonical Tolstoy-package `sourceText` values match the trimmed `text_ocr_draft` values in `stories.json`; source filenames are also checked.
- All 120 world-fable `sourceText` values and native titles match their corresponding records in `content/aesopFables.json`.
- World records point to the local preserved file and retain the origin label `itayniv/aesop-fables-stories/public/aesopFables.json`. That label is provenance information, **not proof of a license or public-domain status**.
- All ten global records match their curated IDs/credits/regions and the exact preserved XHTML title and normalized paragraphs. Raw-source and license SHA-256 hashes, full commit-pinned origins, and local preservation paths are validated. The separate Aesop aggregate is not used for these records.
- Standard Ebooks license statements are preserved with each global source. Their believed-US-public-domain and CC0-contributor terms do not establish named clearance for Story Garden, other jurisdictions, translations, or new media.
- Canonical aggregates, per-story views, app copies, and manifest JSON/CSV are checked for coverage and freshness; every CSV cell and derived blocker list must match its canonical record.
- Experience manifests are checked for matching story/demo IDs, language tags, alt text, credits, exact transcripts, local asset existence and file signatures, and unchanged clearance states.
- Cover manifests are checked for known/unique story IDs, preserved JPEG sources, optimized WebP derivatives, file signatures, alt-text review state, and named evidence before clearance. Current generated-draft coverage is 224/234: the ten global candidates use the labeled temporary placeholder. Their batch-24 commissions remain blocked pending review, and every existing draft still requires human review and clearance.
- The separate Averenkov record is **`YAV-001`**, not `TOL-104`; older documentation used the wrong ID and has been corrected.

## Editorial and rights risks

1. **OCR is unverified for all 104 supplied-package records.** Hindi OCR may contain word substitutions, omissions, punctuation mistakes, and line-break artifacts. `YAV-001` is partially corrected but still needs final comparison. The English record also carries a 1973 translation copyright notice in the source metadata.
2. **Rights are unverified for all 235 records.** The Hindi translation/2010 edition/illustrations, the Averenkov English translation, the specific world-fable wording/source edition, and every global candidate’s exact text/translation/jurisdiction require asset-specific review. Preserved Standard Ebooks licenses and traditional authorship alone are not clearance.
3. **Attribution needs care.** The Tolstoy collection includes retellings of traditional fables; `YAV-001` is not Tolstoy-authored. World records use the qualified credit “Aesop (traditional)” and still require source/edition review.
4. **Duplicate titles are not automatically duplicates.** `TOL-023` and `TOL-096` share “लोमड़ी और भेड़िया” but have different source text. `WLD-024`/`WLD-056` share “The Lion and the Ass”; `WLD-075`/`WLD-102` share “The Wolf and the Shepherd,” also with different text. Keep distinct IDs pending editorial comparison; do not silently deduplicate.
5. **Age, literary, cultural, and sensitivity review is incomplete.** Some tales depict cruelty, animal deaths, domestic abuse, decapitation, colonial-era labels, religious material, gender/caste/class assumptions, color-based plot devices, or despair. Existing numeric ranges are suggestions only; global candidates have `ageRange: null`. Named literary and relevant cultural/community reviewers are required, with specific warnings registered in `docs/GLOBAL_STORY_PILOT.md`.
6. **Prototype media is not production-cleared.** Three pilots contain AI-generated draft illustrations and revised synthetic narration. Existing records have 224 registered generated cover drafts; ten global candidates have placeholders and blocked commissions. None of these files has had listening/pronunciation, cultural, artistic, alt-text, usage-rights, or editorial approval. Device voices vary by browser and may use network services.
7. **The world imports are partial.** Only 120 of 147 preserved Aesop source records are imported. The separate global increment supplies ten English-language candidates toward 100 requested additions, leaving 90 unsourced and major regions/languages unrepresented. Neither import is a completed world-literature milestone or an established “Tolstoy level” pilot.
8. **Heuristics are limited.** Inventory encoding/control-character checks, source hashes, and automated evidence gates can establish consistency but cannot prove transcription correctness, literary quality, cultural suitability, accessibility, or rights.

## Earlier schema 2.0.0 corrections

- Replaced the ambiguous `ocrDraft` field with `sourceText` plus explicit `sourceType` (`ocr_transcription` or `digital_import`).
- Removed the world import’s populated `approvedText` values; all current `approvedText` fields are null.
- Removed the world import’s unsupported `publishCleared: true` and “public-domain” presentation. All current rights-clearance flags are false and evidence fields are null.
- Added named evidence requirements for text approval, editorial readiness, sensitivity/age approval, rights clearance, and demo clearance.
- At that earlier milestone, regenerated the production manifest for all 224 then-current records rather than only the original 104.
- Removed the reader’s six-part truncation so the complete selected source/display text is available.
- Changed catalog language from “stories available” and “public-domain imports” to honest catalog/preview states.
- Turned automatic next-story playback off by default.

### Global-candidate increment

- Added a separate `content/canonical/global-stories.canonical.json` and a shared canonical-collection registry; the preserved Aesop source and 120-record aggregate remain independent.
- Added commit-pinned digital-source fields, raw XHTML/license preservation, SHA-256 validation, and exact title/paragraph extraction checks.
- Added nullable age guidance for unassessed imports, optional required literary/cultural review evidence, and matching browser/Node fail-closed helpers. Approved age guidance now requires a valid range as well as named sensitivity evidence.
- Regenerated app copies and the 235-record production manifest, with explicit literary/cultural blockers and exact blocker-list validation.
- Added blocked global cover commissions and registration refusal; no new artwork was generated or registered, so cover coverage remains honestly incomplete at 225/235.

## Safe interim decision

No record is approved, rights-cleared, or published. OCR, digital imports, and demo adaptations may be used only as clearly labeled material in an **editorial prototype**. A static label does not make public deployment rights-safe: do not publicly deploy preserved source previews or adaptations until the applicable rights and editorial reviews are complete, or replace them with independently created/cleared material.

The app’s live preview is a development aid, not a publication release. Publication requires every gate in `VISION.md`. `scripts/validate-content.cjs` checks encoded evidence and derived-output consistency; named human provenance, accessibility, artistic-quality, and release reviews remain separate and mandatory.

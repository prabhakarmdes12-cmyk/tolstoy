# Content Audit (Milestone 1)

## Scope
- Sources inspected: `catalog.csv`, `stories.json`, `all-stories.md`, `demo-retellings.json`, `README.md`
- Canonical outputs: `content/inventory.json`, `content/canonical/stories.canonical.json`, `content/canonical/demo-retellings.canonical.json`

## Inventory summary
- Total entries: **104** (103 Hindi Tolstoy-collection tales + 1 English Averenkov story `TOL-104`).
- IDs: contiguous/complete match between catalog and stories.json (`TOL-001`..`TOL-104`, no missing/extra).
- Duplicate title+language: **1** (`TOL-023` / `TOL-096` both "किसान और खच्चर" Hindi) — treated as distinct editions/entries by ID; requires editorial confirmation.
- Demo retellings present: **3** (`TOL-027`, `TOL-034`, `TOL-076`).
- Empty/very-short OCR drafts: **0** (heuristic). Encoding/mojibake/control-char heuristic flags: **0** (heuristic only; does not prove correctness).

## Key discrepancies / risks
1. **OCR not publication-ready (all stories).** README states Hindi OCR has word substitutions, punctuation/line-break artifacts and possible missing text; English OCR partially corrected but needs final comparison. Raw/cleaned OCR is kept as `text.ocrDraft` only; `approvedText` is null.
2. **Rights not verified (all stories).** Catalog marks all `publish_ready=False`. 103 entries: `translation_and_illustration_rights_not_verified`. `TOL-104`: `1973_english_translation_copyright_notice_rights_not_verified`. No scan images/illustrations are included in repo; app must not fabricate them.
3. **No audio / no original illustrations.** Media availability is `not_available` for every story.
4. **Sensitive content risk.** Some tales may depict cruelty, animal deaths, or despair (per README). Age guidance requires editorial review; parent review flag is surfaced in UI.
5. **Attribution nuance.** Catalog credits Leo Tolstoy collection; some tales are retellings of traditional fables. `TOL-104` is Averenkov (not Tolstoy-authored) inside the same package — must be labeled clearly.
6. **Source provenance.** Hindi source: 2010 PPH scanned edition (`rus-h-suno-kahani-tolstoy.pdf`). English: Progress Publishers translation (1973 copyright notice). Original PDFs/scans are not present in this workspace; only extracted text/metadata is present.
7. **Language/encoding display.** Story titles/text contain Devanagari; terminal display showed mojibake in some commands but file content is UTF-8 JSON/CSV. UI must render UTF-8 correctly.

## Editorial/publication decision (safe interim)
- No story is marked published. Public UI exposes catalog metadata + clearly-labeled OCR draft preview only where safe, and demo experiences only for the 3 demo scripts (marked "Editorial adaptation / demo, not verified translation, not publication-cleared").
- Raw OCR is never presented as approved publication content.

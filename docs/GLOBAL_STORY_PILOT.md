# Global story pilot — provisional source register

## Status and scope

This is the first sourcing increment toward the request for **100 additional stories from around the world**. It adds **10 provisional candidates**, not 100 finished stories and not a finalized 10-story literary pilot. Ninety requested additions remain unsourced. The existing 104 supplied-package records and 120 Aesop previews are unchanged, so the catalog contained 234 records at the time of this increment (235 after the later featured-original addition).

All ten new records are English-language digital editions. `GLB-007` additionally preserves Zuni-language songs without verified inline language markup, pronunciation, or translation review. The records are **not** represented as native-language editions or approved translations. The present set covers South Asia, Europe, Polynesia, and North America; it does not yet represent Africa, East Asia, Latin America, the Middle East, or the world’s languages equitably. No record has established “Tolstoy level” quality, cultural suitability, age appropriateness, accessibility, or publication rights. Catalog count is not a literary-quality metric.

Every `GLB-*` record remains:

- `text.status: imported_text_unreviewed`, with `approvedText: null`;
- `ageRange: null` and `ageGuidanceApproved: false`;
- pending named literary, cultural, sensitivity, accessibility, and rights review;
- `rights.publishCleared: false`, with null rights evidence;
- `availability: catalog_only`, with no cleared narration or illustrations.

## Candidate register

The links below pin the exact XHTML file to a full commit in the canonical data. The abbreviated commit is shown only for readability. Specific warnings are review prompts, not exhaustive sensitivity assessments.

| ID | Candidate and credit | Region / tradition | Exact digital source | Specific review focus |
| --- | --- | --- | --- | --- |
| GLB-001 | **The Lion and the Crane** — traditional Indian tale; collected by Joseph Jacobs | South Asia / Indian | [Joseph Jacobs, *Indian Fairy Tales*](https://github.com/standardebooks/joseph-jacobs_indian-fairy-tales/blob/8c10f7580ef7d94217afb98acde3212af56d406c/src/epub/text/the-lion-and-the-crane.xhtml), `8c10f75` | Animal peril, blood/prey imagery, gratitude, and Buddhist attribution. |
| GLB-002 | **The Broken Pot** — traditional Indian tale; collected by Joseph Jacobs | South Asia / Indian | [Joseph Jacobs, *Indian Fairy Tales*](https://github.com/standardebooks/joseph-jacobs_indian-fairy-tales/blob/8c10f7580ef7d94217afb98acde3212af56d406c/src/epub/text/the-broken-pot.xhtml), `8c10f75` | A domestic kick, dowry/marriage assumptions, religious/caste context, and miserliness. |
| GLB-003 | **The Bremen Town-Musicians** — Jacob and Wilhelm Grimm; translated by Margaret Hunt | Europe / German | [Grimm / Hunt, *Household Tales*](https://github.com/standardebooks/jacob-grimm_wilhelm-grimm_household-tales_margaret-hunt/blob/82b612de35a3b8886d5cfb86cb4b11c115caa3bf/src/epub/text/the-bremen-town-musicians.xhtml), `82b612d` | Animal abandonment, threats of killing/drowning/beheading/eating, and scratching/biting/kicking. |
| GLB-004 | **The Enchanted Cave of Cesh Corran** — James Stephens | Europe / Irish | [James Stephens, *Irish Fairy Tales*](https://github.com/standardebooks/james-stephens_irish-fairy-tales/blob/17370b722651d590cc8efcd205601de3a4f749ff/src/epub/text/the-enchanted-cave-of-cesh-corran.xhtml), `17370b7` | Feuds, killing and decapitation, gendered caricature, historical wording, and length. |
| GLB-005 | **The Potter** — A. N. Afanasyev; translated by Leonard A. Magnus | Europe / Russian | [Afanasyev / Magnus, *Russian Folktales*](https://github.com/standardebooks/a-n-afanasyev_russian-folktales_leonard-a-magnus/blob/de36d637195f7facb622cbff54410c7064b09a01/src/epub/text/the-potter.xhtml), `de36d63` | Misogynistic “evil wife” wording, greed, class humiliation, and social hierarchy. |
| GLB-006 | **The Art of Netting Learned by Kāhukura from the Fairies** — traditional Polynesian account; collected by George Grey | Polynesia / Aotearoa New Zealand / Māori | [George Grey, *Polynesian Mythology*](https://github.com/standardebooks/george-grey_polynesian-mythology/blob/14b2f52dbb2b3e6e33977fe46dbe39e145604c7d/src/epub/text/chapter-19.xhtml), `14b2f52` | Colonial-era “fairies”, spiritual representation, and a plot device based on skin color; Māori review is essential. |
| GLB-007 | **Jackrabbit and Cottontail** — traditional Zuni account; recorded and translated by Frank Hamilton Cushing | North America / Zuni | [Cushing, *Zuni Folktales*](https://github.com/standardebooks/frank-hamilton-cushing_zuni-folktales/blob/7d4b20d783fb4ebdba6a3f726eb3e02b959ae5cd/src/epub/text/jackrabbit-and-cottontail.xhtml), `7d4b20d` | Zuni-language songs preserved without verified inline language markup, pronunciation/translation, attribution, community review, and whether the very short format belongs in the literary pilot. |
| GLB-008 | **The Coyote and the Beetle** — traditional Zuni account; recorded and translated by Frank Hamilton Cushing | North America / Zuni | [Cushing, *Zuni Folktales*](https://github.com/standardebooks/frank-hamilton-cushing_zuni-folktales/blob/7d4b20d783fb4ebdba6a3f726eb3e02b959ae5cd/src/epub/text/the-coyote-and-the-beetle.xhtml), `7d4b20d` | Zuni attribution, religious exclamations, trickster deception, and threatening language. |
| GLB-009 | **Point Grey** — E. Pauline Johnson | North America / Vancouver / Coast Salish region | [E. Pauline Johnson, *Legends of Vancouver*](https://github.com/standardebooks/e-pauline-johnson_legends-of-vancouver/blob/a6413fc391bf36ac30858966c5e99cc87f262e2a/src/epub/text/point-grey.xhtml), `a6413fc` | Colonial-era labels (“Indians”, “Paleface”), superstition framing, religious syncretism, storms and deaths; local Nation/community review is essential. |
| GLB-010 | **Iktomi and the Muskrat** — Zitkala-Šá | North America / Dakota | [Zitkala-Šá, *Old Indian Legends*](https://github.com/standardebooks/zitkala-sa_old-indian-legends/blob/ec16e8dbc01e5d938dd7125ae639c7e289ab545c/src/epub/text/iktomi-and-the-muskrat.xhtml), `ec16e8d` | Dakota attribution, spiritual/cultural representation, trickery, and choking; Dakota community review is essential. |

These candidates must not be silently rewritten to remove difficult wording. Any adaptation must be a separately labeled editorial version with its own review and provenance.

## Preserved sources and license boundary

`content/sources/global/` contains:

- `stories.json` — the curated IDs, credits, regions, review notes, exact repository/commit/path origins, normalized paragraphs, and expected SHA-256 hashes;
- `raw/` — the unchanged source XHTML files;
- `licenses/` — the corresponding Standard Ebooks `LICENSE.md` files.

The preserved Standard Ebooks license says the source text/artwork is **believed** to be in the United States public domain, warns that it may still be copyrighted elsewhere, and dedicates contributors’ contributions under **CC0 1.0**. This is useful provenance, not a named legal determination for Story Garden, every jurisdiction, every translation, or newly generated art/narration. The user’s statement that stories are “free” is likewise a sourcing lead, not asset-specific clearance.

`scripts/preserve-global-sources.py` is a networked curation tool using `gh`; it refuses to overwrite its manifest unless `--force` is deliberately supplied. It is not a routine build step. `scripts/build-global-stories.cjs` works offline from the preserved files, verifies hashes/origins/titles/paragraphs, and refuses to overwrite named editorial, cultural, literary, rights, or media work without `--force-reimport`.

## Required human review before approval

1. **Literary review:** a named editor assesses the actual wording, translation, length, and whether the candidate belongs in the pilot. Record reviewer and date; do not infer quality from age, fame, or catalog count.
2. **Cultural review:** a named reviewer with relevant cultural/community expertise assesses attribution, religious material, historical framing, stereotypes, and whether and how the story should be shared. Indigenous candidates require the appropriate Nation/community pathway, not a generic sensitivity checklist.
3. **Age and sensitivity review:** named reviewers assess violence, abuse, death, gender/caste/class wording, color-based plot devices, and audience context. Only then may an assessed numeric `ageRange` and `ageGuidanceApproved: true` be recorded.
4. **Rights review:** a named reviewer records date, jurisdiction, and basis for the exact text/edition/translation and separately for every illustration, narration, and music asset.
5. **Experience review:** real-browser listening, pronunciation, visual/artistic review, keyboard and assistive-technology review, alt-text review, and child/parent/teacher feedback remain necessary. Jsdom, SSR, file checks, and automated gates do not replace them.
6. **Release:** approved text remains separate from preserved source text. Publication requires every applicable gate in `VISION.md`; setting catalog availability or importing a record never grants publication.

When literary or cultural review is flagged as required, both browser and Node release helpers fail closed until reviewer **and date** evidence exists. Approved age guidance now also requires a valid assessed range. The production manifest carries explicit `literary_quality_review_required` and `cultural_review_required` blockers.

## Artwork status

The ten candidates use the existing honestly labeled placeholder cover. `content/experiences/cover-prompts/batch-24.json` contains blocked draft commissions, not approved art direction. Registration refuses these commissions by default. Even the explicit `--allow-provisional-draft` path can create only a `generated_draft` with `publicationCleared: false` and pending human review; it cannot clear rights. No new cover was generated or registered in this increment, so validated cover coverage is **224 of 234**, not complete.

## Reproduce derived outputs offline

```bash
node scripts/build-global-stories.cjs
node scripts/sync-content-outputs.cjs
node scripts/build-production-manifest.cjs
node scripts/validate-content.cjs
cd app
npm test
npm run lint
npm run build
```

Do not run the networked preservation script or a reimport over recorded review work as part of routine verification.

## Before scaling toward 100

First complete and learn from one exceptional reviewed pilot. Then prioritize underrepresented regions and native-language sources with relevant community editors, preserve each edition and its terms, and keep the same fail-closed workflow. Do not bulk-generate stories or covers to reach a number. The current static/eager catalog also needs lazy content loading and a versioned review/publication workflow before further large-scale expansion.

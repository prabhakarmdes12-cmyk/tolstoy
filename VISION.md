# The Story Tree — Founding Vision

- **Status:** Governing product, editorial, and engineering document
- **Version:** 1.0
- **Adopted:** 2026-12-18
- **Current product name:** Story Garden

## 1. North star

Preserve humanity’s literary wisdom and make it accessible, understandable, beautiful, and meaningful to every child, regardless of language, geography, connectivity, disability, or economic circumstance.

Our journey begins with Leo Tolstoy and the 103 Hindi Tolstoy-collection records in the supplied package. That collection is our foundation, not the boundary of our aspiration. The same care should eventually serve other authors, folk traditions, regional literatures, and world classics.

We are building more than a website. We are establishing the practices and infrastructure of a trustworthy digital cultural institution: source preservation, editorial production, narration, illustration, interaction, accessibility, publication management, and long-term stewardship.

## 2. What we are making

Each published story should be capable of becoming a complete, intentionally crafted experience combining:

- literature and faithful attribution;
- warm, expressive narration;
- coherent original or cleared fine art;
- purposeful animation and interaction;
- comprehension, reflection, creativity, and language development;
- accessible alternatives and offline participation.

The experience should evoke a thoughtful grandparent, a beautifully made children’s book, and a generous teacher. Simplicity is the result of careful decisions, not an excuse for generic art, lifeless narration, or unverified text.

## 3. Honest current state

As validated on 2026-12-19, this repository is a **prototype and editorial-preparation environment**, not a published library.

| Measure | Current count | Meaning |
| --- | ---: | --- |
| Supplied source-package records | 104 | 103 Hindi Tolstoy-collection records plus `YAV-001`, separately credited to Yuri Averenkov |
| World-fable import previews | 120 | 120 of 147 records in the preserved local Aesop source file; specific wording and edition rights are unverified |
| Provisional global-story candidates | 10 | First sourcing increment toward 100 additions; titles, literary quality, cultural/age suitability, native-language representation, and rights are unapproved; 90 remain unsourced |
| Total catalog records | 234 | Imported/cataloged material, not completed experiences |
| Demo adaptation drafts | 3 | `TOL-027`, `TOL-034`, `TOL-076`; prototype only |
| Illustrated listening prototypes | 3 | Nine draft WebP scene images and nine revised synthetic MP3 clips; all uncleared |
| Generated cover drafts | 224 / 234 | Ten global candidates use labeled placeholders and blocked commissions; all existing drafts still require human review and clearance |
| Editorially approved records | 0 | No named editorial and sensitivity approval is recorded |
| Rights-cleared records | 0 | No named rights reviewer, jurisdiction, and clearance basis is recorded |
| Published stories | 0 | No record passes every release gate |

Additional facts that must not be obscured:

- The original Tolstoy PDFs/scans are not present in this workspace. The supplied OCR is unverified and may contain substitutions, omissions, and punctuation or line-break errors.
- Three pilots contain AI-generated draft illustrations and revised synthetic scene narration with matching transcripts and playback controls. These are not human-reviewed or rights-cleared production assets. Existing records have 224 generated cover drafts with preserved sources and optimized WebPs; ten global candidates have labeled placeholders and blocked commissions. Coverage is incomplete at 224/234, and human artistic, editorial, cultural, accessibility, alt-text, and rights review remains pending for every draft. The browser reader has distinct cinematic Listen/warm Read views with shared position, sentence/scene controls, shortcuts, transcripts, highlighting, a sleep timer, and locally saved settings. Detailed technical/source notes are collapsible rather than removed; concise draft, synthetic-media, placeholder-art, and estimated-follow-along labels remain visible. Continuous playback is opt-in through **Play all**, synchronizes scenes and routes, and cancels on manual navigation; there is no autoplay-on-load. A synthetic dramatic transition plays on explicit story selection and Play all story changes, never on direct page load. Five optional story-mood loop drafts start off by default, duck under narration, and have independent Music enable/mute/volume controls; these broad mood mappings and all synthetic audio remain unreviewed and rights-uncleared. Recorded follow-along is labeled estimated rather than word-aligned. Real-device listening, browser autoplay policy, exact recorded-clip alignment, visual review, and accessibility conformance remain unverified.
- Traditional or historical authorship does not by itself clear a particular translation, transcription, edition, imported wording, illustration, or recording. Standard Ebooks’ believed-US-public-domain/CC0-contributor license statements are preserved for the global candidates but are not named clearance for this project, every jurisdiction, or new media.
- The ten global candidates are provisional English digital editions, not finalized native-language literature or an approved “Tolstoy level” pilot. Specific violence, abuse, colonial, religious, gender/caste/class, and cultural warnings are recorded in `docs/GLOBAL_STORY_PILOT.md`; relevant community review is required.
- Existing numeric age ranges are suggestions until named editorial and sensitivity reviewers approve them. Global candidates have no numeric range until assessment; flagged literary/cultural reviews and approved age guidance fail closed without complete named evidence.
- Offline reading, a formal accessibility audit, multilingual editorial workflows, and scalable media pipelines remain future work.
- The live app is an editorial development preview. Clear labeling does not make public deployment of unverified source material rights-safe.

These counts describe inventory, not quality, approval, or completion.

## 4. Literary and editorial responsibility

1. **Preserve before transforming.** Keep source files, source references, original wording, attribution, and version history distinct from adaptations.
2. **Distinguish material types.** Original writings, translations, OCR transcriptions, born-digital imports, traditional fables, and modern adaptations are different things and must be labeled accordingly.
3. **Never launder drafts into approvals.** OCR, imported text, AI output, and demo scripts do not become approved because they are readable or visually polished.
4. **Do not invent.** Never fabricate missing historical text, quotations, attribution, rights, reviews, narrator consent, or editorial approval.
5. **Review in context.** Human editors must judge literary quality, cultural interpretation, age suitability, sensitive content, and the needs of the intended community.
6. **Clear the actual assets.** Rights review must cover the specific text, translation, edition, illustrations, narration, music, and jurisdiction involved in publication.
7. **Correct transparently.** Keep a traceable history of source corrections and editorial versions rather than silently replacing the record.

## 5. Content states and the publication gate

### States

| State | Meaning | Public implication |
| --- | --- | --- |
| Source preserved | Original material or a traceable import is retained | Provenance only; no approval implied |
| Cataloged | Metadata and source material are available for discovery/preparation | Editorial preview only; public exposure still requires rights review |
| Editorial draft | Proofreading, translation, or adaptation is in progress | Draft label and reviewer status required |
| Demo prototype | A separate script or interaction demonstrates a concept | Never described as a completed or cleared story |
| Editorially approved | Named humans have approved text, sensitivity, and age guidance | Other release gates may still be pending |
| Rights-cleared | Named reviewer records jurisdiction and basis for the actual assets | Does not alone imply editorial or publication approval |
| Published | Every applicable release gate passes | `availability` may be `published` |

### Required release gates

A story may be marked `published` only when all of the following are true:

1. **Provenance:** source file, origin/edition, attribution, and version are traceable.
2. **Text:** approved editorial text is separate from preserved `sourceText`; named reviewer and date are recorded.
3. **Rights:** named reviewer, date, jurisdiction, and clearance basis cover the actual publication assets.
4. **Children’s suitability:** named sensitivity reviewer and date are recorded, and age guidance is explicitly approved.
5. **Media:** cleared narration and illustration assets exist; unavailable or synthetic placeholders are not presented as produced media.
6. **Accessibility:** keyboard operation, screen-reader semantics, contrast, reflow, reduced motion, transcripts/alternatives, and language markup have been tested.
7. **Quality:** a child, parent, teacher, artist/narrator, and maintainer perspective has been considered; the experience meets the artistic standard rather than merely functioning.
8. **Verification:** schema/content validation, release-gate tests, production build, and manual release review pass.

If any gate is missing, the record remains unpublished. Automation may check evidence and consistency; it may not grant human approval.

The current automation checks source-file presence and the encoded text, editorial, sensitivity/age, rights, media, and selected-adaptation evidence. It does not establish complete provenance and does not yet encode accessibility conformance, artistic-quality review, or final manual release approval. A technically consistent publication flag is therefore not deployment authorization. Do not set `availability: "published"` until every human gate above has been completed and recorded through the production review process.

## 6. Architecture principles

Build reusable infrastructure, not a collection of hardcoded screens. Keep these boundaries explicit:

1. **Source preservation:** immutable raw inputs, origin references, and source-text typing.
2. **Editorial production:** drafts, adaptations, translations, review evidence, and version history.
3. **Rights and suitability:** asset-specific clearance, jurisdiction, sensitivity, and age decisions.
4. **Media production:** illustration, animation, narration, music, consent, transcripts, and asset clearance.
5. **Canonical content and publication:** validated records and a derived production manifest.
6. **Story rendering:** reusable scene, reader, comprehension, reflection, and activity components.
7. **Narration and interaction:** replaceable players and interaction templates with accessible alternatives.
8. **Delivery:** lazy content loading, low-bandwidth behavior, offline reading, and publication operations.

### Schema 2.0.0 decisions

- `text.sourceText` preserves source material; `text.sourceType` distinguishes `ocr_transcription` from `digital_import`.
- `text.approvedText` is separate and requires named editorial evidence.
- Rights clearance requires reviewer, date, jurisdiction, and basis.
- Editorial publication readiness requires text approval plus named sensitivity review and approved age guidance.
- Canonical aggregates are the content source of truth. Per-story views, app JSON copies, and the production manifest are derived outputs.
- `content/experiences/pilots.json` keeps prototype art, narration, transcripts, credits, and interactions separate from canonical source and clearance records.
- `content/experiences/covers.json` keeps generated-cover drafts, source paths, alt-text review state, and clearance evidence separate from canonical media status. Coverage and review state are reported explicitly; generated-draft coverage does not imply clearance.
- `docs/NARRATION_PILOT.md` defines a future human-recorded pilot workflow; it is not evidence that recorded narration exists.
- `scripts/validate-content.cjs` checks source fidelity, unique IDs, derived-copy freshness, experience assets and transcripts, cover sources/derivatives and review states, encoded review evidence, manifest JSON/CSV consistency, and automated publication-evidence gates; human release gates remain separate.
- Catalog, demo, approved, rights-cleared, and published counts are calculated separately.

The current React SPA splits vendor and catalog JSON into separate chunks, but catalog imports remain eager and module-preloaded. It is suitable for prototyping, not thousands of stories. True lazy-loaded content, media manifests, offline caching, and a publication backend are deliberate later milestones, not claims about the current build.

## 7. Artistic and narration standard

- Establish a coherent visual identity while respecting each collection’s cultural character.
- Maintain character designs, color scripts, typography, and illustration references across scenes.
- Use original or properly cleared art; do not substitute generic imagery for craft.
- Give narration direction, pacing, pronunciation, emotional restraint, and human review.
- Label browser/device voices honestly. Do not imitate a person’s voice without consent.
- Animation and interaction must serve attention, understanding, or imagination—not engagement metrics.
- A small number of exceptional pilots takes precedence over a large number of shallow imports.

## 8. Children, privacy, and calm technology

Children are not engagement metrics.

- No targeted advertising, manipulative rewards, streaks, dark patterns, or unnecessary registration.
- Collect no child personal data by default. Any future optional feature requires a separate privacy and safeguarding review.
- Provide meaningful parent/teacher controls, sensitive-content guidance, and accessible alternatives.
- Automatic next-story playback is **off by default**. Continuing a story is different from encouraging endless consumption.
- Avoid frightening or exploitative treatment of cruelty, death, despair, and other sensitive themes.
- Core reading must remain usable with limited connectivity and without an account.

## 9. Accessibility, language, and offline participation

- Target WCAG 2.2 AA for published experiences and test with assistive technology, not only automated checkers.
- Support keyboard and switch operation, visible focus, sufficient contrast, zoom/reflow, reduced motion, and screen readers.
- Use correct language metadata and appropriate fonts for Devanagari and every future script.
- Provide transcripts and non-audio alternatives; never make narration the only way to participate.
- Design interactions that do not depend solely on drag, color, sound, speed, or fine motor control.
- Treat offline reading, downloadable story packs, and low-bandwidth media as core access requirements for later release milestones.
- Involve regional-language readers, educators, and cultural reviewers rather than relying on literal machine translation alone.

## 10. Responsible use of AI

AI may assist with transcription, translation, narration, illustration, structuring, and discovery. It must not compromise authenticity, safety, editorial quality, privacy, or artistic consistency.

- Label AI-assisted material and retain human accountability.
- Compare OCR/translations against sources; never silently invent missing content.
- Require human review for cultural interpretation, sensitive content, rights, and child development.
- Record model/tool usage where it affects provenance, consent, or editorial decisions.
- Do not use children’s data to train models or build engagement profiles.
- Evaluate output for bias, cultural stereotyping, language quality, and accessibility before release.

## 11. Milestones and growth

### Milestone 0 — Trustworthy foundation (current)

Establish the vision, source distinctions, honest counts, canonical schema, derived outputs, release-gate validation, and a reusable prototype reader. **This does not complete a single published story.**

### Milestone 1 — One exceptional pilot

Select a small number of stories with a viable rights pathway. Complete source verification, editorial and sensitivity review, original art direction, produced narration, accessible interaction, transcripts, offline behavior, and child/parent/teacher testing before calling any pilot published.

### Milestone 2 — Repeatable production standard

Document the pilot workflow, add real-browser interaction/media/accessibility tests alongside the existing jsdom/release tests, lazy-load story content and media, establish asset/version pipelines, and measure production effort and quality. Expand only after the standard is repeatable.

### Milestone 3 — Tolstoy collection, systematically

Move through the complete supplied collection in reviewed batches. Preserve the separate identity of `YAV-001` and resolve duplicate-title/source questions editorially.

### Milestone 4 — Beyond Tolstoy

Extend to other authors and traditions with community involvement, appropriate attribution, local-language expertise, and the same release gates. The 120 world-fable imports and ten provisional global candidates are preparation material, not evidence that this milestone is complete. The current global increment supplies 10 of the requested 100 additions; 90 remain, and further expansion waits for a repeatable reviewed pilot and production standard.

## 12. Sustainability

Keep the core library accessible to children. Explore ethical sponsorships, educational partnerships, cultural-preservation funding, institutional products, and voluntary support. Funding must not introduce targeted advertising, child profiling, paid manipulation, or editorial compromise. Publish clear attribution and supporter relationships.

## 13. Measures of success

Evaluate whether:

- a child discovers joy, curiosity, empathy, and a love of stories;
- a parent finds meaningful shared reading time;
- a teacher gains a trustworthy educational resource;
- a regional-language reader can participate fully;
- artists and narrators can contribute with credit, consent, and fair terms;
- literary works and their histories remain traceable;
- children with disabilities or limited connectivity can take part;
- content remains accurate, beautiful, and maintainable over time.

Use privacy-preserving, aggregate operational measures for reliability and production quality. Do not optimize for child watch time, streaks, or compulsive return visits.

## 14. Governance and change control

`VISION.md` is the governing document. Product specifications, design decisions, architecture, content workflows, and release checklists must align with it.

Significant changes to literary policy, child safety, privacy, rights, accessibility, schema, or publication gates require explicit product, editorial, technical, and accessibility review. Record the decision and its rationale in the relevant documentation. When reality differs from the vision, document the gap and the next milestone rather than claiming completion.

### Related documents

- [README.md](README.md) — repository orientation and commands
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) — current and target technical boundaries
- [docs/CONTENT_AUDIT.md](docs/CONTENT_AUDIT.md) — source inventory, provenance, and risks
- [docs/IMPLEMENTATION_STATUS.md](docs/IMPLEMENTATION_STATUS.md) — honest milestone status and backlog

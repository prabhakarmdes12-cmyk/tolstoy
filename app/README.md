# Story Garden app

Prototype React + TypeScript + Vite reader for the Story Garden catalog. The governing document is [`../VISION.md`](../VISION.md).

## Commands

```bash
npm ci
npm run dev
npm test
npm run lint
npm run build
npm run preview
```

`npm test` runs canonical/experience/cover asset validation, 18 Node tests covering negative gates and global-source/import/corruption fixtures, server-rendered smoke tests for every illustrated pilot and representative Tolstoy/world/global routes, and 39 jsdom interaction tests across 10 files. The interaction suite covers the integrated reader, Listen/Read position preservation, sentence replay/navigation and paused seeking, exact device-boundary and explicitly estimated recorded follow-along highlighting, keyboard shortcuts, sleep-timer expiry, saved settings, scene controls/reset, activity behavior, dramatic-intro handoff/cancellation and music controls, speech/scene-audio handoff, stale speech callbacks, Previous/Next Story navigation, specialist/age gates, browser/manifest gate parity for all 234 records, and route-level landing-page, pilot-audio, language, and skip-target semantics. Jsdom mocks and SSR do not replace real-browser playback, audio-listening, keyboard, visual, or assistive-technology review. `npm run build` also checks that emitted HTML asset references exist and every JavaScript chunk stays within Vite’s default 500 KiB warning threshold.

## Structure

- `src/App.tsx` — routes and global browser-speech player provider.
- `src/pages/` — home, catalog, story reader, and about/rights views.
- `src/components/StoryCover.tsx` — pilot artwork, registered generated-cover drafts, and an explicitly labeled fallback for any future uncovered record.
- `src/components/StoryGarden.tsx` — shared Listen/Read shell, stable story heading/focus, mode and Previous/Next Story navigation, and intro controls.
- `src/components/StoryIntroProvider.tsx`, `IntroMusicProvider.tsx`, and `src/lib/introMusicContext.ts` — one route-aware provider for the story and mini-player without remounting playback during browsing, user-gesture playback, cancellation tokens, fallback handoff, mute/volume, and narration coordination.
- `src/components/SceneAudio.tsx` — labeled scene-audio controls, seeking, replay, speed, transcript, source-change cleanup, keyboard shortcuts, and clearly estimated recorded follow-along.
- `src/components/ExperienceExtras.tsx` — picture sequencing, reflection, and imagined-ending interactions.
- `src/components/DemoExperience.tsx` — reusable illustrated demo reader and activities.
- `src/lib/content.ts` — combined Tolstoy/world/global catalog, experience lookup, display-text selection, language labels, and honest status calculations.
- `src/lib/player.tsx`, `playerContext.ts`, `narrationText.ts`, `keyboard.ts`, `audioEvents.ts`, and `followAlong.ts` — shared sentence splitting, browser speech, sentence/seek controls, shortcuts, sleep timer, saved preferences, scene/intro coordination, and labeled recorded-clip timing estimates; auto-next is off by default.
- `src/content/` — generated JSON copies. **Do not edit these files directly.**
- `public/media/pilots/` — optimized WebP scene art and revised synthetic MP3 prototype narration.
- `public/media/intro/dramatic-intro.wav` — 3.2-second original sample-free synthesized PCM draft; regenerate from the repository root with `python3 scripts/generate-intro-music.py`. It is not a rights-cleared music master.
- `public/media/covers/` — optimized WebP derivatives for the currently registered generated-cover drafts.
- `scripts/smoke-render.mjs` — repeatable server-render smoke test.
- `scripts/check-build.mjs` — emitted-asset, expected-chunk, and chunk-size verification.

After canonical or experience-manifest changes, run this from the repository root:

```bash
node scripts/sync-content-outputs.cjs
node scripts/build-production-manifest.cjs
node scripts/validate-content.cjs
```

After a deliberate change to `content/sources/global/`, first run `node scripts/build-global-stories.cjs` from the repository root. It verifies the preserved sources offline and refuses to overwrite named review work. The networked preservation script is not part of routine builds.

## Current limitations

- Route pages are lazy, but catalog JSON is still statically imported into separate eager Tolstoy, world-fable, global-candidate, and pilot chunks. The global chunk adds approximately 88.46 kB (26.97 kB gzip), and true per-story lazy content loading remains future work.
- Three pilots have AI-generated draft art and revised synthetic narration. These are not human-reviewed or rights-cleared production assets; canonical publication-media states remain unchanged.
- Existing records have 224 registered generated cover drafts; ten provisional global candidates use the labeled fallback and blocked batch-24 commissions. Coverage is 224/234, not complete, and human art/cultural/alt-text/rights review is pending for every draft and candidate.
- Browser speech synthesis for other records depends on device voices and connectivity. Sentence controls, shortcuts, timer behavior, boundary highlighting, intro handoff, and persistence are tested with mocks, not real device voices. Recorded follow-along is an explicitly labeled estimate because the MP3s have no word-alignment metadata.
- No human-recorded narration or cleared music exists. The intro is an original synthetic draft, not a licensed master. `../docs/NARRATION_PILOT.md` defines the proposed production and review pathway.
- OCR and digital imports are unreviewed catalog previews. The ten global candidates are provisional English digital editions with null age ranges and pending literary/cultural/sensitivity/rights review; `GLB-007` also preserves Zuni songs without verified inline language markup or pronunciation review; they are not a finalized native-language or “Tolstoy level” pilot. Demo adaptations, new reflection prompts, and imagined endings are separate, uncleared prototypes.
- No story is editorially approved, rights-cleared, or published in the current data. Ten of the requested 100 additional world stories are sourced as candidates; 90 remain.
- Offline reading, accounts, backend, and publication CMS are not implemented.
- Accessibility styles, language metadata, alt text, and semantic controls are starting points; formal assistive-technology, keyboard, pronunciation, and listening audits remain pending.
- Code splitting reduces the entry size but does not yet reduce eager catalog downloads or establish real-browser runtime performance. Oxlint reports zero warnings and zero errors; remaining verification gaps are tracked in `../docs/IMPLEMENTATION_STATUS.md`.

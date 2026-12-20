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

`npm test` runs canonical/experience/cover asset validation, **32 Node tests** covering negative gates, global-source/import/corruption fixtures, five local WAV-loop format and loop-boundary checks, one-shot intro faded-end checks, review-tracker music-inventory/evidence tests, and Story Editor workflow/gate tests, server-rendered smoke tests for every illustrated pilot, the featured original, and representative Tolstoy/world/global routes, and **84 jsdom interaction tests across 16 files**. The interaction suite covers the integrated reader, Listen/Read position preservation, sentence replay/navigation and paused seeking, exact device-boundary and explicitly estimated recorded follow-along highlighting, keyboard shortcuts, sleep-timer expiry, saved settings, scene controls/reset, activity behavior, transition/music handoff/cancellation, optional story-mood defaults/ducking/controls/retry and visibility cleanup, speech/scene-audio handoff, stale speech callbacks, Previous/Next Story navigation, spoken title/writer pre-roll, sequential/shuffle queue order, Listen-surface karaoke follow-along, transport, shuffle gating, overflow sheet with voice/speed/sleep/music/repeat/queue/bookmarks, Read-surface tap-to-narrate and selection-safe clicking, sentence bookmarks and reading-position resume without autoplay, chapter-scaffold gating plus text-embedded अध्याय chapters (section headings, chapter plates, jump nav and intro skip, sheet chapter list, karaoke chapter labels), the editor-featured hero and short/long length filter, floating mini-player and bar handoff between Listen and Read, reader font-size/spacing/width/theme controls and persistence, Story Editor passphrase gating, state listing, gated publishing, and text-save flows, explicit Play all device/scene/route synchronization, blocked-music fallback, blocked-play recovery, unsupported-narration fallback, manual-navigation cancellation, specialist/age gates, browser/manifest gate parity for all 235 records, and route-level landing-page, pilot-audio, language, and skip-target semantics. Jsdom mocks and SSR do not replace real-browser playback, audio-listening, keyboard, visual, motion, or assistive-technology review. `npm run build` also checks that emitted HTML asset references exist and every JavaScript chunk stays within Vite’s default 500 KiB warning threshold. The latest build transformed 68 modules into 14 JavaScript chunks and verified 9 referenced assets. The configured live-preview host returned HTTP 200 for Home and a story route; this is an availability check, not visual, playback, or assistive-technology approval.

## Structure

- `src/App.tsx` — routes, global browser-speech player, continuous-play queue, and page-visibility animation pause.
- `src/pages/` — cinematic home, cover-led catalog, story reader, and mission-first about view with collapsible review notes.
- `src/editor/` — protected Story Editor (`/editor`): passphrase login, story list with state filters, and a five-tab workspace (text edits with reviewer evidence, illustration/narration preview, read-only source provenance plus editable rights, six-item review checklist with gated Publish/Unpublish, version history with restore and activity log). Talks to the dev-only `/api/editor` middleware (`app/editor-api.mjs` → `scripts/editor-store.cjs`); production builds ship no editor API.
- `src/components/ListenSurface.tsx` — the Listen experience: a full-screen artwork canvas (colored from the story's own art via `src/lib/artPalette.ts`) with a minimal frosted-glass HUD docked to the bottom — back button and compact title/author identity with Read-along/speed/sleep quick controls on the left, the current karaoke sentence centered (chapter label when the story has अध्याय chapters; never fabricated timestamps), transport (shuffle, story skip, large play, queue) on the right, and the sentence progress line beneath. Honest device-narration/draft disclosures and Source & credits live in the HUD; swipe-down or Back to stories collapses into the mini-player; the overflow sheet holds everything secondary.
- `src/components/PlayerSheet.tsx` — the overflow `···` sheet (voice, speed, sleep timer, highlight toggle, independent music controls, queue order + repeat off→all→one + Stop + Up next, sentence bookmarks, story details/credits, keyboard shortcuts). Always mounted but inert/hidden while closed so static renders keep honesty disclosures in the HTML.
- `src/components/NarrationText.tsx` — the shared story text: literary Read surface with word-level highlight, tap-to-narrate from any sentence (selection-safe so dragging to copy never hijacks playback), bookmark flags, and the optional Listen Read-along variant.
- `src/lib/bookmarks.ts`, `src/lib/readingPosition.ts`, `src/lib/chapters.ts` — per-device sentence bookmarks, cursor+scroll reading-position resume (never autoplays), and the chapter scaffold gated on real chapter divisions (experience scenes today, absent for plain stories).
- `src/lib/readerSettings.ts` — persisted reading preferences (text size 16–32px, line spacing, column measure, Light/Sepia/Night theme) applied to the story section as CSS variables, surfaced through the Aa popover (`ReaderToolbar.tsx`).
- `src/styles/cinematic.css` — dark Listen/warm Read art direction, large active text, cover camera moves/crossfades, responsive layouts, and reduced-motion alternatives.
- `src/components/StoryCover.tsx` — pilot artwork, registered generated-cover drafts, and an explicitly labeled fallback for any future uncovered record.
- `src/components/StoryGarden.tsx` — the route shell: shared chrome (back link, wordmark, Listen/Read toggle, Aa, bookmark, `···` sheet), mode branch to ListenSurface/DemoExperience/ReadSurface, story-specific palette backdrop, reading-position save/restore, chrome auto-hide while reading, and stable heading/focus. Demo pages keep their scene stepper plus a compact Previous/Next Story skip row.
- `src/components/PlaybackQueueProvider.tsx` and `src/lib/playbackQueueContext.ts` — explicit Play all coordination for device stories, recorded scenes, dramatic story-change transitions, route synchronization, manual-navigation cancellation, blocked/unsupported playback fallback, and a sequential/shuffle order switch (`orderMode`/`setOrderMode`) backed by a per-run Fisher–Yates bag, and repeat control (`repeatMode`/`setRepeatMode`: off → all → one) that wraps the collection, rebuilds the shuffle bag, and re-announces the current story for repeat-one. Manual readers remain independent and do not auto-advance.
- `src/components/StoryIntroProvider.tsx`, `IntroMusicProvider.tsx`, `src/lib/introMusicContext.ts`, `StoryLink.tsx`, and `src/lib/storyMusic.ts` — route-aware music coordination for the story and mini-player without remounting playback. Explicit story links/Play all changes play the transition; direct loads remain silent. Five broad-mood loops are optional, off by default, ducked, and independently enabled/muted/volume-controlled.
- `src/components/SceneAudio.tsx` — labeled scene-audio controls, seeking, replay, speed, transcript, source-change cleanup, keyboard shortcuts, and clearly estimated recorded follow-along.
- `src/components/ExperienceExtras.tsx` — picture sequencing, reflection, and imagined-ending interactions.
- `src/components/DemoExperience.tsx` — reusable illustrated demo reader and activities.
- `src/lib/content.ts` — combined Tolstoy/world/global catalog, experience lookup, display-text selection, language labels, and honest status calculations.
- `src/lib/player.tsx`, `playerContext.ts`, `storyTitle.ts`, `narrationText.ts`, `keyboard.ts`, `audioEvents.ts`, and `followAlong.ts` — shared sentence splitting, browser speech, spoken title/writer pre-roll before the first sentence, sentence/seek controls, shortcuts, sleep timer, saved preferences, scene/intro coordination, and labeled recorded-clip timing estimates. The former independent auto-next preference was removed; only the explicit Play all queue provides continuous playback.
- `src/content/` — generated JSON copies. **Do not edit these files directly.**
- `public/media/pilots/` — optimized WebP scene art and revised synthetic MP3 prototype narration.
- `public/media/intro/dramatic-intro.wav` — 3.2-second original sample-free synthesized PCM transition; regenerate from the repository root with `python3 scripts/generate-intro-music.py`.
- `public/media/music/{wonder,adventure,wisdom,tender,mystery}.wav` — five 8-second, 22,050 Hz mono PCM mood-loop drafts; regenerate with `python3 scripts/generate-story-music.py`. These are not listening-approved or rights-cleared masters and do not claim cultural/native-language suitability.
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
- Existing records have 225 registered generated cover drafts; ten provisional global candidates use the labeled fallback and blocked batch-24 commissions. Coverage is 225/235, not complete, and human art/cultural/alt-text/rights review is pending for every draft and candidate.
- Browser speech synthesis for other records depends on device voices and connectivity. Sentence controls, shortcuts, timer behavior, boundary highlighting, intro handoff, and persistence are tested with mocks, not real device voices. Recorded follow-along is an explicitly labeled estimate because the MP3s have no word-alignment metadata.
- No human-recorded narration or cleared music exists. The transition and five mood loops are original synthetic drafts, not licensed or listening-approved masters. The optional bed is a broad mood mapping, not a culturally verified score. `../docs/NARRATION_PILOT.md` defines the proposed production and review pathway.
- OCR and digital imports are unreviewed catalog previews. The ten global candidates are provisional English digital editions with null age ranges and pending literary/cultural/sensitivity/rights review; `GLB-007` also preserves Zuni songs without verified inline language markup or pronunciation review; they are not a finalized native-language or “Tolstoy level” pilot. Demo adaptations, new reflection prompts, and imagined endings are separate, uncleared prototypes.
- No story is editorially approved, rights-cleared, or published in the current data. Ten of the requested 100 additional world stories are sourced as candidates; 90 remain.
- Offline reading, accounts, backend, and publication CMS are not implemented.
- Accessibility styles, language metadata, alt text, and semantic controls are starting points; formal assistive-technology, keyboard, pronunciation, and listening audits remain pending.
- Code splitting reduces the entry size but does not yet reduce eager catalog downloads or establish real-browser runtime performance. Oxlint reports zero warnings and zero errors; remaining verification gaps are tracked in `../docs/IMPLEMENTATION_STATUS.md`.

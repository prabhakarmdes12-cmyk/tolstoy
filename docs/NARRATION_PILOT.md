# Recorded-narration pilot plan

Status: **plan only**. No human-recorded narration has been produced or cleared. The nine existing pilot MP3s are synthetic drafts; their scripts and transcripts were revised together, but pronunciation, pacing, listening quality, and publication rights remain unreviewed. Browser speech synthesis in the catalog is a separate reading aid. The 3.2-second dramatic transition and five 8-second story-mood loops are also original synthetic drafts generated without external samples, not cleared or listening-approved music masters. Transitions require explicit story interaction and must not overlap speech. The optional bed starts off, ducks beneath narration, and is a broad prototype mood mapping—not a culturally verified score or a substitute for the human music direction and listening review below.

## Benchmark and scope

Use Audible and Audible Kids as a product benchmark for clear narration, comfortable playback controls, transcripts, and predictable navigation—not as a claim that this prototype already matches their production quality. Start with one Hindi pilot, `TOL-027` (three scenes), then expand to `TOL-034` and `TOL-076` only after the first pilot passes review. Do not record the full 234-record catalog in the first production run; the ten global candidates also lack approved scripts, cultural/age review, and narration rights.

## 1. Lock the script and rights before recording

- Assign a named editor and a named rights reviewer. Confirm the exact demo script, source edition, translation/adapter credit, territory, term, and permitted media.
- Run sensitivity and age-guidance review. Mark any frightening or upsetting moment and decide whether it stays, is softened, or needs a grown-up note.
- Prepare a pronunciation sheet for names, Hindi vocabulary, and any English words. Record the approved script version hash in the production notes.
- Keep `demo_editorial_draft`, `publicationCleared: false`, and null review fields unchanged until the named reviewers actually supply evidence. Artwork or audio generation never clears text or rights.

## 2. Cast and audition

- Choose a fluent Hindi narrator with warm, natural pacing and clear articulation. Use a second performer only when a character distinction improves comprehension; do not manufacture a large cast for three short scenes.
- Audition two candidates with the same 30–45 second passage. Let the project owner select the voice; record the selection and date. A synthetic voice must be labeled as synthetic and must not be presented as a human performer.
- Obtain written performer consent and usage terms covering editing, streaming, territory, duration, and future revisions. Store releases outside public assets and reference their location in the private production record.

## 3. Record and edit one scene first

- Record in a quiet, treated room with a suitable microphone and pop filter. Preserve an unedited 48 kHz/24-bit WAV master under `content/experiences/source-audio/pilots/TOL-027/`; never overwrite the master with a compressed delivery file.
- Aim for relaxed children’s pacing, approximately 110–130 words per minute for Hindi, with short pauses at scene boundaries. Do not add music under speech by default; if a reviewer later approves a bed, establish its narrative purpose, independent control, and measured speech clarity first. Avoid exaggerated character voices.
- Edit clicks, plosives, long accidental silences, and room noise without removing meaningful pauses. Leave roughly 250 ms at the start and 500 ms at the end for clean playback.
- Create a delivery derivative at `app/public/media/pilots/TOL-027/scene-1.mp3` (44.1 kHz, mono, about 96–128 kbps). Target approximately −16 LUFS integrated and no higher than −1 dBTP, then verify the actual measurement rather than assuming the export preset worked.
- Keep the transcript byte-for-byte aligned with the approved demo scene; `scripts/validate-content.cjs` enforces this relationship.

## 4. Review the first scene with listeners

Review the actual exported MP3 on headphones, a laptop speaker, and a phone speaker. Check pronunciation, word stress, pacing, breaths, noise, clipping, loudness, and whether a child can follow without reading. Test play, pause, replay, seeking, speed, transcript, keyboard operation, independent Music enable/mute/volume, story-change transition handoff, optional-bed ducking and cancellation, and the handoff between device speech and scene audio in current Chrome, Safari, and Firefox when those browsers are available. Confirm that transition audio never overlaps narration, blocked music has a visible retry and never blocks narration, and recorded follow-along is not mistaken for word-aligned timing. Listen specifically for loop seams, harshness, speech masking, and whether each broad mood fits the actual story; do not treat the synthesized mapping as cultural approval.

Record named reviewer, date, findings, revisions, and clearance basis. A signature, file signature, jsdom test, or successful HTTP response is not a listening review. If the scene fails, revise and repeat this step before recording the other two.

## 5. Finish the three-scene pilot and integrate

1. Record scenes 2 and 3 with the same approved voice and script version.
2. Preserve WAV masters and generate optimized MP3 derivatives; verify durations, stream signatures, transcript parity, and file sizes.
3. Update `content/experiences/pilots.json` with the real narrator credit, source-master paths, review evidence, and exact clearance state. Sync derived app content and rebuild the production manifest.
4. Run content validation, Node tests, jsdom interaction tests, lint, production build, and real-browser listening/accessibility checks.
5. Only after all applicable gates pass, change the relevant status fields. Canonical story publication remains a separate decision requiring its own editorial, rights, media, sensitivity, and accessibility evidence.

## Expansion gate

Do not commission more recorded stories until the first pilot has a named listening reviewer, documented performer/release terms, verified transcripts, acceptable real-browser playback, and an explicit go/no-go decision. If any gate is missing, keep the pilot labeled as a draft and leave publication counts at zero.

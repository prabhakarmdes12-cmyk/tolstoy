import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { createServer } from "vite";

const appRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const repoRoot = path.resolve(appRoot, "..");
const readJson = (relativePath) => JSON.parse(fs.readFileSync(path.join(repoRoot, relativePath), "utf8"));
const h = React.createElement;
const vite = await createServer({
  root: appRoot,
  server: { middlewareMode: true },
  appType: "custom",
  logLevel: "error",
});

try {
  const { DemoExperience } = await vite.ssrLoadModule("/src/components/DemoExperience.tsx");
  const { StoryCard } = await vite.ssrLoadModule("/src/components/StoryCard.tsx");
  const { StoryPage } = await vite.ssrLoadModule("/src/pages/Story.tsx");
  const { Home } = await vite.ssrLoadModule("/src/pages/Home.tsx");
  const { PlayerProvider } = await vite.ssrLoadModule("/src/lib/player.tsx");
  const { StoryIntroProvider } = await vite.ssrLoadModule("/src/components/StoryIntroProvider.tsx");
  const { PlaybackQueueProvider } = await vite.ssrLoadModule("/src/components/PlaybackQueueProvider.tsx");
  const demos = readJson("content/canonical/demo-retellings.canonical.json").items;
  const experiences = readJson("content/experiences/pilots.json").items;
  const stories = readJson("content/canonical/stories.canonical.json").stories;
  const world = readJson("content/canonical/world-fables.canonical.json").stories;
  const globalCandidates = readJson("content/canonical/global-stories.canonical.json").stories;
  const zuniCandidate = globalCandidates.find((story) => story.id === "GLB-007");
  assert.ok(zuniCandidate, "GLB-007 language-review candidate is missing");

  for (const experience of experiences) {
    const demo = demos.find((item) => item.storyId === experience.storyId);
    assert.ok(demo, `${experience.storyId} needs a demo for render smoke`);
    const html = renderToStaticMarkup(h(DemoExperience, { demo, experience }));
    for (const expected of [
      "<audio",
      'type="range"',
      "Transcript &amp; narration note",
      "Estimated follow-along",
      "not word-aligned",
      "Draft art",
      "Picture detective",
      "Imagine another ending",
      "What do you notice?",
      experience.scenes[0].image.src,
      experience.scenes[0].audio.src,
    ]) {
      assert.ok(html.includes(expected), `${experience.storyId} render missing ${expected}`);
    }
    console.log(`RENDER OK ${experience.storyId}: art, audio controls, transcript, sequence, reflection, imagination`);
  }

  const pilot = stories.find((item) => item.id === "TOL-027");
  assert.ok(pilot, "TOL-027 pilot is missing");
  for (const story of [pilot, world[0], globalCandidates[0], zuniCandidate]) {
    assert.ok(story, "Smoke-test story is missing");
    const card = renderToStaticMarkup(h(MemoryRouter, null, h(StoryCard, { story })));
    assert.ok(card.includes("story-cover"), `${story.id} card has no artwork`);
    const page = renderToStaticMarkup(
      h(MemoryRouter, { initialEntries: [`/stories/${story.id}`] },
        h(StoryIntroProvider, null,
          h(PlayerProvider, null,
            h(PlaybackQueueProvider, null,
              h(Routes, null, h(Route, { path: "/stories/:id", element: h(StoryPage) }))
            )
          )
        )
      )
    );
    assert.ok(page.includes(story.title.display), `${story.id} page title missing`);
    assert.ok(page.includes('data-testid="dramatic-intro-audio"'), `${story.id} intro asset element missing`);
    assert.ok(page.includes('data-testid="story-background-audio"'), `${story.id} background audio element missing`);
    // Music, repeat, details, and shortcuts live in the overflow sheet,
    // opened on demand — the static render proves the entry point exists.
    assert.ok(page.includes('aria-label="Story options"'), `${story.id} story options sheet entry missing`);
    assert.ok(page.includes('aria-label="Reading mode"'), `${story.id} mode controls missing`);
    assert.ok(page.includes('class="garden-chrome'), `${story.id} story chrome missing`);
    assert.ok(page.includes('Previous story') && page.includes('Next story'), `${story.id} story navigation missing`);
    if (story.id !== pilot.id) {
      assert.ok(page.includes("Replay current sentence"), `${story.id} reader replay control missing`);
      assert.ok(page.includes("Sleep timer"), `${story.id} reader sleep timer missing`);
      assert.ok(page.includes('aria-keyshortcuts="M"'), `${story.id} reader shortcuts missing`);
    }
    if (story.id.startsWith("GLB-")) {
      assert.ok(page.includes("Sourcing preview") && page.includes("Provisional sourcing candidate"), `${story.id} provisional status missing`);
      assert.ok(page.includes("No numeric age range assessed"), `${story.id} invented age guidance`);
      assert.ok(page.includes("Cultural review") && page.includes("Literary-quality review"), `${story.id} specialist review gates missing`);
      assert.ok(page.includes("Preserved license terms") && page.includes("Exact digital source"), `${story.id} source/license links missing`);
      assert.ok(page.includes("Placeholder cover"), `${story.id} placeholder is not honestly labeled`);
    }
    if (story.id === "GLB-007") {
      assert.ok(page.includes("Zuni-language songs preserved without verified inline language markup"), "GLB-007 inline-language warning missing");
    }
    console.log(`RENDER OK ${story.id}: card and story route`);
  }

  // Featured original: chapters, plate art, and the honest draft cover.
  const originals = readJson("content/canonical/originals.canonical.json").stories;
  const gvn = originals.find((story) => story.id === "GVN-001");
  assert.ok(gvn, "GVN-001 featured original is missing");
  const gvnCard = renderToStaticMarkup(h(MemoryRouter, null, h(StoryCard, { story: gvn })));
  assert.ok(gvnCard.includes("Featured"), "GVN-001 card missing the featured badge");
  assert.ok(gvnCard.includes("Draft cover"), "GVN-001 card cover label is not honestly marked draft");
  const gvnPage = renderToStaticMarkup(
    h(MemoryRouter, { initialEntries: ["/stories/GVN-001"] },
      h(StoryIntroProvider, null,
        h(PlayerProvider, null,
          h(PlaybackQueueProvider, null,
            h(Routes, null, h(Route, { path: "/stories/:id", element: h(StoryPage) }))
          )
        )
      )
    )
  );
  assert.ok(gvnPage.includes(gvn.title.display), "GVN-001 page title missing");
  assert.ok(gvnPage.includes("/media/covers/GVN-001.webp"), "GVN-001 cover asset missing");
  assert.ok(gvnPage.includes("aria-label=\"Chapters\""), "GVN-001 chapter jump list missing");
  assert.ok(gvnPage.includes("1. जब ज्ञानवृक्ष रूप हो गया"), "GVN-001 first chapter missing");
  assert.ok(gvnPage.includes("12. ज्ञानवृक्ष के नीचे फिर सुबह"), "GVN-001 last chapter missing");
  console.log("RENDER OK GVN-001: featured card, cover, and chapter jump list");

  const home = renderToStaticMarkup(
    h(MemoryRouter, null,
      h(StoryIntroProvider, null,
        h(PlayerProvider, null,
          h(PlaybackQueueProvider, null, h(Home))
        )
      )
    )
  );
  assert.ok(home.includes("Illustrated stories"), "Home illustrated-story section missing");
  assert.ok(home.includes("Play all") && home.includes("home-hero"), "Home cinematic Play all hero missing");
  assert.ok(!home.includes("Collection summary") && !home.includes("Story records"), "Home production metrics were not removed");
  console.log("RENDER OK Home: cinematic hero, Play all, and illustrated story cards");
} finally {
  await vite.close();
}

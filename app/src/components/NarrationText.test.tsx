import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes, useParams } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { getDemo, getExperience, getStory } from "../lib/content";
import { PlayerProvider } from "../lib/player";
import { usePlayer } from "../lib/playerContext";
import { StoryGarden } from "./StoryGarden";
import { StoryIntroProvider } from "./StoryIntroProvider";

class MockUtterance {
  text: string;
  lang = "";
  rate = 1;
  voice: SpeechSynthesisVoice | null = null;
  onstart: (() => void) | null = null;
  onend: (() => void) | null = null;
  onerror: ((event: { error?: string }) => void) | null = null;
  onboundary: ((event: { charIndex: number }) => void) | null = null;
  constructor(text: string) { this.text = text; }
}

function mockSpeech() {
  const synth = {
    getVoices: vi.fn(() => []),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    cancel: vi.fn(),
    speak: vi.fn(),
  };
  vi.stubGlobal("speechSynthesis", synth);
  vi.stubGlobal("SpeechSynthesisUtterance", MockUtterance);
  return synth;
}

function utteranceAt(synth: ReturnType<typeof mockSpeech>, index = 0): MockUtterance {
  const call = synth.speak.mock.calls[index];
  if (!call) throw new Error(`Missing speech call ${index}`);
  return call[0] as MockUtterance;
}

function GardenRoute() {
  const { id = "" } = useParams();
  const story = getStory(id);
  if (!story) return <p>Story not found</p>;
  return <StoryGarden story={story} demo={getDemo(id)} experience={getExperience(id)} statusLabel="Draft · not cleared" />;
}

function Probes() {
  const player = usePlayer();
  return (
    <>
      <output data-testid="player-story">{player.storyId || "none"}</output>
      <output data-testid="player-cursor">{player.cursor}</output>
      <output data-testid="player-mode">{player.mode}</output>
    </>
  );
}

function renderReading(id = "YAV-001") {
  return render(
    <MemoryRouter initialEntries={[`/stories/${id}`]}>
      <StoryIntroProvider>
        <PlayerProvider>
          <Probes />
          <Routes>
            <Route path="/stories/:id" element={<GardenRoute />} />
          </Routes>
        </PlayerProvider>
      </StoryIntroProvider>
    </MemoryRouter>,
  );
}

function finishIntro() {
  fireEvent.ended(screen.getByTestId("dramatic-intro-audio"));
}

async function enterRead(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole("button", { name: "Read" }));
  expect(screen.getByTestId("player-mode")).toHaveTextContent("read");
}

afterEach(() => {
  // Unmount first: the reading-position save runs in an effect cleanup and
  // would otherwise repopulate storage after the clear.
  cleanup();
  window.localStorage.clear();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("Read surface text", () => {
  it("tapping a sentence narrates from that point", async () => {
    const synth = mockSpeech();
    const user = userEvent.setup();
    renderReading();
    await enterRead(user);
    await user.click(screen.getByTestId("reader-sentence-2"));
    expect(screen.getByTestId("player-story")).toHaveTextContent("YAV-001");
    // The story's one-time overture plays first, then narration starts at the
    // tapped sentence — never with the title card again.
    expect(screen.getByTestId("dramatic-intro-audio")).toBeInTheDocument();
    finishIntro();
    expect(screen.getByTestId("player-cursor")).toHaveTextContent("2");
    expect(synth.speak).toHaveBeenCalledTimes(1);
    const chunk = utteranceAt(synth);
    expect(chunk.text).not.toContain("Whose Is the Sun?");
  });

  it("drag-selecting text never hijacks playback", async () => {
    const synth = mockSpeech();
    const user = userEvent.setup();
    vi.spyOn(window, "getSelection").mockReturnValue({ toString: () => "dragged selection" } as Selection);
    renderReading();
    await enterRead(user);
    await user.click(screen.getByTestId("reader-sentence-3"));
    expect(synth.speak).not.toHaveBeenCalled();
    expect(screen.getByTestId("player-cursor")).toHaveTextContent("0");
  });

  it("bookmarks the current sentence and persists the flag", async () => {
    mockSpeech();
    const user = userEvent.setup();
    renderReading();
    await enterRead(user);
    const bookmark = screen.getByRole("button", { name: "Bookmark current sentence" });
    await user.click(bookmark);
    expect(screen.getByRole("button", { name: "Remove bookmark from current sentence" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByTestId("bookmark-flag-0")).toBeInTheDocument();
    const stored = JSON.parse(window.localStorage.getItem("story-garden-bookmarks") || "{}");
    expect(stored["YAV-001"]?.[0]?.sentence).toBe(0);
    // The sheet lists the saved sentence for jumping back later.
    await user.click(screen.getByRole("button", { name: "Story options" }));
    expect(screen.getByRole("region", { name: "Bookmarks" })).toBeInTheDocument();
  });

  it("resumes the saved reading position without autoplay", async () => {
    const synth = mockSpeech();
    const user = userEvent.setup();
    const first = renderReading();
    await enterRead(user);
    await user.click(screen.getByTestId("reader-sentence-2"));
    finishIntro();
    expect(screen.getByTestId("player-cursor")).toHaveTextContent("2");
    expect(synth.speak).toHaveBeenCalledTimes(1);
    first.unmount();

    const stored = JSON.parse(window.localStorage.getItem("story-garden-reading-position") || "{}");
    expect(stored["YAV-001"]?.cursor).toBe(2);

    // Reopening the story starts in Listen (the default mode) without
    // autoplay; entering Read restores the saved sentence.
    renderReading();
    expect(synth.speak).toHaveBeenCalledTimes(1);
    await enterRead(user);
    expect(screen.getByTestId("player-cursor")).toHaveTextContent("2");
    expect(synth.speak).toHaveBeenCalledTimes(1);
  });

  it("renders no chapter navigation until real chapter data exists", async () => {
    mockSpeech();
    const user = userEvent.setup();
    // Experience stories surface scenes through DemoExperience's own stepper.
    const experience = renderReading("TOL-027");
    await enterRead(user);
    expect(screen.queryByTestId("chapter-nav")).toBeNull();
    experience.unmount();

    // Plain stories have no chapter divisions at all.
    renderReading("WLD-001");
    await enterRead(userEvent.setup());
    expect(screen.queryByTestId("chapter-nav")).toBeNull();
  });

  it("wires real अध्याय chapters: headings, plates, nav, and intro skip", async () => {
    mockSpeech();
    const user = userEvent.setup();
    renderReading("GVN-001");
    await enterRead(user);

    // Chapter headings are section headings, not inline sentences.
    const headings = document.querySelectorAll("h2.chapter-heading");
    expect(headings.length).toBe(12);
    expect(headings[0]?.textContent).toContain("जब ज्ञानवृक्ष रूप हो गया");
    expect(headings[0]?.id).toMatch(/^chapter-chunk-\d+$/);

    // The first chapter plate follows its heading with a real alt.
    const plate = document.querySelector("figure.chapter-plate");
    expect(plate).not.toBeNull();
    expect(plate?.querySelector("img")?.getAttribute("src")).toMatch(/^\/media\/plates\/GVN-001-\d{2}\.webp$/);
    expect((plate?.querySelector("img")?.getAttribute("alt") || "").length).toBeGreaterThan(10);

    // Chapter nav carries the full jump list.
    const nav = screen.getByTestId("chapter-nav");
    const jump = within(nav).getByRole("combobox", { name: "Jump to chapter" });
    expect(jump.querySelectorAll("option")).toHaveLength(12);

    // Front matter (इस यात्रा के साथी) is the intro; skipping lands in chapter 1.
    expect(screen.getByTestId("skip-intro")).toBeInTheDocument();
    expect(screen.getByTestId("player-cursor")).toHaveTextContent("0");
    await user.click(screen.getByTestId("skip-intro"));
    const skipped = Number(screen.getByTestId("player-cursor").textContent);
    expect(skipped).toBeGreaterThan(0);
    expect(screen.queryByTestId("skip-intro")).toBeNull();

    // Jumping further ahead seeks the narration cursor without autoplay.
    await user.selectOptions(jump, "4");
    expect(Number(screen.getByTestId("player-cursor").textContent)).toBeGreaterThan(skipped);
    expect(screen.getByTestId("player-mode")).toHaveTextContent("read");
  });
});

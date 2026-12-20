import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Link, MemoryRouter, Route, Routes, useLocation, useParams } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { getDemo, getExperience, getStory } from "../lib/content";
import { PlayerProvider } from "../lib/player";
import { usePlayer } from "../lib/playerContext";
import { setReaderSettings } from "../lib/readerSettings";
import { StoryGarden } from "./StoryGarden";
import { StoryPage } from "../pages/Story";
import { StoryIntroProvider } from "./StoryIntroProvider";
import { NowPlayingBar } from "./NowPlayingBar";
import { storyTitleLine } from "../lib/storyTitle";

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

function GardenRoute() {
  const { id = "" } = useParams();
  const story = getStory(id);
  if (!story) return <p>Story not found</p>;
  return <StoryGarden story={story} demo={getDemo(id)} experience={getExperience(id)} statusLabel="Draft · not cleared" />;
}

function Probes() {
  const location = useLocation();
  const player = usePlayer();
  return (
    <>
      <output data-testid="location">{location.pathname}</output>
      <output data-testid="player-story">{player.storyId || "none"}</output>
      <output data-testid="player-mode">{player.mode}</output>
    </>
  );
}

function SeedMiniPlayer() {
  const player = usePlayer();
  return <button type="button" onClick={() => player.seekStory("YAV-001", 0)}>Seed mini-player position</button>;
}

function renderGarden(id: string) {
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

function renderStoryPage(id: string) {
  return render(
    <MemoryRouter initialEntries={[`/stories/${id}`]}>
      <StoryIntroProvider>
        <PlayerProvider>
          <Probes />
          <Routes>
            <Route path="/stories/:id" element={<StoryPage />} />
          </Routes>
        </PlayerProvider>
      </StoryIntroProvider>
    </MemoryRouter>,
  );
}

function utteranceAt(synth: ReturnType<typeof mockSpeech>, index = 0): MockUtterance {
  const call = synth.speak.mock.calls[index];
  if (!call) throw new Error(`Missing speech call ${index}`);
  return call[0] as MockUtterance;
}

async function finishIntro() {
  const intro = screen.getByTestId("dramatic-intro-audio");
  fireEvent.ended(intro);
  return intro;
}

afterEach(() => {
  window.localStorage.clear();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("Story Garden interaction acceptance", () => {
  it("preserves device sentence and speech-boundary word position across Listen and Read", async () => {
    const synth = mockSpeech();
    const user = userEvent.setup();
    renderGarden("YAV-001");

    await user.click(screen.getByRole("button", { name: "Play" }));
    expect(synth.speak).not.toHaveBeenCalled();
    await finishIntro();
    // The story opens with its title and writer before the first sentence.
    expect(synth.speak).toHaveBeenCalledTimes(1);
    const title = utteranceAt(synth);
    expect(title.text).toBe(storyTitleLine("YAV-001"));
    act(() => { title.onstart?.(); title.onend?.(); });
    expect(synth.speak).toHaveBeenCalledTimes(2);
    const first = utteranceAt(synth, 1);
    act(() => first.onstart?.());
    const expectedWord = first.text.split(/\s+/)[0];
    const wordOffset = first.text.indexOf(expectedWord);
    expect(wordOffset).toBeGreaterThanOrEqual(0);
    act(() => first.onboundary?.({ charIndex: wordOffset }));
    expect(screen.getByTestId("active-narration-word")).toHaveTextContent(expectedWord);
    expect(screen.getByTestId("reader-sentence-0")).toHaveAttribute("data-highlight", "word");

    const transcript = screen.getByTestId("story-transcript");
    await user.click(screen.getByRole("button", { name: "Read" }));
    expect(screen.getByTestId("player-mode")).toHaveTextContent("read");
    expect(screen.getByTestId("story-transcript")).toBe(transcript);
    expect(screen.getByTestId("active-narration-word")).toHaveTextContent(expectedWord);
    await user.click(screen.getByRole("button", { name: "Listen" }));
    expect(screen.getByTestId("player-mode")).toHaveTextContent("listen");
    expect(screen.getByTestId("story-transcript")).toBe(transcript);
    expect(screen.getByTestId("active-narration-word")).toHaveTextContent(expectedWord);
    expect(synth.speak).toHaveBeenCalledTimes(2);
  });

  it("preserves a paused seek position when the layout changes", async () => {
    const user = userEvent.setup();
    renderGarden("YAV-001");
    const seek = screen.getByRole("slider", { name: "Narration position" }) as HTMLInputElement;
    fireEvent.change(seek, { target: { value: "2" } });
    expect(seek.value).toBe("2");
    expect(screen.getByTestId("player-story")).toHaveTextContent("YAV-001");
    await user.click(screen.getByRole("button", { name: "Read" }));
    expect((screen.getByRole("slider", { name: "Narration position" }) as HTMLInputElement).value).toBe("2");
    await user.click(screen.getByRole("button", { name: "Listen" }));
    expect((screen.getByRole("slider", { name: "Narration position" }) as HTMLInputElement).value).toBe("2");
  });

  it("keeps the pilot scene and the same audio element when switching layouts", async () => {
    mockSpeech();
    const user = userEvent.setup();
    const { container } = renderStoryPage("TOL-027");
    await user.click(screen.getByRole("button", { name: "Next scene" }));
    expect(container.querySelector(".demo")).toHaveAttribute("data-scene", "2");
    const audio = container.querySelector(".scene-audio audio");
    expect(audio).not.toBeNull();

    await user.click(screen.getByRole("button", { name: "Read" }));
    expect(screen.getByTestId("book-page-0")).toBeInTheDocument();
    expect(screen.getByTestId("book-page-1")).toBeInTheDocument();
    expect(screen.getByTestId("book-page-2")).toBeInTheDocument();
    expect(container.querySelector(".demo")).toHaveAttribute("data-scene", "2");
    expect(container.querySelector(".scene-audio audio")).toBe(audio);
    await user.click(screen.getByRole("button", { name: "Listen" }));
    expect(container.querySelector(".demo")).toHaveAttribute("data-scene", "2");
    expect(container.querySelector(".scene-audio audio")).toBe(audio);
    expect(container.querySelector(".scene-text")).toHaveTextContent("कंकड़");
  });

  it("hands the dramatic intro to scene narration and exposes music controls", async () => {
    const synth = mockSpeech();
    const user = userEvent.setup();
    const { container } = renderGarden("TOL-027");
    const intro = screen.getByTestId("dramatic-intro-audio") as HTMLAudioElement;
    const scene = container.querySelector(".scene-audio audio") as HTMLAudioElement;

    await user.click(screen.getByRole("button", { name: "Mute music" }));
    expect(intro.muted).toBe(true);
    fireEvent.change(screen.getByRole("slider", { name: "Intro music volume" }), { target: { value: "0.3" } });
    expect(intro.volume).toBe(0.3);
    await user.click(screen.getByRole("button", { name: "Play Scene 1 narration" }));
    expect(intro.play).toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Cancel intro before Scene 1 narration" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Pause Scene 1 narration" })).not.toBeInTheDocument();
    fireEvent.ended(intro);
    // The scene-0 title card speaks before scene narration begins.
    await act(async () => {
      utteranceAt(synth, 0).onend?.();
    });
    expect(screen.getByRole("button", { name: "Pause Scene 1 narration" })).toBeInTheDocument();
    expect(scene).toBe(container.querySelector(".scene-audio audio"));
  });

  it("ignores an intro ended event after cancellation", async () => {
    mockSpeech();
    const user = userEvent.setup();
    renderGarden("TOL-027");
    const intro = screen.getByTestId("dramatic-intro-audio");
    await user.click(screen.getByRole("button", { name: "Play Scene 1 narration" }));
    await user.click(screen.getByRole("button", { name: "Cancel intro before Scene 1 narration" }));
    fireEvent.ended(intro);
    expect(screen.getByRole("button", { name: "Play Scene 1 narration" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Pause Scene 1 narration" })).not.toBeInTheDocument();
  });

  it("cancels the old scene handoff when the scene changes during intro", async () => {
    mockSpeech();
    const user = userEvent.setup();
    renderGarden("TOL-027");
    const intro = screen.getByTestId("dramatic-intro-audio");
    await user.click(screen.getByRole("button", { name: "Play Scene 1 narration" }));
    await user.click(screen.getByRole("button", { name: "Next scene" }));
    expect(screen.getByRole("button", { name: "Play Scene 2 narration" })).toBeInTheDocument();
    fireEvent.ended(intro);
    expect(screen.getByRole("button", { name: "Play Scene 2 narration" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Pause Scene 2 narration" })).not.toBeInTheDocument();
  });

  it("coordinates mini-player intro, browsing, and stop without remounting", async () => {
    const synth = mockSpeech();
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={["/stories/YAV-001"]}>
        <StoryIntroProvider>
          <PlayerProvider>
            <Probes />
            <SeedMiniPlayer />
            <Link to="/stories">Browse catalog</Link>
            <NowPlayingBar />
          </PlayerProvider>
        </StoryIntroProvider>
      </MemoryRouter>,
    );
    await user.click(screen.getByRole("button", { name: "Seed mini-player position" }));
    await user.click(screen.getByRole("button", { name: "Play" }));
    expect(synth.speak).not.toHaveBeenCalled();
    expect(screen.getByTestId("dramatic-intro-audio")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Cancel intro" })).toBeInTheDocument();
    await finishIntro();
    expect(synth.speak).toHaveBeenCalledTimes(1);
    await user.click(screen.getByRole("link", { name: "Browse catalog" }));
    expect(screen.getByTestId("location")).toHaveTextContent("/stories");
    expect(screen.getByTestId("player-story")).toHaveTextContent("YAV-001");
    expect(screen.getByRole("region", { name: "Now playing" })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Pause" }));
    const title = getStory("YAV-001")?.title.display;
    if (!title) throw new Error("Missing mini-player story title");
    await user.click(screen.getByRole("link", { name: title }));
    expect(synth.speak).toHaveBeenCalledTimes(1);
    await finishIntro();
    expect(synth.speak).toHaveBeenCalledTimes(1);
    await user.click(screen.getByRole("button", { name: "Resume" }));
    expect(synth.speak).toHaveBeenCalledTimes(2);
    await user.click(screen.getByRole("button", { name: "Stop" }));
    fireEvent.ended(screen.getByTestId("dramatic-intro-audio"));
    expect(synth.speak).toHaveBeenCalledTimes(2);
    expect(screen.getByRole("button", { name: "Play" })).toBeInTheDocument();
  });

  it("navigates Previous and Next Story and clears the old device position", async () => {
    const synth = mockSpeech();
    const user = userEvent.setup();
    renderGarden("WLD-001");
    await user.click(screen.getByRole("button", { name: "Play" }));
    await finishIntro();
    expect(screen.getByTestId("player-story")).toHaveTextContent("WLD-001");

    await user.click(screen.getByTestId("next-story"));
    expect(screen.getByTestId("location")).toHaveTextContent("/stories/WLD-002");
    expect(screen.getByTestId("player-story")).toHaveTextContent("none");
    expect(synth.cancel).toHaveBeenCalled();
    expect(synth.speak).toHaveBeenCalledTimes(1);
    await finishIntro();
    expect(synth.speak).toHaveBeenCalledTimes(1);
    await user.click(screen.getByRole("button", { name: "Play" }));
    expect(synth.speak).toHaveBeenCalledTimes(2);
    await user.click(screen.getByTestId("previous-story"));
    expect(screen.getByTestId("location")).toHaveTextContent("/stories/WLD-001");
    expect(screen.getByTestId("player-story")).toHaveTextContent("none");
    await finishIntro();
  });

  it("applies reader preferences to the story section", () => {
    mockSpeech();
    setReaderSettings({ fontSize: 20, lineHeight: 1.9, measure: 68, theme: "light" });
    renderGarden("YAV-001");
    fireEvent.click(screen.getByRole("button", { name: "Read" }));

    const section = document.querySelector("section.story-garden");
    expect(section).not.toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Sepia" }));
    expect(section).toHaveAttribute("data-reader-theme", "sepia");

    fireEvent.click(screen.getByRole("button", { name: "Larger text" }));
    expect(section!.getAttribute("style")).toContain("--reader-font: 22px");

    fireEvent.click(screen.getByRole("button", { name: "Night" }));
    expect(section).toHaveAttribute("data-reader-theme", "night");

    setReaderSettings({ fontSize: 20, lineHeight: 1.9, measure: 68, theme: "light" });
  });
});

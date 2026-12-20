import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes, useParams } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { getDemo, getExperience, getStory } from "../lib/content";
import { PlayerProvider } from "../lib/player";
import { PlaybackQueueProvider } from "./PlaybackQueueProvider";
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

function renderSurface(id = "YAV-001") {
  return render(
    <MemoryRouter initialEntries={[`/stories/${id}`]}>
      <StoryIntroProvider>
        <PlayerProvider>
          <PlaybackQueueProvider>
            <Routes>
              <Route path="/stories/:id" element={<GardenRoute />} />
            </Routes>
          </PlaybackQueueProvider>
        </PlayerProvider>
      </StoryIntroProvider>
    </MemoryRouter>,
  );
}

function finishIntro() {
  fireEvent.ended(screen.getByTestId("dramatic-intro-audio"));
}

afterEach(() => {
  window.localStorage.clear();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("Listen surface", () => {
  it("renders the immersive player skeleton with honest disclosures", () => {
    mockSpeech();
    renderSurface();
    const surface = within(screen.getByRole("region", { name: "Story player" }));
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Whose Is the Sun?");
    expect(surface.getByRole("button", { name: "Play" })).toBeInTheDocument();
    expect(surface.getByRole("slider", { name: "Narration position" })).toBeInTheDocument();
    expect(screen.getByText(/Sentence 1 of/)).toBeInTheDocument();
    expect(screen.getByText("● Device narration")).toBeInTheDocument();
    expect(screen.getByText("Draft · not cleared")).toBeInTheDocument();
    expect(surface.getByRole("button", { name: "Read along" })).toBeInTheDocument();
    expect(surface.getByRole("button", { name: /speed/ })).toBeInTheDocument();
    expect(surface.getByRole("button", { name: /Sleep timer/ })).toBeInTheDocument();
    // No duplicate transport in the chrome: story skip lives on the surface.
    expect(surface.getByTestId("previous-story")).toBeInTheDocument();
    expect(surface.getByTestId("next-story")).toBeInTheDocument();
  });

  it("follows narration in the karaoke stack and sentence progress", async () => {
    const synth = mockSpeech();
    const user = userEvent.setup();
    renderSurface();
    await user.click(screen.getByRole("button", { name: "Play" }));
    finishIntro();
    expect(synth.speak).toHaveBeenCalledTimes(1);
    const title = utteranceAt(synth);
    act(() => { title.onstart?.(); title.onend?.(); });
    expect(synth.speak).toHaveBeenCalledTimes(2);
    const first = utteranceAt(synth, 1);
    const expectedWord = first.text.split(/\s+/)[0];
    act(() => {
      first.onstart?.();
      first.onboundary?.({ charIndex: first.text.indexOf(expectedWord) });
    });
    expect(screen.getByTestId("active-narration-word")).toHaveTextContent(expectedWord);
    expect(screen.getByText("Now playing")).toBeInTheDocument();
    expect(screen.getByRole("slider", { name: "Narration position" })).toHaveAttribute("aria-valuetext", expect.stringContaining("Sentence 1 of"));
  });

  it("toggles the Read along transcript from the quick controls", async () => {
    mockSpeech();
    const user = userEvent.setup();
    renderSurface();
    expect(screen.queryByTestId("story-transcript")).toBeNull();
    await user.click(screen.getByRole("button", { name: "Read along" }));
    expect(screen.getByTestId("story-transcript")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Hide text" }));
    expect(screen.queryByTestId("story-transcript")).toBeNull();
  });

  it("keeps shuffle disabled until the collection runs, then flips order", async () => {
    const synth = mockSpeech();
    const user = userEvent.setup();
    renderSurface();
    const shuffle = screen.getByRole("button", { name: "Shuffle the collection" });
    expect(shuffle).toBeDisabled();
    await user.click(screen.getByRole("button", { name: "Play" }));
    finishIntro();
    const activeShuffle = screen.getByRole("button", { name: "Shuffle the collection" });
    expect(activeShuffle).toBeEnabled();
    await user.click(activeShuffle);
    expect(screen.getByRole("button", { name: "Shuffle is on — switch to sequential order" })).toHaveAttribute("aria-pressed", "true");
    expect(synth.speak).toHaveBeenCalledTimes(1);
  });

  it("opens the overflow sheet with narration, music, queue, and repeat controls", async () => {
    mockSpeech();
    const user = userEvent.setup();
    renderSurface();
    await user.click(screen.getByRole("button", { name: "Play" }));
    finishIntro();
    await user.click(screen.getByRole("button", { name: "Queue and story options" }));
    const sheet = within(screen.getByRole("dialog", { name: "Story options" }));
    expect(sheet.getByLabelText("Playback speed")).toBeInTheDocument();
    expect(sheet.getByRole("checkbox", { name: /Highlight the current sentence/ })).toBeInTheDocument();
    expect(sheet.getByRole("button", { name: "Mute music" })).toBeInTheDocument();
    expect(sheet.getByRole("button", { name: "Stop" })).toBeInTheDocument();
    // Repeat cycles off → all → one → off.
    const repeat = sheet.getByRole("button", { name: "Repeat: off" });
    await user.click(repeat);
    expect(screen.getByRole("button", { name: "Repeat: the collection" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Repeat: the collection" }));
    expect(screen.getByRole("button", { name: "Repeat: this story" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Repeat: this story" }));
    expect(screen.getByRole("button", { name: "Repeat: off" })).toBeInTheDocument();
  });

  it("fails closed with an honest notice when speech is unsupported", () => {
    // No speechSynthesis stub: the property stays absent, so the player
    // reports unsupported exactly like a bare browser would.
    renderSurface();
    expect(screen.getByText("Narration is unavailable here. The complete text remains readable.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Play" })).toBeDisabled();
    // The text path never depends on speech support: Read along still opens.
    fireEvent.click(screen.getByRole("button", { name: "Read along" }));
    expect(screen.getByTestId("story-transcript")).toBeInTheDocument();
  });
});

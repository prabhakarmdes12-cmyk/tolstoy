import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PlayerProvider } from "../lib/player";
import { usePlayer } from "../lib/playerContext";
import { getNarrationText, splitNarrationText } from "../lib/narrationText";
import { stories } from "../lib/content";
import { FullScreenPlayer } from "./FullScreenPlayer";
import { NowPlayingBar } from "./NowPlayingBar";
import { PlaybackQueueProvider } from "./PlaybackQueueProvider";
import { StoryIntroProvider } from "./StoryIntroProvider";

class MockUtterance {
  text = "";
  lang = "";
  rate = 1;
  voice: SpeechSynthesisVoice | null = null;
  onstart: (() => void) | null = null;
  onend: (() => void) | null = null;
  onerror: ((event: { error: string }) => void) | null = null;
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

function SeedMiniPlayer() {
  const player = usePlayer();
  return <button type="button" onClick={() => player.seekStory("YAV-001", 0)}>Seed mini-player position</button>;
}

function renderPlayer(open: boolean, onClose = () => {}) {
  return render(
    <MemoryRouter initialEntries={["/stories/YAV-001"]}>
      <StoryIntroProvider>
        <PlayerProvider>
          <PlaybackQueueProvider>
            <SeedMiniPlayer />
            <FullScreenPlayer open={open} onClose={onClose} />
          </PlaybackQueueProvider>
        </PlayerProvider>
      </StoryIntroProvider>
    </MemoryRouter>,
  );
}

function renderBar() {
  return render(
    <MemoryRouter initialEntries={["/stories/YAV-001"]}>
      <StoryIntroProvider>
        <PlayerProvider>
          <PlaybackQueueProvider>
            <SeedMiniPlayer />
            <NowPlayingBar />
          </PlaybackQueueProvider>
        </PlayerProvider>
      </StoryIntroProvider>
    </MemoryRouter>,
  );
}

afterEach(() => {
  window.localStorage.clear();
  vi.unstubAllGlobals();
});

describe("FullScreenPlayer", () => {
  it("shows the current sentence as a karaoke line with full transport", () => {
    mockSpeech();
    renderPlayer(true);
    fireEvent.click(screen.getByRole("button", { name: "Seed mini-player position" }));

    const dialog = screen.getByRole("dialog", { name: "Now playing" });
    const firstSentence = splitNarrationText(getNarrationText("YAV-001"))[0]?.text || "";
    expect(firstSentence).not.toBe("");
    expect(within(dialog).getByText(firstSentence)).toBeInTheDocument();

    // Sentence transport plus story skip and playback controls.
    expect(within(dialog).getByRole("button", { name: "Previous sentence" })).toBeInTheDocument();
    expect(within(dialog).getByRole("button", { name: "Replay sentence" })).toBeInTheDocument();
    expect(within(dialog).getByRole("button", { name: "Next sentence" })).toBeInTheDocument();
    // Story skip is a StoryLink (link) when a neighbor exists, a disabled button at the ends.
    expect(within(dialog).getByLabelText("Previous story")).toBeInTheDocument();
    expect(within(dialog).getByLabelText("Next story")).toBeInTheDocument();
    expect(within(dialog).getByRole("button", { name: "Play" })).toBeInTheDocument();
    expect(within(dialog).getByLabelText("Playback speed")).toBeInTheDocument();
    expect(within(dialog).getByLabelText("Narration position")).toBeInTheDocument();
    expect(within(dialog).getByText(/Sentence 1 of \d+/)).toBeInTheDocument();
  });

  it("lists upcoming stories under Up next", () => {
    mockSpeech();
    renderPlayer(true);
    fireEvent.click(screen.getByRole("button", { name: "Seed mini-player position" }));

    const index = stories.findIndex((item) => item.id === "YAV-001");
    const upcoming = stories[index + 1];
    expect(upcoming).toBeTruthy();
    const upNext = screen.getByText("Up next").parentElement!;
    expect(within(upNext).getByRole("link", { name: upcoming.title.display })).toBeInTheDocument();
  });

  it("opens from the persistent bar and closes with Escape", async () => {
    const synth = mockSpeech();
    const user = userEvent.setup();
    renderBar();
    await user.click(screen.getByRole("button", { name: "Seed mini-player position" }));

    expect(screen.queryByTestId("full-screen-player")).toBeNull();
    await user.click(screen.getByRole("button", { name: "Open full-screen player" }));
    expect(screen.getByTestId("full-screen-player")).toBeInTheDocument();
    const cancelsBeforeClose = synth.cancel.mock.calls.length;

    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByTestId("full-screen-player")).toBeNull();
    // Closing the overlay must not touch playback.
    expect(synth.cancel.mock.calls.length).toBe(cancelsBeforeClose);
  });

  it("closes via the Close button", async () => {
    mockSpeech();
    const user = userEvent.setup();
    const onClose = vi.fn();
    renderPlayer(true, onClose);
    await user.click(screen.getByRole("button", { name: "Seed mini-player position" }));
    await user.click(screen.getByRole("button", { name: "Close full-screen player" }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("renders nothing while closed", () => {
    mockSpeech();
    renderPlayer(false);
    expect(screen.queryByTestId("full-screen-player")).toBeNull();
    expect(screen.getByRole("button", { name: "Seed mini-player position" })).toBeInTheDocument();
  });

  it("keeps an honest fallback when narration text is unavailable", () => {
    mockSpeech();
    // No seeded story: the dialog has nothing to play and renders nothing.
    renderPlayer(true);
    expect(screen.queryByTestId("full-screen-player")).toBeNull();
  });
});

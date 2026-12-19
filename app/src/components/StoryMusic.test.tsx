import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { getStory } from "../lib/content";
import { useIntroMusic } from "../lib/introMusicContext";
import { PlayerProvider } from "../lib/player";
import { usePlayer } from "../lib/playerContext";
import { getStoryMusicProfile, STORY_MUSIC_PROFILES } from "../lib/storyMusic";
import { StoryIntroProvider } from "./StoryIntroProvider";
import { IntroMusicControls } from "./IntroMusicProvider";

class MockUtterance {
  text: string;
  onstart: (() => void) | null = null;
  onend: (() => void) | null = null;
  onerror: ((event: { error?: string }) => void) | null = null;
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

function MusicProbe() {
  const music = useIntroMusic();
  const player = usePlayer();
  return (
    <div>
      <output data-testid="music-enabled">{String(music?.backgroundEnabled)}</output>
      <output data-testid="music-playing">{String(music?.backgroundPlaying)}</output>
      <output data-testid="music-profile">{music?.backgroundProfile?.id || "none"}</output>
      <button type="button" onClick={() => music?.setBackgroundEnabled(true)}>Enable background</button>
      <button type="button" onClick={() => music?.setBackgroundEnabled(false)}>Disable background</button>
      <button type="button" onClick={() => player.playStory("WLD-001", { skipIntro: true })}>Start narration</button>
      <button type="button" onClick={player.pause}>Pause narration</button>
      <button type="button" onClick={player.resume}>Resume narration</button>
      <button type="button" onClick={player.stop}>Stop narration</button>
    </div>
  );
}

function mockElementMedia(element: HTMLAudioElement) {
  const play = vi.fn(() => {
    element.dispatchEvent(new Event("play"));
    return Promise.resolve();
  });
  const pause = vi.fn(() => { element.dispatchEvent(new Event("pause")); });
  Object.defineProperty(element, "play", { configurable: true, value: play });
  Object.defineProperty(element, "pause", { configurable: true, value: pause });
  return { play, pause };
}

function renderMusic() {
  return render(
    <MemoryRouter initialEntries={["/stories/WLD-001"]}>
      <StoryIntroProvider>
        <PlayerProvider>
          <MusicProbe />
          <IntroMusicControls />
        </PlayerProvider>
      </StoryIntroProvider>
    </MemoryRouter>,
  );
}

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("optional story-mood music", () => {
  it("maps broad story themes to five distinct non-cultural mood profiles", () => {
    const cases = [
      ["TOL-003", "tender"],
      ["TOL-008", "mystery"],
      ["TOL-010", "adventure"],
      ["TOL-005", "wisdom"],
      ["WLD-001", "wonder"],
    ] as const;
    for (const [id, mood] of cases) {
      expect(getStoryMusicProfile(getStory(id)).id).toBe(mood);
    }
    expect(new Set(Object.values(STORY_MUSIC_PROFILES).map((profile) => profile.src)).size).toBe(5);
  });

  it("stays off by default and does not start when enabled while idle", () => {
    const synth = mockSpeech();
    const play = vi.mocked(HTMLMediaElement.prototype.play);
    play.mockClear();
    renderMusic();
    expect(screen.getByTestId("music-enabled")).toHaveTextContent("false");
    expect(play).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "Enable background" }));
    expect(screen.getByTestId("music-enabled")).toHaveTextContent("true");
    expect(play).not.toHaveBeenCalled();
    expect(synth.speak).not.toHaveBeenCalled();
  });

  it("uses the story mood, ducks the bed, and follows pause, resume, and stop", () => {
    const synth = mockSpeech();
    renderMusic();
    const background = screen.getByTestId("story-background-audio") as HTMLAudioElement;
    const transition = screen.getByTestId("dramatic-intro-audio") as HTMLAudioElement;
    const { play: backgroundPlay, pause: backgroundPause } = mockElementMedia(background);
    const { play: transitionPlay } = mockElementMedia(transition);
    const profile = getStoryMusicProfile(getStory("WLD-001"));

    fireEvent.click(screen.getByRole("button", { name: "Start narration" }));
    expect(synth.speak).toHaveBeenCalledTimes(1);
    expect(backgroundPlay).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "Enable background" }));
    expect(backgroundPlay).toHaveBeenCalledTimes(1);
    expect(background).toHaveAttribute("src", profile.src);
    expect(background.loop).toBe(true);
    expect(background.volume).toBeCloseTo(0.65 * 0.18);
    expect(screen.getByTestId("music-profile")).toHaveTextContent(profile.id);

    fireEvent.click(screen.getByRole("button", { name: "Pause narration" }));
    expect(backgroundPause).toHaveBeenCalled();
    expect(screen.getByTestId("music-playing")).toHaveTextContent("false");

    fireEvent.click(screen.getByRole("button", { name: "Resume narration" }));
    // The legacy manual reader uses its intro before resuming. Finishing that
    // explicit transition must hand off to both narration and the enabled bed.
    expect(transitionPlay).toHaveBeenCalled();
    fireEvent.ended(transition);
    expect(synth.speak).toHaveBeenCalledTimes(2);
    expect(backgroundPlay).toHaveBeenCalledTimes(2);

    fireEvent.click(screen.getByRole("button", { name: "Stop narration" }));
    expect(backgroundPause).toHaveBeenCalled();
    expect(screen.getByTestId("music-playing")).toHaveTextContent("false");
    const calls = backgroundPlay.mock.calls.length;
    fireEvent.ended(transition);
    expect(backgroundPlay).toHaveBeenCalledTimes(calls);
  });

  it("offers a visible retry when background audio is blocked", async () => {
    const synth = mockSpeech();
    renderMusic();
    const background = screen.getByTestId("story-background-audio") as HTMLAudioElement;
    const { play } = mockElementMedia(background);
    play.mockRejectedValueOnce(new Error("autoplay blocked"));
    fireEvent.click(screen.getByRole("button", { name: "Enable background" }));
    fireEvent.click(screen.getByRole("button", { name: "Start narration" }));
    const retry = await screen.findByRole("button", { name: "Retry background music" });
    expect(synth.speak).toHaveBeenCalledTimes(1);
    expect(screen.getByText(/Narration can continue without it/)).toBeInTheDocument();
    fireEvent.click(retry);
    expect(play).toHaveBeenCalledTimes(2);
    expect(screen.queryByRole("button", { name: "Retry background music" })).not.toBeInTheDocument();
    expect(screen.getByTestId("music-playing")).toHaveTextContent("true");
  });

  it("pauses the bed when the page becomes hidden", () => {
    mockSpeech();
    renderMusic();
    const background = screen.getByTestId("story-background-audio") as HTMLAudioElement;
    const { play, pause } = mockElementMedia(background);
    fireEvent.click(screen.getByRole("button", { name: "Enable background" }));
    fireEvent.click(screen.getByRole("button", { name: "Start narration" }));
    expect(play).toHaveBeenCalledTimes(1);
    const hidden = vi.spyOn(document, "hidden", "get").mockReturnValue(true);
    fireEvent(document, new Event("visibilitychange"));
    expect(pause).toHaveBeenCalled();
    expect(screen.getByTestId("music-playing")).toHaveTextContent("false");
    hidden.mockRestore();
  });

  it("disable pauses the bed without disabling narration", () => {
    const synth = mockSpeech();
    renderMusic();
    const background = screen.getByTestId("story-background-audio") as HTMLAudioElement;
    const { play: backgroundPlay, pause: backgroundPause } = mockElementMedia(background);
    fireEvent.click(screen.getByRole("button", { name: "Enable background" }));
    fireEvent.click(screen.getByRole("button", { name: "Start narration" }));
    expect(backgroundPlay).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole("button", { name: "Disable background" }));
    expect(backgroundPause).toHaveBeenCalled();
    expect(screen.getByTestId("music-enabled")).toHaveTextContent("false");
    expect(synth.speak).toHaveBeenCalledTimes(1);
  });
});

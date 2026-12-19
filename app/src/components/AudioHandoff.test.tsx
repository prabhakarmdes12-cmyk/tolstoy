import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PlayerProvider } from "../lib/player";
import { usePlayer } from "../lib/playerContext";
import { SceneAudio } from "./SceneAudio";

class MockUtterance {
  text: string;
  onstart: (() => void) | null = null;
  onend: (() => void) | null = null;
  onerror: ((event: { error?: string }) => void) | null = null;
  constructor(text: string) {
    this.text = text;
  }
}

function DeviceStoryButton() {
  const player = usePlayer();
  return (
    <div>
      <output data-testid="handoff-player-state">{player.state}</output>
      <button onClick={() => player.playStory("WLD-001")}>Read device story</button>
    </div>
  );
}

const scene = {
  src: "/media/pilots/TOL-027/scene-1.mp3",
  transcript: "Prototype transcript",
  sceneLabel: "Scene 1 narration",
  language: "hi",
  narratorLabel: "Synthetic prototype narrator",
  narratorNote: "Human listening review is required.",
};

afterEach(() => vi.unstubAllGlobals());

describe("scene audio and device speech handoff", () => {
  it("stops device speech for scene playback and pauses scene playback for device speech", async () => {
    const synth = {
      getVoices: vi.fn(() => []),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      cancel: vi.fn(),
      speak: vi.fn(),
    };
    vi.stubGlobal("speechSynthesis", synth);
    vi.stubGlobal("SpeechSynthesisUtterance", MockUtterance);
    const user = userEvent.setup();
    const { container, unmount } = render(
      <PlayerProvider>
        <DeviceStoryButton />
        <SceneAudio {...scene} />
      </PlayerProvider>
    );
    const audio = container.querySelector("audio");
    if (!audio) throw new Error("Audio element missing");

    await user.click(screen.getByRole("button", { name: "Read device story" }));
    expect(synth.speak).toHaveBeenCalledTimes(1);
    await user.click(screen.getByRole("button", { name: "Play Scene 1 narration" }));
    expect(audio.play).toHaveBeenCalledTimes(1);
    expect(synth.cancel).toHaveBeenCalledTimes(2);
    expect(screen.getByTestId("handoff-player-state")).toHaveTextContent("idle");
    expect(screen.getByRole("button", { name: "Pause Scene 1 narration" })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Read device story" }));
    expect(synth.speak).toHaveBeenCalledTimes(2);
    expect(audio.pause).toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Play Scene 1 narration" })).toBeInTheDocument();

    unmount();
    expect(synth.cancel).toHaveBeenCalled();
    expect(audio.pause).toHaveBeenCalled();
  });
});

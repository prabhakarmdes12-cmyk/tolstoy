import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PlayerProvider } from "../lib/player";
import { storyTitleLine } from "../lib/storyTitle";
import { NarrationPlayer } from "./NarrationPlayer";

class MockUtterance {
  text: string;
  lang = "";
  rate = 1;
  voice: SpeechSynthesisVoice | null = null;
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

function renderReader() {
  return render(<PlayerProvider><NarrationPlayer storyId="YAV-001" /></PlayerProvider>);
}

afterEach(() => {
  window.localStorage.clear();
  vi.unstubAllGlobals();
});

describe("NarrationPlayer", () => {
  it("renders the story as readable sentences and highlights the active one", () => {
    const synth = mockSpeech();
    renderReader();
    expect(screen.getByLabelText("Story text")).toHaveTextContent("There! I’m out in the world at last!");
    fireEvent.click(screen.getByRole("button", { name: "Play" }));
    expect(synth.speak).toHaveBeenCalledTimes(1);
    // The title card speaks before the first sentence.
    expect((synth.speak.mock.calls[0][0] as MockUtterance).text).toBe(storyTitleLine("YAV-001"));
    expect(screen.getByTestId("reader-sentence-0")).toHaveClass("active");
    fireEvent.click(screen.getByRole("button", { name: "Replay sentence" }));
    expect(synth.speak).toHaveBeenCalledTimes(2);
  });

  it("starts from the keyboard before a mini-player story exists", () => {
    const synth = mockSpeech();
    renderReader();
    fireEvent.keyDown(window, { key: "k", code: "KeyK" });
    expect(synth.speak).toHaveBeenCalledTimes(1);
    fireEvent.keyDown(screen.getByLabelText("Voice"), { key: "k", code: "KeyK" });
    expect(synth.speak).toHaveBeenCalledTimes(1);
  });
});

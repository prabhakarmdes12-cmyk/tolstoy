import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PlayerProvider } from "../lib/player";
import { getReaderSettings, setReaderSettings } from "../lib/readerSettings";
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

  it("offers PDF-reader controls in Read mode and persists them per device", () => {
    mockSpeech();
    setReaderSettings({ fontSize: 20, lineHeight: 1.9, measure: 68, theme: "light" });
    render(<PlayerProvider><NarrationPlayer storyId="YAV-001" mode="read" /></PlayerProvider>);

    expect(screen.getByRole("group", { name: "Reading settings" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Larger text" }));
    expect(screen.getByRole("group", { name: "Text size" })).toHaveTextContent("22px");
    expect(getReaderSettings().fontSize).toBe(22);
    expect(JSON.parse(window.localStorage.getItem("story-garden-reader-settings") || "{}").fontSize).toBe(22);

    fireEvent.click(screen.getByRole("button", { name: "Sepia" }));
    expect(getReaderSettings().theme).toBe("sepia");
    expect(screen.getByRole("button", { name: "Sepia" })).toHaveAttribute("aria-pressed", "true");

    fireEvent.click(screen.getByRole("button", { name: "Loose" }));
    expect(getReaderSettings().lineHeight).toBe(2.2);

    fireEvent.click(screen.getByRole("button", { name: "Narrow" }));
    expect(getReaderSettings().measure).toBe(58);

    // Read mode is for reading: the text stays open, no Hide/Show toggle.
    expect(screen.queryByRole("button", { name: "Hide text" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Show text" })).toBeNull();

    setReaderSettings({ fontSize: 20, lineHeight: 1.9, measure: 68, theme: "light" });
  });

  it("keeps the transcript toggle and hides the reader toolbar in Listen mode", () => {
    mockSpeech();
    render(<PlayerProvider><NarrationPlayer storyId="YAV-001" mode="listen" /></PlayerProvider>);
    expect(screen.getByRole("button", { name: "Show text" })).toBeInTheDocument();
    expect(screen.queryByRole("group", { name: "Reading settings" })).toBeNull();
  });

  it("shows the visible sentence counter under the scrubber", () => {
    mockSpeech();
    renderReader();
    expect(screen.getByTestId("narration-counter")).toHaveTextContent(/Sentence 1 of \d+ · 0%/);
  });
});

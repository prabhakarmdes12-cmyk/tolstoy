import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SCENE_AUDIO_START_EVENT } from "./audioEvents";
import { PlayerProvider } from "./player";
import { usePlayer } from "./playerContext";

class MockUtterance {
  text: string;
  lang = "";
  rate = 1;
  voice: SpeechSynthesisVoice | null = null;
  onstart: (() => void) | null = null;
  onend: (() => void) | null = null;
  onerror: ((event: { error?: string }) => void) | null = null;

  constructor(text: string) {
    this.text = text;
  }
}

function mockSpeechSynthesis() {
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

function spokenUtterance(synth: ReturnType<typeof mockSpeechSynthesis>, index = 0) {
  const call = synth.speak.mock.calls[index];
  if (!call) throw new Error(`Missing speech call ${index}`);
  return call[0] as unknown as MockUtterance;
}

function PlayerControls() {
  const player = usePlayer();
  return (
    <div>
      <output data-testid="player-state">{player.state}</output>
      <output data-testid="player-story">{player.storyId}</output>
      <output data-testid="player-cursor">{player.cursor}</output>
      <output data-testid="player-message">{player.message}</output>
      <output data-testid="player-rate">{player.rate}</output>
      <output data-testid="player-sleep">{player.sleepRemaining ?? "off"}</output>
      <button onClick={() => player.playStory("WLD-001")}>Read device story</button>
      <button onClick={player.replaySentence}>Replay device sentence</button>
      <button onClick={player.nextSentence}>Next device sentence</button>
      <button onClick={player.previousSentence}>Previous device sentence</button>
      <button onClick={() => player.setRate(1.25)}>Set device rate</button>
      <button onClick={() => player.setSleepMinutes(5)}>Set device sleep timer</button>
      <button onClick={player.pause}>Pause device story</button>
      <button onClick={player.resume}>Resume device story</button>
      <button onClick={player.stop}>Stop device story</button>
      <button onClick={player.nextStory}>Next device story</button>
      <button onClick={player.prevStory}>Previous device story</button>
    </div>
  );
}

function renderPlayer() {
  return render(<PlayerProvider><PlayerControls /></PlayerProvider>);
}

afterEach(() => {
  vi.useRealTimers();
  window.localStorage.clear();
  vi.unstubAllGlobals();
});

describe("PlayerProvider", () => {
  it("invalidates pending utterances when scene audio takes over", async () => {
    const synth = mockSpeechSynthesis();
    const user = userEvent.setup();
    renderPlayer();

    await user.click(screen.getByRole("button", { name: "Read device story" }));
    const first = spokenUtterance(synth);
    act(() => first.onstart?.());
    expect(screen.getByTestId("player-state")).toHaveTextContent("playing");

    act(() => window.dispatchEvent(new Event(SCENE_AUDIO_START_EVENT)));
    expect(synth.cancel).toHaveBeenCalledTimes(2);
    expect(screen.getByTestId("player-state")).toHaveTextContent("idle");
    expect(screen.getByTestId("player-cursor")).toHaveTextContent("0");
    expect(screen.getByTestId("player-message")).toHaveTextContent("Device narration stopped so scene audio can play.");

    act(() => first.onend?.());
    expect(synth.speak).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId("player-state")).toHaveTextContent("idle");
    expect(screen.getByTestId("player-cursor")).toHaveTextContent("0");
  });

  it("ignores cancelled utterance callbacks and resumes from the paused chunk", async () => {
    const synth = mockSpeechSynthesis();
    const user = userEvent.setup();
    renderPlayer();

    await user.click(screen.getByRole("button", { name: "Read device story" }));
    // The title card is utterance 0; completing it starts the first sentence.
    const title = spokenUtterance(synth);
    act(() => { title.onstart?.(); title.onend?.(); });
    expect(synth.speak).toHaveBeenCalledTimes(2);
    const first = spokenUtterance(synth, 1);
    act(() => { first.onstart?.(); first.onend?.(); });
    expect(synth.speak).toHaveBeenCalledTimes(3);
    const second = spokenUtterance(synth, 2);
    expect(screen.getByTestId("player-cursor")).toHaveTextContent("1");

    await user.click(screen.getByRole("button", { name: "Pause device story" }));
    expect(screen.getByTestId("player-state")).toHaveTextContent("paused");
    act(() => second.onend?.());
    expect(synth.speak).toHaveBeenCalledTimes(3);

    await user.click(screen.getByRole("button", { name: "Resume device story" }));
    expect(synth.speak).toHaveBeenCalledTimes(4);
    expect(spokenUtterance(synth, 3).text).toBe(second.text);

    await user.click(screen.getByRole("button", { name: "Stop device story" }));
    expect(screen.getByTestId("player-state")).toHaveTextContent("idle");
    expect(screen.getByTestId("player-cursor")).toHaveTextContent("0");
  });

  it("uses the latest story ID for next and previous navigation", async () => {
    const synth = mockSpeechSynthesis();
    const user = userEvent.setup();
    renderPlayer();

    await user.click(screen.getByRole("button", { name: "Read device story" }));
    expect(screen.getByTestId("player-story")).toHaveTextContent("WLD-001");
    await user.click(screen.getByRole("button", { name: "Next device story" }));
    expect(screen.getByTestId("player-story")).toHaveTextContent("WLD-002");
    expect(synth.speak).toHaveBeenCalledTimes(2);

    await user.click(screen.getByRole("button", { name: "Previous device story" }));
    expect(screen.getByTestId("player-story")).toHaveTextContent("WLD-001");
    expect(synth.speak).toHaveBeenCalledTimes(3);
  });

  it("replays and navigates individual sentences", async () => {
    const synth = mockSpeechSynthesis();
    const user = userEvent.setup();
    renderPlayer();
    await user.click(screen.getByRole("button", { name: "Read device story" }));
    const first = spokenUtterance(synth);
    act(() => { first.onstart?.(); first.onend?.(); });
    const second = spokenUtterance(synth, 1);

    await user.click(screen.getByRole("button", { name: "Replay device sentence" }));
    expect(spokenUtterance(synth, 2).text).toBe(second.text);
    await user.click(screen.getByRole("button", { name: "Next device sentence" }));
    expect(spokenUtterance(synth, 3).text).not.toBe(second.text);
    await user.click(screen.getByRole("button", { name: "Previous device sentence" }));
    expect(spokenUtterance(synth, 4).text).toBe(second.text);
  });

  it("supports global shortcuts without hijacking interactive controls", async () => {
    const synth = mockSpeechSynthesis();
    const user = userEvent.setup();
    renderPlayer();
    await user.click(screen.getByRole("button", { name: "Read device story" }));
    expect(synth.speak).toHaveBeenCalledTimes(1);

    fireEvent.keyDown(window, { key: "r", code: "KeyR" });
    expect(synth.speak).toHaveBeenCalledTimes(2);
    fireEvent.keyDown(window, { key: " ", code: "Space" });
    expect(screen.getByTestId("player-state")).toHaveTextContent("paused");
    fireEvent.keyDown(screen.getByRole("button", { name: "Read device story" }), { key: "r", code: "KeyR" });
    expect(synth.speak).toHaveBeenCalledTimes(2);
  });

  it("pauses when the sleep timer expires", () => {
    vi.useFakeTimers();
    const synth = mockSpeechSynthesis();
    renderPlayer();
    act(() => vi.advanceTimersByTime(0));
    fireEvent.click(screen.getByRole("button", { name: "Read device story" }));
    fireEvent.click(screen.getByRole("button", { name: "Set device sleep timer" }));
    expect(screen.getByTestId("player-sleep")).toHaveTextContent("300");

    act(() => vi.advanceTimersByTime(300_000));
    expect(screen.getByTestId("player-state")).toHaveTextContent("paused");
    expect(screen.getByTestId("player-message")).toHaveTextContent("Sleep timer ended");
    expect(screen.getByTestId("player-sleep")).toHaveTextContent("off");
    expect(synth.cancel).toHaveBeenCalled();
  });

  it("restores saved reader settings after remounting", async () => {
    mockSpeechSynthesis();
    const first = renderPlayer();
    await waitFor(() => expect(screen.getByTestId("player-rate")).toHaveTextContent("0.95"));
    fireEvent.click(screen.getByRole("button", { name: "Set device rate" }));
    await waitFor(() => expect(window.localStorage.getItem("tolstoy.reader.settings.v1")).toContain("1.25"));
    first.unmount();

    renderPlayer();
    await waitFor(() => expect(screen.getByTestId("player-rate")).toHaveTextContent("1.25"));
  });
});

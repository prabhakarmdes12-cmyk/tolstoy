import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { Link, MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { getNarrationText, splitNarrationText } from "../lib/narrationText";
import { PlayerProvider } from "../lib/player";
import { usePlayer } from "../lib/playerContext";
import { usePlaybackQueue } from "../lib/playbackQueueContext";
import { StoryPage } from "../pages/Story";
import { PlaybackQueueProvider } from "./PlaybackQueueProvider";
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

function utteranceAt(synth: ReturnType<typeof mockSpeech>, index: number): MockUtterance {
  const call = synth.speak.mock.calls[index];
  if (!call) throw new Error(`Missing speech call ${index}`);
  return call[0] as MockUtterance;
}

function QueueProbe() {
  const queue = usePlaybackQueue();
  const player = usePlayer();
  const location = useLocation();
  return (
    <div>
      <output data-testid="queue-status">{queue?.status || "no-provider"}</output>
      <output data-testid="queue-story">{queue?.storyId || "none"}</output>
      <output data-testid="queue-scene">{queue?.sceneIndex ?? "none"}</output>
      <output data-testid="queue-message">{queue?.message}</output>
      <output data-testid="queue-location">{location.pathname}</output>
      <output data-testid="queue-player-story">{player.storyId || "none"}</output>
      <button type="button" onClick={() => queue?.start("WLD-001")}>Start device queue</button>
      <button type="button" onClick={() => queue?.next()}>Queue next story</button>
      <button type="button" onClick={() => queue?.previous()}>Queue previous story</button>
      <Link to="/stories">Leave story</Link>
    </div>
  );
}

function renderQueue(initialEntry = "/stories/WLD-001") {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <StoryIntroProvider>
        <PlayerProvider>
          <PlaybackQueueProvider>
            <QueueProbe />
            <Routes>
              <Route path="/stories/:id" element={<StoryPage />} />
              <Route path="/stories" element={<p>Catalog</p>} />
              <Route path="/" element={<p>Home</p>} />
            </Routes>
          </PlaybackQueueProvider>
        </PlayerProvider>
      </StoryIntroProvider>
    </MemoryRouter>,
  );
}

function finishTransition() {
  fireEvent.ended(screen.getByTestId("dramatic-intro-audio"));
}

function finishDeviceStory(synth: ReturnType<typeof mockSpeech>, storyId: string, offset = 0) {
  const chunks = splitNarrationText(getNarrationText(storyId));
  for (let index = 0; index < chunks.length; index += 1) {
    const utterance = utteranceAt(synth, offset + index);
    act(() => {
      utterance.onstart?.();
      utterance.onend?.();
    });
  }
  return chunks.length;
}

afterEach(() => {
  vi.useRealTimers();
  window.localStorage.clear();
  vi.unstubAllGlobals();
});

describe("continuous cinematic playback", () => {
  it("does not start audio on render", () => {
    const synth = mockSpeech();
    const play = vi.mocked(HTMLMediaElement.prototype.play);
    play.mockClear();
    renderQueue();
    expect(synth.speak).not.toHaveBeenCalled();
    expect(play).not.toHaveBeenCalled();
    expect(screen.getByTestId("queue-status")).toHaveTextContent("idle");
  });

  it("advances a finished device story and synchronizes the route and player", () => {
    vi.useFakeTimers();
    const synth = mockSpeech();
    renderQueue();
    fireEvent.click(screen.getByRole("button", { name: "Start device queue" }));
    expect(screen.getByTestId("queue-status")).toHaveTextContent("transitioning");
    expect(synth.speak).not.toHaveBeenCalled();
    finishTransition();
    expect(screen.getByTestId("queue-status")).toHaveTextContent("playing");
    expect(screen.getByTestId("queue-player-story")).toHaveTextContent("WLD-001");
    const spoken = finishDeviceStory(synth, "WLD-001");
    expect(screen.getByTestId("queue-story")).toHaveTextContent("WLD-001");

    act(() => { vi.advanceTimersByTime(1_200); });
    expect(screen.getByTestId("queue-location")).toHaveTextContent("/stories/WLD-002");
    expect(screen.getByTestId("queue-story")).toHaveTextContent("WLD-002");
    expect(screen.getByTestId("queue-status")).toHaveTextContent("transitioning");
    expect(synth.speak).toHaveBeenCalledTimes(spoken);
    finishTransition();
    expect(screen.getByTestId("queue-player-story")).toHaveTextContent("WLD-002");
    expect(synth.speak).toHaveBeenCalledTimes(spoken + 1);
    const nextChunks = splitNarrationText(getNarrationText("WLD-002"));
    expect(utteranceAt(synth, spoken).text).toBe(nextChunks[0].text);
  });

  it("mirrors a device narration error into a paused queue", () => {
    const synth = mockSpeech();
    renderQueue();
    fireEvent.click(screen.getByRole("button", { name: "Start device queue" }));
    finishTransition();
    act(() => { utteranceAt(synth, 0).onerror?.({ error: "synthesis-failed" }); });
    expect(screen.getByTestId("queue-status")).toHaveTextContent("paused");
    expect(screen.getByTestId("queue-message")).toHaveTextContent("Audio could not continue");
  });

  it("times out a speech start that never begins and allows a gestured Resume", () => {
    vi.useFakeTimers();
    const synth = mockSpeech();
    renderQueue();
    fireEvent.click(screen.getByRole("button", { name: "Start device queue" }));
    finishTransition();
    expect(synth.speak).toHaveBeenCalledTimes(1);
    act(() => { vi.advanceTimersByTime(8_000); });
    expect(screen.getByTestId("queue-status")).toHaveTextContent("paused");
    expect(screen.getByTestId("queue-message")).toHaveTextContent("Narration did not start");
    fireEvent.click(screen.getByRole("button", { name: "Resume" }));
    expect(screen.getByTestId("queue-status")).toHaveTextContent("playing");
    expect(synth.speak).toHaveBeenCalledTimes(2);
  });

  it("advances recorded scenes, then hands the final scene to the next device story", () => {
    vi.useFakeTimers();
    const synth = mockSpeech();
    const play = vi.mocked(HTMLMediaElement.prototype.play);
    play.mockClear();
    const { container } = renderQueue("/stories/TOL-027");
    fireEvent.click(screen.getByRole("button", { name: "Play all from Scene 1 narration" }));
    expect(screen.getByTestId("queue-status")).toHaveTextContent("transitioning");
    expect(play).toHaveBeenCalledTimes(1);
    play.mockClear();
    finishTransition();
    expect(screen.getByTestId("queue-status")).toHaveTextContent("playing");
    expect(play).toHaveBeenCalledTimes(1);

    fireEvent.ended(container.querySelector(".scene-audio audio")!);
    expect(screen.getByTestId("queue-scene")).toHaveTextContent("1");
    expect(container.querySelector(".scene-audio audio")).toHaveAttribute("src", "/media/pilots/TOL-027/scene-2.mp3");
    expect(play).toHaveBeenCalledTimes(2);

    fireEvent.ended(container.querySelector(".scene-audio audio")!);
    expect(screen.getByTestId("queue-scene")).toHaveTextContent("2");
    expect(container.querySelector(".scene-audio audio")).toHaveAttribute("src", "/media/pilots/TOL-027/scene-3.mp3");
    expect(play).toHaveBeenCalledTimes(3);

    fireEvent.ended(container.querySelector(".scene-audio audio")!);
    act(() => { vi.advanceTimersByTime(1_200); });
    expect(screen.getByTestId("queue-location")).toHaveTextContent("/stories/TOL-028");
    expect(screen.getByTestId("queue-story")).toHaveTextContent("TOL-028");
    expect(screen.getByTestId("queue-status")).toHaveTextContent("transitioning");
    expect(synth.speak).not.toHaveBeenCalled();
    finishTransition();
    expect(screen.getByTestId("queue-player-story")).toHaveTextContent("TOL-028");
    expect(synth.speak).toHaveBeenCalledTimes(1);
  });

  it("cancels pending continuous playback on manual navigation", () => {
    vi.useFakeTimers();
    const synth = mockSpeech();
    renderQueue();
    fireEvent.click(screen.getByRole("button", { name: "Start device queue" }));
    finishTransition();
    finishDeviceStory(synth, "WLD-001");
    fireEvent.click(screen.getByRole("link", { name: "Leave story" }));
    act(() => { vi.advanceTimersByTime(5_000); });
    expect(screen.getByTestId("queue-location")).toHaveTextContent("/stories");
    expect(screen.getByTestId("queue-status")).toHaveTextContent("idle");
    expect(screen.getByTestId("queue-story")).toHaveTextContent("none");
    expect(synth.speak).toHaveBeenCalledTimes(splitNarrationText(getNarrationText("WLD-001")).length);
    expect(synth.cancel).toHaveBeenCalled();
  });

  it("cancels a pending story transition on manual navigation", () => {
    vi.useFakeTimers();
    const synth = mockSpeech();
    renderQueue();
    fireEvent.click(screen.getByRole("button", { name: "Start device queue" }));
    expect(screen.getByTestId("queue-status")).toHaveTextContent("transitioning");
    fireEvent.click(screen.getByRole("link", { name: "Leave story" }));
    act(() => { vi.advanceTimersByTime(5_000); });
    fireEvent.ended(screen.getByTestId("dramatic-intro-audio"));
    expect(screen.getByTestId("queue-location")).toHaveTextContent("/stories");
    expect(screen.getByTestId("queue-status")).toHaveTextContent("idle");
    expect(synth.speak).not.toHaveBeenCalled();
  });

  it("plays a fresh transition when returning to a previously completed story", () => {
    vi.useFakeTimers();
    mockSpeech();
    renderQueue();
    fireEvent.click(screen.getByRole("button", { name: "Start device queue" }));
    finishTransition();
    expect(screen.getByTestId("queue-status")).toHaveTextContent("playing");
    fireEvent.click(screen.getByRole("button", { name: "Queue next story" }));
    expect(screen.getByTestId("queue-story")).toHaveTextContent("WLD-002");
    expect(screen.getByTestId("queue-status")).toHaveTextContent("transitioning");
    fireEvent.click(screen.getByRole("button", { name: "Queue previous story" }));
    expect(screen.getByTestId("queue-story")).toHaveTextContent("WLD-001");
    expect(screen.getByTestId("queue-status")).toHaveTextContent("transitioning");
    finishTransition();
    expect(screen.getByTestId("queue-status")).toHaveTextContent("playing");
  });

  it("pauses a pending transition when the page becomes hidden", () => {
    vi.useFakeTimers();
    const synth = mockSpeech();
    renderQueue();
    fireEvent.click(screen.getByRole("button", { name: "Start device queue" }));
    expect(screen.getByTestId("queue-status")).toHaveTextContent("transitioning");
    vi.spyOn(document, "hidden", "get").mockReturnValue(true);
    fireEvent(document, new Event("visibilitychange"));
    expect(screen.getByTestId("queue-status")).toHaveTextContent("paused");
    finishTransition();
    act(() => { vi.advanceTimersByTime(5_000); });
    expect(synth.speak).not.toHaveBeenCalled();
  });

  it("continues narration when transition music cannot start", async () => {
    const synth = mockSpeech();
    vi.mocked(HTMLMediaElement.prototype.play).mockRejectedValueOnce(new Error("music blocked"));
    renderQueue();
    fireEvent.click(screen.getByRole("button", { name: "Start device queue" }));
    await waitFor(() => expect(screen.getByTestId("queue-status")).toHaveTextContent("playing"));
    expect(synth.speak).toHaveBeenCalledTimes(1);
  });

  it("pauses with a visible Resume action when a scene handoff is blocked", async () => {
    mockSpeech();
    renderQueue("/stories/TOL-027");
    fireEvent.click(screen.getByRole("button", { name: "Play all from Scene 1 narration" }));
    vi.mocked(HTMLMediaElement.prototype.play).mockRejectedValueOnce(new Error("blocked"));
    finishTransition();
    await waitFor(() => expect(screen.getByTestId("queue-status")).toHaveTextContent("paused"));
    expect(screen.getByTestId("queue-message")).toHaveTextContent("Narration could not start");
    expect(screen.getByRole("button", { name: "Resume Scene 1 narration" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Resume Scene 1 narration" }));
    await waitFor(() => expect(screen.getByTestId("queue-status")).toHaveTextContent("playing"));
  });

  it("fails closed to reading when device narration is unsupported", () => {
    renderQueue();
    fireEvent.click(screen.getByRole("button", { name: "Start device queue" }));
    finishTransition();
    expect(screen.getByTestId("queue-status")).toHaveTextContent("paused");
    expect(screen.getByTestId("queue-message")).toHaveTextContent("Narration is unavailable here");
    expect(screen.getByRole("button", { name: "Resume" })).toBeDisabled();
    expect(screen.getByText("Narration is unavailable here. The complete text remains readable.")).toBeInTheDocument();
  });
});

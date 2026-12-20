import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { Link, MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { getNarrationText, splitNarrationText } from "../lib/narrationText";
import { PlayerProvider } from "../lib/player";
import { usePlayer } from "../lib/playerContext";
import { usePlaybackQueue } from "../lib/playbackQueueContext";
import { storyTitleLine } from "../lib/storyTitle";
import { StoryPage } from "../pages/Story";
import { NowPlayingBar } from "./NowPlayingBar";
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
      <button type="button" onClick={() => queue?.setOrderMode("shuffle")}>Enable shuffle</button>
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

/**
 * Complete a device story's utterances: the title card first (when present),
 * then every narration chunk. Returns how many utterances were consumed.
 */
function finishDeviceStory(synth: ReturnType<typeof mockSpeech>, storyId: string, offset = 0) {
  let index = offset;
  const title = storyTitleLine(storyId);
  if (title) {
    const titleUtterance = utteranceAt(synth, index);
    if (titleUtterance.text === title) {
      act(() => { titleUtterance.onstart?.(); titleUtterance.onend?.(); });
      index += 1;
    }
  }
  const chunks = splitNarrationText(getNarrationText(storyId));
  for (let chunk = 0; chunk < chunks.length; chunk += 1) {
    const utterance = utteranceAt(synth, index + chunk);
    act(() => {
      utterance.onstart?.();
      utterance.onend?.();
    });
  }
  return index - offset + chunks.length;
}

afterEach(() => {
  vi.useRealTimers();
  window.localStorage.clear();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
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
    // The next story re-announces its title before the first sentence.
    expect(synth.speak).toHaveBeenCalledTimes(spoken + 1);
    expect(utteranceAt(synth, spoken).text).toBe(storyTitleLine("WLD-002"));
    act(() => { utteranceAt(synth, spoken).onend?.(); });
    const nextChunks = splitNarrationText(getNarrationText("WLD-002"));
    expect(utteranceAt(synth, spoken + 1).text).toBe(nextChunks[0].text);
  });

  it("speaks the story title and writer before the first sentence", () => {
    const synth = mockSpeech();
    renderQueue();
    fireEvent.click(screen.getByRole("button", { name: "Start device queue" }));
    finishTransition();
    expect(synth.speak).toHaveBeenCalledTimes(1);
    const title = utteranceAt(synth, 0);
    expect(title.text).toBe(storyTitleLine("WLD-001"));
    act(() => { title.onstart?.(); title.onend?.(); });
    expect(synth.speak).toHaveBeenCalledTimes(2);
    const first = utteranceAt(synth, 1);
    expect(first.text).toBe(splitNarrationText(getNarrationText("WLD-001"))[0].text);
  });

  it("mirrors a device narration error into a paused queue", () => {
    const synth = mockSpeech();
    renderQueue();
    fireEvent.click(screen.getByRole("button", { name: "Start device queue" }));
    finishTransition();
    // Complete the title card so the error surfaces on the first sentence.
    act(() => { utteranceAt(synth, 0).onend?.(); });
    act(() => { utteranceAt(synth, 1).onerror?.({ error: "synthesis-failed" }); });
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
    // At the 8s mark the title's own safety timeout releases the first
    // sentence while the queue watchdog pauses; Resume retries that sentence.
    expect(synth.speak).toHaveBeenCalledTimes(2);
    fireEvent.click(screen.getByRole("button", { name: "Resume" }));
    expect(screen.getByTestId("queue-status")).toHaveTextContent("playing");
    expect(synth.speak).toHaveBeenCalledTimes(3);
  });

  it("advances recorded scenes, then hands the final scene to the next device story", async () => {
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
    // Scene 0 opens with its title card before the first scene's audio plays.
    expect(synth.speak).toHaveBeenCalledTimes(1);
    await act(async () => { utteranceAt(synth, 0).onend?.(); });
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
    expect(synth.speak).toHaveBeenCalledTimes(1);
    finishTransition();
    expect(screen.getByTestId("queue-player-story")).toHaveTextContent("TOL-028");
    expect(synth.speak).toHaveBeenCalledTimes(2);
    expect(utteranceAt(synth, 1).text).toBe(storyTitleLine("TOL-028"));
  });

  it("keeps pending continuous playback after leaving the story route", () => {
    vi.useFakeTimers();
    const synth = mockSpeech();
    renderQueue();
    fireEvent.click(screen.getByRole("button", { name: "Start device queue" }));
    finishTransition();
    const spoken = finishDeviceStory(synth, "WLD-001");
    const cancelsBeforeLeave = synth.cancel.mock.calls.length;
    fireEvent.click(screen.getByRole("link", { name: "Leave story" }));
    // Leaving the story route must not cancel the queue.
    expect(screen.getByTestId("queue-location")).toHaveTextContent("/stories");
    expect(screen.getByTestId("queue-status")).toHaveTextContent("playing");
    expect(screen.getByTestId("queue-story")).toHaveTextContent("WLD-001");
    expect(synth.cancel.mock.calls.length).toBe(cancelsBeforeLeave);
    // The collection keeps advancing; the route follows the story.
    act(() => { vi.advanceTimersByTime(1_200); });
    expect(screen.getByTestId("queue-story")).toHaveTextContent("WLD-002");
    expect(screen.getByTestId("queue-status")).toHaveTextContent("transitioning");
    expect(screen.getByTestId("queue-location")).toHaveTextContent("/stories/WLD-002");
    finishTransition();
    expect(screen.getByTestId("queue-status")).toHaveTextContent("playing");
    expect(synth.speak).toHaveBeenCalledTimes(spoken + 1);
    expect(utteranceAt(synth, spoken).text).toBe(storyTitleLine("WLD-002"));
  });

  it("keeps a pending story transition after leaving the story route", () => {
    vi.useFakeTimers();
    const synth = mockSpeech();
    renderQueue();
    fireEvent.click(screen.getByRole("button", { name: "Start device queue" }));
    expect(screen.getByTestId("queue-status")).toHaveTextContent("transitioning");
    fireEvent.click(screen.getByRole("link", { name: "Leave story" }));
    act(() => { vi.advanceTimersByTime(5_000); });
    fireEvent.ended(screen.getByTestId("dramatic-intro-audio"));
    expect(screen.getByTestId("queue-location")).toHaveTextContent("/stories");
    expect(screen.getByTestId("queue-status")).toHaveTextContent("playing");
    expect(synth.speak).toHaveBeenCalledTimes(1);
    expect(utteranceAt(synth, 0).text).toBe(storyTitleLine("WLD-001"));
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
    const synth = mockSpeech();
    renderQueue("/stories/TOL-027");
    fireEvent.click(screen.getByRole("button", { name: "Play all from Scene 1 narration" }));
    vi.mocked(HTMLMediaElement.prototype.play).mockRejectedValueOnce(new Error("blocked"));
    finishTransition();
    // Complete the title card so the blocked scene handoff is what pauses.
    await act(async () => { utteranceAt(synth, 0).onend?.(); });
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

  it("plays a shuffled order when shuffle is enabled", () => {
    vi.useFakeTimers();
    // A fixed draw makes the shuffled bag deterministic; the assertions below
    // pin the behaviour that matters — not the sequential neighbour.
    const random = vi.spyOn(Math, "random").mockReturnValue(0);
    const synth = mockSpeech();
    renderQueue();
    fireEvent.click(screen.getByRole("button", { name: "Enable shuffle" }));
    fireEvent.click(screen.getByRole("button", { name: "Start device queue" }));
    finishTransition();
    const spoken = finishDeviceStory(synth, "WLD-001");
    act(() => { vi.advanceTimersByTime(1_200); });
    // The shuffled bag skips the sequential neighbour and never repeats the
    // current story; the next title then matches whatever id was drawn.
    const nextId = screen.getByTestId("queue-story").textContent || "";
    expect(nextId).not.toBe("WLD-001");
    expect(nextId).not.toBe("WLD-002");
    expect(screen.getByTestId("queue-status")).toHaveTextContent("transitioning");
    finishTransition();
    expect(screen.getByTestId("queue-status")).toHaveTextContent("playing");
    expect(synth.speak).toHaveBeenCalledTimes(spoken + 1);
    expect(utteranceAt(synth, spoken).text).toBe(storyTitleLine(nextId));
    random.mockRestore();
  });

  it("hands the story route to the Listen surface, then floats the mini-player in Read", () => {
    const synth = mockSpeech();
    render(
      <MemoryRouter initialEntries={["/stories/WLD-001"]}>
        <StoryIntroProvider>
          <PlayerProvider>
            <PlaybackQueueProvider>
              <QueueProbe />
              <NowPlayingBar />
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
    fireEvent.click(screen.getByRole("button", { name: "Start device queue" }));
    finishTransition();
    // Listen: the full-bleed surface owns playback — no duplicate bar.
    expect(screen.queryByRole("region", { name: "Continuous playback" })).toBeNull();
    const surface = within(screen.getByRole("region", { name: "Story player" }));
    expect(surface.getByRole("button", { name: "Pause" })).toBeInTheDocument();
    expect(surface.getByRole("button", { name: "Next story" })).toBeInTheDocument();
    expect(surface.getByRole("slider", { name: "Narration position" })).toBeInTheDocument();
    expect(synth.speak).toHaveBeenCalledTimes(1);

    // Read: the floating mini-player keeps the queue controls within reach.
    fireEvent.click(screen.getByRole("button", { name: "Read" }));
    const bar = within(screen.getByRole("region", { name: "Continuous playback" }));
    expect(bar.getAllByRole("status")[0]).toHaveTextContent("Playing");
    expect(bar.getByRole("button", { name: "Pause" })).toBeInTheDocument();
    expect(bar.getByRole("button", { name: "Next story" })).toBeInTheDocument();
    expect(bar.getByRole("button", { name: "Open the player" })).toBeInTheDocument();
    expect(screen.getByTestId("story-transcript")).toBeInTheDocument();
    expect(synth.speak).toHaveBeenCalledTimes(1);

    // Expand hands playback to the Listen surface; order, repeat, and Stop
    // live in its overflow sheet.
    fireEvent.click(bar.getByRole("button", { name: "Open the player" }));
    const surfaceAgain = within(screen.getByRole("region", { name: "Story player" }));
    fireEvent.click(surfaceAgain.getByRole("button", { name: "Queue and story options" }));
    expect(screen.getByRole("group", { name: "Collection order" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Stop" }));
    expect(screen.getByTestId("queue-status")).toHaveTextContent("idle");
    expect(synth.speak).toHaveBeenCalledTimes(1);
  });
});

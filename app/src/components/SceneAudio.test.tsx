import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { DEVICE_SPEECH_START_EVENT } from "../lib/audioEvents";
import { SceneAudio } from "./SceneAudio";

const props = {
  src: "/media/pilots/TOL-027/scene-1.mp3",
  transcript: "एक गर्म दिन एक प्यासा कौवा पानी की तलाश में उड़ रहा था।",
  sceneLabel: "Scene 1 narration",
  language: "hi",
  narratorLabel: "Synthetic prototype narrator",
  narratorNote: "Pronunciation and pacing require human review.",
};

function mediaElement(container: HTMLElement): HTMLAudioElement {
  const audio = container.querySelector("audio");
  if (!audio) throw new Error("Audio element missing");
  return audio;
}

describe("SceneAudio", () => {
  it("plays, pauses, replays, seeks, changes speed, and exposes the transcript", async () => {
    const user = userEvent.setup();
    const { container } = render(<SceneAudio {...props} />);
    const audio = mediaElement(container);
    Object.defineProperty(audio, "duration", { configurable: true, value: 12 });
    Object.defineProperty(audio, "currentTime", { configurable: true, writable: true, value: 0 });
    fireEvent.loadedMetadata(audio);

    await user.click(screen.getByRole("button", { name: "Play Scene 1 narration" }));
    expect(audio.play).toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Pause Scene 1 narration" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Pause Scene 1 narration" }));
    expect(audio.pause).toHaveBeenCalled();

    const seek = screen.getByRole("slider", { name: "Scene 1 narration position" });
    fireEvent.change(seek, { target: { value: "4" } });
    expect(audio.currentTime).toBe(4);
    await user.selectOptions(screen.getByLabelText("Speed"), "0.75");
    expect(audio.playbackRate).toBe(0.75);

    await user.click(screen.getByRole("button", { name: "Replay" }));
    expect(audio.currentTime).toBe(0);
    expect(audio.play).toHaveBeenCalledTimes(2);
    await user.click(screen.getByText("Transcript & narration note"));
    expect(screen.getByText(props.transcript)).toHaveAttribute("lang", "hi");
    expect(container.querySelector(".audio-transcript .small")).toHaveTextContent(props.narratorNote);
  });

  it("supports global play, pause, and replay shortcuts without hijacking controls", () => {
    const { container } = render(<SceneAudio {...props} />);
    const audio = mediaElement(container);
    Object.defineProperty(audio, "currentTime", { configurable: true, writable: true, value: 4 });
    fireEvent.keyDown(window, { key: "k", code: "KeyK" });
    expect(screen.getByRole("button", { name: "Pause Scene 1 narration" })).toBeInTheDocument();
    fireEvent.keyDown(window, { key: " ", code: "Space" });
    expect(screen.getByRole("button", { name: "Play Scene 1 narration" })).toBeInTheDocument();
    fireEvent.keyDown(window, { key: "r", code: "KeyR" });
    expect(audio.currentTime).toBe(0);
    expect(screen.getByRole("button", { name: "Pause Scene 1 narration" })).toBeInTheDocument();
    fireEvent.keyDown(screen.getByRole("button", { name: "Replay" }), { key: "k", code: "KeyK" });
    expect(screen.getByRole("button", { name: "Pause Scene 1 narration" })).toBeInTheDocument();
  });

  it("pauses when device speech starts and when the scene unmounts", async () => {
    const user = userEvent.setup();
    const { container, unmount } = render(<SceneAudio {...props} />);
    const audio = mediaElement(container);
    await user.click(screen.getByRole("button", { name: "Play Scene 1 narration" }));
    act(() => window.dispatchEvent(new Event(DEVICE_SPEECH_START_EVENT)));
    expect(audio.pause).toHaveBeenCalledTimes(1);
    unmount();
    expect(audio.pause).toHaveBeenCalledTimes(2);
  });

  it("stops the old clip and resets playback state when the source changes", () => {
    const { container, rerender } = render(<SceneAudio {...props} />);
    const audio = mediaElement(container);
    Object.defineProperty(audio, "duration", { configurable: true, value: 12 });
    Object.defineProperty(audio, "currentTime", { configurable: true, writable: true, value: 4 });
    fireEvent.loadedMetadata(audio);
    fireEvent.timeUpdate(audio);
    fireEvent.ended(audio);
    fireEvent.error(audio);
    expect(screen.getByRole("status")).toHaveTextContent("Narration could not load");

    const nextSrc = "/media/pilots/TOL-027/scene-2.mp3";
    rerender(<SceneAudio {...props} src={nextSrc} />);
    const nextAudio = mediaElement(container);
    expect(nextAudio).not.toBe(audio);
    expect(nextAudio).toHaveAttribute("src", nextSrc);
    expect(audio.pause).toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Play Scene 1 narration" })).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("Listen, pause, replay, or read together");
    const seek = screen.getByRole("slider", { name: "Scene 1 narration position" }) as HTMLInputElement;
    expect(seek.value).toBe("0");
    expect(seek.max).toBe("0");
    expect(seek).toBeDisabled();
  });

  it("marks recorded follow-along as estimated and updates emphasis on time updates", async () => {
    const user = userEvent.setup();
    const { container } = render(<SceneAudio {...props} followAlong />);
    const audio = mediaElement(container);
    Object.defineProperty(audio, "duration", { configurable: true, value: 12 });
    Object.defineProperty(audio, "currentTime", { configurable: true, writable: true, value: 0 });
    fireEvent.loadedMetadata(audio);
    expect(screen.getByText(/not word-aligned/)).toBeInTheDocument();
    expect(screen.getByText(/Press Play for estimated sentence/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Play Scene 1 narration" }));
    audio.currentTime = 6;
    fireEvent.timeUpdate(audio);
    expect(screen.getByTestId("scene-follow-along-text")).toBeInTheDocument();
    expect(screen.getByTestId("follow-along-chunk-0")).toHaveClass("active");
    expect(screen.getByTestId("follow-along-active-word")).not.toHaveTextContent(/^$/);
  });

  it("shows a readable fallback when playback cannot start", async () => {
    const user = userEvent.setup();
    vi.mocked(HTMLMediaElement.prototype.play).mockRejectedValueOnce(new Error("blocked"));
    const { container } = render(<SceneAudio {...props} />);
    expect(mediaElement(container)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Play Scene 1 narration" }));
    expect(screen.getByText(/Narration could not start/)).toBeInTheDocument();
    expect(screen.getByText(props.transcript)).toBeInTheDocument();
  });
});

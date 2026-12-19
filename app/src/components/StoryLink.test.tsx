import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, useLocation } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PlayerProvider } from "../lib/player";
import { PlaybackQueueProvider } from "./PlaybackQueueProvider";
import { StoryIntroProvider } from "./StoryIntroProvider";
import { StoryLink } from "./StoryLink";

function LocationProbe() {
  const location = useLocation();
  return <output data-testid="story-link-location">{location.pathname}</output>;
}

function renderLink(initialEntry = "/stories") {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <StoryIntroProvider>
        <PlayerProvider>
          <PlaybackQueueProvider>
            <StoryLink storyId="WLD-001">Open the wolf story</StoryLink>
            <LocationProbe />
          </PlaybackQueueProvider>
        </PlayerProvider>
      </StoryIntroProvider>
    </MemoryRouter>,
  );
}

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("StoryLink music navigation", () => {
  it("does not play on render and plays one explicit transition across navigation", () => {
    const play = vi.mocked(HTMLMediaElement.prototype.play);
    play.mockClear();
    renderLink();
    expect(play).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("link", { name: "Open the wolf story" }));
    expect(screen.getByTestId("story-link-location")).toHaveTextContent("/stories/WLD-001");
    expect(play).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId("dramatic-intro-audio")).toBeInTheDocument();
    expect(screen.getByTestId("story-background-audio")).not.toHaveAttribute("src");

    fireEvent.ended(screen.getByTestId("dramatic-intro-audio"));
    expect(play).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId("story-background-audio")).not.toHaveAttribute("src");
  });

  it("ignores same-story activations", () => {
    const play = vi.mocked(HTMLMediaElement.prototype.play);
    play.mockClear();
    renderLink("/stories/WLD-001");
    fireEvent.click(screen.getByRole("link", { name: "Open the wolf story" }));
    expect(play).not.toHaveBeenCalled();
  });
});

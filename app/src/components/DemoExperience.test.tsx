import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import demoData from "../content/demo-retellings.canonical.json";
import experienceData from "../content/experience-pilots.json";
import type { DemoData, ExperienceData } from "../lib/types";
import { DemoExperience } from "./DemoExperience";

const demo = (demoData as DemoData).items[0];
const experience = (experienceData as ExperienceData).items[0];

describe("DemoExperience", () => {
  it("changes scenes explicitly, stops the old clip, and never auto-advances on ended", async () => {
    const user = userEvent.setup();
    const { container } = render(<DemoExperience demo={demo} experience={experience} />);
    const firstAudio = container.querySelector("audio");
    expect(firstAudio).not.toBeNull();
    await user.click(screen.getByRole("button", { name: "Play Scene 1 narration" }));
    fireEvent.ended(firstAudio!);
    expect(screen.getByText(/Narration finished/)).toBeInTheDocument();
    expect(screen.getByText("Scene 1 of 3", { exact: false })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Next scene" }));
    expect(firstAudio?.pause).toHaveBeenCalled();
    expect(screen.getByText("Scene 2 of 3", { exact: false })).toBeInTheDocument();
    expect(container.querySelector("audio")).toHaveAttribute("src", experience.scenes[1].audio.src);
    expect(container.querySelector(".illustrated-scene img")).toHaveAttribute("src", experience.scenes[1].image.src);
    expect(screen.getByRole("button", { name: "Go to scene 2" })).toHaveAttribute("aria-current", "step");
  });

  it("provides comprehension feedback and a non-audio activity alternative", async () => {
    const user = userEvent.setup();
    render(<DemoExperience demo={demo} experience={experience} />);
    const answer = screen.getAllByRole("radio")[demo.correct];
    await user.click(answer);
    await user.click(screen.getByRole("button", { name: "Check answer" }));
    expect(screen.getByText(/^That’s right\./)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "कंकड़ डालो" })).toBeInTheDocument();
    expect(screen.getByText("Transcript & narration note")).toBeInTheDocument();
  });
});

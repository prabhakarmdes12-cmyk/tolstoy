import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import experienceData from "../content/experience-pilots.json";
import type { ExperienceData } from "../lib/types";
import { ImaginationStudio, NoticeWonder, PictureSequence } from "./ExperienceExtras";

const experience = (experienceData as ExperienceData).items[0];

describe("illustrated experience activities", () => {
  it("allows keyboard users to select, remove, and check a picture sequence", async () => {
    const user = userEvent.setup();
    const { container } = render(<PictureSequence experience={experience} />);
    const pictures = container.querySelectorAll<HTMLButtonElement>(".picture-choice");
    expect(pictures).toHaveLength(experience.scenes.length);

    // The display is rotated; choose scene 1, scene 2, scene 3 by their DOM position.
    const correctDomOrder = [2, 0, 1];
    for (const index of correctDomOrder) {
      pictures[index].focus();
      await user.keyboard("{Enter}");
    }
    expect(pictures[2]).toHaveAttribute("aria-pressed", "true");
    await user.click(screen.getByRole("button", { name: "Check my order" }));
    expect(screen.getByText(/That’s the story’s order/)).toBeInTheDocument();

    await user.click(pictures[2]);
    expect(pictures[2]).toHaveAttribute("aria-pressed", "false");
    expect(screen.getByRole("button", { name: "Check my order" })).toBeDisabled();
    await user.click(screen.getByRole("button", { name: "Start over" }));
    expect(container.querySelectorAll(".picture-choice[aria-pressed='true']")).toHaveLength(0);
  });

  it("changes reflection prompts and keeps the note local to the component", async () => {
    const user = userEvent.setup();
    render(<NoticeWonder experience={experience} />);
    const initialPrompt = screen.getByRole("blockquote").textContent;
    await user.click(screen.getByRole("button", { name: "Next question" }));
    expect(screen.getByRole("blockquote").textContent).not.toBe(initialPrompt);

    const note = screen.getByLabelText(/Write down an idea/);
    await user.type(note, "A shared thought");
    expect(note).toHaveValue("A shared thought");
    expect(window.localStorage.length).toBe(0);
    expect(screen.getByText(/not saved or sent/)).toBeInTheDocument();
  });

  it("compares imagined possibilities without clearing the focused radio group", async () => {
    const user = userEvent.setup();
    render(<ImaginationStudio experience={experience} />);
    const choices = screen.getAllByRole("radio");
    await user.click(choices[0]);
    expect(screen.getByText(experience.imagination.choices[0].result)).toBeInTheDocument();
    await user.click(choices[1]);
    expect(screen.getByText(experience.imagination.choices[1].result)).toBeInTheDocument();
    expect(choices[1]).toBeChecked();
    expect(screen.getByText("Your imagined ending")).toBeInTheDocument();
    expect(screen.getByText(experience.imagination.disclaimer)).toBeInTheDocument();
  });
});

import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import App from "./App";
import demoData from "./content/demo-retellings.canonical.json";
import { getStory } from "./lib/content";

describe("App landing and accessible experience routes", () => {
  it("renders the landing page links, pilot artwork, and focusable skip target", async () => {
    window.history.pushState({}, "", "/");
    const { container } = render(<App />);

    expect(await screen.findByRole("heading", { name: "Story Garden", level: 1 })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Skip to content" })).toHaveAttribute("href", "#main");
    expect(container.querySelector("main#main")).toHaveAttribute("tabindex", "-1");
    expect(screen.getByRole("link", { name: "Browse stories" })).toHaveAttribute("href", "/stories");
    expect(screen.getByRole("link", { name: "Open the illustrated pilot" })).toHaveAttribute("href", "/stories/TOL-027");
    expect(screen.getByRole("group", { name: "Collection summary" })).toBeInTheDocument();

    const cards = container.querySelectorAll(".story-card");
    expect(cards).toHaveLength(3);
    for (const card of cards) {
      expect(card.tagName).toBe("A");
      expect(card).toHaveAttribute("href", expect.stringMatching(/^\/stories\//));
      const image = card.querySelector("img");
      expect(image).toHaveAttribute("alt", "");
      expect(image?.getAttribute("src")).toMatch(/^\/media\//);
    }
    expect(container.querySelector(".story-card h3[lang='hi']")).not.toBeNull();
    expect(container.querySelector(".hero-visual img")?.getAttribute("alt")?.length).toBeGreaterThan(0);
    expect(container.querySelector('[aria-label^="Placeholder cover"]')).toBeNull();
  });

  it("exposes pilot audio controls, transcripts, and Hindi language semantics on the story route", async () => {
    const story = getStory("TOL-027");
    if (!story) throw new Error("TOL-027 is missing");
    const demo = demoData.items.find((item) => item.storyId === story.id);
    if (!demo) throw new Error("TOL-027 demo is missing");
    window.history.pushState({}, "", `/stories/${story.id}`);
    const { container } = render(<App />);

    const heading = await screen.findByRole("heading", { name: story.title.display, level: 1 });
    expect(heading).toHaveAttribute("lang", "hi");
    expect(screen.getByRole("group", { name: "Choose a scene" })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Scene 1 narration" })).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Scene 1 narration controls" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Play Scene 1 narration" })).toBeInTheDocument();
    expect(screen.getByRole("slider", { name: "Scene 1 narration position" })).toBeInTheDocument();
    expect(screen.getByText("Transcript & narration note")).toBeInTheDocument();
    expect(container.querySelector(".scene-text")).toHaveTextContent(demo.scenes[0]);
    expect(container.querySelector(".scene-text")).toHaveAttribute("lang", "hi");
  });
});

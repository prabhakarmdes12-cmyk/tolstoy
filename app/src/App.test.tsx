import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import App from "./App";
import demoData from "./content/demo-retellings.canonical.json";
import { getStory, stories } from "./lib/content";

describe("App landing and accessible experience routes", () => {
  it("renders the cinematic landing, Play all, pilot artwork, and focusable skip target", async () => {
    window.history.pushState({}, "", "/");
    // The hero is the editor-featured story; plain shelves fall back to the first record.
    const hero = stories.find((story) => story.featured) ?? getStory("TOL-001");
    if (!hero) throw new Error("hero story is missing");
    const { container } = render(<App />);

    expect(await screen.findByRole("heading", { name: hero.title.display, level: 1 })).toHaveAttribute("lang", "hi");
    expect(screen.getByRole("link", { name: "Skip to content" })).toHaveAttribute("href", "#main");
    expect(container.querySelector("main#main")).toHaveAttribute("tabindex", "-1");
    expect(screen.getByRole("link", { name: "Explore stories" })).toHaveAttribute("href", "/stories");
    expect(screen.getByRole("button", { name: "Play all" })).toBeInTheDocument();
    expect(screen.queryByRole("group", { name: "Collection summary" })).not.toBeInTheDocument();
    expect(screen.getByText(/Preview · draft artwork and narration are labeled/)).toBeInTheDocument();

    const cards = container.querySelectorAll(".story-card");
    expect(cards).toHaveLength(3);
    for (const card of cards) {
      expect(card.tagName).toBe("A");
      expect(card).toHaveAttribute("href", expect.stringMatching(/^\/stories\//));
      const image = card.querySelector("img");
      expect(image).toHaveAttribute("alt", "");
      expect(image?.getAttribute("src")).toMatch(/^\/media\//);
      expect(card.querySelector(".story-art-label")?.textContent).toMatch(/Draft art|Draft cover|Placeholder art/);
    }
    expect(container.querySelector(".story-card h3[lang='hi']")).not.toBeNull();
    expect(container.querySelector(".home-hero-art")).toHaveAttribute("aria-hidden", "true");
    expect(container.querySelector(".home-hero-art img")).toHaveAttribute("alt", "");
    expect(container.querySelector('[aria-label^="Placeholder cover"]')).toBeNull();
  });

  it("exposes queue-ready pilot audio controls, transcripts, and Hindi language semantics", async () => {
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
    expect(screen.getByRole("button", { name: "Play all from Scene 1 narration" })).toBeInTheDocument();
    expect(screen.getByRole("slider", { name: "Scene 1 narration position" })).toBeInTheDocument();
    expect(screen.getByText("Transcript & narration note")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Story options" })).toBeInTheDocument();
    expect(container.querySelector(".scene-text")).toHaveTextContent(demo.scenes[0]);
    expect(container.querySelector(".scene-text")).toHaveAttribute("lang", "hi");
    expect(container.querySelector(".garden-draft-note")).toHaveTextContent("Draft art · synthetic narration");
  });
});

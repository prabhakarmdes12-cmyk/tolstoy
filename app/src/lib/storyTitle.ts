import { stories } from "./content";

/**
 * Every story opens with its title and writer in audio: "Title. By Author."
 * Long collection credits are shortened to the writer's name.
 */
export function storyTitleLine(storyId: string): string | null {
  const story = stories.find((item) => item.id === storyId);
  if (!story) return null;
  const title = String(story.title?.display || "").trim();
  if (!title) return null;
  const author = String(story.author || "").replace(/\s*\(.*$/, "").trim();
  return author ? `${title}. By ${author}.` : `${title}.`;
}

export type SpeakStoryTitleOptions = {
  /** Narration language tag; "hi" selects a Hindi voice when available. */
  lang?: string;
  rate?: number;
  voice?: SpeechSynthesisVoice | null;
  /** Return false to cancel (pause, stop, scene change, or a newer generation). */
  isActive?: () => boolean;
  /** Fired when the title utterance actually starts speaking. */
  onStart?: () => void;
  /**
   * Fired synchronously from the utterance callbacks (and the immediate
   * unavailable-speech path) so playback continues without a microtask hop.
   */
  onComplete?: (spoken: boolean) => void;
};

/**
 * Speak the title/author line, resolving true only when it played to the end
 * while still active. Resolves false when speech is unavailable, the title
 * fails, it is cancelled, or a safety timeout fires — callers should always
 * continue with the story itself.
 */
export function speakStoryTitle(storyId: string, options: SpeakStoryTitleOptions = {}): Promise<boolean> {
  const text = storyTitleLine(storyId);
  const synth = typeof window !== "undefined" ? window.speechSynthesis : undefined;
  if (!text || !synth || typeof SpeechSynthesisUtterance === "undefined") {
    options.onComplete?.(false);
    return Promise.resolve(false);
  }
  if (options.isActive && !options.isActive()) {
    options.onComplete?.(false);
    return Promise.resolve(false);
  }
  return new Promise((resolve) => {
    let settled = false;
    const finish = (spoken: boolean) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(safety);
      options.onComplete?.(spoken);
      resolve(spoken);
    };
    const utterance = new SpeechSynthesisUtterance(text);
    const lang = options.lang || "en";
    utterance.lang = lang === "hi" ? "hi-IN" : "en-US";
    if (typeof options.rate === "number") utterance.rate = options.rate;
    if (options.voice) utterance.voice = options.voice;
    utterance.onstart = () => {
      if (options.isActive && !options.isActive()) {
        try { synth.cancel(); } catch { /* already cancelled */ }
        finish(false);
        return;
      }
      options.onStart?.();
    };
    utterance.onend = () => finish(!options.isActive || options.isActive());
    utterance.onerror = () => finish(false);
    // Some browsers never report the end of an utterance. Never let a hung
    // title block the story: cancel it and continue.
    const safety = window.setTimeout(() => {
      if (settled) return;
      try { synth.cancel(); } catch { /* ignore */ }
      finish(false);
    }, 8_000);
    try {
      synth.speak(utterance);
    } catch {
      finish(false);
    }
  });
}

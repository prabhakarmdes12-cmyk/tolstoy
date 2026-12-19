import type { Story } from "./types";

export type StoryMusicMood = "wonder" | "adventure" | "wisdom" | "tender" | "mystery";

export type StoryMusicProfile = {
  id: StoryMusicMood;
  label: string;
  description: string;
  src: string;
};

/**
 * Broad, deliberately non-cultural mood mappings for the synthesized draft
 * beds. These are not claims about a story's culture, religion, or region.
 */
export const STORY_MUSIC_PROFILES: Record<StoryMusicMood, StoryMusicProfile> = {
  wonder: {
    id: "wonder",
    label: "Wonder",
    description: "Soft rising tones for curiosity and imagination.",
    src: "/media/music/wonder.wav",
  },
  adventure: {
    id: "adventure",
    label: "Adventure",
    description: "A gentle pulse for courage, journeys, and freedom.",
    src: "/media/music/adventure.wav",
  },
  wisdom: {
    id: "wisdom",
    label: "Wisdom",
    description: "Sparse, steady tones for learning and reflection.",
    src: "/media/music/wisdom.wav",
  },
  tender: {
    id: "tender",
    label: "Tenderness",
    description: "Warm, slow tones for friendship, care, and belonging.",
    src: "/media/music/tender.wav",
  },
  mystery: {
    id: "mystery",
    label: "Mystery",
    description: "Low, restrained tones for caution, trickery, and uncertainty.",
    src: "/media/music/mystery.wav",
  },
};

const MOOD_RULES: { mood: StoryMusicMood; pattern: RegExp }[] = [
  { mood: "tender", pattern: /friend|love|kind|care|compassion|mercy|forgiv|belong|sharing|gratitude|मित्र|दोस्त|दया|कोमल|स्नेह|क्षमा|कृतज्ञ|परोपकार|सहयोग|साझेदारी|अपनापन/i },
  { mood: "mystery", pattern: /fear|myster|trick|deceiv|caution|careful|betray|greed|envy|भय|छल|चुगली|सतर्क|सावधान|विश्वासघात|लालच|ईर्ष्या|अवसरवाद/i },
  { mood: "adventure", pattern: /courage|adventur|journey|freedom|strength|brave|साहस|यात्रा|स्वतंत्रता|शक्ति|निर्भय/i },
  { mood: "wisdom", pattern: /wisdom|learn|knowledge|clever|think|understand|wis[e]?|बुद्धि|ज्ञान|विवेक|समझ|सोच|सीख|तर्क|निर्णय/i },
];

export function getStoryMusicProfile(story: Story | undefined): StoryMusicProfile {
  if (!story) return STORY_MUSIC_PROFILES.wonder;
  const haystack = `${story.theme} ${story.summary || ""} ${story.title.native} ${story.title.display}`.toLowerCase();
  const match = MOOD_RULES.find((rule) => rule.pattern.test(haystack));
  return STORY_MUSIC_PROFILES[match?.mood || "wonder"];
}

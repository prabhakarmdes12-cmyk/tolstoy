import storiesData from "../content/stories.canonical.json";
import demoData from "../content/demo-retellings.canonical.json";
import worldData from "../content/world-fables.canonical.json";
import type { StoriesData, DemoData, Story, DemoRetelling } from "./types";

const tolstoy = (storiesData as StoriesData).stories;
const world = (worldData as StoriesData).stories;
export const stories = [...tolstoy, ...world];
export const demos = (demoData as DemoData).items;
export const demoNote = (demoData as DemoData).note;
export const demoByStoryId = new Map<string, DemoRetelling>(demos.map(d => [d.storyId, d]));

export function getStory(id: string): Story | undefined {
  return stories.find(s => s.id === id);
}
export function getDemo(storyId: string): DemoRetelling | undefined {
  return demoByStoryId.get(storyId);
}
export const THEMES = Array.from(new Set(stories.map(s => s.theme))).sort((a,b)=>a.localeCompare(b, 'hi'));
export const LANGUAGES = Array.from(new Set(stories.map(s => s.language)));
export const COLLECTIONS = Array.from(new Set(stories.map(s => s.collection)));

export const STORY_STATUS = {
  imported: (_s: Story) => true,
  prepared: (s: Story) => !!(s.text.ocrDraft && s.text.ocrDraft.length > 0),
  demo: (s: Story) => demoByStoryId.has(s.id),
  approved: (s: Story) => s.editorial.publishReady === true,
  published: (s: Story) => s.rights.publishCleared === true && s.editorial.publishReady === true,
};

export function stats() {
  return {
    total: stories.length,
    imported: stories.filter(STORY_STATUS.imported).length,
    prepared: stories.filter(STORY_STATUS.prepared).length,
    demo: stories.filter(STORY_STATUS.demo).length,
    approved: stories.filter(STORY_STATUS.approved).length,
    published: stories.filter(STORY_STATUS.published).length,
  };
}

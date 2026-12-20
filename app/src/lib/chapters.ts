import { getDemo, getExperience } from "./content";

/**
 * Chapter navigation scaffold for long-form reading. Chapter data exists only
 * where the content actually has divisions today — experience/demo scenes —
 * so plain stories render no chapter UI at all (never fake chapters). When
 * canonical content gains real chapters later, this selector is the single
 * place to teach the reader about them.
 */
export type Chapter = {
  /** Zero-based chapter index. */
  index: number;
  title: string;
  /** Scene index to select when the chapter is chosen (experience stories). */
  scene: number;
};

export function getChapters(storyId: string): Chapter[] {
  const experience = getExperience(storyId);
  if (experience && experience.scenes.length > 1) {
    const demo = getDemo(storyId);
    return experience.scenes.map((scene, index) => ({
      index,
      title: demo?.scenes[index] || `Scene ${index + 1}`,
      scene: scene.demoSceneIndex ?? index,
    }));
  }
  return [];
}

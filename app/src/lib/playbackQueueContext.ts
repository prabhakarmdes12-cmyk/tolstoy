import { createContext, useContext } from "react";

export type PlaybackQueueStatus = "idle" | "transitioning" | "playing" | "paused" | "ended";

/** Collection playback order: classic story order or a shuffled run. */
export type PlaybackOrderMode = "sequential" | "shuffle";

export type SceneController = {
  storyId: string;
  sceneIndex: number;
  play: (restart?: boolean) => void;
  pause: () => void;
};

/** off = play once · all = loop the collection · one = replay the current story. */
export type PlaybackRepeatMode = "off" | "all" | "one";

export type PlaybackQueueValue = {
  status: PlaybackQueueStatus;
  storyId: string | null;
  sceneIndex: number;
  message: string;
  orderMode: PlaybackOrderMode;
  setOrderMode: (mode: PlaybackOrderMode) => void;
  repeatMode: PlaybackRepeatMode;
  setRepeatMode: (mode: PlaybackRepeatMode) => void;
  start: (storyId: string, sceneIndex?: number) => void;
  toggle: (storyId: string, sceneIndex?: number) => void;
  pause: () => void;
  resume: () => void;
  restart: () => void;
  stop: () => void;
  next: () => void;
  previous: () => void;
  selectScene: (storyId: string, sceneIndex: number) => void;
  syncScene: (status: "playing" | "paused" | "ended" | "error", storyId: string, sceneIndex: number, message?: string) => void;
  registerScene: (controller: SceneController) => () => void;
};

/** Optional so isolated readers and legacy component tests remain usable. */
export const PlaybackQueueContext = createContext<PlaybackQueueValue | null>(null);

export function usePlaybackQueue(): PlaybackQueueValue | null {
  return useContext(PlaybackQueueContext);
}

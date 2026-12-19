import { createContext, useContext } from "react";
import type { StoryMusicProfile } from "./storyMusic";

export type IntroMusicContextValue = {
  /** The route's story, retained for the original manual-reader API. */
  storyId: string | null;
  /** The story targeted by the current dramatic transition, if any. */
  transitionStoryId: string | null;
  isPlaying: boolean;
  hasPlayed: boolean;
  volume: number;
  muted: boolean;
  error: string;
  playIntro: (onComplete: () => void) => void;
  cancelIntro: () => void;
  setVolume: (value: number) => void;
  toggleMuted: () => void;
  /** Start a transition explicitly; never called from a route render effect. */
  playTransition: (storyId: string, onComplete?: () => void, force?: boolean) => boolean;
  stopMusic: () => void;
  backgroundEnabled: boolean;
  backgroundPlaying: boolean;
  backgroundStoryId: string | null;
  backgroundProfile: StoryMusicProfile | null;
  backgroundError: string;
  setBackgroundEnabled: (enabled: boolean) => void;
  retryBackground: () => void;
  startBackground: (storyId: string) => void;
  pauseBackground: () => void;
  stopBackground: () => void;
};

export const IntroMusicContext = createContext<IntroMusicContextValue | null>(null);

/** Null keeps legacy isolated component renders usable without a provider. */
export function useIntroMusic(): IntroMusicContextValue | null {
  return useContext(IntroMusicContext);
}

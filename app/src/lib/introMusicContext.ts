import { createContext, useContext } from "react";

export type IntroMusicContextValue = {
  storyId: string | null;
  isPlaying: boolean;
  hasPlayed: boolean;
  volume: number;
  muted: boolean;
  error: string;
  playIntro: (onComplete: () => void) => void;
  cancelIntro: () => void;
  setVolume: (value: number) => void;
  toggleMuted: () => void;
};

export const IntroMusicContext = createContext<IntroMusicContextValue | null>(null);

/** Null keeps legacy isolated component renders usable without a provider. */
export function useIntroMusic(): IntroMusicContextValue | null {
  return useContext(IntroMusicContext);
}

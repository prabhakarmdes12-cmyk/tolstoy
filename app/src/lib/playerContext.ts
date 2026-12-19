import { createContext, useContext } from "react";
import type { NarrationChunk } from "./narrationText";

export type PlayerState = "idle" | "playing" | "paused" | "ended";
export type PlayStoryOptions = { restart?: boolean; startAt?: number };

export type PlayerContextValue = {
  supported: boolean;
  storyId: string | null;
  state: PlayerState;
  cursor: number;
  chunks: NarrationChunk[];
  voices: SpeechSynthesisVoice[];
  voiceURI: string;
  setVoiceURI: (value: string) => void;
  rate: number;
  setRate: (value: number) => void;
  highlight: boolean;
  setHighlight: (value: boolean) => void;
  autoNext: boolean;
  setAutoNext: (value: boolean) => void;
  sleepMinutes: number;
  sleepRemaining: number | null;
  setSleepMinutes: (value: number) => void;
  message: string;
  playStory: (id: string, opts?: PlayStoryOptions) => void;
  pause: () => void;
  resume: () => void;
  stop: () => void;
  restart: () => void;
  replaySentence: () => void;
  nextSentence: () => void;
  previousSentence: () => void;
  nextStory: () => void;
  prevStory: () => void;
  percent: number;
};

export const PlayerContext = createContext<PlayerContextValue | null>(null);

export function usePlayer(): PlayerContextValue {
  const value = useContext(PlayerContext);
  if (!value) throw new Error("PlayerProvider missing");
  return value;
}

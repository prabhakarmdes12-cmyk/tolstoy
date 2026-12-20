import { createContext, useContext } from "react";
import type { NarrationChunk } from "./narrationText";

export type PlayerState = "idle" | "playing" | "paused" | "ended";
export type ReaderMode = "listen" | "read";
export type PlayStoryOptions = { restart?: boolean; startAt?: number; skipIntro?: boolean };

export type PlayerContextValue = {
  supported: boolean;
  storyId: string | null;
  state: PlayerState;
  mode: ReaderMode;
  setMode: (mode: ReaderMode) => void;
  cursor: number;
  /** Character offset reported by the device speech boundary event, if any. */
  wordCursor: number | null;
  chunks: NarrationChunk[];
  voices: SpeechSynthesisVoice[];
  voiceURI: string;
  setVoiceURI: (value: string) => void;
  rate: number;
  setRate: (value: number) => void;
  highlight: boolean;
  setHighlight: (value: boolean) => void;
  sleepMinutes: number;
  sleepRemaining: number | null;
  setSleepMinutes: (value: number) => void;
  message: string;
  playStory: (id: string, opts?: PlayStoryOptions) => void;
  seekStory: (id: string, index: number) => void;
  clearStory: () => void;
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
  /**
   * True while a full on-page player (story reader) is mounted. The persistent
   * bar then shows compact status + Stop instead of repeating the same
   * transport controls.
   */
  fullTransport: boolean;
  /** Register a full on-page transport; returns the cleanup function. */
  registerFullTransport: () => () => void;
};

export const PlayerContext = createContext<PlayerContextValue | null>(null);

export function usePlayer(): PlayerContextValue {
  const value = useContext(PlayerContext);
  if (!value) throw new Error("PlayerProvider missing");
  return value;
}

import { useSyncExternalStore } from "react";

/**
 * Persistent reading preferences for the story reader (the PDF-like surface):
 * text size, line spacing, column width, and page theme. Stored per device in
 * localStorage — like the voice/speed preferences, never sent anywhere.
 */
export type ReaderTheme = "light" | "sepia" | "night";

export type ReaderSettings = {
  /** Story text size in CSS pixels. */
  fontSize: number;
  /** Multiplier applied to story text line height. */
  lineHeight: number;
  /** Maximum story text measure in `ch` units. */
  measure: number;
  theme: ReaderTheme;
};

export const READER_FONT_MIN = 16;
export const READER_FONT_MAX = 32;
export const READER_FONT_STEP = 2;

export const READER_THEMES: ReaderTheme[] = ["light", "sepia", "night"];

const STORAGE_KEY = "story-garden-reader-settings";

const DEFAULTS: ReaderSettings = {
  fontSize: 20,
  lineHeight: 1.9,
  measure: 68,
  theme: "light",
};

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function sanitize(raw: Partial<ReaderSettings>): ReaderSettings {
  const fontSize = typeof raw.fontSize === "number" && Number.isFinite(raw.fontSize)
    ? clamp(Math.round(raw.fontSize / READER_FONT_STEP) * READER_FONT_STEP, READER_FONT_MIN, READER_FONT_MAX)
    : DEFAULTS.fontSize;
  const lineHeight = typeof raw.lineHeight === "number" && Number.isFinite(raw.lineHeight)
    ? clamp(raw.lineHeight, 1.4, 2.4)
    : DEFAULTS.lineHeight;
  const measure = typeof raw.measure === "number" && Number.isFinite(raw.measure)
    ? clamp(Math.round(raw.measure), 48, 96)
    : DEFAULTS.measure;
  const theme = READER_THEMES.includes(raw.theme as ReaderTheme) ? (raw.theme as ReaderTheme) : DEFAULTS.theme;
  return { fontSize, lineHeight, measure, theme };
}

function load(): ReaderSettings {
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(STORAGE_KEY) || "{}");
    if (parsed && typeof parsed === "object") return sanitize(parsed as Partial<ReaderSettings>);
  } catch {
    /* Corrupt or unavailable storage falls back to defaults. */
  }
  return { ...DEFAULTS };
}

let state: ReaderSettings = load();
const listeners = new Set<() => void>();

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getReaderSettings(): ReaderSettings {
  return state;
}

export function setReaderSettings(patch: Partial<ReaderSettings>): void {
  const next = sanitize({ ...state, ...patch });
  if (next.fontSize === state.fontSize && next.lineHeight === state.lineHeight && next.measure === state.measure && next.theme === state.theme) return;
  state = next;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    /* Preferences are a convenience; storage failures must not break reading. */
  }
  listeners.forEach((listener) => listener());
}

export function useReaderSettings(): ReaderSettings {
  return useSyncExternalStore(subscribe, getReaderSettings, getReaderSettings);
}

import { useSyncExternalStore } from "react";

/**
 * Last reading position per story (sentence cursor + scroll offset), stored
 * per device. Restoring a position never autoplays — the reader resumes from
 * the highlighted sentence only when they press play or tap a sentence.
 * localStorage is the single source of truth (read-through with a raw-keyed
 * cache so snapshots stay referentially stable).
 */
export type SavedReadingPosition = {
  cursor: number;
  scrollY: number;
  updatedAt: string;
};

const STORAGE_KEY = "story-garden-reading-position";

type PositionStore = Record<string, SavedReadingPosition>;

function parseStore(raw: string | null): PositionStore {
  try {
    const parsed: unknown = JSON.parse(raw || "{}");
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      const store: PositionStore = {};
      for (const [storyId, value] of Object.entries(parsed as Record<string, unknown>)) {
        if (!value || typeof value !== "object") continue;
        const position = value as Partial<SavedReadingPosition>;
        if (typeof position.cursor === "number" && Number.isFinite(position.cursor)) {
          store[storyId] = {
            cursor: Math.max(0, Math.round(position.cursor)),
            scrollY: typeof position.scrollY === "number" && Number.isFinite(position.scrollY) ? Math.max(0, position.scrollY) : 0,
            updatedAt: typeof position.updatedAt === "string" ? position.updatedAt : "",
          };
        }
      }
      return store;
    }
  } catch {
    /* Corrupt or unavailable storage starts empty. */
  }
  return {};
}

let cacheRaw: string | null = null;
let cacheStore: PositionStore = {};

function readStore(): PositionStore {
  if (typeof window === "undefined") return {}; // SSR renders without device storage.
  const raw = window.localStorage.getItem(STORAGE_KEY);
  if (raw !== cacheRaw) {
    cacheRaw = raw;
    cacheStore = parseStore(raw);
  }
  return cacheStore;
}

const listeners = new Set<() => void>();

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getReadingPosition(storyId: string): SavedReadingPosition | null {
  return readStore()[storyId] ?? null;
}

export function saveReadingPosition(storyId: string, cursor: number, scrollY: number): void {
  const state = readStore();
  const previous = state[storyId];
  if (previous && previous.cursor === cursor && Math.abs(previous.scrollY - scrollY) < 24) return;
  cacheStore = {
    ...state,
    [storyId]: { cursor: Math.max(0, Math.round(cursor)), scrollY: Math.max(0, Math.round(scrollY)), updatedAt: new Date().toISOString() },
  };
  cacheRaw = JSON.stringify(cacheStore);
  try {
    window.localStorage.setItem(STORAGE_KEY, cacheRaw);
  } catch {
    /* Position memory is a convenience; storage failures must not break reading. */
  }
  listeners.forEach((listener) => listener());
}

export function useReadingPosition(storyId: string): SavedReadingPosition | null {
  return useSyncExternalStore(subscribe, () => getReadingPosition(storyId), () => getReadingPosition(storyId));
}

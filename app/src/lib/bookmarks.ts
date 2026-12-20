import { useSyncExternalStore } from "react";

/**
 * Sentence bookmarks: per-device, per-story flags stored in localStorage.
 * They never touch canonical content or the publishing pipeline. localStorage
 * is the single source of truth (read-through with a raw-keyed cache so
 * useSyncExternalStore snapshots stay referentially stable).
 */
export type StoryBookmark = {
  sentence: number;
  snippet: string;
  createdAt: string;
};

type BookmarkStore = Record<string, StoryBookmark[]>;

const STORAGE_KEY = "story-garden-bookmarks";
const EMPTY: StoryBookmark[] = [];

function parseStore(raw: string | null): BookmarkStore {
  try {
    const parsed: unknown = JSON.parse(raw || "{}");
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      const store: BookmarkStore = {};
      for (const [storyId, value] of Object.entries(parsed as Record<string, unknown>)) {
        if (!Array.isArray(value)) continue;
        store[storyId] = value
          .filter((item): item is StoryBookmark =>
            Boolean(item) && typeof item === "object" &&
            typeof (item as StoryBookmark).sentence === "number" &&
            typeof (item as StoryBookmark).snippet === "string")
          .sort((a, b) => a.sentence - b.sentence);
      }
      return store;
    }
  } catch {
    /* Corrupt or unavailable storage starts empty. */
  }
  return {};
}

let cacheRaw: string | null = null;
let cacheStore: BookmarkStore = {};

function readStore(): BookmarkStore {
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

export function getBookmarks(storyId: string): StoryBookmark[] {
  // Stable reference: a fresh [] here would break useSyncExternalStore's
  // snapshot contract and loop React forever.
  return readStore()[storyId] ?? EMPTY;
}

export function isBookmarked(storyId: string, sentence: number): boolean {
  return getBookmarks(storyId).some((item) => item.sentence === sentence);
}

/** Returns the new bookmarked state (true = added, false = removed). */
export function toggleBookmark(storyId: string, sentence: number, snippet: string): boolean {
  const existing = getBookmarks(storyId);
  const has = existing.some((item) => item.sentence === sentence);
  const next = has
    ? existing.filter((item) => item.sentence !== sentence)
    : [...existing, { sentence, snippet, createdAt: new Date().toISOString() }]
        .sort((a, b) => a.sentence - b.sentence);
  cacheStore = { ...readStore(), [storyId]: next };
  cacheRaw = JSON.stringify(cacheStore);
  try {
    window.localStorage.setItem(STORAGE_KEY, cacheRaw);
  } catch {
    /* Bookmarks are a convenience; storage failures must not break reading. */
  }
  listeners.forEach((listener) => listener());
  return !has;
}

export function useBookmarks(storyId: string): StoryBookmark[] {
  return useSyncExternalStore(subscribe, () => getBookmarks(storyId), () => getBookmarks(storyId));
}

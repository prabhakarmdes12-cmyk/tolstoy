import { useEffect, useState } from "react";
import { getCoverArtwork, getExperience } from "./content";

/**
 * Story-specific background palette for the immersive Listen surface.
 * Colors are extracted at runtime from the story's own artwork (same-origin
 * canvas) — never fabricated per-story data, never written to content files.
 * Anything that fails (SSR, tainted canvas, placeholder covers) falls back to
 * the Story Garden cinema green so the surface always has a home color.
 */
export type ArtPalette = { bg: string; bgSoft: string; source: "artwork" | "catalog" | "brand" };

export const BRAND_PALETTE: ArtPalette = { bg: "#12312A", bgSoft: "#0B1F1A", source: "brand" };

const cache = new Map<string, ArtPalette>();
const listeners = new Set<() => void>();

function hslToCss(h: number, s: number, l: number): string {
  return `hsl(${Math.round(h)} ${Math.round(s)}% ${Math.round(l)}%)`;
}

/** Average the artwork down to a dark, saturated pair that keeps its hue. */
function extractFromImage(image: HTMLImageElement): ArtPalette {
  const size = 24;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext("2d");
  if (!context) return BRAND_PALETTE;
  context.drawImage(image, 0, 0, size, size);
  const { data } = context.getImageData(0, 0, size, size);
  let red = 0;
  let green = 0;
  let blue = 0;
  let count = 0;
  for (let index = 0; index < data.length; index += 4) {
    const alpha = data[index + 3];
    if (alpha < 200) continue;
    // Skip near-white margins so paper borders don't wash out the hue.
    const r = data[index];
    const g = data[index + 1];
    const b = data[index + 2];
    if (r > 244 && g > 244 && b > 244) continue;
    red += r;
    green += g;
    blue += b;
    count += 1;
  }
  if (!count) return BRAND_PALETTE;
  const average = { r: red / count, g: green / count, b: blue / count };
  const max = Math.max(average.r, average.g, average.b);
  const min = Math.min(average.r, average.g, average.b);
  const lightness = (max + min) / 510; // 0..1 scaled for our dark target
  const delta = max - min;
  let hue = 0;
  if (delta > 0) {
    if (max === average.r) hue = ((average.g - average.b) / delta) % 6;
    else if (max === average.g) hue = (average.b - average.r) / delta + 2;
    else hue = (average.r - average.g) / delta + 4;
    hue *= 60;
    if (hue < 0) hue += 360;
  }
  const saturation = max === 0 ? 0 : delta / (255 * Math.max(lightness, 0.001));
  const hueSat = Math.min(68, Math.max(26, saturation * 100));
  return {
    bg: hslToCss(hue, hueSat, 13),
    bgSoft: hslToCss(hue, hueSat, 21),
    source: "artwork",
  };
}

function hexToHue(hex: string): { hue: number; sat: number } | null {
  const match = /^#([0-9a-f]{6})$/i.exec(hex);
  if (!match) return null;
  const value = parseInt(match[1], 16);
  const r = (value >> 16) & 255;
  const g = (value >> 8) & 255;
  const b = value & 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const delta = max - min;
  if (!delta) return null;
  let hue = 0;
  if (max === r) hue = ((g - b) / delta) % 6;
  else if (max === g) hue = (b - r) / delta + 2;
  else hue = (r - g) / delta + 4;
  hue *= 60;
  if (hue < 0) hue += 360;
  return { hue, sat: max === 0 ? 0 : delta / max };
}

/** Placeholder covers are deterministic SVGs; reuse their own deep tone. */
function catalogPalette(storyId: string): ArtPalette {
  // Mirrors CatalogCover's own palette selection so the backdrop matches art.
  let hash = 2166136261;
  for (let index = 0; index < storyId.length; index += 1) {
    hash = Math.imul(hash ^ storyId.charCodeAt(index), 16777619);
  }
  const seed = hash >>> 0;
  const deeps = ["#2F5D50", "#35556B", "#6B4F3A", "#3E4E6B"];
  const deep = deeps[seed % deeps.length];
  const converted = hexToHue(deep);
  if (!converted) return { ...BRAND_PALETTE, source: "catalog" };
  const hueSat = Math.min(60, Math.max(24, converted.sat * 100));
  return {
    bg: hslToCss(converted.hue, hueSat, 13),
    bgSoft: hslToCss(converted.hue, hueSat, 21),
    source: "catalog",
  };
}

function artworkSrc(storyId: string): string | null {
  const experience = getExperience(storyId);
  const generated = getCoverArtwork(storyId);
  return experience?.cover?.src || generated?.src || null;
}

export function getArtPalette(storyId: string): ArtPalette {
  const cached = cache.get(storyId);
  if (cached) return cached;
  const src = artworkSrc(storyId);
  // Without a raster artwork the placeholder SVG cannot be sampled cheaply;
  // its deterministic palette stands in.
  if (!src) {
    const palette = catalogPalette(storyId);
    cache.set(storyId, palette);
    return palette;
  }
  if (typeof document === "undefined") return BRAND_PALETTE;
  const image = new Image();
  let settled = false;
  const finish = (palette: ArtPalette) => {
    if (settled) return;
    settled = true;
    cache.set(storyId, palette);
    listeners.forEach((listener) => listener());
  };
  image.onload = () => {
    try {
      finish(extractFromImage(image));
    } catch {
      // Tainted canvas (should not happen for same-origin art) — brand color.
      finish(BRAND_PALETTE);
    }
  };
  image.onerror = () => finish(BRAND_PALETTE);
  image.src = src;
  return BRAND_PALETTE;
}

/** Reactive wrapper: first paint uses the cache or brand color, then upgrades. */
export function useArtPalette(storyId: string): ArtPalette {
  const [palette, setPalette] = useState<ArtPalette>(() => cache.get(storyId) ?? getArtPalette(storyId));
  const [prevStoryId, setPrevStoryId] = useState(storyId);
  if (prevStoryId !== storyId) {
    // Render-phase adjustment when the story changes (same pattern as the
    // reader toolbar): data-URL art extracts synchronously into the cache.
    setPrevStoryId(storyId);
    setPalette(cache.get(storyId) ?? getArtPalette(storyId));
  }
  useEffect(() => {
    const listener = () => setPalette(cache.get(storyId) ?? BRAND_PALETTE);
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  }, [storyId]);
  return palette;
}

import type { Story } from "../lib/types";
import { getCoverArtwork, getExperience } from "../lib/content";

function hash(value: string): number {
  let result = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    result = Math.imul(result ^ value.charCodeAt(index), 16777619);
  }
  return result >>> 0;
}

const palettes = [
  { paper: "#F6EDDA", sky: "#E7EFDF", hill: "#7EA36B", deep: "#2F5D50", sun: "#D9A83E", accent: "#C96B5C" },
  { paper: "#F4E8D3", sky: "#E5EDF2", hill: "#7C9A92", deep: "#35556B", sun: "#E0B85C", accent: "#B86B4B" },
  { paper: "#F7E9DC", sky: "#F2E5D7", hill: "#C58B65", deep: "#6B4F3A", sun: "#D9A83E", accent: "#557A64" },
  { paper: "#EEF0E4", sky: "#E4E9F0", hill: "#7B8FA3", deep: "#3E4E6B", sun: "#E7C66A", accent: "#B65F50" },
];

const hills = [
  "M0 238 Q120 150 250 232 T640 202 V360 H0Z",
  "M0 214 Q160 292 312 202 T640 238 V360 H0Z",
  "M0 250 Q150 174 292 246 T640 184 V360 H0Z",
  "M0 202 Q138 258 278 196 T640 250 V360 H0Z",
];

/** Temporary fallback only; its label never presents it as story-specific art. */
export function CatalogCover({ story, className = "", decorative = false }: { story: Story; className?: string; decorative?: boolean }) {
  const seed = hash(story.id);
  const palette = palettes[seed % palettes.length];
  const variant = Math.floor(seed / 7) % hills.length;
  const sunX = 448 + (seed % 92);
  const sunY = 72 + (Math.floor(seed / 11) % 42);

  return (
    <svg
      className={`story-cover ${className}`.trim()}
      viewBox="0 0 640 360"
      preserveAspectRatio="xMidYMid slice"
      role={decorative ? undefined : "img"}
      aria-hidden={decorative ? true : undefined}
      aria-label={decorative ? undefined : `Placeholder cover for ${story.title.display}; generated artwork is not yet available`}
    >
      <rect width="640" height="360" fill={palette.paper} />
      <rect width="640" height="252" fill={palette.sky} />
      <circle cx={sunX} cy={sunY} r="48" fill={palette.sun} opacity="0.82" />
      <circle cx={sunX} cy={sunY} r="65" fill="none" stroke={palette.sun} strokeWidth="2" opacity="0.28" />
      <path d={hills[variant]} fill={palette.hill} opacity="0.72" />
      <path d="M0 278 Q150 214 300 280 T640 244 V360 H0Z" fill={palette.deep} opacity="0.92" />
      {variant % 2 === 1 && <path d="M292 360 C270 318 380 300 348 262 C330 238 382 224 402 204" fill="none" stroke={palette.paper} strokeWidth="18" opacity="0.65" />}
      {Array.from({ length: 7 }, (_, index) => {
        const x = 28 + index * 94 + ((seed >> index) % 24);
        const height = 28 + ((seed >> (index + 2)) % 48);
        const y = 324 - (index % 2) * 12;
        return (
          <g key={index} transform={`translate(${x} ${y})`} opacity="0.88">
            <path d={`M0 0 Q${index % 2 ? 8 : -8} ${-height / 2} 0 ${-height}`} fill="none" stroke={palette.paper} strokeWidth="4" strokeLinecap="round" />
            <ellipse cx="-8" cy={-height * 0.55} rx="11" ry="5" fill={palette.accent} transform={`rotate(-28 -8 ${-height * 0.55})`} />
            <ellipse cx="9" cy={-height * 0.76} rx="11" ry="5" fill={palette.sun} transform={`rotate(28 9 ${-height * 0.76})`} />
          </g>
        );
      })}
      {variant >= 2 && (
        <g fill="none" stroke={palette.deep} strokeWidth="4" strokeLinecap="round" opacity="0.55">
          <path d="M112 92 q12 -12 24 0 q12 -12 24 0" />
          <path d="M182 122 q9 -9 18 0 q9 -9 18 0" />
        </g>
      )}
      <rect x="24" y="22" width="198" height="34" rx="17" fill={palette.paper} opacity="0.88" />
      <text x="42" y="45" fill={palette.deep} fontSize="14" fontWeight="700" letterSpacing="3" fontFamily="Georgia, 'Noto Serif Devanagari', serif">STORY GARDEN</text>
      <rect x="24" y="306" width="224" height="32" rx="16" fill={palette.paper} opacity="0.9" />
      <text x="40" y="327" fill={palette.deep} fontSize="12" fontWeight="700" letterSpacing="1.5" fontFamily="system-ui, sans-serif">{story.id} · CATALOG COVER</text>
    </svg>
  );
}

export function StoryArtwork({ story, eager = false, className = "", decorative = false }: { story: Story; eager?: boolean; className?: string; decorative?: boolean }) {
  const experience = getExperience(story.id);
  const generated = getCoverArtwork(story.id);
  const artwork = experience?.cover || generated;
  if (artwork) {
    return (
      <img
        className={`story-cover ${className}`.trim()}
        src={artwork.src}
        alt={decorative ? "" : artwork.alt}
        aria-hidden={decorative ? true : undefined}
        loading={eager ? "eager" : "lazy"}
        decoding="async"
        data-artwork-status={experience ? "experience-prototype" : generated?.status}
      />
    );
  }
  return <CatalogCover story={story} className={className} decorative={decorative} />;
}

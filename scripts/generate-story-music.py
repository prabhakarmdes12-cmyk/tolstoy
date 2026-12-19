#!/usr/bin/env python3
"""Generate original, sample-free Story Garden ambient draft loops.

These quiet synthesized beds are prototype assets, not rights-cleared music
masters or culturally specific scores. No external recordings are used.

Loop-boundary design: every frequency is quantized to an integer multiple of
1/DURATION, all components start in phase (zero amplitude at t=0), and no
fade in/out is applied. Each file is therefore exactly one period of a
periodic waveform: the last sample flows into the first with no click and no
fade-to-silence dip. A uniform peak scale preserves that property. The
separate media/intro/dramatic-intro.wav asset is a one-shot transition cue,
not a looping bed.
"""
from pathlib import Path
import math
import wave

RATE = 22_050
DURATION = 8.0
ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "app/public/media/music"

# Each profile uses a different small pitch collection and envelope. The
# frequencies are synthesis parameters, not samples from an existing recording.
PROFILES = {
    "wonder": (220.00, [1.0, 1.25, 1.5, 2.0], 0.10),
    "adventure": (196.00, [1.0, 1.5, 2.0, 2.5], 0.18),
    "wisdom": (174.61, [1.0, 1.125, 1.5, 2.0], 0.07),
    "tender": (261.63, [1.0, 1.25, 1.5, 1.875], 0.06),
    "mystery": (146.83, [1.0, 1.0595, 1.5, 1.7818], 0.08),
}


def quantize(frequency: float) -> float:
    """Snap a frequency onto the loop grid (integer cycles per DURATION)."""
    return round(frequency * DURATION) / DURATION


def main() -> None:
    OUTPUT.mkdir(parents=True, exist_ok=True)
    for name, (root, ratios, pulse_amount) in PROFILES.items():
        pulse_frequency = quantize(root / 2)
        bell_frequencies = (quantize(root * 2.0), quantize(root * 1.5))
        samples = []
        for index in range(int(RATE * DURATION)):
            t = index / RATE
            # Slow periodic movement keeps the loop calm and deterministic.
            drift = 0.78 + 0.22 * math.sin(2 * math.pi * t / DURATION)
            pad = 0.0
            for number, ratio in enumerate(ratios):
                frequency = quantize(root * ratio)
                phase = 2 * math.pi * frequency * t
                # No phase offsets: every pad component is zero at t=0 and
                # t=DURATION, so both the first playback start and the loop
                # point begin from a zero crossing instead of a step.
                pad += (0.12 / (number + 1)) * math.sin(phase)
                pad += (0.025 / (number + 1)) * math.sin(phase * 2.0)
            pulse = pulse_amount * math.sin(2 * math.pi * pulse_frequency * t)
            pulse *= 0.5 + 0.5 * math.sin(2 * math.pi * t / (DURATION / 2))
            bell = 0.0
            for start, frequency in ((1.0, bell_frequencies[0]), (4.5, bell_frequencies[1])):
                local = t - start
                if 0 <= local < 1.8:
                    bell += 0.075 * math.sin(2 * math.pi * frequency * local) * math.exp(-local * 2.8)
            # Deliberately no fade in/out: a fade would dip to silence at the
            # loop point every eight seconds.
            value = pad * drift + pulse + bell
            samples.append(value)

        peak = max(1.0, max(abs(value) for value in samples) / 0.42)
        pcm = bytearray()
        for value in samples:
            normalized = max(-1.0, min(1.0, value / peak))
            pcm.extend(int(normalized * 32767).to_bytes(2, "little", signed=True))
        path = OUTPUT / f"{name}.wav"
        with wave.open(str(path), "wb") as output:
            output.setnchannels(1)
            output.setsampwidth(2)
            output.setframerate(RATE)
            output.writeframes(pcm)
        print(f"Wrote {path} ({DURATION:.1f}s, {path.stat().st_size} bytes)")


if __name__ == "__main__":
    main()

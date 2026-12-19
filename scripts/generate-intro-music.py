#!/usr/bin/env python3
"""Generate Story Garden's original, sample-free dramatic intro draft.

The output is a short mono PCM WAV so the browser can play it with an ordinary
HTMLAudioElement after a user gesture. No external recordings or samples are
used. This is a synthetic prototype asset, not a rights-cleared music master.

This asset is a one-shot transition cue: the app plays it once and ends the
transition on the audio element's ended event, so the fade in/out here are
intentional. Only the five media/music story-mood beds loop, and those must
stay seamless (see scripts/generate-story-music.py).
"""
from pathlib import Path
import math
import random
import wave

RATE = 22_050
DURATION = 3.2
OUTPUT = Path(__file__).resolve().parents[1] / "app/public/media/intro/dramatic-intro.wav"


def envelope(t: float, start: float, length: float) -> float:
    local = t - start
    if local < 0 or local > length:
        return 0.0
    attack = min(1.0, local / 0.045)
    release = min(1.0, (length - local) / 0.28)
    return max(0.0, attack * release)


def main() -> None:
    random.seed(27)
    # A minor-key, rising motif over a low drone. The final chord resolves
    # downward before the fade, leaving space for the first narrated sentence.
    notes = [
        (0.00, 0.72, 146.83, 0.20),  # D3
        (0.42, 0.62, 220.00, 0.18),  # A3
        (0.84, 0.68, 293.66, 0.20),  # D4
        (1.30, 0.62, 349.23, 0.18),  # F4
        (1.76, 0.70, 329.63, 0.17),  # E4
        (2.18, 0.86, 220.00, 0.20),  # A3
        (2.18, 0.86, 293.66, 0.12),  # D4
    ]
    samples = []
    for index in range(int(RATE * DURATION)):
        t = index / RATE
        drone = 0.055 * math.sin(2 * math.pi * 73.42 * t)
        drone += 0.025 * math.sin(2 * math.pi * 110.0 * t)
        motif = 0.0
        for start, length, frequency, amplitude in notes:
            env = envelope(t, start, length)
            if env:
                vibrato = 1 + 0.002 * math.sin(2 * math.pi * 5.0 * t)
                motif += amplitude * env * math.sin(2 * math.pi * frequency * vibrato * t)
                motif += amplitude * 0.18 * env * math.sin(2 * math.pi * frequency * 2 * t)
        # Soft, deterministic brushed-noise accents, not a sampled cymbal.
        noise = 0.0
        for start in (0.0, 0.84, 1.76):
            local = t - start
            if 0 <= local < 0.22:
                noise += random.uniform(-1, 1) * 0.025 * (1 - local / 0.22)
        pulse = 0.0
        for start in (0.0, 0.84, 1.76):
            local = t - start
            if 0 <= local < 0.32:
                pulse += 0.12 * math.sin(2 * math.pi * 68 * local) * math.exp(-local * 15)
        fade_in = min(1.0, t / 0.08)
        fade_out = min(1.0, max(0.0, (DURATION - t) / 0.72))
        value = (drone + motif + noise + pulse) * fade_in * fade_out
        samples.append(value)

    peak = max(1.0, max(abs(value) for value in samples) / 0.88)
    pcm = bytearray()
    for value in samples:
        normalized = max(-1.0, min(1.0, value / peak))
        pcm.extend(int(normalized * 32767).to_bytes(2, "little", signed=True))

    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    with wave.open(str(OUTPUT), "wb") as output:
        output.setnchannels(1)
        output.setsampwidth(2)
        output.setframerate(RATE)
        output.writeframes(pcm)
    print(f"Wrote {OUTPUT} ({DURATION:.1f}s, {RATE} Hz mono PCM, {OUTPUT.stat().st_size} bytes)")


if __name__ == "__main__":
    main()

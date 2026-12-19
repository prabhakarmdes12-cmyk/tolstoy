const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

const root = path.resolve(__dirname, "..");
const profiles = ["wonder", "adventure", "wisdom", "tender", "mystery"];
const RATE = 22_050;

function readSamples(filename) {
  const data = fs.readFileSync(filename);
  assert.equal(data.toString("ascii", 0, 4), "RIFF", `${filename} is not RIFF`);
  assert.equal(data.toString("ascii", 8, 12), "WAVE", `${filename} is not WAVE`);
  assert.equal(data.readUInt16LE(22), 1, `${filename} is not mono`);
  assert.equal(data.readUInt32LE(24), RATE, `${filename} has an unexpected sample rate`);
  assert.equal(data.readUInt16LE(34), 16, `${filename} is not 16-bit PCM`);
  const samples = [];
  for (let offset = 44; offset + 1 < data.length; offset += 2) samples.push(data.readInt16LE(offset));
  assert.ok(samples.length > 1000, `${filename} has no audio payload`);
  return { data, samples };
}

function rms(samples, from, to) {
  let sum = 0;
  for (let index = from; index < to; index += 1) sum += samples[index] * samples[index];
  return Math.sqrt(sum / (to - from));
}

test("all five original story-mood drafts are valid local mono WAV loops", () => {
  for (const profile of profiles) {
    const filename = path.join(root, "app/public/media/music", `${profile}.wav`);
    const { data, samples } = readSamples(filename);
    assert.equal(data.readUInt32LE(40), RATE * 8 * 2, `${profile} is not an eight-second loop`);
    assert.equal(samples.length, RATE * 8, `${profile} payload length changed`);

    // The bed loops in the background, so the file must be exactly one period:
    // no fade-to-silence dip at the junction, no step click, and a zero start
    // so the very first playback does not click either.
    let maxStep = 0;
    for (let index = 1; index < samples.length - 1; index += 1) {
      maxStep = Math.max(maxStep, Math.abs(samples[index] - samples[index - 1]));
    }
    const boundaryStep = Math.abs(samples[0] - samples[samples.length - 1]);
    assert.ok(Math.abs(samples[0]) <= 32, `${profile} must start at silence-free zero crossing, got ${samples[0]}`);
    assert.ok(boundaryStep <= maxStep + 2, `${profile} loop junction step ${boundaryStep} exceeds the largest interior step ${maxStep}`);

    const quarter = Math.round(RATE / 4);
    const middle = rms(samples, (samples.length - quarter) >> 1, (samples.length + quarter) >> 1);
    const first = rms(samples, 0, quarter);
    const last = rms(samples, samples.length - quarter, samples.length);
    assert.ok(first >= 0.75 * middle, `${profile} fades in over the loop start (first/middle RMS ${(first / middle).toFixed(3)})`);
    assert.ok(last >= 0.75 * middle, `${profile} fades out before the loop point (last/middle RMS ${(last / middle).toFixed(3)})`);
  }
  const generator = fs.readFileSync(path.join(root, "scripts/generate-story-music.py"), "utf8");
  assert.match(generator, /No external recordings|No external recordings or samples|sample-free/);
  assert.doesNotMatch(generator, /https?:\/\//, "The generator must not fetch external music");
  assert.match(generator, /quantize/, "Loop frequencies must stay on the 1/DURATION loop grid");
  assert.doesNotMatch(generator, /fade_in|fade_out/, "Loop beds must not fade at the loop boundary");
});

test("the dramatic intro is a one-shot transition cue with faded ends, not a loop bed", () => {
  const filename = path.join(root, "app/public/media/intro/dramatic-intro.wav");
  const { data, samples } = readSamples(filename);
  assert.equal(data.readUInt32LE(40), Math.round(RATE * 3.2) * 2, "intro is not a 3.2-second cue");
  // This asset is played once (onEnded ends the transition); its fade in/out
  // are intentional and must not be "fixed" the way the looping beds are.
  assert.ok(Math.abs(samples[0]) <= 32, "intro must start from silence");
  assert.ok(Math.abs(samples[samples.length - 1]) <= 32, "intro must end at silence");
  const quarter = Math.round(RATE / 4);
  const middle = rms(samples, (samples.length - quarter) >> 1, (samples.length + quarter) >> 1);
  const last = rms(samples, samples.length - quarter, samples.length);
  assert.ok(last <= 0.35 * middle, `intro should fade out before its end (last/middle RMS ${(last / middle).toFixed(3)})`);
  const generator = fs.readFileSync(path.join(root, "scripts/generate-intro-music.py"), "utf8");
  assert.match(generator, /one-shot/, "The intro generator must document that the cue is played once, not looped");
  assert.doesNotMatch(generator, /https?:\/\//, "The intro generator must not fetch external music");
});

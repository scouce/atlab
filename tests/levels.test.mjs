import test from "node:test";
import assert from "node:assert/strict";
import { averageBand, computeReactiveLevels } from "../src/audio/levels.ts";
import { clamp, midiToFrequency, seededRandom } from "../src/game/math.ts";

test("el silencio produce niveles FFT en cero", () => {
  assert.deepEqual(computeReactiveLevels(new Uint8Array(128)), { bass: 0, mid: 0, treble: 0 });
});

test("las bandas calculan medias normalizadas", () => {
  const data = new Uint8Array(128);
  data.fill(255, 1, 9);
  data.fill(128, 9, 32);
  assert.equal(computeReactiveLevels(data).bass, 1);
  assert.equal(computeReactiveLevels(data).treble, 0);
  assert.ok(Math.abs(computeReactiveLevels(data).mid - Math.min(1, (128 / 255) * 3.2)) < 0.0001);
  assert.equal(averageBand(new Uint8Array(), 0, 10), 0);
});

test("las utilidades de mundo son deterministas", () => {
  const first = seededRandom(41);
  const second = seededRandom(41);
  assert.equal(first(), second());
  assert.equal(clamp(12, 0, 10), 10);
  assert.ok(Math.abs(midiToFrequency(69) - 440) < 0.0001);
});

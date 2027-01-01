import type { ReactiveLevels } from "../types.ts";

export function averageBand(data: Uint8Array, start: number, end: number): number {
  if (data.length === 0 || end <= start) {
    return 0;
  }
  const from = Math.max(0, Math.min(start, data.length));
  const to = Math.max(from, Math.min(end, data.length));
  if (from === to) {
    return 0;
  }
  let total = 0;
  for (let index = from; index < to; index += 1) {
    total += data[index];
  }
  return total / ((to - from) * 255);
}

function sensitiveBand(data: Uint8Array, start: number, end: number, gain: number): number {
  return Math.min(1, averageBand(data, start, end) * gain);
}

export function computeReactiveLevels(data: Uint8Array): ReactiveLevels {
  return {
    bass: sensitiveBand(data, 1, 9, 1.35),
    mid: sensitiveBand(data, 9, 32, 3.2),
    treble: sensitiveBand(data, 32, 72, 7),
  };
}

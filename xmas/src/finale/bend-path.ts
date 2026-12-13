import type * as THREE from "three";

import { range, rangeTo } from "../core/range";

export function makePath(
  turns: readonly { from: number; length: number; peak: number }[],
  end: number,
): { path: Path; table: Float32Array; from: number; count: number } {
  const curvature = (s: number): number => {
    for (const t of turns)
      if (s >= t.from && s < t.from + t.length)
        return t.peak * Math.sin((Math.PI * (s - t.from)) / t.length) ** 2;
    return 0;
  };
  const from = -60;
  const count = Math.ceil((end - from) / STEP) + 2;
  const table = new Float32Array(count * 4);
  const state = { x: 0, z: 0, heading: 0 };
  const start = Math.round(-from / STEP);
  for (const i of range(start, count)) {
    table.set([state.x, state.z, state.heading, 0], i * 4);
    const s = from + i * STEP;
    const k = curvature(s + STEP / 2);
    const mid = state.heading + (k * STEP) / 2;
    state.x += -Math.sin(mid) * STEP;
    state.z += -Math.cos(mid) * STEP;
    state.heading += k * STEP;
  }
  for (const i of rangeTo(start - 1, 0, -1)) table.set([0, -(from + i * STEP), 0, 0], i * 4);
  const sample = (s: number, k: number): number => {
    const f = Math.max(0, Math.min(count - 1.001, (s - from) / STEP));
    const i = Math.floor(f);
    const a = table[i * 4 + k] ?? 0;
    const b = table[(i + 1) * 4 + k] ?? a;
    return a + (b - a) * (f - i);
  };
  const path: Path = {
    curvature,
    heading: (s) => sample(s, 2),
    point: (s, into) => into.set(sample(s, 0), sample(s, 1)),
  };
  return { path, table, from, count };
}

export type Path = {
  curvature(s: number): number;
  heading(s: number): number;
  point(s: number, into: THREE.Vector2): THREE.Vector2;
};

const STEP = 1;

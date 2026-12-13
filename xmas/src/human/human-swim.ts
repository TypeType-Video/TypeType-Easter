import { mix } from "../core/ease";
import type { Posture } from "./human-postures";
import { clearAngles } from "./human-segments";

export type Swimming = { phase: number; effort: number; lean: number };

type Key = readonly [
  at: number,
  girdle: number,
  arm: number,
  wide: number,
  fore: number,
  palm: number,
  thigh: number,
  spread: number,
  shin: number,
  foot: number,
];

const STROKES: readonly Key[] = [
  [0, -32, -112, -3, -8, -70, 2, 4, 8, 44],
  [0.24, -31, -112, 2, -8, -60, 2, 4, 10, 42],
  [0.46, -14, -96, 46, -20, -35, 0, 5, 14, 36],
  [0.64, -6, -62, 34, -86, -20, -14, 12, 48, 20],
  [0.76, -8, -64, 4, -112, -30, -44, 34, 108, -10],
  [0.86, -20, -90, -4, -80, -60, -30, 38, 84, -14],
  [0.94, -30, -110, -5, -22, -70, -4, 14, 22, 30],
  [1, -32, -112, -3, -8, -70, 2, 4, 8, 44],
];
const REST: Key = [0, -14, -72, 14, -40, -50, -18, 12, 36, 34];

function keyAt(phase: number): Key {
  const next = Math.max(
    1,
    STROKES.findIndex((key) => key[0] > phase),
  );
  const to = STROKES[next] ?? REST;
  const from = STROKES[next - 1] ?? REST;
  const t = (phase - from[0]) / Math.max(1e-3, to[0] - from[0]);
  const ease = t * t * (3 - 2 * t);
  const part = (i: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9): number => mix(from[i], to[i], ease);
  return [phase, part(1), part(2), part(3), part(4), part(5), part(6), part(7), part(8), part(9)];
}

export const swim: Posture = {
  name: "swim",
  stride: 1,
  pitch: 70,
  pelvisHeight: 0,
  planted: [],
  angles(phase, effort, out) {
    const o = clearAngles(out);
    const key = keyAt(phase);
    const blend = (i: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9): number => mix(REST[i], key[i], effort);
    for (const [s, shift] of [
      ["L", 0],
      ["R", 0.37],
    ] as const) {
      const scull = (1 - effort) * Math.sin(Math.PI * 2 * (phase + shift));
      const tread = (1 - effort) * Math.cos(Math.PI * 2 * (phase + shift * 1.35));
      o[`girdle${s}`] = { x: blend(1), y: -8, z: 8 };
      o[`arm${s}`] = { x: blend(2) + 7 * scull, z: blend(3) + 12 * tread };
      o[`fore${s}`] = { x: blend(4) - 12 * scull, y: blend(5) };
      o[`hand${s}`] = { x: 6 * tread, z: 8 + 10 * scull };
      o[`thigh${s}`] = { x: blend(6) + 12 * tread, z: blend(7) };
      o[`shin${s}`] = { x: Math.max(2, blend(8) - 14 * tread) };
      o[`foot${s}`] = { x: blend(9) };
    }
    o.abdomen = { x: -4 };
    o.chest = { x: -4 };
    o.head = { x: -20 };
    return out;
  },
};

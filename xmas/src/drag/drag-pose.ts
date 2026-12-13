import { settle } from "../core/ease";
import type { Pose } from "../ending/staff";
import { GUARD } from "../finale/fight-body";
import { CUES, HALF_BAR, lastSlab, SLABS } from "./drag-time";

const LOOK_DOWN: Pose = {
  spine01: [0, 1, 0.35],
  head: [0, -0.2, 1],
  "upperarm01.L": [0.6, -0.7, 0.2],
  "lowerarm01.L": [0.5, -0.5, 0.5],
  "upperarm01.R": [-0.6, -0.7, 0.2],
  "lowerarm01.R": [-0.5, -0.5, 0.5],
  "upperleg01.L": [0.3, -1, 0.2],
  "lowerleg01.L": [0.1, -1, -0.15],
  "upperleg01.R": [-0.3, -1, 0.1],
  "lowerleg01.R": [-0.1, -1, -0.15],
};
const RECOIL: Pose = {
  spine01: [-0.45, 1, -0.2],
  head: [0.7, 0.5, 0.6],
  "upperarm01.L": [0.75, 0.35, 0.7],
  "lowerarm01.L": [-0.2, 0.95, 0.4],
  "upperarm01.R": [-0.9, 0.1, -0.1],
  "lowerarm01.R": [-0.8, 0.5, 0.2],
  "upperleg01.L": [0.5, -1, 0.1],
  "lowerleg01.L": [0.35, -1, 0],
  "upperleg01.R": [-0.2, -0.9, 0.35],
  "lowerleg01.R": [-0.1, -1, -0.4],
};
const COWER: Pose = {
  spine01: [0.1, 0.9, 0.5],
  head: [-0.4, 0.9, 0.6],
  "upperarm01.L": [0.55, 0.4, 0.75],
  "lowerarm01.L": [-0.5, 0.95, 0.1],
  "upperarm01.R": [-0.55, 0.4, 0.75],
  "lowerarm01.R": [0.5, 0.95, 0.1],
  "upperleg01.L": [0.4, -0.75, 0.6],
  "lowerleg01.L": [0.1, -1, -0.5],
  "upperleg01.R": [-0.4, -0.75, 0.5],
  "lowerleg01.R": [-0.1, -1, -0.5],
};
const CRUSHED: Pose = {
  spine01: [0, 0.8, 0.4],
  head: [0.15, 1, 0.05],
  "upperarm01.L": [0.85, -0.45, 0.1],
  "lowerarm01.L": [0.35, 0.95, 0.35],
  "upperarm01.R": [-0.85, -0.45, 0.1],
  "lowerarm01.R": [-0.35, 0.95, 0.35],
  "upperleg01.L": [0.55, -0.5, 0.75],
  "lowerleg01.L": [0.05, -1, -0.6],
  "upperleg01.R": [-0.55, -0.5, 0.75],
  "lowerleg01.R": [-0.05, -1, -0.6],
};
const TORN: Pose = {
  spine01: [0, 1, -0.25],
  head: [0, 1, 0.45],
  "upperarm01.L": [0.45, 1, 0.15],
  "lowerarm01.L": [0.15, 1, -0.1],
  "upperarm01.R": [-0.5, 1, 0.1],
  "lowerarm01.R": [-0.2, 1, -0.1],
  "upperleg01.L": [0.35, -0.35, 0.95],
  "lowerleg01.L": [0.1, 0.25, 0.9],
  "upperleg01.R": [-0.35, -0.5, 0.85],
  "lowerleg01.R": [-0.15, -0.1, 1],
};
const THRASH_A: Pose = {
  spine01: [0.2, 1, 0.1],
  head: [-0.35, 0.6, 1],
  "upperarm01.L": [0.95, 0.1, 0.35],
  "lowerarm01.L": [0.2, 0.95, 0.3],
  "upperarm01.R": [-0.6, -0.5, 0.7],
  "lowerarm01.R": [0.35, 0.9, 0.3],
  "upperleg01.L": [0.25, -0.75, 0.75],
  "lowerleg01.L": [0.1, -1, -0.35],
  "upperleg01.R": [-0.25, -1, -0.25],
  "lowerleg01.R": [-0.1, -0.75, -0.75],
};
const THRASH_B: Pose = {
  spine01: [-0.2, 1, 0.1],
  head: [0.35, 0.5, 1],
  "upperarm01.L": [0.6, -0.5, 0.7],
  "lowerarm01.L": [-0.35, 0.9, 0.3],
  "upperarm01.R": [-0.95, 0.1, 0.35],
  "lowerarm01.R": [-0.2, 0.95, 0.3],
  "upperleg01.L": [0.25, -1, -0.25],
  "lowerleg01.L": [0.1, -0.75, -0.75],
  "upperleg01.R": [-0.25, -0.75, 0.75],
  "lowerleg01.R": [-0.1, -1, -0.35],
};
const LIMP_A: Pose = {
  spine01: [0.08, 1, 0.15],
  head: [0.1, 0.1, 1],
  "upperarm01.L": [0.5, -0.9, 0.25],
  "lowerarm01.L": [0.2, -0.9, 0.45],
  "upperarm01.R": [-0.5, -0.9, 0.25],
  "lowerarm01.R": [-0.2, -0.9, 0.45],
  "upperleg01.L": [0.16, -1, 0.25],
  "lowerleg01.L": [0.06, -1, -0.25],
  "upperleg01.R": [-0.16, -1, 0.1],
  "lowerleg01.R": [-0.06, -1, -0.4],
};
const OFFER: Pose = {
  ...LIMP_A,
  head: [0.75, -0.1, 0.8],
  "upperarm01.L": [0.8, -0.15, 0.6],
  "lowerarm01.L": [0.75, 0.5, 0.5],
};
const HANDLESS: Pose = {
  ...LIMP_A,
  spine01: [0, 1, 0],
  head: [0.2, -0.35, 1],
  "upperarm01.L": [0.5, -0.5, 0.75],
  "lowerarm01.L": [0.15, 0.75, 0.75],
  "upperarm01.R": [-0.5, -0.5, 0.75],
  "lowerarm01.R": [-0.15, 0.75, 0.75],
};

export type Beat = { readonly a: Pose; readonly b: Pose; readonly k: number };

function thrash(t: number): number {
  return 0.5 + 0.5 * Math.sin(t * 8 + 1.3 * Math.sin(t * 2.3));
}

export function poseAt(t: number): Beat {
  const [first, second] = CUES.bursts;
  if (t < first) return { a: GUARD, b: LOOK_DOWN, k: settle(t / 0.5) };
  if (t < second) return { a: LOOK_DOWN, b: RECOIL, k: settle((t - first) / 0.13) };
  if (t < CUES.slam) return { a: RECOIL, b: COWER, k: settle((t - second) / 0.18) };
  const yank = SLABS[0] ?? 0;
  if (t < yank) {
    const shiver = 0.07 * Math.sin(t * 46);
    return { a: COWER, b: CRUSHED, k: settle((t - CUES.slam) / 0.1) + shiver };
  }
  const age = lastSlab(t);
  if (t >= CUES.crumble)
    return { a: OFFER, b: HANDLESS, k: settle((t - CUES.crumble - 0.2) / 0.6) };
  if (t >= CUES.offer) return { a: LIMP_A, b: OFFER, k: settle((t - CUES.offer) / 0.5) };
  if (age < 0.45) return { a: TORN, b: TORN, k: 0 };
  const tired = settle((t - 9 * HALF_BAR) / 0.8);
  if (tired > 0) return { a: THRASH_A, b: LIMP_A, k: tired };
  return { a: THRASH_A, b: THRASH_B, k: thrash(t) };
}

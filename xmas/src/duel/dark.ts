import { indices } from "../core/range";
import { blade } from "./blades";
import { standing } from "./heavy";
import { at, claps, STEP } from "./score";
import { cue, type World } from "./world";

type Wall = readonly [number, number, 1 | -1, number];

const SPEED = 74;
const GAP = 27;
const WALLS: readonly Wall[] = [
  [26, 6, -1, 0.5],
  [26, 14, -1, 0.1],
  [27, 8, 1, 0.8],
  [28, 0, 1, 0.35],
  [28, 8, -1, 0.95],
];
const TOP = at(28, 12);
const NIGHT = { from: at(26), to: at(30) } as const;

export function nightAt(t: number): number {
  if (t < NIGHT.from || t >= NIGHT.to) return 0;
  const into = Math.min(1, (t - NIGHT.from) / 0.1);
  return Math.min(into, 1 - Math.min(1, 0.06 / Math.max(0.06, claps(t) * 0.55)) * 0.95);
}

export function whereFrom(t: number): 1 | -1 | 0 {
  if (t > TOP - 4 * STEP) return 0;
  const next = WALLS.find(([bar, step]) => t < at(bar, step) + 3 * STEP) ?? WALLS.at(-1);
  return next?.[2] ?? 0;
}

export function dark(w: World): void {
  const { t, box } = w;
  cue(w, "noir", at(26), 0.8);
  for (const [bar, step, way, gap] of WALLS) {
    const age = t - at(bar, step);
    const x = way < 0 ? box.x + box.w + 6 - age * SPEED : box.x - 6 + age * SPEED;
    if (age < 0 || x < box.x - 8 || x > box.x + box.w + 8) continue;
    cue(w, "scalpel", at(bar, step), 0.5, -way * 0.8);
    const hole = 3 + gap * (box.h - GAP - 6);
    if (hole > 5) standing(w, x, box.y, hole, -1);
    const low = box.h - hole - GAP;
    if (low > 5) standing(w, x, box.y + box.h, low, 1);
  }
  for (const n of indices(0, 9)) {
    const age = t - TOP - n * 1.5 * STEP;
    const x = box.x + 14 + ((n * 67) % (box.w - 28));
    const y = box.y - 10 + age * 96;
    cue(w, "scalpel", TOP + n * 3 * STEP, 0.3, n / 4 - 1);
    if (age < 0 || y > box.y + box.h + 10) continue;
    blade(w, x, y, Math.PI / 2);
  }
}

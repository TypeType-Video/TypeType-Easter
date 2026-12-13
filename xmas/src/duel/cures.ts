import { C } from "./paint";
import { at, STEP } from "./score";
import { burst, HP, type World } from "./world";

type Kind = "heart" | "syringe";
type Cure = readonly [bar: number, step: number, across: number, down: number, kind: Kind];

const CURES: readonly Cure[] = [
  [5, 0, 0.75, 0.5, "heart"],
  [9, 0, 0.7, 0.35, "heart"],
  [15, 0, 0.3, 0.42, "heart"],
  [21, 0, 0.7, 0.5, "heart"],
  [28, 8, 0.8, 0.6, "syringe"],
  [32, 4, 0.5, 0.5, "heart"],
  [36, 4, 0.3, 0.6, "heart"],
  [40, 4, 0.5, 0.5, "heart"],
];
const GIVES: Record<Kind, number> = { heart: 3, syringe: 8 };
const REACH: Record<Kind, number> = { heart: 9, syringe: 11 };
const STAYS = 22 * STEP;
const FADES = 8 * STEP;
const HEART = [
  [1, 2],
  [4, 2],
  [0, 7],
  [0, 7],
  [1, 5],
  [2, 3],
  [3, 1],
] as const;
const ROWS = [0, 0, 1, 2, 3, 4, 5] as const;

export function drawHeart({ p }: World, x: number, y: number): void {
  HEART.forEach(([from, wide], i) => {
    p.rect(x - 3 + from, y - 3 + (ROWS[i] ?? 0), wide, 1, C.r);
  });
  p.px(x - 2, y - 2, C.w);
}

function drawSyringe({ p }: World, x: number, y: number): void {
  p.rect(x - 10, y - 2, 1, 5, C.w);
  p.rect(x - 9, y, 3, 1, C.w);
  p.rect(x - 6, y - 3, 12, 7, C.w);
  p.rect(x - 5, y - 2, 10, 5, C.k);
  p.rect(x - 3, y - 2, 8, 5, C.g);
  p.rect(x + 6, y, 5, 1, C.rim);
  p.rect(x, y - 1, 1, 3, C.w);
  p.rect(x - 1, y, 3, 1, C.w);
}

export function cures(w: World): void {
  const { t, box, pill } = w;
  CURES.forEach(([bar, step, across, down, kind], i) => {
    const age = t - at(bar, step);
    const taken = `cure${i}`;
    if (age < 0 || age > STAYS || w.heard.has(taken)) return;
    const x = Math.round(box.x + box.w * across);
    const y = Math.round(box.y + box.h * down + Math.sin(t * 5));
    if (Math.hypot(pill.x - x, pill.y - y) < REACH[kind]) {
      w.heard.add(taken);
      w.hp = Math.max(w.hp, Math.min(HP, w.hp + GIVES[kind]));
      burst(w, x, y, 12, kind === "heart" ? C.r : C.g);
      return;
    }
    if (age > STAYS - FADES && Math.floor(t * 10) % 2) return;
    w.over.push(() => (kind === "heart" ? drawHeart(w, x, y) : drawSyringe(w, x, y)));
  });
}

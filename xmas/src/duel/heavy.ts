import { settle } from "../core/ease";
import { indices } from "../core/range";
import { C, dashes } from "./paint";
import { at, STEP } from "./score";
import { cue, jolt, type World } from "./world";

type Runner = readonly [number, number, 1 | -1, "floor" | "roof", number];

const SPEED = 108;
const RUNNERS: readonly Runner[] = [
  [12, 4, -1, "floor", 17],
  [12, 11, 1, "floor", 22],
  [13, 1, -1, "roof", 38],
  [13, 5, 1, "roof", 17],
  [34, 2, -1, "floor", 17],
  [34, 8, 1, "floor", 20],
  [34, 14, -1, "roof", 38],
  [35, 3, 1, "floor", 22],
];
const NEEDLES = [
  [13, 5, 13, 15],
  [14, 5, 15, 15],
] as const;
const TRAY = { from: at(13, 14), to: at(16), wide: 44, gap: 68, speed: -42, up: 26 } as const;

export function standing(w: World, x: number, base: number, high: number, way: 1 | -1): void {
  const { p } = w;
  const top = way > 0 ? base - high : base;
  p.rect(x - 4, top - 1, 8, high + 2, C.k);
  p.rect(x - 2, way > 0 ? base - high * 0.4 : base, 5, high * 0.4, C.rim);
  for (const k of indices(0, 5)) {
    const slant = k * 1.6;
    const long = high * 0.58 - slant;
    p.rect(x - 2 + k, way > 0 ? base - high + slant : base + high * 0.42, 1, long, C.w);
  }
  p.rect(x, way > 0 ? base - high * 0.3 : base + 2, 1, high * 0.22, C.k);
  w.threats.push({ kind: "block", x: x - 1.5, y: top + 2, w: 4, h: high - 2 });
}

function runners(w: World): void {
  const { t, box } = w;
  for (const [bar, step, way, where, high] of RUNNERS) {
    const age = t - at(bar, step);
    const x = way < 0 ? box.x + box.w + 8 - age * SPEED : box.x - 8 + age * SPEED;
    cue(w, "scalpel", at(bar, step), 0.35, -way * 0.6);
    if (age < 0 || x < box.x - 10 || x > box.x + box.w + 10) continue;
    if (where === "floor") standing(w, x, box.y + box.h, high, 1);
    else standing(w, x, box.y, high, -1);
  }
}

function needles(w: World): void {
  const { t, box, p } = w;
  for (const [bar, step, last, end] of NEEDLES) {
    const from = at(bar, step);
    const to = at(last, end);
    if (t < from - 5 * STEP || t > to + 0.15) continue;
    cue(w, "frappe", from, 0.7);
    const floor = box.y + box.h;
    if (t < from) {
      if (Math.floor(t * 14) % 2) dashes(p, box.x + 2, floor - 15, box.w - 4, 13, C.b);
      continue;
    }
    const out = settle((t - from) / 0.08) * (1 - settle((t - to) / 0.15));
    for (const k of indices(0, Math.ceil(box.w / 9)))
      standing(w, box.x + 5 + k * 9, floor, Math.max(3, 13 * out), 1);
  }
}

function trays(w: World): void {
  const { t, box, p } = w;
  if (t < TRAY.from || t > TRAY.to) return;
  const lap = box.w + TRAY.gap + TRAY.wide;
  const count = Math.floor(lap / (TRAY.wide + 36));
  const y = box.y + box.h - TRAY.up;
  for (const n of indices(0, count)) {
    const way = (n * lap) / count + (t - TRAY.from) * TRAY.speed;
    const x = box.x - TRAY.wide + (((way % lap) + lap) % lap);
    p.rect(x, y, TRAY.wide, 3, C.w);
    p.rect(x + 1, y + 1, TRAY.wide - 2, 1, C.k);
    p.rect(x + 3, y + 4, TRAY.wide - 6, 1, C.b);
    w.trays.push({ x, y, w: TRAY.wide, speed: TRAY.speed });
  }
}

export function heavy(w: World): void {
  for (const [bar, step] of [
    [12, 0],
    [13, 8],
    [14, 0],
    [34, 0],
  ] as const) {
    cue(w, "lourd", at(bar, step), 0.9);
    jolt(w, at(bar, step), 3);
  }
  trays(w);
  needles(w);
  runners(w);
}

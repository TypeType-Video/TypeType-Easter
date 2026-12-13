import { clamp01 } from "../core/ease";
import { indices } from "../core/range";
import { H, W } from "../finale/flat";
import type { Box } from "./box";
import { C, dashes, tube } from "./paint";
import { at, STEP } from "./score";
import { burst, cue, jolt, type World } from "./world";

type Side = "left" | "right" | "top" | "bottom";
type Hand = readonly [Side, number, number, number];
type Slam = readonly [number, number, readonly Hand[]];

const WARN = 4 * STEP;
const PUNCH = 0.07;
const STAY = 2.2 * STEP;
const BACK = 0.2;

const clap = (low: number, high: number): readonly Hand[] =>
  (["left", "right"] as const).flatMap((side) =>
    [[side, 0, low, 0.5] as const, [side, high, 1, 0.5] as const].filter(
      ([, from, to]) => to > from,
    ),
  );

const FIRST: readonly Slam[] = [
  [
    0,
    0,
    [
      ["left", 0, 1, 0.22],
      ["right", 0, 1, 0.22],
    ],
  ],
  [0, 6, [["top", 0, 1, 0.56]]],
  [0, 12, [["bottom", 0, 1, 0.56]]],
  [1, 0, [["left", 0, 1, 0.6]]],
  [1, 6, [["right", 0, 1, 0.6]]],
  [1, 12, [["top", 0.28, 0.72, 1]]],
  [2, 2, clap(0.6, 1)],
  [2, 8, clap(0, 0.4)],
  [2, 14, clap(0.3, 0.72)],
  [
    3,
    4,
    [
      ["top", 0, 0.34, 1],
      ["bottom", 0.66, 1, 1],
    ],
  ],
  [3, 10, [["top", 0.25, 0.75, 1]]],
];
const AGAIN: readonly Slam[] = [
  [32, 4, [["left", 0, 1, 0.6]]],
  [32, 8, [["right", 0, 1, 0.6]]],
  [32, 12, [["top", 0, 1, 0.56]]],
  [33, 0, clap(0, 0.4)],
  [33, 5, clap(0.6, 1)],
  [33, 10, [["top", 0.28, 0.72, 1]]],
];
const SLAMS = [...FIRST, ...AGAIN];

function zone(box: Box, [side, from, to, reach]: Hand): Box {
  if (side === "left" || side === "right") {
    const w = box.w * reach;
    const x = side === "left" ? box.x : box.x + box.w - w;
    return { x, y: box.y + box.h * from, w, h: box.h * (to - from) };
  }
  const h = box.h * reach;
  const y = side === "top" ? box.y : box.y + box.h - h;
  return { x: box.x + box.w * from, y, w: box.w * (to - from), h };
}

function shown(full: Box, side: Side, out: number): Box {
  const { x, y, w, h } = full;
  if (side === "left") return { x: x - 14, y, w: w * out + 14, h };
  if (side === "right") return { x: x + w * (1 - out), y, w: w * out + 14, h };
  if (side === "top") return { x, y: y - 14, w, h: h * out + 14 };
  return { x, y: y + h * (1 - out), w, h: h * out + 14 };
}

function drawHand({ p }: World, box: Box, side: Side): void {
  const { x, y, w, h } = box;
  const flat = side === "left" || side === "right";
  const cx = x + w / 2;
  const cy = y + h / 2;
  const root = { left: [-8, cy], right: [W + 8, cy], top: [cx, -8], bottom: [cx, H + 8] } as const;
  const [rx, ry] = root[side];
  if (side === "top")
    tube(
      p,
      [
        [cx < W / 2 ? 70 : 314, -8],
        [cx < W / 2 ? cx - 66 : cx + 66, 84],
        [cx, y - 5],
        [cx, y + 4],
      ],
      9,
    );
  else
    tube(
      p,
      [
        [rx, ry],
        [cx, cy],
      ],
      9,
    );
  p.rect(x - 1, y - 1, w + 2, h + 2, C.k);
  p.rect(x + 1, y, w - 2, h, C.w);
  p.rect(x, y + 1, w, h - 2, C.w);
  const across = flat ? h : w;
  const count = Math.max(2, Math.round(across / 16));
  for (const k of indices(1, count)) {
    const cut = (k / count) * across;
    if (flat) p.rect(side === "left" ? x + w * 0.35 : x, y + cut, w * 0.65, 1, C.k);
    else p.rect(x + cut, side === "top" ? y + h * 0.35 : y, 1, h * 0.65, C.k);
  }
  const bolt = flat ? (side === "left" ? x + 8 : x + w - 10) : cx - 1;
  p.rect(bolt, flat ? cy - 1 : side === "top" ? y + 8 : y + h - 10, 3, 3, C.k);
}

export function slams(w: World): void {
  const { t, box, p, act } = w;
  for (const [bar, step, hands] of SLAMS) {
    const age = t - at(bar, step);
    if (age < -WARN || age > STAY + BACK) continue;
    cue(w, "plaque", at(bar, step), 0.8);
    jolt(w, at(bar, step), 4);
    for (const hand of hands) {
      const full = zone(box, hand);
      const [side] = hand;
      if (age < -PUNCH) {
        const on = Math.floor((age + WARN) * 14) % 2 === 0 || age < -WARN * 0.5;
        if (on) dashes(p, full.x + 2, full.y + 2, full.w - 4, full.h - 4, act.accent);
        p.rect(full.x + full.w / 2 - 1, full.y + full.h / 2 - 5, 2, 6, act.accent);
        p.rect(full.x + full.w / 2 - 1, full.y + full.h / 2 + 3, 2, 2, act.accent);
        continue;
      }
      const out = age < 0 ? (age + PUNCH) / PUNCH : 1 - clamp01((age - STAY) / BACK) ** 2;
      const now = shown(full, side, out);
      if (age > -0.02 && age < STAY) w.threats.push({ kind: "block", ...full });
      w.over.push(() => drawHand(w, now, side));
      if (age >= 0 && age < w.dt * 1.5)
        burst(w, full.x + full.w / 2, full.y + full.h / 2, 12, act.accent);
    }
  }
}

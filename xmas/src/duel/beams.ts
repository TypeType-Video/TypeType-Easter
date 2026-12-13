import { clamp01, settle } from "../core/ease";
import { indices } from "../core/range";
import { centreAt } from "./box";
import { C, type Paint } from "./paint";
import { at, STEP } from "./score";
import { cue, jolt, lock, type World } from "./world";

type Aim = "down" | "side" | "slant" | "back";
type Shot = readonly [Aim, number];
type Volley = readonly [number, number, readonly Shot[]];

const COME = 8 * STEP;
const SET = 4 * STEP;
const FIRE = 0.24;
const GONE = 0.3;
const WIDE = 13;
const VOLLEYS: readonly Volley[] = [
  [18, 8, [["down", 0]]],
  [
    18,
    12,
    [
      ["down", -38],
      ["down", 38],
    ],
  ],
  [19, 4, [["side", 0]]],
  [
    19,
    12,
    [
      ["side", 0],
      ["down", 0],
    ],
  ],
  [20, 4, [["slant", 0]]],
  [
    20,
    12,
    [
      ["slant", 0],
      ["back", 0],
    ],
  ],
  [
    21,
    4,
    [
      ["down", 0],
      ["side", 0],
    ],
  ],
  [
    21,
    12,
    [
      ["down", -32],
      ["down", 0],
      ["down", 32],
    ],
  ],
  [22, 2, [["side", 0]]],
  [22, 7, [["down", 0]]],
  [
    22,
    12,
    [
      ["slant", 0],
      ["back", 0],
    ],
  ],
  [23, 2, [["down", 0]]],
  [23, 7, [["side", 0]]],
  [
    23,
    12,
    [
      ["down", -24],
      ["down", 24],
      ["side", 0],
    ],
  ],
  [34, 12, [["down", 0]]],
  [35, 8, [["down", 0]]],
  [36, 4, [["side", 0]]],
  [36, 12, [["side", 0]]],
  [37, 4, [["slant", 0]]],
  [37, 10, [["side", 0]]],
];
const ANGLES: Readonly<Record<Aim, number>> = {
  down: Math.PI / 2,
  side: 0,
  slant: 0.75,
  back: Math.PI - 0.75,
};

function head(p: Paint, x: number, y: number, angle: number, gape: number, color: string): void {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const to = (a: number, b: number): readonly [number, number] => [
    x + c * a - s * b,
    y + s * a + c * b,
  ];
  const [bx, by] = to(-20, 0);
  const [nx, ny] = to(-9, 0);
  p.line(bx, by, nx, ny, C.w, 4);
  p.line(bx, by, nx, ny, C.k, 2);
  for (const k of indices(0, 15)) {
    const half = 3 + k * 0.62 + gape * Math.max(0, k - 8) * 0.35;
    const [ax, ay] = to(k - 9, -half);
    const [ex, ey] = to(k - 9, half);
    p.line(ax, ay, ex, ey, C.w, 2);
  }
  const [lx, ly] = to(6, 0);
  p.ellipse(lx, ly, 5, 5, C.k);
  p.ellipse(lx, ly, 2 + 2 * gape, 2 + 2 * gape, gape > 0.3 ? color : C.w);
  const [ix, iy] = to(6.5, 0);
  p.ellipse(ix, iy, 1, 1, gape > 0.3 ? C.w : C.k);
  for (const side of [-1, 1]) {
    const [ax, ay] = to(-2, side * 2);
    const [ex, ey] = to(1, side * 5);
    p.line(ax, ay, ex, ey, C.k);
  }
}

export function ray(w: World, x: number, y: number, angle: number, wide: number): void {
  const { p, act } = w;
  const tx = x + Math.cos(angle) * 460;
  const ty = y + Math.sin(angle) * 460;
  p.line(x, y, tx, ty, act.accent, Math.round(wide + 4));
  p.line(x, y, tx, ty, C.w, Math.round(wide));
}

function shoot(w: World, when: number, [aim, off]: Shot, n: number): void {
  const age = w.t - when;
  const { box, act, p } = w;
  const key = `beam${when.toFixed(2)}${n}`;
  const ahead = centreAt(when) - centreAt(Math.min(w.t, when));
  const aimed = { x: w.pill.x + ahead, y: w.pill.y };
  const spot = age < -SET ? aimed : lock(w, key, aimed);
  const angle = ANGLES[aim] + (aim === "side" && n % 2 === 0 && when > at(21) ? Math.PI : 0);
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const far = Math.abs(c) * (box.w / 2) + Math.abs(s) * (box.h / 2) + 18;
  const cx = aim === "down" ? spot.x + off : aim === "side" ? centreAt(when) : spot.x + off;
  const cy = aim === "side" ? spot.y + off : box.y + box.h / 2;
  const come = settle((age + COME) / 0.35);
  const high = aim === "down";
  const kick = age > 0 ? (high ? 9 : 60) * clamp01(age / 0.5) ** 2 : 0;
  const enter = 190 * (1 - come);
  const side = cx < box.x + box.w / 2 ? -1 : 1;
  const x = cx - c * (far + enter + kick) + (high ? side * enter : 0);
  const y = cy - s * (far - (high ? 4 : 0) + (high ? 0 : enter) + kick);
  const gape = settle((age + 0.14) / 0.12);
  w.over.push(() => {
    if (age > -SET && age < 0 && Math.floor(age * 20) % 2)
      p.line(x, y, x + c * 460, y + s * 460, act.accent);
    if (age >= 0 && age < FIRE + GONE) {
      const thin = age < FIRE ? 1 : 1 - (age - FIRE) / GONE;
      ray(w, x + c * 8, y + s * 8, angle, WIDE * thin * (0.9 + 0.1 * Math.sin(age * 70)));
    }
    if (age < FIRE + GONE) head(p, x, y, angle, gape, act.accent);
  });
  if (age >= 0 && age < FIRE) w.threats.push({ kind: "beam", x, y, angle, wide: WIDE - 2 });
}

export function beams(w: World): void {
  for (const [bar, step, shots] of VOLLEYS) {
    const when = at(bar, step);
    const age = w.t - when;
    if (age < -COME || age > FIRE + GONE) continue;
    cue(w, "charge", when - 0.46, 0.5);
    cue(w, "rayon", when, 0.7);
    jolt(w, when, 4);
    shots.forEach((shot, n) => {
      shoot(w, when, shot, n);
    });
  }
}

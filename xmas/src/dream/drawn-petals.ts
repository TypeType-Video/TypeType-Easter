import { indices } from "../core/range";
import { stem } from "./drawn-garden";
import { INK, type Pt } from "./ink";
import type { Pen } from "./pen";

export const around = (x: number, y: number, r: number, a: number): Pt => [
  x + Math.cos(a) * r,
  y + Math.sin(a) * r,
];

export function poppy(p: Pen): void {
  stem(p, -0.1);
  for (const [x, y, r] of [
    [-0.3, -0.44, 0.32],
    [0.31, -0.46, 0.31],
    [0.02, -0.64, 0.31],
    [0.01, -0.28, 0.3],
  ] as const) {
    const petal = p.ring(x, y, r, r * 0.86, 12);
    p.fill(petal, "#f4452f", 0.06, x * 3);
    p.line(petal, "#c9252b", 0.035);
  }
  const heart = p.ring(0, -0.45, 0.12, 0.11, 10);
  p.fill(heart, INK.black, 0.05);
  for (const i of indices(0, 9))
    p.line(
      [around(0, -0.45, 0.13, i * 0.7), around(0, -0.45, 0.2 + p.wob(0.02), i * 0.7)],
      INK.black,
      0.025,
    );
}

export function sunflower(p: Pen): void {
  stem(p, -0.1);
  for (const i of indices(0, 16)) {
    const a = (i / 16) * 6.283 + p.wob(0.06);
    const leaf: Pt[] = [
      around(0, -0.42, 0.24, a - 0.2),
      around(0, -0.42, 0.42, a - 0.13),
      around(0, -0.42, 0.56 + p.wob(0.03), a),
      around(0, -0.42, 0.42, a + 0.13),
      around(0, -0.42, 0.24, a + 0.2),
    ];
    p.fill(leaf, i % 2 ? INK.yellow : "#ffb81a", 0.05, a);
    p.line(leaf, INK.orange, 0.022);
  }
  const heart = p.ring(0, -0.42, 0.25, 0.25, 14);
  p.fill(heart, INK.brown, 0.05, 0.7, 0.6);
  p.fill(heart, "#5f3a20", 0.04, -0.8, 1.6);
  p.line(heart, "#5f3a20", 0.035);
}

export function cornflower(p: Pen): void {
  stem(p, -0.1);
  for (const i of indices(0, 10)) {
    const a = (i / 10) * 6.283 + p.wob(0.08);
    const r = 0.44 + p.wob(0.04);
    const petal: Pt[] = [
      around(0, -0.42, 0.06, a),
      around(0, -0.42, r, a - 0.26),
      around(0, -0.42, r * 0.82, a - 0.12),
      around(0, -0.42, r * 1.06, a),
      around(0, -0.42, r * 0.82, a + 0.12),
      around(0, -0.42, r, a + 0.26),
      around(0, -0.42, 0.06, a),
    ];
    p.fill(petal, i % 2 ? INK.blue : "#4d6bf0", 0.045, a);
    p.poly(petal, "#2a55c8", 0.02);
  }
  p.fill(p.ring(0, -0.42, 0.12, 0.12, 9), INK.purple, 0.04);
}

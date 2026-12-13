import { indices } from "../core/range";
import { INK, type Pt } from "./ink";
import type { Pen } from "./pen";
import { eye, smile } from "./sea-face";

export function seahorse(p: Pen): void {
  const b: Pt[] = [
    [-0.5, -0.5],
    [-0.16, -0.58],
    [-0.1, -0.86],
    [0.16, -0.84],
    [0.28, -0.5],
    [0.22, -0.14],
    [0.36, 0.12],
    [0.24, 0.46],
    [0.06, 0.7],
    [-0.06, 0.88],
    [-0.26, 0.84],
    [-0.22, 0.66],
    [-0.1, 0.7],
    [0, 0.48],
    [-0.06, 0.16],
    [-0.16, -0.06],
    [-0.08, -0.34],
    [-0.46, -0.38],
    [-0.5, -0.5],
  ];
  p.fill(b, INK.orange, 0.055, 0.3, 0.64);
  p.line(b, "#d9601a", 0.035);
  const f: Pt[] = [
    [0.28, -0.1],
    [0.56, -0.2],
    [0.6, 0.06],
    [0.36, 0.14],
  ];
  p.fill(f, INK.yellow, 0.045, 1.2);
  p.line(f, INK.orange, 0.03);
  for (const y of [0.04, 0.2, 0.36])
    p.line(
      [
        [0.02, y],
        [0.26, y - 0.03],
      ],
      INK.yellow,
      0.03,
    );
  eye(p, 0.02, -0.6);
}
export function turtle(p: Pen): void {
  for (const [x, y, a, b] of [
    [-0.46, 0.36, 0.2, 0.12],
    [0.4, 0.38, 0.2, 0.12],
    [0.66, 0.16, 0.12, 0.06],
    [-0.72, -0.06, 0.2, 0.17],
  ] as const) {
    const q = p.ring(x, y, a, b, 10);
    p.fill(q, INK.lime, 0.05);
    p.line(q, INK.green, 0.035);
  }
  const s: Pt[] = [
    [-0.58, 0.26],
    [-0.46, -0.16],
    [-0.1, -0.42],
    [0.28, -0.32],
    [0.56, 0.02],
    [0.6, 0.26],
    [-0.58, 0.26],
  ];
  p.fill(s, INK.green, 0.06, 0.4, 0.66);
  p.line(s, "#1f7a34", 0.05);
  for (const [x, y] of [
    [-0.26, 0.02],
    [0.04, -0.14],
    [0.3, 0.04],
    [0.04, 0.1],
  ] as const)
    p.line(p.ring(x, y, 0.12, 0.1, 6), INK.brown, 0.03);
  eye(p, -0.8, -0.1);
  smile(p, -0.8, 0.02, 0.07);
}
export function crab(p: Pen): void {
  for (const d of [-1, 1]) {
    for (const i of indices(0, 3))
      p.line(
        [
          [d * 0.36, 0.26],
          [d * (0.6 + i * 0.1), 0.14 + i * 0.16],
          [d * (0.66 + i * 0.1), 0.42 + i * 0.13],
        ],
        INK.red,
        0.05,
      );
    p.line(
      [
        [d * 0.38, 0.06],
        [d * 0.7, -0.14],
      ],
      INK.red,
      0.07,
    );
    const c: Pt[] = [
      [d * 0.62, -0.2],
      [d * 0.6, -0.5],
      [d * 0.78, -0.36],
      [d * 0.96, -0.52],
      [d * 0.92, -0.18],
      [d * 0.62, -0.2],
    ];
    p.fill(c, INK.red, 0.05);
    p.line(c, "#b8201c", 0.035);
    p.line(
      [
        [d * 0.14, 0],
        [d * 0.16, -0.26],
      ],
      INK.red,
      0.04,
    );
    eye(p, d * 0.16, -0.3, 0.06);
  }
  const b = p.ring(0, 0.2, 0.48, 0.27);
  p.fill(b, INK.red, 0.06, 0.2, 0.64);
  p.line(b, "#b8201c", 0.045);
  smile(p, 0, 0.24, 0.16);
}

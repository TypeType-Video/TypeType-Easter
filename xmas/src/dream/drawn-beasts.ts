import { indices } from "../core/range";
import { INK, type Pt } from "./ink";
import type { Pen } from "./pen";

export function cat(p: Pen): void {
  const b = p.ring(0.06, 0.4, 0.4, 0.4);
  const h: Pt[] = [
    [-0.46, -0.72],
    [-0.28, -0.44],
    [0.02, -0.46],
    [0.2, -0.74],
    [0.22, -0.2],
    [0.02, 0.06],
    [-0.3, 0.06],
    [-0.48, -0.2],
    [-0.46, -0.72],
  ];
  p.fill(b, INK.orange, 0.065, 0.2);
  p.line(b, INK.orange, 0.05);
  p.fill(h, INK.orange, 0.065, 0.9);
  p.poly(h, INK.brown, 0.04);
  p.line(
    [
      [0.42, 0.56],
      [0.78, 0.5],
      [0.8, 0.1],
      [0.66, -0.1],
    ],
    INK.orange,
    0.09,
  );
  for (const x of [-0.26, 0.02])
    p.line(
      [
        [x, -0.2],
        [x + 0.005, -0.14],
      ],
      INK.black,
      0.05,
    );
  p.line(
    [
      [-0.12, -0.08],
      [-0.12, -0.03],
    ],
    INK.pink,
    0.05,
  );
  p.line(
    [
      [-0.22, 0],
      [-0.12, -0.02],
      [-0.02, 0.01],
    ],
    INK.black,
    0.022,
  );
  for (const d of [-1, 1])
    for (const y of [-0.08, 0])
      p.line(
        [
          [-0.12 + d * 0.2, y],
          [-0.12 + d * 0.52, y + (y + 0.04) * 1.4],
        ],
        INK.black,
        0.016,
      );
  for (const x of [-0.14, 0.2])
    p.line(
      [
        [x, 0.6],
        [x - 0.02, 0.86],
      ],
      INK.brown,
      0.04,
    );
}
export function fish(ink: string, fin: string) {
  return (p: Pen): void => {
    const b = p.ring(-0.12, 0, 0.6, 0.36);
    const t: Pt[] = [
      [0.4, 0.02],
      [0.86, -0.36],
      [0.78, 0.02],
      [0.86, 0.4],
      [0.4, 0.02],
    ];
    p.fill(t, fin, 0.065, 1.2);
    p.poly(t, fin, 0.045);
    p.fill(b, ink, 0.07, 0.3);
    p.line(b, fin, 0.05);
    for (const x of [-0.08, 0.1, 0.27])
      p.line(
        [
          [x, -0.2],
          [x + 0.08, 0],
          [x, 0.2],
        ],
        fin,
        0.035,
      );
    p.line(p.ring(-0.46, -0.08, 0.05, 0.05, 8), INK.black, 0.035);
    p.line(
      [
        [-0.66, 0.1],
        [-0.56, 0.15],
        [-0.48, 0.12],
      ],
      INK.black,
      0.024,
    );
  };
}
export function boat(p: Pen): void {
  const h: Pt[] = [
    [-0.72, 0.3],
    [0.74, 0.28],
    [0.46, 0.66],
    [-0.46, 0.66],
    [-0.72, 0.3],
  ];
  const s: Pt[] = [
    [0.05, -0.82],
    [0.05, 0.16],
    [0.62, 0.14],
    [0.05, -0.82],
  ];
  const q: Pt[] = [
    [-0.06, -0.6],
    [-0.06, 0.16],
    [-0.48, 0.14],
    [-0.06, -0.6],
  ];
  p.fill(h, INK.red, 0.07, 0.1);
  p.poly(h, INK.brown, 0.05);
  p.fill(s, INK.yellow, 0.06, 1);
  p.poly(s, INK.orange, 0.04);
  p.fill(q, INK.pink, 0.06, -1);
  p.poly(q, INK.red, 0.04);
  p.line(
    [
      [0, -0.86],
      [0, 0.3],
    ],
    INK.brown,
    0.05,
  );
  for (const y of [0.74, 0.88]) {
    const w: Pt[] = [];
    for (const i of indices(0, 16 + 1)) w.push([-0.95 + i * 0.12, y + (i % 2 ? 0.045 : -0.045)]);
    p.line(w, INK.blue, 0.045);
  }
}

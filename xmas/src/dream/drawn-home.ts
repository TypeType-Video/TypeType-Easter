import { INK, type Pt } from "./ink";
import type { Pen } from "./pen";

export function house(p: Pen): void {
  const w: Pt[] = [
    [-0.6, -0.1],
    [0.58, -0.12],
    [0.6, 0.8],
    [-0.62, 0.78],
    [-0.6, -0.1],
  ];
  const r: Pt[] = [
    [-0.78, -0.08],
    [0, -0.78],
    [0.8, -0.1],
    [-0.78, -0.08],
  ];
  const d: Pt[] = [
    [-0.14, 0.79],
    [-0.13, 0.28],
    [0.15, 0.27],
    [0.15, 0.79],
  ];
  p.fill(w, INK.yellow, 0.07, 0.1, 0.9);
  p.poly(w, INK.orange, 0.05);
  p.fill(r, INK.red, 0.07, -0.5);
  p.poly(r, INK.red, 0.06);
  p.fill(d, INK.blue, 0.06, 1.5);
  p.poly(d, INK.blue, 0.045);
  for (const x of [-0.4, 0.38]) {
    const q: Pt[] = [
      [x - 0.13, 0.08],
      [x + 0.13, 0.07],
      [x + 0.13, 0.32],
      [x - 0.13, 0.33],
      [x - 0.13, 0.08],
    ];
    p.fill(q, INK.sky, 0.05, 0.6);
    p.poly(q, INK.blue, 0.035);
    p.line(
      [
        [x, 0.08],
        [x, 0.32],
      ],
      INK.blue,
      0.025,
    );
    p.line(
      [
        [x - 0.13, 0.2],
        [x + 0.13, 0.2],
      ],
      INK.blue,
      0.025,
    );
  }
  p.line(
    [
      [0.38, -0.46],
      [0.37, -0.8],
      [0.55, -0.8],
      [0.55, -0.3],
    ],
    INK.brown,
    0.05,
  );
  p.line(
    [
      [0.46, -0.86],
      [0.56, -0.94],
      [0.42, -0.98],
      [0.6, -1],
    ],
    INK.grey,
    0.03,
  );
}

import { INK, type Pt } from "./ink";
import { type Pen, spiky } from "./pen";

export function snowman(p: Pen): void {
  for (const [y, r] of [
    [0.48, 0.4],
    [-0.06, 0.29],
    [-0.48, 0.2],
  ] as const) {
    const q = p.ring(0, y, r, r * 0.94);
    p.fill(q, "#eaf6ff", 0.06, 0.4, 0.5);
    p.line(q, INK.sky, 0.045);
  }
  const h: Pt[] = [
    [-0.16, -0.64],
    [-0.14, -0.94],
    [0.15, -0.94],
    [0.16, -0.64],
  ];
  p.fill(h, INK.purple, 0.05, 0.1);
  p.line(
    [
      [-0.28, -0.64],
      [0.28, -0.64],
    ],
    INK.purple,
    0.06,
  );
  p.line(
    [
      [-0.2, -0.28],
      [0, -0.25],
      [0.21, -0.28],
      [0.26, 0],
    ],
    INK.red,
    0.07,
  );
  p.line(
    [
      [0, -0.46],
      [0.2, -0.42],
      [0.01, -0.4],
    ],
    INK.orange,
    0.045,
  );
  for (const x of [-0.08, 0.08])
    p.line(
      [
        [x, -0.55],
        [x, -0.53],
      ],
      INK.black,
      0.045,
    );
  for (const y of [-0.12, 0.02])
    p.line(
      [
        [0, y],
        [0.01, y],
      ],
      INK.black,
      0.05,
    );
  p.line(
    [
      [-0.28, -0.08],
      [-0.66, -0.36],
    ],
    INK.brown,
    0.04,
  );
  p.line(
    [
      [0.28, -0.08],
      [0.68, -0.3],
    ],
    INK.brown,
    0.04,
  );
}
export function fir(p: Pen): void {
  const k: Pt[] = [
    [-0.1, 0.66],
    [0.1, 0.66],
    [0.1, 0.92],
    [-0.1, 0.92],
    [-0.1, 0.66],
  ];
  p.fill(k, INK.brown, 0.05, 1.5);
  for (const [y, w, h] of [
    [0.68, 0.66, 0.5],
    [0.3, 0.5, 0.48],
    [-0.08, 0.34, 0.46],
  ] as const) {
    const t: Pt[] = [
      [-w, y],
      [0, y - h - 0.12],
      [w, y + 0.02],
      [-w, y],
    ];
    p.fill(t, INK.green, 0.065, 0.25, 0.62);
    p.poly(t, INK.green, 0.05);
  }
  for (const [x, y, c] of [
    [-0.35, 0.56, INK.red],
    [0.1, 0.5, INK.yellow],
    [0.4, 0.6, INK.pink],
    [-0.18, 0.2, INK.sky],
    [0.22, 0.14, INK.red],
    [0, -0.18, INK.orange],
  ] as const)
    p.fill(p.ring(x, y, 0.065, 0.065, 8), c, 0.045);
  const s = spiky(p, 0, -0.74, 0.2, 0.09);
  p.fill(s, INK.yellow, 0.045);
  p.poly(s, INK.orange, 0.03);
}
export function gift(p: Pen): void {
  const b: Pt[] = [
    [-0.62, -0.16],
    [0.6, -0.18],
    [0.62, 0.78],
    [-0.6, 0.78],
    [-0.62, -0.16],
  ];
  p.fill(b, INK.sky, 0.075, 0.8);
  p.poly(b, INK.blue, 0.05);
  p.line(
    [
      [0, -0.16],
      [0.01, 0.78],
    ],
    INK.red,
    0.12,
  );
  p.line(
    [
      [-0.6, 0.3],
      [0.6, 0.28],
    ],
    INK.red,
    0.12,
  );
  for (const d of [-1, 1]) {
    const l: Pt[] = [
      [0, -0.2],
      [d * 0.22, -0.6],
      [d * 0.5, -0.5],
      [d * 0.36, -0.24],
      [0, -0.2],
    ];
    p.fill(l, INK.red, 0.055, d);
    p.line(l, INK.red, 0.045);
  }
}

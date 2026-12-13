import { indices } from "../core/range";
import { someone } from "./drawn-people";
import { INK, type Pt } from "./ink";
import type { Pen } from "./pen";
import { wave } from "./sea-face";

export const kid =
  (ink: string, hair: string, skirt: boolean) =>
  (p: Pen): void => {
    someone(p, 0, 1.62, ink, hair, skirt, false);
    const neck = 0.82 - 1.62 + 1.62 * 0.34;
    for (const d of [-1, 1]) {
      p.line(
        [
          [d * 0.13, neck + 0.06],
          [d * 0.42, neck - 0.2],
          [d * 0.6, neck - 0.5],
        ],
        INK.skin,
        0.06,
      );
      for (const a of [-0.4, 0, 0.4])
        p.line(
          [
            [d * 0.6, neck - 0.5],
            [d * 0.6 + Math.sin(a + d * 0.3) * 0.1, neck - 0.6],
          ],
          INK.skin,
          0.03,
        );
    }
    const top = 0.82 - 1.62;
    const hat: Pt[] = [
      [-0.26, top + 0.05],
      [0.04, top - 0.36],
      [0.26, top + 0.06],
      [-0.26, top + 0.05],
    ];
    p.fill(hat, INK.red, 0.045, 0.8);
    p.poly(hat, INK.red, 0.035);
    p.line(
      [
        [-0.28, top + 0.06],
        [0.28, top + 0.07],
      ],
      "#f4fbff",
      0.08,
    );
    p.line(
      [
        [0.04, top - 0.36],
        [0.05, top - 0.36],
      ],
      "#f4fbff",
      0.12,
    );
  };
export function ship(p: Pen): void {
  const h: Pt[] = [
    [-0.95, -0.2],
    [-0.7, 0.36],
    [0.5, 0.42],
    [0.95, -0.3],
    [0.6, -0.12],
    [-0.6, -0.08],
    [-0.95, -0.2],
  ];
  p.fill(h, INK.brown, 0.055, 0.1, 0.62);
  p.line(h, "#5c3a22", 0.04);
  for (const i of indices(0, 4)) {
    const q = p.ring(-0.5 + i * 0.32, 0.14, 0.07, 0.07, 8);
    p.fill(q, INK.yellow, 0.04);
    p.line(q, "#5c3a22", 0.025);
  }
  p.line(
    [
      [0, -0.1],
      [0.05, -0.95],
    ],
    "#5c3a22",
    0.06,
  );
  const s: Pt[] = [
    [0.08, -0.88],
    [0.62, -0.5],
    [0.07, -0.28],
    [0.08, -0.88],
  ];
  p.fill(s, "#f4fbff", 0.05, 0.6);
  p.line(s, INK.red, 0.035);
  for (const y of [0.56, 0.72]) p.line(wave(-0.9, 0.9, y, 0.035, 14), INK.blue, 0.03);
}
export function balloon(p: Pen): void {
  const b = p.ring(0, -0.34, 0.46, 0.54, 16);
  p.fill(b, INK.red, 0.06, 0.6, 0.62);
  p.line(b, "#b8201c", 0.045);
  p.line(
    [
      [0, 0.2],
      [0.07, 0.45],
      [-0.06, 0.7],
      [0.03, 0.95],
    ],
    INK.black,
    0.02,
  );
  p.line(
    [
      [-0.2, -0.5],
      [-0.12, -0.62],
    ],
    INK.white,
    0.07,
  );
}

import { INK, type Pt } from "./ink";
import type { Pen } from "./pen";

export const wave = (x0: number, x1: number, y: number, high: number, n: number): Pt[] =>
  Array.from(
    { length: n + 1 },
    (_, i): Pt => [x0 + ((x1 - x0) * i) / n, y + (i % 2 ? high : -high)],
  );
export const eye = (p: Pen, x: number, y: number, r = 0.045): void => {
  p.fill(p.ring(x, y, r, r, 8), INK.white, r * 0.7);
  p.line(p.ring(x, y, r, r, 8), INK.black, 0.018);
  p.line(
    [
      [x, y],
      [x + 0.005, y + 0.008],
    ],
    INK.black,
    r * 0.9,
  );
};
export const smile = (p: Pen, x: number, y: number, w: number): void =>
  p.line(
    [
      [x - w, y - w * 0.35],
      [x - w * 0.4, y + w * 0.25],
      [x + w * 0.4, y + w * 0.25],
      [x + w, y - w * 0.4],
    ],
    INK.black,
    0.024,
  );

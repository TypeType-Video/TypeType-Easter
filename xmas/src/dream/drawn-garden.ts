import { indices } from "../core/range";
import { INK, type Pt } from "./ink";
import { type Pen, spiky } from "./pen";

export function sun(p: Pen): void {
  const face = p.ring(0, 0, 0.44, 0.43);
  p.fill(face, INK.yellow, 0.085, 0.5, 0.6);
  p.line(face, INK.orange, 0.055);
  p.line(p.ring(0.01, 0.01, 0.4, 0.4), INK.yellow, 0.05);
  for (const i of indices(0, 13)) {
    const a = (i / 13) * 6.283 + p.wob(0.07);
    const l = 0.74 + p.rand() * 0.16;
    const c = Math.cos(a);
    const s = Math.sin(a);
    p.line(
      [
        [c * 0.53, s * 0.53],
        [c * 0.66 + p.wob(0.03), s * 0.66 + p.wob(0.03)],
        [c * l, s * l],
      ],
      i % 3 ? INK.yellow : INK.orange,
      0.065,
    );
  }
}
export const stem = (p: Pen, top: number): void => {
  p.line(
    [
      [0.02, top],
      [-0.04, 0.4],
      [0.03, 0.92],
    ],
    INK.green,
    0.06,
  );
  const l = (d: number, y: number): void => {
    const s: Pt[] = [
      [0, y],
      [d * 0.2, y - 0.2],
      [d * 0.42, y - 0.2],
      [d * 0.25, y - 0.02],
      [0, y],
    ];
    p.fill(s, INK.lime, 0.05, 0.4);
    p.line(s, INK.green, 0.035);
  };
  l(1, 0.66);
  l(-1, 0.78);
};
export function daisy(ink: string, heart: string, n: number) {
  return (p: Pen): void => {
    stem(p, -0.05);
    for (const i of indices(0, n)) {
      const a = (i / n) * 6.283 + p.wob(0.09);
      const q = p.ring(Math.cos(a) * 0.36, -0.4 + Math.sin(a) * 0.36, 0.19, 0.19, 10);
      p.fill(q, ink, 0.055, a);
      p.line(q, ink, 0.04);
    }
    const h = p.ring(0, -0.4, 0.19, 0.18, 12);
    p.fill(h, heart, 0.055);
    p.line(h, heart, 0.04);
  };
}
export function tulip(ink: string) {
  return (p: Pen): void => {
    stem(p, -0.1);
    const t: Pt[] = [
      [-0.34, -0.78],
      [-0.36, -0.3],
      [-0.16, -0.06],
      [0.16, -0.06],
      [0.36, -0.3],
      [0.34, -0.8],
      [0.15, -0.52],
      [0, -0.84],
      [-0.17, -0.5],
      [-0.34, -0.78],
    ];
    p.fill(t, ink, 0.06, 1.2);
    p.poly(t, ink, 0.05);
  };
}
export function rainbow(p: Pen): void {
  [INK.red, INK.orange, INK.yellow, INK.lime, INK.sky, INK.purple].forEach((c, i) => {
    const r = 0.86 - i * 0.095;
    const q: Pt[] = [];
    for (const k of indices(0, 14 + 1)) {
      const a = Math.PI + (k / 14) * Math.PI;
      q.push([Math.cos(a) * r, 0.5 + Math.sin(a) * r * 1.1]);
    }
    p.line(q, c, 0.095);
  });
  for (const x of [-0.66, 0.64]) {
    const c: Pt[] = [];
    for (const k of indices(0, 22 + 1)) {
      const a = (k / 22) * 6.283;
      c.push([
        x + Math.cos(a) * 0.26 * (1 + 0.13 * Math.sin(a * 5)),
        0.54 + Math.sin(a) * 0.16 * (1 + 0.16 * Math.sin(a * 5)),
      ]);
    }
    p.fill(c, "#e8f3ff", 0.06, 0.1, 0.5);
    p.line(c, INK.sky, 0.04);
  }
}
export function star(p: Pen): void {
  const s = spiky(p, 0, 0.04, 0.82, 0.36);
  p.fill(s, INK.yellow, 0.085, 0.6, 0.6);
  p.poly(s, INK.orange, 0.06);
}
export function heart(p: Pen): void {
  const h: Pt[] = [];
  for (const i of indices(0, 26 + 1)) {
    const t = (i / 26) * 6.283;
    h.push([
      0.05 * 16 * Math.sin(t) ** 3 * 0.95,
      -0.05 * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) +
        0.02,
    ]);
  }
  p.fill(h, INK.red, 0.08, 0.8, 0.6);
  p.line(h, INK.red, 0.06);
}
export function butterfly(p: Pen): void {
  for (const d of [-1, 1]) {
    const u = p.ring(d * 0.42, -0.26, 0.34, 0.34, 12);
    const l = p.ring(d * 0.32, 0.36, 0.25, 0.26, 12);
    p.fill(u, INK.purple, 0.06, d);
    p.line(u, INK.pink, 0.055);
    p.fill(l, INK.pink, 0.06, -d);
    p.line(l, INK.purple, 0.045);
    p.fill(p.ring(d * 0.42, -0.26, 0.12, 0.12, 8), INK.yellow, 0.05);
    p.line(
      [
        [0, -0.4],
        [d * 0.1, -0.68],
        [d * 0.24, -0.78],
      ],
      INK.black,
      0.025,
    );
  }
  p.line(
    [
      [0, -0.4],
      [0.01, 0.5],
    ],
    INK.black,
    0.085,
  );
}

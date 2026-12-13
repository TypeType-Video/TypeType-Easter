import { indices } from "../core/range";
import { INK, type Pt } from "./ink";
import { type Pen, spiky } from "./pen";
import { eye, smile } from "./sea-face";

export function coral(p: Pen): void {
  const arm = (x: number, y: number, a: number, l: number, w: number, deep: number): void => {
    const u = x + Math.sin(a) * l;
    const v = y - Math.cos(a) * l;
    p.line(
      [
        [x, y],
        [(x + u) / 2 + p.wob(0.04), (y + v) / 2],
        [u, v],
      ],
      deep % 2 ? INK.pink : "#ff5a7d",
      w,
    );
    if (deep)
      for (const d of [-0.6, 0.12, 0.7])
        arm(u, v, a + d + p.wob(0.2), l * 0.72, w * 0.72, deep - 1);
  };
  arm(0, 0.95, 0, 0.5, 0.14, 3);
}
export function weed(p: Pen): void {
  for (const [x, h, c] of [
    [-0.5, 1.4, INK.green],
    [-0.16, 1.85, INK.lime],
    [0.18, 1.6, INK.green],
    [0.5, 1.2, "#1f9a7a"],
  ] as const) {
    const l: Pt[] = [];
    const r: Pt[] = [];
    for (const i of indices(0, 8 + 1)) {
      const t = i / 8;
      const s = Math.sin(t * 7 + x * 5) * 0.09;
      const w = 0.1 * (1 - t) + 0.02;
      l.push([x + s - w, 0.95 - t * h]);
      r.unshift([x + s + w, 0.95 - t * h]);
    }
    const b = [...l, ...r];
    p.fill(b, c, 0.045, 1.3, 0.7);
    p.line(b, "#1f7a34", 0.026);
  }
}
export function starfish(p: Pen): void {
  const s = spiky(p, 0, 0, 0.8, 0.36);
  p.fill(s, INK.orange, 0.07, 0.4, 0.62);
  p.line(s, "#d9601a", 0.05);
  eye(p, -0.12, -0.06);
  eye(p, 0.12, -0.06);
  smile(p, 0, 0.1, 0.1);
  for (const i of indices(0, 5)) {
    const a = -1.57 + i * 1.2566;
    p.line(
      [
        [Math.cos(a) * 0.5, Math.sin(a) * 0.5],
        [Math.cos(a) * 0.52, Math.sin(a) * 0.52],
      ],
      INK.yellow,
      0.08,
    );
  }
}
export function shell(p: Pen): void {
  const b: Pt[] = [[0, 0.6]];
  for (const i of indices(0, 10 + 1)) {
    const a = Math.PI * (1.08 + (i / 10) * 0.84);
    b.push([Math.cos(a) * 0.74 * (i % 2 ? 1.05 : 0.95), 0.36 + Math.sin(a) * 0.86]);
  }
  b.push([0, 0.6]);
  p.fill(b, INK.pink, 0.06, 1.4, 0.66);
  p.line(b, "#d8407f", 0.045);
  for (const at = { i: 1 }; at.i < 9; at.i += 2) {
    const q = b[at.i + 1];
    if (q)
      p.line(
        [
          [0, 0.56],
          [q[0] * 0.92, q[1] * 0.92 + 0.04],
        ],
        "#d8407f",
        0.026,
      );
  }
}
export function bubble(p: Pen): void {
  const r = p.ring(0, 0, 0.62, 0.62, 18, 3);
  p.line(r, INK.sky, 0.055);
  p.line(
    [
      [-0.36, -0.1],
      [-0.28, -0.32],
      [-0.1, -0.4],
    ],
    INK.white,
    0.07,
  );
}

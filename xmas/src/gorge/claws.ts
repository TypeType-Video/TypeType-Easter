import { indices, rangeTo } from "../core/range";
import type { Paint } from "../duel/paint";
import { type Cut, cut } from "./cuts";
import { hash } from "./hash";
import { BLOOD, K } from "./metal";
import { pick } from "./pick";

const disc = (p: Paint, x: number, y: number, r: number, s: readonly string[]): void => {
  p.ellipse(x, y, r, r, K);
  p.ellipse(x, y, r - 1, r - 1, s[1] ?? K);
  p.ellipse(x - r * 0.12, y - r * 0.12, r * 0.78, r * 0.78, s[2] ?? K);
  p.ellipse(x - r * 0.25, y - r * 0.25, r * 0.48, r * 0.48, s[3] ?? K);
  p.ellipse(x, y, r * 0.38, r * 0.38, K);
  p.ellipse(x, y, r * 0.24, r * 0.24, s[2] ?? K);
  for (const i of indices(0, 6)) {
    const a = i * 1.047 + 0.3;
    p.px(x + Math.cos(a) * r * 0.68, y + Math.sin(a) * r * 0.68, K);
  }
};
export const hub = (r: number, s: readonly string[], px: number): Cut =>
  cut(Math.ceil(r) * 2 + 4, (p, c) => disc(p, c, c, r, s), false, px);
function claw(open: number, u: number, s: readonly string[], px: number, gore: number): Cut {
  return cut(
    Math.ceil(u * 2.5) * 2,
    (p, c) => {
      const by = c + u * 0.55;
      for (const m of [-1, 1]) {
        const a0 = 0.35 + open * 0.75;
        const kx = c + m * Math.sin(a0) * u;
        const ky = by - Math.cos(a0) * u;
        const a1 = -0.28 + open * 0.2;
        const tx = kx - m * Math.sin(-a1 + 0.35) * u * 0.95;
        const ty = ky - Math.cos(a1 - 0.35) * u * 0.95;
        const n = 16;
        const limb = (
          x0: number,
          y0: number,
          x1: number,
          y1: number,
          w0: number,
          w1: number,
        ): void => {
          for (const [grow, ink] of [
            [1, 0],
            [0, 1],
          ] as const)
            for (const i of rangeTo(0, n * 2)) {
              const k = i / (n * 2);
              const x = x0 + (x1 - x0) * k;
              const y = y0 + (y1 - y0) * k;
              const w = w0 + (w1 - w0) * k + grow;
              if (!ink) p.ellipse(x, y, w, w, K);
              else {
                p.ellipse(x, y, w, w, s[2] ?? K);
                p.ellipse(x - w * 0.3, y - w * 0.2, w * 0.45, w * 0.45, s[3] ?? K);
              }
            }
        };
        limb(c + m * u * 0.2, by - u * 0.1, kx, ky, u * 0.2, u * 0.17);
        limb(kx, ky, tx, ty, u * 0.17, u * 0.05);
        for (const i of indices(1, 5)) {
          const k = i / 5;
          const x = kx + (tx - kx) * k - m * u * 0.16;
          const y = ky + (ty - ky) * k;
          p.rect(x - 1, y, 2, Math.max(1, u * 0.09), K);
          p.rect(x - (m > 0 ? 1 : 0), y, 1, Math.max(1, u * 0.07), s[4] ?? K);
        }
        disc(p, kx, ky, u * 0.2, s);
        for (const i of indices(0, gore)) {
          const k = 0.3 + 0.7 * hash(i * 3 + m);
          const h = hash(i * 5 + m + 2);
          p.rect(
            kx + (tx - kx) * k + (h - 0.5) * u * 0.2,
            ky + (ty - ky) * k,
            1 + Math.floor(h * 2),
            1 + Math.floor(h * 3),
            BLOOD[i % 3] ?? K,
          );
        }
      }
      disc(p, c, by, u * 0.42, s);
    },
    false,
    px,
  );
}
const STEPS = 5;
export const claws = (u: number, s: readonly string[], px: number, gore: number): Cut[] =>
  Array.from({ length: STEPS }, (_, i) => claw(i / (STEPS - 1), u, s, px, gore));
export const jaw = (l: readonly Cut[], open: number): Cut =>
  pick(l, Math.max(0, Math.min(STEPS - 1, Math.round(open * (STEPS - 1)))));

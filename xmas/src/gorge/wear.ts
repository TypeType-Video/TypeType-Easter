import { indices } from "../core/range";
import type { Paint } from "../duel/paint";
import { INK } from "./brush";
import { hash } from "./hash";

export function finish(p: Paint, size: number, seed: number, blood: number, dirt = 24): void {
  const src = p.g.getImageData(0, 0, size, size);
  const solid = (x: number, y: number): boolean =>
    x >= 0 && y >= 0 && x < size && y < size && (src.data[(y * size + x) * 4 + 3] ?? 0) > 100;
  for (const y of indices(0, size))
    for (const x of indices(0, size))
      if (
        !solid(x, y) &&
        (solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1))
      )
        p.px(x, y, INK);
  p.g.globalCompositeOperation = "source-atop";
  for (const i of indices(0, dirt)) {
    const x = size * (0.15 + 0.7 * hash(seed + i * 2.1));
    const y = size * (0.15 + 0.7 * hash(seed + i * 5.3));
    p.rect(
      x,
      y,
      1 + Math.floor(hash(i + seed) * 2),
      1,
      i % 3 ? "rgba(20,12,10,.35)" : "rgba(255,255,255,.28)",
    );
  }
  for (const i of indices(0, blood)) {
    const a = hash(seed + i * 9.1);
    const b = hash(seed + i * 4.7);
    const x = size * (0.25 + 0.5 * a);
    const y = size * (0.22 + 0.45 * b);
    const r = 1 + 3 * hash(i + seed * 2);
    p.ellipse(x, y, r, r * 0.8, "#6d0c18");
    p.ellipse(x - 0.5, y - 0.5, r * 0.6, r * 0.5, "#a51b2c");
    p.rect(x, y, 1, 3 + 9 * hash(i + seed), "#7a1020");
    p.px(x - 1, y - 1, "#e0566a");
  }
  p.g.globalCompositeOperation = "source-over";
}

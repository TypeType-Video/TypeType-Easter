import { seeded } from "../core/random";
import { indices } from "../core/range";

export type Pt = [number, number];
export const INK = {
  yellow: "#ffd21f",
  orange: "#ff8a1f",
  red: "#ee3b34",
  pink: "#ff6fae",
  purple: "#8d55d8",
  blue: "#2f7de8",
  sky: "#58b9f4",
  green: "#36a64a",
  lime: "#8fd032",
  brown: "#8d5a35",
  black: "#3a3640",
  white: "#fffdf6",
  grey: "#7d7d86",
  skin: "#f6b58c",
} as const;
const grains = new Map<string, HTMLCanvasElement>();
export function grain(strength: number): HTMLCanvasElement {
  const key = strength.toFixed(2);
  const known = grains.get(key);
  if (known) return known;
  const size = 512;
  const c = document.createElement("canvas");
  const rand = seeded(91);
  c.width = size;
  c.height = size;
  const g = c.getContext("2d");
  if (!g) return c;
  const octave = (n: number): Float32Array => {
    const cells = new Float32Array(n * n).map(() => rand());
    const out = new Float32Array(size * size);
    for (const y of indices(0, size))
      for (const x of indices(0, size)) {
        const u = (x / size) * n;
        const v = (y / size) * n;
        const i = Math.floor(u);
        const j = Math.floor(v);
        const a = u - i;
        const b = v - j;
        const at = (p: number, q: number): number => cells[(q % n) * n + (p % n)] ?? 0;
        out[y * size + x] =
          (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) +
          (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b;
      }
    return out;
  };
  const a = octave(256);
  const b = octave(128);
  const d = octave(40);
  const img = g.createImageData(size, size);
  for (const i of indices(0, size * size)) {
    const v = (a[i] ?? 0) * 0.45 + (b[i] ?? 0) * 0.38 + (d[i] ?? 0) * 0.17;
    img.data[i * 4 + 3] = Math.max(0, Math.min(1, (v - (0.62 - strength * 0.2)) * 7)) * 235;
  }
  g.putImageData(img, 0, 0);
  grains.set(key, c);
  return c;
}

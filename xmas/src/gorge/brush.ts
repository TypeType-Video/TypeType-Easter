import { indices, rangeTo } from "../core/range";
import type { Paint } from "../duel/paint";

export type Ramp = readonly string[];
export const INK = "#0c0a0f";
export const STEEL: Ramp = ["#20252d", "#3c4550", "#646f7b", "#929da8", "#c2cbd3", "#f1f6fa"];
export const GLASS: Ramp = ["#16323a", "#2d5a66", "#5b93a0", "#95c6cf", "#cfeaee", "#ffffff"];
export const AMBER: Ramp = ["#1f0d06", "#3d1b0a", "#683010", "#964d1c", "#c9803a", "#ffd9a0"];
export const BAG: Ramp = ["#3a050d", "#610a17", "#8f1323", "#bd2438", "#e3566a", "#ffb9c0"];
export const CASE: Ramp = ["#17191c", "#2b3034", "#454c4f", "#666e6d", "#8d958f", "#c4cabd"];
export const CLOTH: Ramp = ["#143142", "#1f4a60", "#2f6a86", "#4a8fae", "#79b7d0", "#b7e0ee"];
export const LINEN: Ramp = ["#7d7a78", "#a39f99", "#c5c0b6", "#dfdacd", "#f1ede2", "#ffffff"];
export const GREEN: Ramp = ["#063018", "#0c5a2a", "#18913f", "#35c95e", "#8ff5a0", "#e6ffe6"];
export const FIRE: Ramp = ["#8a3208", "#c4580d", "#ee8d1c", "#ffc23e", "#ffe88a", "#fffbe6"];
export const tone = (r: Ramp, v: number, x: number, y: number): string =>
  r[Math.max(0, Math.min(5, Math.floor(v * 6 + ((x + y) % 2 ? 0.25 : -0.25))))] ?? INK;
export const bar = (
  p: Paint,
  x: number,
  y: number,
  w: number,
  h: number,
  r: Ramp,
  lying = false,
  lift = 0,
): void => {
  for (const j of indices(0, h))
    for (const i of indices(0, w)) {
      const u = lying ? (j + 0.5) / h : (i + 0.5) / w;
      p.px(
        x + i,
        y + j,
        tone(
          r,
          0.28 +
            0.62 * Math.exp(-(((u - 0.3) / 0.2) ** 2)) +
            0.16 * Math.exp(-(((u - 0.93) / 0.07) ** 2)) -
            0.25 * Math.max(0, u - 0.6) +
            lift,
          x + i,
          y + j,
        ),
      );
    }
};
export const ball = (
  p: Paint,
  x: number,
  y: number,
  rx: number,
  ry: number,
  r: Ramp,
  lift = 0,
): void => {
  for (const j of rangeTo(-Math.ceil(ry), ry))
    for (const i of rangeTo(-Math.ceil(rx), rx)) {
      const u = i / rx;
      const v = j / ry;
      const d = u * u + v * v;
      if (d > 0.985) continue;
      const z = Math.sqrt(1 - d);
      p.px(
        x + i,
        y + j,
        tone(r, 0.12 + 0.75 * Math.max(0, -0.5 * u - 0.6 * v + 0.62 * z) + lift, x + i, y + j),
      );
    }
};
const FONT: Record<string, string> = {
  "1": "010110010010111",
  "3": "111001011001111",
  "6": "111100111101111",
  E: "111100110100111",
  T: "111010010010010",
  H: "101101111101101",
  R: "110101110101101",
  O: "111101101101111",
  "-": "000000111000000",
  "0": "111101101101111",
};
export const text = (p: Paint, x: number, y: number, s: string, col: string): void => {
  [...s].forEach((c, n) => {
    [...(FONT[c] ?? "")].forEach((b, i) => {
      if (b === "1") p.px(x + n * 4 + (i % 3), y + Math.floor(i / 3), col);
    });
  });
};
export type Draw = (p: Paint, c: number, frame: number) => void;

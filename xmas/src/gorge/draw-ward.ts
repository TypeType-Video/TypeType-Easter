import { indices, range, rangeTo } from "../core/range";
import { AMBER, ball, bar, CLOTH, type Draw, INK, LINEN, STEEL, text, tone } from "./brush";

export const tray: Draw = (p, c) => {
  const w = 20;
  const h = 14;
  for (const j of rangeTo(-h, h))
    for (const i of rangeTo(-w, w)) {
      const e = Math.min(w - Math.abs(i), h - Math.abs(j));
      if (e < 0 || w - Math.abs(i) + (h - Math.abs(j)) < 4) continue;
      const v =
        e < 1
          ? 0.7
          : e < 3
            ? i + j < 0
              ? 0.95
              : 0.35
            : e < 4
              ? 0.14
              : 0.46 + 0.1 * Math.sin(i * 0.5 + j * 0.3) + (Math.abs(i + j + 8) < 3 ? 0.22 : 0);
      p.px(c + i, c + j, tone(STEEL, v, i + 40, j + 40));
    }
  const tool = (x: number, y: number, x1: number, y1: number): void => {
    p.line(x + 1, y + 1, x1 + 1, y1 + 1, "#20252d", 2);
    p.line(x, y, x1, y1, "#c2cbd3", 2);
    p.line(x, y, x1, y1, "#f1f6fa", 1);
  };
  tool(c - 14, c - 8, c - 2, c + 6);
  tool(c - 2, c - 8, c - 13, c + 5);
  for (const x of [-14, -1]) {
    p.ellipse(c + x, c + 7, 3, 2.5, "#f1f6fa");
    p.ellipse(c + x, c + 7, 1.5, 1, "#3c4550");
  }
  p.ellipse(c - 8, c - 1, 1, 1, INK);
  tool(c + 3, c - 9, c + 3, c + 8);
  tool(c + 6, c - 9, c + 4, c + 8);
  p.rect(c + 9, c - 7, 9, 10, "#a39f99");
  p.rect(c + 8, c - 8, 9, 10, "#f1ede2");
  for (const i of indices(0, 4)) p.rect(c + 8, c - 7 + i * 3, 9, 1, "#c5c0b6");
  p.ellipse(c + 12, c - 3, 3.5, 3, "#8f1323");
  p.ellipse(c + 12, c - 3, 2, 1.5, "#bd2438");
  p.ellipse(c + 12, c + 7, 3, 2, "#646f7b");
  p.ellipse(c + 12, c + 6.5, 2, 1, "#c2cbd3");
};
export const bottle: Draw = (p, c) => {
  bar(p, c - 5, c - 21, 11, 5, STEEL, false, 0.05);
  p.rect(c - 5, c - 18, 11, 1, "#3c4550");
  p.rect(c - 2, c - 22, 5, 1, "#bd2438");
  bar(p, c - 4, c - 16, 9, 3, AMBER, false, 0.1);
  for (const i of indices(0, 5)) bar(p, c - 5 - i, c - 13 + i, 11 + i * 2, 1, AMBER, false, 0.12);
  bar(p, c - 10, c - 8, 21, 27, AMBER);
  bar(p, c - 9, c + 19, 19, 2, AMBER, false, -0.1);
  for (const j of indices(0, 16))
    for (const i of indices(0, 21)) {
      if (j > 13 && i > 17 && i + j > 33) continue;
      p.px(c - 10 + i, c - 4 + j, tone(LINEN, 0.75 - Math.abs(i - 7) * 0.028, i, j));
    }
  p.rect(c - 10, c - 4, 21, 1, "#8f1323");
  p.rect(c - 10, c + 11, 18, 1, "#8f1323");
  text(p, c - 9, c - 1, "ETHER", "#3a050d");
  p.ellipse(c, c + 8, 2.5, 2, "#17191c");
  p.px(c - 1, c + 8, "#f1ede2");
  p.px(c + 1, c + 8, "#f1ede2");
  p.rect(c - 1, c + 10, 3, 1, "#17191c");
  p.rect(c - 8, c - 7, 1, 3, "#ffd9a0");
  p.rect(c - 8, c + 13, 1, 5, "#ffd9a0");
};
export const bed =
  (half: number): Draw =>
  (p, c) => {
    const l = half;
    const w = 14;
    for (const x of [-1, 1])
      for (const y of [-1, 1]) {
        p.ellipse(c + x * (l - 7), c + y * (w + 2), 4, 2.5, "#17191c");
        p.ellipse(c + x * (l - 7), c + y * (w + 2), 2, 1, "#8d958f");
      }
    bar(p, c - l, c - w, l * 2, 4, STEEL, true);
    bar(p, c - l, c + w - 3, l * 2, 4, STEEL, true);
    bar(p, c - l, c - w, 4, w * 2, STEEL);
    bar(p, c + l - 4, c - w, 4, w * 2, STEEL);
    const x0 = -l + 5;
    const x1 = l - 5;
    for (const i of range(x0, x1))
      for (const j of rangeTo(-10, 10)) {
        const e = Math.min(i - x0, x1 - 1 - i, 10 - Math.abs(j));
        p.px(c + i, c + j, tone(LINEN, e < 1 ? 0.3 : 0.72 - j * 0.012, i + 200, j + 40));
      }
    ball(p, c + x0 + 11, c, 9, 8, LINEN, 0.12);
    p.ellipse(c + x0 + 12, c + 1, 4, 3.5, "#c5c0b6");
    p.ellipse(c + x0 + 11, c, 3, 2.5, "#dfdacd");
    const s0 = x0 + 24;
    for (const i of range(s0, x1))
      for (const j of rangeTo(-11, 11)) {
        const wave = Math.sin(i * 0.21 + j * 0.13) + 0.6 * Math.sin(i * 0.09 - j * 0.33 + 2);
        if (i < s0 + 2 + Math.sin(j * 0.6)) continue;
        p.px(
          c + i,
          c + j,
          tone(i < s0 + 7 ? LINEN : CLOTH, 0.5 + 0.17 * wave - 0.016 * j, i + 200, j + 40),
        );
      }
    for (const k of [0.42, 0.74]) {
      const x = Math.round(s0 + (x1 - s0) * k);
      bar(p, c + x, c - w, 5, w * 2, AMBER);
      p.rect(c + x - 1, c - 3, 7, 6, "#c2cbd3");
      p.rect(c + x + 1, c - 1, 3, 2, "#20252d");
    }
    p.ellipse(c + s0 + 12, c - 2, 6, 5, "#610a17");
    p.ellipse(c + s0 + 11, c - 3, 4, 3, "#8f1323");
    p.ellipse(c + s0 + 18, c + 4, 2, 1.5, "#610a17");
  };

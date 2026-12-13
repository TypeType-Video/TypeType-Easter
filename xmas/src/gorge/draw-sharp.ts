import { indices, rangeTo } from "../core/range";
import { ball, bar, CASE, type Draw, FIRE, GLASS, GREEN, INK, LINEN, STEEL } from "./brush";

export const bulb: Draw = (p, c, f) => {
  const y = c - 5;
  ball(p, c, y, 14, 14, FIRE, 0.12);
  for (const i of indices(0, 7))
    bar(
      p,
      c - 8 + Math.floor(i * 0.5),
      y + 11 + i,
      17 - Math.floor(i * 0.5) * 2,
      1,
      FIRE,
      false,
      -0.1,
    );
  p.ellipse(c, y, 8, 8, "#ffe88a");
  p.ellipse(c, y, 5.5, 5.5, "#fffbe6");
  for (const s of [-1, 1]) p.line(c + s * 4, y + 12, c + s * 5, y + 1, "#8a3208", 1);
  for (const i of rangeTo(-5, 5)) p.px(c + i, y + ((i + f) % 2 ? -1 : 1), "#c4580d");
  for (const i of indices(0, 9)) p.px(c - 11 + Math.floor(i * i * 0.09), y - 1 - i, "#ffffff");
  p.rect(c - 10, y - 4, 2, 4, "#ffffff");
  p.ellipse(c + 8, y + 7, 1.5, 1, "#fffbe6");
  for (const i of indices(0, 4)) {
    bar(p, c - 6, y + 18 + i * 2, 13, 1, STEEL, false, 0.1);
    bar(p, c - 5, y + 19 + i * 2, 11, 1, STEEL, false, -0.22);
  }
  bar(p, c - 3, y + 26, 7, 2, CASE);
  p.rect(c - 1, y + 28, 3, 1, "#c2cbd3");
};
export const scalpel: Draw = (p, c) => {
  bar(p, c - 2, c + 1, 5, 22, STEEL, false, 0.04);
  for (const i of indices(0, 9)) p.rect(c - 2, c + 6 + i * 1, 5, 1, i % 2 ? "#3c4550" : "#c2cbd3");
  bar(p, c - 3, c + 22, 7, 3, STEEL);
  bar(p, c - 3, c - 2, 7, 4, STEEL, false, 0.12);
  for (const i of indices(0, 22)) {
    const k = i / 22;
    const w = Math.round(1 + 6 * Math.sqrt(k));
    const x = c + 3 - w;
    for (const q of indices(0, w))
      p.px(
        x + q,
        c - 24 + i,
        q === 0
          ? "#ffffff"
          : q === 1
            ? "#cfe4ff"
            : q < w - 1
              ? (q + i) % 4
                ? "#8fb2dd"
                : "#a9c8ec"
              : "#41608c",
      );
  }
  p.rect(c, c - 8, 1, 6, "#20252d");
  for (const i of indices(0, 9))
    p.px(c + 2 - Math.floor(i * 0.4), c - 22 + i, i % 3 ? "#a51b2c" : "#e0566a");
};
export const syringe: Draw = (p, c, f) => {
  p.rect(c, c - 25, 1, 11, "#f1f6fa");
  p.px(c + 1, c - 17, "#646f7b");
  p.ellipse(c, c - 26, 1, 1, "#8ff5a0");
  bar(p, c - 2, c - 15, 5, 4, STEEL);
  bar(p, c - 4, c - 12, 9, 2, LINEN);
  bar(p, c - 7, c - 10, 15, 24, GLASS, false, 0.05);
  bar(p, c - 5, c - 8, 11, 14, GREEN, false, 0.04);
  p.rect(c - 5, c + 5, 11, 1, "#8ff5a0");
  for (const i of indices(0, 4)) {
    const y = c + 4 - ((i * 5 + f * 2) % 12);
    p.px(c - 3 + ((i * 3) % 7), y, "#e6ffe6");
  }
  bar(p, c - 5, c + 7, 11, 4, CASE);
  p.rect(c - 5, c + 8, 11, 1, INK);
  for (const i of indices(0, 8))
    p.rect(c + (i % 2 ? 4 : 2), c - 8 + i * 2.6, i % 2 ? 3 : 5, 1, "#16323a");
  p.rect(c - 5, c - 9, 1, 21, "#ffffff");
  bar(p, c - 10, c + 13, 21, 3, STEEL, true);
  bar(p, c - 2, c + 11, 5, 11, STEEL);
  bar(p, c - 6, c + 21, 13, 3, STEEL, true, 0.08);
};

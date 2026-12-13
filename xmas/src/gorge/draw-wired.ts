import { indices, range, rangeTo } from "../core/range";
import { BAG, ball, bar, CASE, type Draw, GLASS, INK, STEEL, text, tone } from "./brush";

const BEATS = [0, 0, 0, 0, 1, 2, 0, -2, -9, 7, 2, 0, 0, 1, 2, 2, 1, 0, 0, 0, 0, 0, 0, 0];
export const monitor: Draw = (p, c, f) => {
  for (const j of rangeTo(-16, 15))
    for (const i of rangeTo(-20, 20)) {
      if (Math.abs(i) + Math.abs(j) > 33) continue;
      p.px(
        c + i,
        c + j,
        tone(
          CASE,
          0.62 -
            0.014 * (i + j) +
            (j === -16 || i === -20 ? 0.3 : 0) -
            (j > 13 || i > 18 ? 0.3 : 0),
          i + 40,
          j + 40,
        ),
      );
    }
  bar(p, c - 8, c - 20, 17, 3, CASE, true);
  p.rect(c - 8, c - 18, 2, 3, "#454c4f");
  p.rect(c + 7, c - 18, 2, 3, "#454c4f");
  p.rect(c - 17, c - 13, 27, 21, INK);
  for (const j of indices(0, 19))
    for (const i of indices(0, 25)) {
      if ((i === 0 || i === 24) && (j === 0 || j === 18)) continue;
      p.px(
        c - 16 + i,
        c - 12 + j,
        j % 2 ? "#04180c" : i % 6 === 0 || j % 6 === 0 ? "#0a3a1c" : "#062812",
      );
    }
  for (const i of indices(0, 24)) {
    const y = BEATS[(i + f * 6) % 24] ?? 0;
    const n = BEATS[(i + 1 + f * 6) % 24] ?? 0;
    const a = Math.min(y, n);
    const b = Math.max(y, n);
    const old = (i + 24 - ((f * 6) % 24)) % 24 > 18;
    for (const q of rangeTo(a, b))
      p.px(c - 16 + i, c - 1 + Math.max(-9, Math.min(6, q)), old ? "#18913f" : "#8ff5a0");
  }
  text(p, c - 3, c - 11, "136", "#35c95e");
  p.line(c - 15, c - 11, c - 12, c - 11, "#cfeaee", 1);
  p.line(c + 9, c - 12, c + 3, c - 3, "#5b93a0", 1);
  p.line(c + 3, c - 3, c + 6, c + 3, "#2d5a66", 1);
  for (const i of indices(0, 3)) {
    ball(p, c + 14, c - 10 + i * 7, 2.6, 2.6, i ? STEEL : BAG, 0.15);
    p.px(c + 14, c - 12 + i * 7, "#ffffff");
  }
  for (const i of indices(0, 6))
    p.rect(c - 16 + i * 3, c + 10, 2, 3, i === f % 6 ? "#ffc23e" : "#17191c");
  for (const i of indices(0, 4)) p.rect(c + 4, c + 10 + i, 12, 1, i % 2 ? "#17191c" : "#8d958f");
  for (const x of [-17, 14]) p.rect(c + x, c + 15, 4, 3, "#17191c");
};
export const drip: Draw = (p, c, f) => {
  for (const j of rangeTo(-19, 12)) {
    const w = j < -15 ? 8 : j > 8 ? 11 - (j - 8) * 1.8 : 11;
    for (const i of rangeTo(-Math.round(w), w)) {
      const u = (i / w + 1) / 2;
      const full = j > -10 + Math.sin(i * 0.5 + f * 1.6) * 1.2;
      const edge = Math.abs(i) > w - 1.5 || j === -19;
      p.px(
        c + i,
        c + j,
        edge
          ? tone(GLASS, 0.7, i + 40, j + 40)
          : tone(
              full ? BAG : GLASS,
              0.3 +
                0.55 * Math.exp(-(((u - 0.27) / 0.16) ** 2)) -
                0.15 * Math.max(0, u - 0.6) +
                (full ? 0.06 : 0.12),
              i + 40,
              j + 40,
            ),
      );
    }
  }
  p.ellipse(c, c - 16, 2.5, 1.5, INK);
  for (const i of range(-9, 10))
    p.px(c + i, c - 9 + Math.round(Math.sin(i * 0.5 + f * 1.6)), "#ffb9c0");
  p.rect(c - 7, c - 6, 14, 11, "#c5c0b6");
  p.rect(c - 7, c - 7, 14, 11, "#f1ede2");
  text(p, c - 4, c - 5, "O-", "#8f1323");
  for (const i of indices(0, 3)) p.rect(c - 5, c + i * 2, 10 - i * 3, 1, "#7d7a78");
  bar(p, c - 2, c + 12, 5, 6, GLASS);
  p.rect(c - 1, c + 15, 3, 3, "#bd2438");
  for (const i of indices(0, 12)) {
    const x = c + Math.round(Math.sin(i * 0.55 + f * 0.8) * (i * 0.35));
    p.rect(x - 1, c + 18 + i, 3, 1, i % 3 ? "#8f1323" : "#e3566a");
  }
};

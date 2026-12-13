import { range, rangeTo } from "../core/range";
import { C, type Paint } from "../duel/paint";

export function eye(
  p: Paint,
  cx: number,
  cy: number,
  look: { x: number; y: number },
  close: number,
  wide: boolean,
): void {
  p.ellipse(cx, cy, 8, 7, "#f2ece0");
  for (const [dx, dy] of [
    [-7, -1],
    [-6, 2],
    [6, -2],
    [7, 1],
    [-5, -3],
    [5, 3],
  ] as const)
    p.px(cx + dx, cy + dy, "#c0394f");
  const ix = cx + Math.max(-3, Math.min(3, look.x * 3));
  const iy = cy + Math.max(-2, Math.min(2, look.y * 2));
  p.ellipse(ix, iy, 3, 3, "#d8c070");
  p.ellipse(ix, iy, wide ? 2 : 1, wide ? 2 : 1, C.k);
  p.px(ix - 1, iy - 2, "#ffffff");
  if (close <= 0) return;
  const top = -7 + close * 9.5;
  const bottom = 7 - close * 4.5;
  for (const y of rangeTo(-7, 7)) {
    if (y > top && y < bottom) continue;
    const half = Math.floor(8 * Math.sqrt(Math.max(0, 1.05 - (y * y) / 49))) + 1;
    const edge = Math.abs(y - top) < 1 || Math.abs(y - bottom) < 1;
    p.rect(cx - half, cy + y, half * 2 + 1, 1, edge ? "#2a2f36" : y < 0 ? "#9aa4ae" : "#7a848e");
  }
}

export function blinkAt(t: number): number {
  const k = (t * 1000) % 4100;
  const one = (m: number): number =>
    m < 0 ? 0 : m < 90 ? (m / 90) ** 2 : m < 140 ? 1 : m < 310 ? 1 - ((m - 140) / 170) ** 0.7 : 0;
  return Math.max(one(k), Math.floor(t / 4.1) % 3 === 1 ? one(k - 380) : 0);
}

const TEETH = range(0, 21).map((n) => ({
  i: -30 + n * 3,
  h: 3 + ((n * 7) % 3),
  gap: n === 6 || n === 15,
  tint: (n * 3) % 4 === 0,
  low: (n * 5) % 4 === 0,
}));

function curve(i: number): number {
  return Math.round((i * i) / 110);
}

const DARK = { lip: "#5a1520", deep: "#120406" };
export const RAW = { lip: "#b03046", deep: "#3d0912" };

export function mouth(
  p: Paint,
  x: number,
  y: number,
  stare: number,
  open: number,
  { lip, deep } = DARK,
): void {
  const w = Math.round(12 + stare * 18);
  const jaw = Math.round(open);
  for (const i of rangeTo(-w, w)) {
    const upper = y + 9 - curve(i);
    const lower = upper + 5 + jaw - (Math.abs(i) > w - 3 ? 2 : 0);
    p.rect(x + i, upper - 1, 1, 1, lip);
    p.rect(x + i, upper, 1, lower - upper, deep);
    p.rect(x + i, lower, 1, 1, lip);
  }
  for (const tooth of TEETH) {
    if (Math.abs(tooth.i) > w - 3) continue;
    const upper = y + 9 - curve(tooth.i);
    const lower = upper + 5 + jaw;
    if (!tooth.gap) p.rect(x + tooth.i, upper, 2, tooth.h - 1, tooth.tint ? "#d8cbb0" : "#efe6d2");
    p.rect(x + tooth.i + 1, lower - 2, 2, tooth.low ? 1 : 2, tooth.tint ? "#efe6d2" : "#d8cbb0");
  }
}

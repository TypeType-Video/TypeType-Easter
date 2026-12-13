import { indices } from "../core/range";
import { C, type Paint, tube } from "./paint";

const R = 17;
const BULBS = 6;
const ROOT = { x: 150, y: -8 } as const;

export type Little = {
  readonly x: number;
  readonly y: number;
  readonly look: number;
  readonly lid: number;
  readonly open: number;
  readonly hand: { readonly x: number; readonly y: number; readonly grip: number };
};

function claw(p: Paint, from: readonly [number, number], { x, y, grip }: Little["hand"]): void {
  const elbow = [from[0] + 13, (from[1] + y) / 2 + 5] as const;
  tube(p, [from, elbow, [x, y - 5]], 5);
  p.ellipse(elbow[0], elbow[1], 3, 3, C.w);
  p.ellipse(elbow[0], elbow[1], 1, 1, C.k);
  const wide = 3 + 3 * (1 - grip);
  for (const side of [-1, 1]) {
    p.line(x, y - 4, x + side * wide, y, C.w, 2);
    p.line(x + side * wide, y, x + side * (wide - 2), y + 4, C.w, 2);
  }
  p.ellipse(x, y - 5, 3, 3, C.w);
  p.ellipse(x, y - 5, 1, 1, C.k);
}

export function drawLittle(p: Paint, { x, y, look, lid, open, hand }: Little): void {
  const bend = [(x + ROOT.x) / 2 - 16, y * 0.42] as const;
  tube(p, [[ROOT.x, ROOT.y], bend, [x - 6, y - R + 2]], 5);
  p.ellipse(bend[0], bend[1], 4, 4, C.w);
  p.ellipse(bend[0], bend[1], 2, 2, C.k);
  p.ellipse(x, y, R + 2, R + 2, C.k);
  p.ellipse(x, y, R, R, C.w);
  p.ellipse(x, y, R - 2, R - 2, C.k);
  p.ellipse(x, y, R - 3, R - 3, C.w);
  for (const i of indices(0, BULBS)) {
    const way = (i / BULBS) * Math.PI * 2 + 0.52;
    const at = [x + Math.cos(way) * R, y + Math.sin(way) * R] as const;
    p.ellipse(at[0], at[1], 3, 3, C.k);
    p.ellipse(at[0], at[1], 2, 2, C.w);
  }
  p.ellipse(x, y - 3, 9, 8, C.k);
  p.ellipse(x, y - 3 + look * 4, 3, 3, C.w);
  p.px(x, y - 3 + look * 4, C.k);
  const drop = Math.round(17 * lid);
  if (drop > 0) {
    p.rect(x - 10, y - 12, 21, drop, C.w);
    p.rect(x - 8, y - 12 + drop, 17, 1, C.k);
  }
  for (const i of indices(0, 9)) {
    const side = i - 4;
    const rise = side * side > 8 ? 1 : 0;
    p.rect(x + side, y + 8 - rise, 1, 1 + Math.round(open * (1 - rise * 0.6)), C.k);
  }
  claw(p, [x + R - 1, y + 5], hand);
}

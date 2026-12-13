import { C, type Paint, tube } from "./paint";

export type Hand = { x: number; y: number; open: number; turn: number };

const SHOULDER = { x: 108, y: -8 } as const;

export function drawHand(p: Paint, hand: Hand, side: -1 | 1): void {
  const { x, y, open, turn } = hand;
  const root = [192 + side * SHOULDER.x, SHOULDER.y] as const;
  const out = Math.max(10, 78 - Math.abs(x - root[0]) * 0.4);
  const elbow = [(x + root[0]) / 2 + side * out * 0.55, Math.max(16, y * 0.62)] as const;
  tube(p, [root, elbow, [x, y]], 7);
  p.ellipse(elbow[0], elbow[1], 4, 4, C.w);
  p.ellipse(elbow[0], elbow[1], 2, 2, C.k);
  for (const k of [-1, 0, 1]) {
    const way = turn + k * (0.5 + 0.35 * open);
    const bend = way - k * (0.9 - 0.75 * open);
    const jx = x + Math.cos(way) * 12;
    const jy = y + Math.sin(way) * 12;
    const tx = jx + Math.cos(bend) * 11;
    const ty = jy + Math.sin(bend) * 11;
    p.line(x, y, jx, jy, C.k, 7);
    p.line(jx, jy, tx, ty, C.k, 6);
    p.line(x, y, jx, jy, C.w, 5);
    p.line(x, y, jx, jy, C.k, 1);
    p.line(jx, jy, tx, ty, C.w, 3);
    p.px(jx, jy, C.k);
  }
  p.ellipse(x, y, 8, 8, C.k);
  p.ellipse(x, y, 7, 7, C.w);
  p.ellipse(x, y, 4, 4, C.k);
  p.ellipse(x, y, 2, 2, C.w);
}

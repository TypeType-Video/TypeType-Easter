import { indices } from "../core/range";
import { drawFace, type Face } from "./face";
import { C, type Paint, tube } from "./paint";

const RX = 41;
export const RY = 28;
const BULBS = 8;

export type Pose = {
  readonly x: number;
  readonly y: number;
  readonly squash: number;
  readonly cracks: number;
  readonly popped: number;
  readonly lit: number;
  readonly accent: string;
};

export function bulbOf({ x, y, squash }: Pose, n: number): readonly [number, number] {
  const way = Math.PI * (1.04 + (n * 0.92) / (BULBS - 1));
  return [x + Math.cos(way) * (RX + 5 + squash), y + 3 + Math.sin(way) * (RY + 6 - squash)];
}

function crack(p: Paint, x: number, y: number): void {
  const path = [
    [8, -27],
    [11, -20],
    [6, -16],
    [12, -11],
    [23, -13],
  ] as const;
  path.slice(1).forEach(([px, py], i) => {
    const [a, b] = path[i] ?? [px, py];
    p.line(x + a, y + b, x + px, y + py, C.k, i < 2 ? 2 : 1);
  });
  p.line(x - 33, y + 4, x - 27, y + 8, C.k);
  p.line(x - 27, y + 8, x - 30, y + 13, C.k);
}

export function drawBody(p: Paint, pose: Pose, face: Face): void {
  const { x, y, squash } = pose;
  const rx = RX + squash;
  const ry = RY - squash;
  const elbow = [x - 50 + (192 - x) * 0.5, 14 + squash] as const;
  tube(p, [[116, -8], elbow, [x - 14, y - ry + 2]], 7);
  p.ellipse(elbow[0], elbow[1], 5, 5, C.w);
  p.ellipse(elbow[0], elbow[1], 3, 3, C.k);
  p.px(elbow[0], elbow[1], C.w);
  for (const n of indices(0, BULBS)) {
    const [bx, by] = bulbOf(pose, n);
    const dead = n < pose.popped;
    p.ellipse(bx, by, 7, 7, C.k);
    p.ellipse(bx, by, 6, 6, dead ? C.faint : C.w);
    p.ellipse(bx, by, 5, 5, C.k);
    if (dead) {
      p.line(bx - 2, by - 2, bx + 2, by + 2, C.dim);
      continue;
    }
    p.ellipse(bx, by, 3, 3, pose.lit > 0.4 ? pose.accent : C.w);
  }
  p.ellipse(x, y, rx + 2, ry + 2, C.k);
  p.ellipse(x, y, rx, ry, C.w);
  p.ellipse(x, y, rx - 2, ry - 2, C.k);
  p.ellipse(x, y, rx - 3, ry - 3, C.w);
  if (pose.cracks > 0) crack(p, x, y);
  drawFace(p, x, y, face, pose.accent);
}

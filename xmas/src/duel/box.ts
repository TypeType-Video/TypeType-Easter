import { mix, settle } from "../core/ease";
import { LX } from "./paint";
import { at } from "./score";

export type Box = { x: number; y: number; w: number; h: number };

const TURN = 0.3;
const FLOOR = 182;
export const FIRST: Readonly<Box> = { x: 117, y: 116, w: 150, h: 66 };

type Key = readonly [number, number, number, number];

const KEYS: readonly Key[] = [
  [0, 0, 150, 66],
  [8, 0, 110, 66],
  [10, 0, 300, 62],
  [11, 12, 230, 66],
  [16, 0, 300, 62],
  [17, 12, 150, 66],
  [20, 0, 104, 62],
  [22, 0, 84, 58],
  [24, 0, 300, 62],
  [25, 12, 200, 66],
  [30, 0, 300, 62],
  [31, 12, 150, 66],
  [33, 14, 220, 66],
  [35, 14, 130, 66],
  [37, 14, 150, 66],
  [39, 12, 60, 44],
  [41, 8, 150, 66],
];

function slide(t: number): number {
  const age = t - at(20, 4);
  const calm = settle(age / 1) * (1 - settle((t - at(23, 8)) / 0.8));
  return 74 * Math.sin(age * 1.45) * calm;
}

export function centreAt(t: number): number {
  return LX + slide(t);
}

export function boxAt(t: number, into: Box): void {
  const passed = KEYS.filter(([bar, step]) => t >= at(bar, step));
  const now = passed.at(-1) ?? KEYS[0];
  const was = passed.at(-2) ?? now;
  if (!now || !was) return;
  const k = settle((t - at(now[0], now[1])) / TURN);
  into.w = Math.round(mix(was[2], now[2], k) / 2) * 2;
  into.h = Math.round(mix(was[3], now[3], k));
  into.x = Math.round(centreAt(t) - into.w / 2);
  into.y = FLOOR - into.h;
}

import { clamp, wrapAngle } from "./core/ease";

const NECK = 1.05;
const TURN = 2.5;

export function followLook(body: number, look: number, moving: boolean, dt: number): number {
  const lag = wrapAngle(look - body) * (moving ? Math.exp(-TURN * dt) : 1);
  return look - clamp(lag, -NECK, NECK);
}

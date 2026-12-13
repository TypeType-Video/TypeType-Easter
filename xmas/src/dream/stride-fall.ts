import * as THREE from "three";
import type { Dream } from "./dream";
import { toward } from "./glsl";
import { LAKE } from "./nursery-size";
import { POOL } from "./pool-size";
import { pushOut } from "./solids";

export function within(value: number, half: number): number {
  return Math.max(-half, Math.min(half, value));
}
export function sinking({ live, player, pool, audio }: Dream, { dx, dz, dt }: Want): number {
  const p = player.pos;
  const deep = -p.y;
  player.speed = deep > 0.4 ? 0.6 : 0.85;
  live.sink = toward(live.sink, deep > 1 ? 1.15 : 0.62, 1.1, dt);
  p.x += dx;
  p.z += dz;
  p.y = Math.max(POOL.y, p.y - live.sink * dt);
  if (p.y + 1.9 > POOL.top) {
    p.x = within(p.x, LAKE.x - 0.4);
    p.z = Math.max(LAKE.z1 + 0.4, Math.min(LAKE.z0 - 0.6, p.z));
  } else pushOut(p, pool.solids);
  if (p.y <= POOL.y + 0.001) {
    live.mode = "pool";
    audio.step(0.16, 1, 0.7);
  }
  return 0;
}
export function whirling({ live, player, drain, water }: Dream, { dt }: Want): number {
  const p = player.pos;
  drain.whirl(dt, player, live.t);
  if (Math.random() < dt * 9) water.breathe(lips.set(p.x, p.y + 1.2, p.z), 4, 2.6, 0.06);
  if (drain.state.phase === "fall") live.mode = "fall";
  return 0;
}
export function falling({ live, player, drain, water, haul }: Dream, { dt }: Want): number {
  if (!drain.fall(dt, player)) return 0;
  live.mode = "tube";
  live.s = 0.35;
  live.x = 0;
  live.kick = 1;
  water.state.wet = 1;
  haul.land(drain.state.v);
  return 0;
}

export const lips = new THREE.Vector3();
export type Want = { readonly dx: number; readonly dz: number; readonly dt: number };

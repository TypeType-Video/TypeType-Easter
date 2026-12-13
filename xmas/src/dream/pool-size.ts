import { SHIFT } from "./valley-size";

export const POOL = { x: 14, z0: -21 - SHIFT, z1: -131 - SHIFT, y: -17, top: -1.6 };
export const PLUG = { x: 0, z: POOL.z0 - 80, r: 2 };
export const LOWER = { y: POOL.y - 24 - 9 - 1.8, z: PLUG.z - 9, flat: 1.8 };
export const along = (z: number): number => POOL.z0 - z;
export const clear = (x: number, d: number, r: number): boolean =>
  Math.hypot(x - PLUG.x, d - (POOL.z0 - PLUG.z)) > r;

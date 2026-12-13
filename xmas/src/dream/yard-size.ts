import { LOWER } from "./pool-size";
import { DOOR_S, Z0 } from "./tube-size";

export const ZC = Z0 - DOOR_S;
export const PIVOT = LOWER.y + 1.1;
export const FLIPPED = `vec3 flipped(vec3 p){ return vec3(p.x,${(2 * PIVOT).toFixed(3)}-p.y,${(2 * ZC).toFixed(3)}-p.z); }`;

export const TREES: readonly (readonly [far: number, side: number, size: number])[] = [
  [5.4, -1.85, 0.86],
  [6.6, 3.9, 0.92],
  [8.8, -5.6, 0.9],
  [11.8, 8.2, 1.05],
  [13, -1.6, 1],
  [12.6, -10.2, 1.02],
  [17.4, 3.4, 1.1],
  [18.4, -6.4, 0.95],
  [18.6, 13, 1.04],
  [23.4, -12.6, 1.12],
  [25.4, 0.6, 1.08],
  [24, 8.4, 0.94],
  [9.6, -17.6, 0.98],
  [8.4, 16.8, 1.06],
];

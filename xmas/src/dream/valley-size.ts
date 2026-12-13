import { ramp } from "./glsl";

export const SHIFT = 96;
export const EDGE = 14.7;
export const pathAt = (z: number): number =>
  Math.sin(-z * 0.062) * 4.6 * ramp(3, 16, -z) * (1 - ramp(74, 92, -z));

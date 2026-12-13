import { SHIFT } from "./valley-size";

export const NX = 9;

export const NZ0 = -0.3;
export const NZ1 = -36;
export const NH = 5;
export const HOLE = { x: 7, z0: -26, z1: -35 };
export const LAKE = { x: HOLE.x, z0: HOLE.z0 - SHIFT, z1: HOLE.z1 - SHIFT };
export const FIR: [number, number] = [-2.6, -20.4];
export const PRIMARY = [
  "#ef4b45",
  "#ffc531",
  "#3f8fe6",
  "#4fb860",
  "#ff8a3c",
  "#b06be0",
  "#ff7fb2",
];

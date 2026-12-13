import { DOWN, type Keys, UP } from "./keys";

export const TURNS = [
  { from: 75, length: 36, peak: 0.085 },
  { from: 140, length: 36, peak: -0.085 },
  { from: 215, length: 30, peak: -0.09 },
  { from: 265, length: 30, peak: 0.09 },
  { from: 325, length: 26, peak: -0.1 },
  { from: 365, length: 26, peak: 0.1 },
  { from: 410, length: 34, peak: 0.08 },
  { from: 480, length: 30, peak: -0.1 },
  { from: 520, length: 36, peak: 0.085 },
  { from: 592, length: 26, peak: 0.095 },
  { from: 634, length: 32, peak: -0.09 },
  { from: 735, length: 34, peak: 0.085 },
  { from: 800, length: 30, peak: -0.09 },
  { from: 860, length: 34, peak: 0.08 },
  { from: 935, length: 26, peak: -0.1 },
  { from: 972, length: 26, peak: 0.1 },
  { from: 1030, length: 38, peak: -0.08 },
  { from: 1105, length: 32, peak: 0.09 },
  { from: 1180, length: 34, peak: -0.085 },
  { from: 1245, length: 28, peak: 0.1 },
  { from: 1290, length: 28, peak: -0.1 },
  { from: 1360, length: 36, peak: 0.08 },
];

export function paceOf(keys: Keys, won: boolean): number {
  if (keys.held(...DOWN)) return 7;
  if (keys.held(...UP)) return won ? 16 : 21;
  return won ? 12 : 16;
}

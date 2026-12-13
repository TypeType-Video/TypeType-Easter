import { HALF_BAR } from "../drag/drag-time";
import { C } from "./paint";

export const BAR = 2 * HALF_BAR;
export const STEP = BAR / 16;
export const BEAT = BAR / 4;

export function at(bar: number, step = 0): number {
  return bar * BAR + step * STEP;
}

export type Act = {
  readonly name: "surprise" | "rain" | "heavy" | "beams" | "dark" | "all" | "heat" | "bulbs";
  readonly bar: number;
  readonly accent: string;
};

const OPENING: Act = { name: "surprise", bar: 0, accent: C.r };
export const ACTS: readonly Act[] = [
  OPENING,
  { name: "rain", bar: 4, accent: C.g },
  { name: "heavy", bar: 12, accent: C.b },
  { name: "beams", bar: 18, accent: C.y },
  { name: "dark", bar: 26, accent: C.w },
  { name: "all", bar: 32, accent: C.r },
  { name: "heat", bar: 40, accent: C.o },
  { name: "bulbs", bar: 42, accent: C.o },
];
export const STRIKES = [10, 16, 24, 30] as const;
const STRIKE_LONG = 2;
export const BULBS = 42;
export const WHITE = 43;

export function actAt(t: number): Act {
  const bar = t / BAR + 1e-6;
  return ACTS.reduce((found, act) => (act.bar <= bar ? act : found), OPENING);
}

export function strikeAt(t: number): number {
  return STRIKES.findIndex((bar) => t >= at(bar) && t < at(bar + STRIKE_LONG));
}

export function claps(t: number): number {
  const step = (((t / STEP) % 8) + 8) % 8;
  return step >= 4 ? (step - 4) * STEP : (step + 4) * STEP;
}

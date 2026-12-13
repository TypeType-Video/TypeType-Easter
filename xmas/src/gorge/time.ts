import { smoothstep } from "../core/ease";

export const STEP = 240 / 136 / 16;
export const BAR = STEP * 16;
export const BEAT = STEP * 4;
const PARTS: readonly number[] = [0, 8, 20, 32, 44, 52, 64];

export function at(bar: number, step = 0): number {
  return bar * BAR + step * STEP;
}

export const BANG = at(68);

export function partOf(t: number): number {
  return PARTS.filter((bar) => at(bar) <= t).pop() ?? 0;
}

export function duelAt(bar: number): number {
  return smoothstep(30.8, 32, bar) * (1 - smoothstep(43.3, 44, bar));
}

export function heartAt(bar: number): number {
  return smoothstep(43.6, 44.1, bar) * (1 - smoothstep(51, 52, bar));
}

export function lastBefore(list: readonly number[], t: number): number {
  const found = { low: 0, high: list.length };
  while (found.low < found.high) {
    const middle = (found.low + found.high) >> 1;
    if ((list[middle] ?? 0) <= t) found.low = middle + 1;
    else found.high = middle;
  }
  return list[found.low - 1] ?? -9;
}

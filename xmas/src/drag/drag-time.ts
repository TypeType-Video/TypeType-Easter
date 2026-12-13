import { clamp01, mix, settle } from "../core/ease";
import { range } from "../core/range";

export const HALF_BAR = 120 / 112;
export const STOREY = 3.55;
export const THICK = 0.36;
export const SLABS = [3, 5, 7.5, 10, 13].map((n) => n * HALF_BAR);
export const CUES = {
  bursts: [HALF_BAR, 1.5 * HALF_BAR],
  slam: 2.25 * HALF_BAR,
  heart: 8 * HALF_BAR,
  offer: 10.5 * HALF_BAR,
  crumble: 11 * HALF_BAR,
  snap: 12.1 * HALF_BAR,
  gone: 13.4 * HALF_BAR,
  wind: 14.2 * HALF_BAR,
  hurl: 15 * HALF_BAR,
  over: 15.6 * HALF_BAR,
} as const;

const HANG = 2.5;
const RISE = 0.3;
const LEAD = 0.1;
const DIVE = 0.42;
const DRIFT = 0.12;

export function slabsBelow(t: number): number {
  return SLABS.filter((at) => t >= at).length;
}

export function lastSlab(t: number): number {
  const passed = SLABS.filter((at) => t >= at);
  return t - (passed[passed.length - 1] ?? 999);
}

export function pulse(t: number): number {
  if (t < CUES.heart) return 0;
  const beat = ((t - CUES.heart) % HALF_BAR) / HALF_BAR;
  return Math.exp(-beat * 9) + 0.6 * (beat > 0.24 ? Math.exp(-(beat - 0.24) * 9) : 0);
}

function rest(k: number): number {
  return k < 0 ? 0 : k * STOREY + HANG;
}

export function depthAt(t: number): number {
  const depth = { at: 0 };
  for (const k of range(0, SLABS.length)) {
    const at = SLABS[k] ?? 0;
    const start = k === 0 ? at : at - LEAD;
    const up = k === 0 ? 0 : RISE * settle((t - at + 0.45) / 0.3);
    const slow = k === 0 ? 0 : DRIFT * clamp01((t - (SLABS[k - 1] ?? 0)) / 3);
    if (t < start) return depth.at + slow - up;
    const p = clamp01((t - start) / DIVE);
    const from = depth.at + slow - up;
    depth.at = rest(k);
    if (p < 1) return mix(from, depth.at, 1 - (1 - p) ** 2.6);
  }
  return depth.at + DRIFT * clamp01((t - (SLABS[4] ?? 0)) / 3);
}

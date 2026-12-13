import type { V } from "./feast-size";
import { ramp } from "./glsl";

type Key = readonly [number, number, number, number];

export function track(t: number, long: number, keys: readonly Key[]): V {
  const now = ((t % long) + long) % long;
  const after = keys.findIndex((k) => k[0] > now);
  const b = keys[after < 0 ? 0 : after];
  const a = keys[(after < 0 ? keys.length : after) - 1] ?? keys[keys.length - 1];
  if (!a || !b) return [0, 0, 0];
  const end = b[0] > a[0] ? b[0] : b[0] + long;
  const from = now < a[0] ? now + long : now;
  const k = ramp(a[0], end, from);
  const arc = Math.sin(k * Math.PI) * Math.min(4, Math.abs(b[2] - a[2]) * 0.16);
  return [a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k + arc, a[3] + (b[3] - a[3]) * k];
}

export const during = (t: number, a: number, b: number, soft = 0.5): number =>
  ramp(a, a + soft, t) * (1 - ramp(b - soft, b, t));

export const between = (a: V, b: V, k: number): V => [
  a[0] + (b[0] - a[0]) * k,
  a[1] + (b[1] - a[1]) * k,
  a[2] + (b[2] - a[2]) * k,
];

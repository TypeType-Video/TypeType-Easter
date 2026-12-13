import type { Pose } from "./feast-folk-joints";
import { between, during, track } from "./feast-folk-keys";
import type { V } from "./feast-size";
import { ramp } from "./glsl";

export const SLIPS = 0.05;
export const CRY = 1.3;
export const MUFFLED = 1.62;
const LONG = 4000;
const HELD: V = [-10, 23, 40];
const CAUGHT: V = [-7, 21, 35];

const flight = (s: number): V =>
  track(s, LONG, [
    [0, ...HELD],
    [0.34, -8, 34, 38],
    [0.62, -11, 25.5, 41],
    [0.94, -7.5, 32, 37],
    [CRY, ...CAUGHT],
    [LONG - 1, ...CAUGHT],
  ]);

const chase = (s: number): V =>
  track(s, LONG, [
    [0, ...HELD],
    [0.22, -14, 19, 42],
    [0.62, -11, 22, 41],
    [0.84, -15, 20, 39],
    [CRY, ...CAUGHT],
    [3, ...CAUGHT],
    [4.6, -12, 11, 30],
    [LONG - 1, -12, 11, 30],
  ]);

const reach = (s: number, from: V): V =>
  track(s, LONG, [
    [0, ...from],
    [0.3, 6, 27, 40],
    [0.62, 0, 19, 42],
    [0.94, 3, 28, 38],
    [CRY, -1, 23, 35],
    [MUFFLED, 3.4, 38.6, 18.4],
    [8.6, 3.4, 38.8, 18.2],
    [10.6, 13, 5, 27],
    [LONG - 1, 13, 5, 27],
  ]);

const spin = (s: number): number =>
  s < CRY
    ? 8.6 * ramp(-0.5, CRY + 0.4, s) - 8.6 * ramp(-0.5, CRY + 0.4, 0)
    : 7.28 - 1 * ramp(3, 4.6, s);

export function mishap(t: number, spilt: number): Partial<Pose> {
  const wave = Math.sin(t * 1.7);
  const told: V = [-10 + 2.2 * wave, 23 + 2.4 * Math.sin(t * 2.6), 40 + 1.2 * Math.sin(t * 1.3)];
  const free: V = [
    13 + 3 * Math.sin(t * 1.9),
    5 + 6 * Math.max(0, Math.sin(t * 1.9)) + 8 * Math.max(0, Math.sin(t * 1.1)),
    27,
  ];
  if (spilt < 0)
    return {
      lean: 0.17,
      sway: 0.03 * wave,
      nod: 0.02,
      turn: 0.3 * Math.sin(t * 0.8),
      open: 0.25 + 0.3 * Math.sin(t * 7.3) * Math.sin(t * 1.1),
      right: told,
      left: free,
      pour: 0.16 * Math.sin(t * 2.6),
    };
  const s = spilt;
  const from = ramp(0, 0.15, s);
  const panic = during(s, 0, CRY + 0.1, 0.12);
  const ashamed = ramp(CRY, MUFFLED + 0.3, s) * (1 - ramp(9, 11, s));
  const flinch = during(s, CRY, 2.2, 0.15);
  return {
    lean: 0.17 + 0.13 * panic - 0.16 * flinch - 0.03 * ashamed,
    sway: 0.06 * Math.sin(s * 9) * panic,
    nod: 0.02 - 0.16 * panic * Math.cos(s * 10) + 0.14 * ashamed,
    turn: 0.3 * Math.sin(t * 0.8) * (1 - from) - 0.12 * ashamed * (1 + Math.sin(s * 1.1)),
    tilt: 0.12 * ashamed,
    lift: 1.7 * flinch + 0.35 * Math.sin(s * 22) * flinch,
    open: 0.9 * panic + 1.25 * during(s, CRY - 0.1, MUFFLED + 0.1, 0.1) + 0.2 * ashamed,
    right: between(told, chase(s), from),
    left: reach(s, free),
    glass: between(told, flight(s), from),
    toss: ramp(0, SLIPS * 3, s) * (1 - ramp(CRY - 0.12, CRY + 0.05, s)),
    pour: 0.16 * Math.sin(t * 2.6) * (1 - from) + spin(s),
    full: 1 - ramp(0.5, 0.95, s),
    hush: ramp(CRY, MUFFLED, s) * (1 - ramp(8.6, 10.4, s)),
  };
}

import type { Chair } from "./race-chair";
import { HALF } from "./race-hall";
import type { Hazard, Hazards } from "./race-hazards";
import type { Prop } from "./race-props";

const SIDE = 3.4;
const ROCKET = 31;
const BURN = 1 / 4.2;
const FILL = 1 / 6;
const AHEAD = [0, 8, 13];
const SKID = 4.2;

export type Racer = {
  readonly chair: Chair;
  readonly base: number;
  readonly seed: number;
  x: number;
  y: number;
  z: number;
  v: number;
  dist: number;
  wobble: number;
  gauge: number;
  thrust: number;
  lean: number;
  done: number;
  target: number;
  struck: Hazard | null;
  shove: number;
  lat: number;
  struckAt: number;
  out: boolean;
};

export type Plan = { readonly steer: number; readonly speed: number; readonly boost: boolean };

export function createRacer(chair: Chair, base: number, seed: number): Racer {
  return {
    chair,
    base,
    seed,
    x: 0,
    y: 0,
    z: 0,
    v: 0,
    dist: 0,
    wobble: 0,
    gauge: 1,
    thrust: 0,
    lean: 0,
    done: -1,
    target: 0,
    struck: null,
    shove: 0,
    lat: 0,
    struckAt: -1,
    out: false,
  };
}

export function drive(
  r: Racer,
  dt: number,
  steer: number,
  want: number,
  boosting: boolean,
  hazards: Hazards,
  hit: ((strength: number) => void) | null,
): void {
  const burning = boosting && r.gauge > 0 && r.wobble <= 0;
  r.gauge = Math.max(0, Math.min(1, r.gauge + (burning ? -BURN : FILL) * dt));
  r.thrust += ((burning ? 1 : 0) - r.thrust) * Math.min(1, dt * 8);
  const goal = burning ? ROCKET : want;
  const rate = goal > r.v ? (burning ? 14 : 7) : 12;
  r.v += Math.sign(goal - r.v) * Math.min(Math.abs(goal - r.v), rate * dt);
  if (r.wobble > 0) r.wobble = Math.max(0, r.wobble - dt);
  r.lean += (steer - r.lean) * Math.min(1, dt * 6);
  r.lat = steer * SIDE * Math.min(1, 0.3 + r.v / 18) + r.shove;
  r.x += r.lat * dt;
  r.shove *= Math.exp(-SKID * dt);
  r.z -= r.v * dt;
  r.dist += r.v * dt;
  const h = hazards.blocked(r.x, r.z, 0.45);
  if (h && h !== r.struck) {
    r.struck = h;
    hit?.(Math.min(1, r.v / 25));
    r.v = Math.max(Math.min(r.v, 8), r.v * 0.25);
    r.wobble = 0.8;
    r.gauge = Math.max(0, r.gauge - 0.2);
    r.x += -h.side * 0.35;
  }
}

export function ignites(run: { spent: boolean }, pressed: boolean, gauge: number): boolean {
  run.spent = pressed && (run.spent || gauge <= 0);
  return pressed && !run.spent;
}

export function clearLane(
  r: Racer,
  lane: number,
  hazards: Hazards,
  clutter: readonly Prop[],
): number {
  r.target = lane;
  for (const h of hazards.list) {
    const ahead = r.z - h.z;
    if (ahead < 0 || ahead > 18) continue;
    if (Math.abs(Math.sin(h.z * 7.13 + r.seed * 3.7)) < 0.3) continue;
    const reach = hazards.span(h, true);
    const inner = h.side * (HALF - reach);
    const inside = h.side > 0 ? r.target > inner - 0.4 : r.target < inner + 0.4;
    if (inside) r.target = inner - h.side * 0.7;
  }
  for (const p of clutter) {
    const x = p.body.translation().x;
    if (Math.abs(r.target - x) > 0.8 || Math.abs(Math.sin(p.home.z * 5.3 + r.seed)) < 0.25)
      continue;
    r.target = x > 0 ? x - 1.05 : x + 1.05;
  }
  return r.target;
}

export function rivalPlan(
  r: Racer,
  player: Racer,
  hazards: Hazards,
  clutter: readonly Prop[],
  i: number,
): Plan {
  r.target = clearLane(r, [-1.2, 1.2, 0.2][i] ?? 0, hazards, clutter);
  const steer = Math.max(-1, Math.min(1, (r.target - r.x) * 1.6));
  const gap = player.z - r.z;
  const speed = player.v + Math.max(-5, Math.min(6, ((AHEAD[i] ?? 9) - gap) * 0.7));
  return { steer, speed: Math.max(9, speed), boost: speed > 25 && r.gauge > 0.3 };
}

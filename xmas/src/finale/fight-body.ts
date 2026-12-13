import * as THREE from "three";
import { blendPose, type Person, type Pose } from "../ending/staff";
import { type Fighter, FLOOR, MOVES } from "./fight-moves";

export const PX = 40;
const TOWARDS = 0.38;
export function turned(facing: number): number {
  return facing > 0 ? Math.PI / 2 - TOWARDS : -Math.PI / 2 + TOWARDS;
}

export const GUARD: Pose = {
  spine01: [0, 1, 0.06],
  head: [0, 0.3, 1],
  "upperarm01.L": [0.3, -0.6, 0.5],
  "lowerarm01.L": [-0.1, 0.75, 0.5],
  "upperarm01.R": [-0.3, -0.6, 0.5],
  "lowerarm01.R": [0.1, 0.75, 0.5],
  "upperleg01.L": [0.12, -1, 0.16],
  "lowerleg01.L": [0.05, -1, 0],
  "upperleg01.R": [-0.12, -1, -0.2],
  "lowerleg01.R": [-0.05, -1, -0.12],
};
const PUNCH: Pose = {
  spine03: [0, 1, 0.25],
  "upperarm01.R": [-0.05, 0.08, 1],
  "lowerarm01.R": [0, 0.08, 1],
};
const KICK: Pose = {
  spine01: [0, 1, -0.3],
  "upperleg01.R": [0, -0.05, 1],
  "lowerleg01.R": [0, 0.05, 1],
};
const SWEEP: Pose = {
  spine01: [0, 0.8, 0.5],
  "upperleg01.R": [-0.1, -0.55, 0.85],
  "lowerleg01.R": [0, -0.3, 1],
  "upperleg01.L": [0.15, -0.3, 0.95],
  "lowerleg01.L": [0, -1, -0.6],
};
const CROUCH: Pose = {
  spine01: [0, 0.9, 0.35],
  "upperleg01.L": [0.15, -0.35, 0.95],
  "lowerleg01.L": [0, -1, -0.6],
  "upperleg01.R": [-0.15, -0.35, 0.95],
  "lowerleg01.R": [0, -1, -0.6],
};
const AIR: Pose = {
  "upperleg01.R": [0, -0.45, 0.9],
  "lowerleg01.R": [0, -0.35, 0.95],
  "upperleg01.L": [0.1, -0.2, 0.95],
  "lowerleg01.L": [0, -1, -0.8],
};
const JUMP: Pose = {
  "upperleg01.L": [0.1, -0.4, 0.9],
  "lowerleg01.L": [0, -1, -0.5],
  "upperleg01.R": [-0.1, -0.5, 0.8],
  "lowerleg01.R": [0, -1, -0.4],
};
const THROW: Pose = {
  spine03: [0, 1, 0.3],
  "upperarm01.R": [-0.1, -0.45, 0.9],
  "lowerarm01.R": [0, -0.1, 1],
};
const BLOCK: Pose = {
  "upperarm01.L": [0.15, -0.25, 0.95],
  "lowerarm01.L": [-0.7, 0.55, 0.4],
  "upperarm01.R": [-0.15, -0.25, 0.95],
  "lowerarm01.R": [0.7, 0.6, 0.4],
};
const STUN: Pose = {
  spine03: [0, 1, -0.4],
  head: [0, 1, 0.35],
  "upperarm01.L": [0.6, -0.7, -0.2],
  "upperarm01.R": [-0.6, -0.7, -0.2],
  "lowerarm01.L": [0.5, -0.8, 0],
  "lowerarm01.R": [-0.5, -0.8, 0],
};

export type FightBody = {
  readonly holder: THREE.Group;
  pose(f: Fighter, time: number): void;
};

const WIND = -0.3;
const HOLD = 0.35;

function over(a: Pose, b: Pose, k: number): void {
  for (const name in b) {
    const to = b[name];
    const from = a[name];
    if (!to || !from) continue;
    from[0] += (to[0] - from[0]) * k;
    from[1] += (to[1] - from[1]) * k;
    from[2] += (to[2] - from[2]) * k;
  }
}

function settle(t: number): number {
  const k = Math.min(1, Math.max(0, t));
  return k * k * (3 - 2 * k);
}

function reach(f: Fighter): number {
  if (!f.move) return 0;
  const s = MOVES[f.move];
  const wound = s.start * 0.65;
  if (f.t < wound) return WIND * settle(f.t / wound);
  if (f.t < s.start) return WIND + (1 - WIND) * settle((f.t - wound) / (s.start - wound));
  if (f.t < s.start + s.active) return 1;
  const back = (f.t - s.start - s.active) / Math.max(0.01, s.recover);
  return back < HOLD ? 1 : 1 - settle((back - HOLD) / (1 - HOLD));
}

function blank(): Pose {
  const out: Pose = {};
  for (const pose of [GUARD, CROUCH, JUMP, BLOCK, PUNCH, KICK, SWEEP, AIR, THROW, STUN])
    for (const name in pose) out[name] = [0, 0, 0];
  return out;
}

function reset(p: Pose): void {
  for (const name in p) {
    const v = p[name];
    const g = GUARD[name];
    if (v) v.splice(0, 3, g?.[0] ?? 0, g?.[1] ?? 1, g?.[2] ?? 0);
  }
}

export function createFightBody(person: Person): FightBody {
  const holder = new THREE.Group();
  holder.add(person.root);
  const p = blank();
  return {
    holder,
    pose(f, time) {
      holder.position.set(0, (FLOOR - f.y) / PX, 0);
      holder.rotation.y = turned(f.facing);
      reset(p);
      const grounded = f.y >= FLOOR ? 1 : 0;
      const stride = Math.sin(f.walk * 1.2) * grounded;
      const bounce = grounded * (f.move ? 0 : 0.5 + 0.5 * Math.sin(time * 6.5));
      p["upperleg01.L"]?.splice(0, 3, 0.12, -1, 0.16 + 0.45 * stride + 0.12 * bounce);
      p["upperleg01.R"]?.splice(0, 3, -0.12, -1, -0.2 - 0.45 * stride + 0.06 * bounce);
      p.spine01?.splice(0, 3, 0, 1, 0.06 + 0.03 * Math.sin(time * 3));
      const live = { drop: 0.03 * bounce };
      if (f.crouch) {
        over(p, CROUCH, 1);
        live.drop = 0.42;
      }
      if (f.y < FLOOR && f.move !== "air") over(p, JUMP, 1);
      if (f.blocking && !f.move) over(p, BLOCK, 1);
      const k = reach(f);
      if (f.move === "punch") over(p, PUNCH, k);
      if (f.move === "kick") over(p, KICK, k);
      if (f.move === "sweep") {
        over(p, SWEEP, k);
        live.drop = 0.5;
      }
      if (f.move === "air") over(p, AIR, Math.min(1, f.t / 0.06));
      if (f.move === "throw") over(p, THROW, k);
      if (f.stun > 0 || f.guard > 0) over(p, STUN, f.guard > 0 ? 0.3 : Math.min(1, f.stun / 0.2));
      person.root.rotation.x = 0;
      person.root.position.y = -live.drop;
      blendPose(person, p, p, 0);
    },
  };
}

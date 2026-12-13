export const FLOOR = 196;
export const GRAVITY = 980;
export const JUMP = 330;
export const WALK = 72;
export const WALL = 14;
export const FAR = 90;
export const RUN = 2.6;

export type Move = "punch" | "kick" | "sweep" | "air" | "throw";

export type Height = "high" | "mid" | "low" | "over";

type Spec = {
  start: number;
  active: number;
  recover: number;
  damage: number;
  reach: number;
  height: Height;
  push: number;
};

export const MOVES: Record<Move, Spec> = {
  punch: {
    start: 0.06,
    active: 0.08,
    recover: 0.14,
    damage: 6,
    reach: 33,
    height: "high",
    push: 50,
  },
  kick: { start: 0.12, active: 0.1, recover: 0.26, damage: 10, reach: 41, height: "mid", push: 80 },
  sweep: { start: 0.13, active: 0.1, recover: 0.34, damage: 8, reach: 43, height: "low", push: 30 },
  air: { start: 0.05, active: 0.3, recover: 0, damage: 9, reach: 32, height: "over", push: 60 },
  throw: {
    start: 0.22,
    active: 0.02,
    recover: 0.36,
    damage: 11,
    reach: 0,
    height: "mid",
    push: 70,
  },
};

export type Pad = {
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
  punch: boolean;
  kick: boolean;
  special: boolean;
};

export type Fighter = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  hp: number;
  move: Move | null;
  t: number;
  landed: boolean;
  stun: number;
  guard: number;
  down: number;
  crouch: boolean;
  blocking: boolean;
  walk: number;
  cool: number;
  wins: number;
};

export type Pill = { x: number; vx: number; owner: Fighter; spin: number };

export type Blow = {
  at: number;
  height: number;
  kind: "hit" | "guard";
  strength: number;
  on: Fighter;
  way: number;
};

export function createFighter(): Fighter {
  return {
    x: 0,
    y: FLOOR,
    vx: 0,
    vy: 0,
    facing: 1,
    hp: 100,
    move: null,
    t: 0,
    landed: false,
    stun: 0,
    guard: 0,
    down: 0,
    crouch: false,
    blocking: false,
    walk: 0,
    cool: 0,
    wins: 0,
  };
}

export function place(f: Fighter, x: number): void {
  Object.assign(f, {
    x,
    y: FLOOR,
    vx: 0,
    vy: 0,
    hp: 100,
    move: null,
    t: 0,
    landed: false,
    stun: 0,
    guard: 0,
    down: 0,
    crouch: false,
    blocking: false,
    cool: 0,
  });
}

export function ground(f: Fighter): boolean {
  return f.y >= FLOOR;
}

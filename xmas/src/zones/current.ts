import { clamp } from "../core/ease";
import type { Walker } from "../walk";

const RISE = 12;
const BRAKE = 8;
const DRIFT = 6;

export type Current = {
  readonly speed: number;
  toward(goal: number, fall: number, dt: number): void;
  stopAt(left: number): void;
  still(): void;
};

export function createCurrent(): Current {
  const state = { speed: 0 };
  return {
    get speed() {
      return state.speed;
    },
    toward(goal, fall, dt) {
      const rate = goal > state.speed ? RISE : fall;
      state.speed += (goal - state.speed) * (1 - Math.exp(-rate * dt));
    },
    stopAt(left) {
      state.speed = Math.min(state.speed, Math.max(0, left) * BRAKE);
    },
    still() {
      state.speed = 0;
    },
  };
}

export function keepNear(walker: Walker, centre: number, reach: number, dt: number): void {
  const inside = centre + clamp(walker.x - centre, -Math.max(0, reach), Math.max(0, reach));
  walker.x += (inside - walker.x) * (1 - Math.exp(-DRIFT * dt));
}

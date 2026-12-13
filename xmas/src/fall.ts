import { clamp, mix, smooth } from "./core/ease";
import type { Look } from "./portal";

const TIP = 0.5;
const GRAVITY = 8.2;
const STRETCHED = 1.4;
const SUNK = 0.2;
const CAUGHT = 0.42;
const PRESS = 0.16;
const HOLD = 0.16;
const RISE = 1.1;
const CLEAR = 0.6;
const UP = 1.05;
const DOWN = -0.75;
const AHEAD = -0.12;
const HEAD_BACK = 3.4;
const HEAD_DOWN = 5;

export type Fall = {
  readonly ground: number;
  readonly eye: number;
  readonly down: boolean;
  readonly ahead: number;
  readonly landed: number;
  step(dt: number, look: Look, floor: number): "falling" | "hit" | "landing" | "done";
};

export function createFall(rim: number, eye: number, rest: number): Fall {
  const start = rim + eye;
  const state = {
    time: 0,
    head: start,
    ground: rim,
    speed: 0,
    hit: -1,
    at: 0,
    down: false,
    ahead: 0,
  };
  const turnTo = (look: Look, to: number, rate: number, dt: number): void => {
    look.pitch += (to - look.pitch) * (1 - Math.exp(-rate * dt));
  };
  return {
    get ground() {
      return state.ground;
    },
    get eye() {
      return state.head - state.ground;
    },
    get down() {
      return state.down;
    },
    get ahead() {
      return state.ahead;
    },
    get landed() {
      return clamp(state.hit / CAUGHT, 0, 1);
    },
    step(dt, look, floor) {
      state.time += dt;
      if (state.hit < 0) {
        const tip = smooth(clamp(state.time / TIP, 0, 1));
        if (state.time < TIP) state.head = start - SUNK * tip;
        else {
          state.speed += GRAVITY * dt;
          state.head -= state.speed * dt;
        }
        const body = mix(eye, STRETCHED, tip);
        state.ground = Math.max(floor, Math.min(rim, state.head - body));
        if (state.time > TIP * 0.6) turnTo(look, UP, HEAD_BACK, dt);
        if (state.ground > floor) return "falling";
        state.hit = 0;
        state.at = state.head;
        return "hit";
      }
      state.hit += dt;
      state.ground = floor;
      const low = floor + CAUGHT;
      const drop = state.at - low;
      const time = Math.max(PRESS, (2 * drop) / Math.max(1, state.speed));
      const t = clamp(state.hit / time, 0, 1);
      const up = clamp((state.hit - time - HOLD) / RISE, 0, 1);
      state.ahead = smooth(up);
      state.down = state.ahead > CLEAR;
      turnTo(look, up > 0 ? AHEAD : DOWN, up > 0 ? HEAD_BACK : HEAD_DOWN, dt);
      state.head = low + drop * (1 - t) ** 2 + (rest - CAUGHT) * state.ahead;
      return up < 1 ? "landing" : "done";
    },
  };
}

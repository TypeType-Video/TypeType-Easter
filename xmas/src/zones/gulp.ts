import { mix, smoothstep } from "../core/ease";
import { LENGTH } from "./esophagus-shader";

const HOLD = 0.42 - LENGTH;
const SQUEEZES = 0.7;
const OPENS = 0.35;
const OPENED = 1.2;
const LETS_GO = 1.45;
const RELAXES = 0.3;
const CREEP = 0.14;
const THROWN = 2.3;
const THRUST = 9;
const RESIST = 0.45;
const SHUTS = 0.55;
const SHUT = 1.3;
const CATCHES_UP = 0.45;
const SETTLES = 0.9;

export type Gulp = {
  readonly on: boolean;
  readonly grip: number;
  readonly lid: number;
  readonly speed: number;
  readonly grasp: number;
  swallow(z: number, dt: number, resisting: boolean): number;
  close(dt: number): void;
};

export function createGulp(): Gulp {
  const state = { clock: -1, speed: CREEP, shut: 0 };
  return {
    get on() {
      return state.clock >= 0;
    },
    get grip() {
      const t = state.clock;
      return smoothstep(0, SQUEEZES, t) * (1 - smoothstep(LETS_GO, LETS_GO + RELAXES, t));
    },
    get lid() {
      return smoothstep(OPENS, OPENED, state.clock) * (1 - smoothstep(SHUTS, SHUT, state.shut));
    },
    get speed() {
      return state.speed;
    },
    get grasp() {
      return (
        smoothstep(LETS_GO - CATCHES_UP, LETS_GO, state.clock) *
        (1 - smoothstep(SHUTS, SHUTS + SETTLES, state.shut))
      );
    },
    swallow(z, dt, resisting) {
      if (state.clock < 0 && z > HOLD) return z;
      if (state.clock < 0) state.clock = 0;
      const held = state.clock < LETS_GO;
      state.clock += dt * (held && resisting ? RESIST : 1);
      const pulse = 0.6 + 0.4 * Math.sin(state.clock * 9);
      state.speed = held
        ? mix(state.speed, CREEP * pulse, 1 - Math.exp(-6 * dt))
        : Math.min(THROWN, state.speed + THRUST * dt);
      return z - state.speed * dt;
    },
    close(dt) {
      if (state.clock >= 0) state.shut += dt;
    },
  };
}

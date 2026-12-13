import { mix, settle, smoothstep } from "../core/ease";
import type { Walker } from "../walk";
import { type Cortex, WALK_HALF } from "./cortex";
import { cortexFooting } from "./cortex-footing";
import { createLeap } from "./cortex-leap";
import { type Current, keepNear } from "./current";
import type { Beat } from "./heart";
import type { Vessel } from "./vessel";

const CRAWL_EYE = 0.4;
const STAND = 1.62;
const RISE = 1.7;
const BODY = 0.7;
const STEEP = 0.35;
const SLOWEST = 0.7;
const REACH = 4;
const LEDGE = 0.5;
const LAMP = 17;
const WHITE = 3;
const COASTS = 0.75;
const PULSE = 2.2;
const FLYING = 4;

type CortexStep = {
  stage: "artery" | "rise" | "walk";
  eyeY: number;
  holding: number;
  tilt: number;
  roll: number;
  gap: number;
  near: number;
  white: number;
};

export type CortexPlay = {
  readonly stage: CortexStep["stage"];
  enter(walker: Walker): void;
  join(eye: number): void;
  update(
    dt: number,
    walker: Walker,
    before: { x: number; z: number },
    jump: boolean,
    beat: Beat,
  ): CortexStep;
};

export function createCortexPlay(cortex: Cortex, artery: Vessel, current: Current): CortexPlay {
  const ground = cortexFooting(cortex);
  const state: {
    stage: CortexStep["stage"];
    eyeY: number;
    rising: number;
    bumped: number;
    white: number;
  } = {
    stage: "artery",
    eyeY: 0,
    rising: 0,
    bumped: 0,
    white: 0,
  };
  const from = { x: 0, z: 0, eye: 0 };
  const step: CortexStep = {
    stage: state.stage,
    eyeY: 0,
    holding: 1,
    tilt: 0,
    roll: 0,
    gap: 0.3,
    near: 0,
    white: 0,
  };
  const leap = createLeap();
  function done(
    walker: Walker,
    holding: number,
    tilt: number,
    roll: number,
    gap: number,
  ): CortexStep {
    step.stage = state.stage;
    step.eyeY = state.eyeY;
    step.holding = holding;
    step.tilt = tilt;
    step.roll = roll;
    step.gap = gap;
    step.near = 1 - Math.min(1, Math.max(0, (walker.z - cortex.end) / LAMP));
    step.white = state.white;
    return step;
  }
  return {
    get stage() {
      return state.stage;
    },
    enter(walker) {
      walker.z = artery.end + 3;
      walker.x = artery.centerX(walker.z);
      state.eyeY = artery.floorY(walker.z) + CRAWL_EYE;
      state.stage = "artery";
      state.white = 0;
      current.still();
    },
    join(eye) {
      state.eyeY = eye;
      state.stage = "artery";
      state.white = 0;
    },
    update(dt, walker, before, jump, beat) {
      if (state.stage === "artery") {
        current.toward(PULSE * beat.outflow, COASTS, dt);
        current.stopAt((walker.z - artery.end) * 0.2);
        walker.z -= current.speed * dt;
        keepNear(walker, artery.centerX(walker.z), artery.radius(walker.z) - 0.4, dt);
        const floor = artery.floorY(walker.z);
        const floats = mix(CRAWL_EYE, artery.radius(walker.z), settle(current.speed / FLYING));
        state.eyeY += (floor + floats - state.eyeY) * (1 - Math.exp(-4 * dt));
        if (walker.z < artery.end + 0.2) {
          state.stage = "rise";
          state.rising = 0;
          Object.assign(from, { x: walker.x, z: walker.z, eye: state.eyeY });
        }
        return done(walker, 1, 0, 0.08, state.eyeY - floor);
      }
      if (state.stage === "rise") {
        state.rising += dt;
        const k = smoothstep(0, 1, state.rising / RISE);
        walker.x = from.x;
        walker.z = from.z - 1.2 * k;
        state.eyeY =
          from.eye +
          (ground(walker.x, walker.z) + STAND - from.eye) *
            smoothstep(0, 1, (state.rising / RISE - 0.25) / 0.75);
        if (state.rising >= RISE) {
          state.stage = "walk";
          leap.plant(state.eyeY, ground(walker.x, walker.z));
        }
        return done(
          walker,
          1 - smoothstep(0, 1, (state.rising / RISE - 0.6) / 0.4),
          -0.3 * Math.sin(Math.PI * k),
          0,
          Math.max(0.2, state.eyeY - cortex.floorY(walker.x, walker.z)),
        );
      }
      const run = Math.hypot(walker.x - before.x, walker.z - before.z);
      const climb = ground(walker.x, walker.z) - ground(before.x, before.z);
      if (!leap.flying && run > 1e-4 && climb / run > STEEP) {
        const keep = Math.max(SLOWEST, STEEP / (climb / run));
        walker.x = before.x + (walker.x - before.x) * keep;
        walker.z = before.z + (walker.z - before.z) * keep;
      }
      for (const b of cortex.bollards) {
        if (leap.feet > b.top - 0.15) continue;
        const dx = walker.x - b.x;
        const dz = walker.z - b.z;
        const d = Math.hypot(dx, dz);
        const clear = b.r + BODY;
        if (d < clear && d > 1e-4) {
          walker.x = b.x + (dx / d) * clear;
          walker.z = b.z + (dz / d) * clear;
          state.bumped = Math.max(state.bumped, 0.6);
        }
      }
      walker.x = Math.max(
        cortex.mouth.x - WALK_HALF,
        Math.min(cortex.mouth.x + WALK_HALF, walker.x),
      );
      walker.z = Math.max(cortex.end - 2, Math.min(cortex.start - 1, walker.z));
      if (leap.flying && ground(walker.x, walker.z) > leap.feet + LEDGE) {
        walker.x = before.x;
        walker.z = before.z;
      }
      state.eyeY = leap.update(dt, ground(walker.x, walker.z), jump);
      state.bumped = Math.max(0, state.bumped - dt * 2);
      if (walker.z < cortex.end + REACH) state.white = Math.min(1, state.white + dt / WHITE);
      return done(walker, 0, 0, 0.04 * state.bumped * Math.sin(state.bumped * 20), STAND);
    },
  };
}

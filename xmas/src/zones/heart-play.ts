import { mix, smoothstep } from "../core/ease";
import type { Walker } from "../walk";
import { type Current, keepNear } from "./current";
import type { Beat, Heart } from "./heart";
import type { Mitral } from "./mitral";
import type { Vessel } from "./vessel";

const EYE = 0.55;
const DRIFT = 0.45;
export const FIRST_PUSH = 2.4;
const SUCTION = 9;
const EJECTION = 15;
const RESIST = 0.35;
const SLOWS = 3;
const COASTS = 0.75;
const SQUEEZE = 0.45;
const THROUGH = 2.5;
const AORTA_D = 7.2;
const SHY = 0.5;
const WAITS = 0.75;
const PARTED = 0.75;
const PARTS = 9;
const LEAFLET = 1.3;

type HeartState = {
  eyeY: number;
  gap: number;
  dark: number;
  crushed: boolean;
  done: boolean;
};

export type HeartPlay = {
  readonly aorta: number;
  enter(walker: Walker): void;
  join(eye: number): void;
  beat(dt: number, near: boolean): Beat;
  update(dt: number, walker: Walker, beat: Beat, resisting: boolean): HeartState;
};

export function createHeartPlay(
  heart: Heart,
  mitral: Mitral,
  vein: Vessel,
  current: Current,
): HeartPlay {
  const state = { time: 0, woke: 0, pressed: 0, eyeY: 0, waits: WAITS, held: 0 };
  const valve = heart.valveZ;
  const aorta = heart.start - AORTA_D;
  const pushed = (z: number, beat: Beat): number => {
    if (z > heart.start) {
      const k = vein.progress(z);
      return DRIFT + mix(FIRST_PUSH, SUCTION * 0.7, k * k) * beat.inflow;
    }
    const filling = SUCTION * beat.inflow * beat.mitral;
    if (z > valve - 0.9) return DRIFT + filling;
    const near = smoothstep(aorta + 2, aorta + 0.7, z);
    return EJECTION * beat.outflow * near + 0.5 * filling + 0.5 * (1 - beat.ventricle);
  };
  const floating = (z: number, centre: number, floor: number): number => {
    const through = Math.max(
      smoothstep(1.3, 0.2, Math.abs(z - valve)),
      smoothstep(aorta + 1.2, aorta, z),
    );
    return mix(floor + EYE, centre, z > heart.start ? 0 : through);
  };
  return {
    aorta,
    enter(walker) {
      walker.z = heart.start - 0.7;
      walker.x = heart.centerX(walker.z);
      state.eyeY = heart.floorY(walker.z) + EYE;
      state.woke = state.time;
      state.pressed = 0;
      state.waits = WAITS;
      current.still();
    },
    join(eye) {
      state.eyeY = eye;
      state.woke = state.time - 3;
      state.pressed = 0;
      state.waits = WAITS;
    },
    beat(dt, near) {
      state.time += dt;
      const beat = heart.update(state.time);
      if (near) mitral.update(state.time, Math.max(beat.mitral, state.held));
      return beat;
    },
    update(dt, walker, beat, resisting) {
      state.pressed = Math.max(0, state.pressed - dt);
      const inVein = walker.z > heart.start;
      const awake = Math.min(1, (state.time - state.woke) / 3);
      const between = walker.z < valve + 0.9 * SHY && walker.z > valve - LEAFLET;
      state.held += ((between ? 1 : 0) - state.held) * (1 - Math.exp(-PARTS * dt));
      const pull = Math.max(pushed(walker.z, beat), THROUGH * state.held);
      const goal = pull * (resisting ? RESIST : 1) * awake;
      current.toward(goal, walker.z < aorta ? COASTS : SLOWS, dt);
      if (walker.z > valve && walker.z < valve + 0.9) state.waits -= dt;
      if ((beat.mitral < PARTED || state.waits > 0) && walker.z > valve)
        current.stopAt(walker.z - valve - SHY);
      if (beat.aortic < 0.2 && walker.z > aorta && walker.z < valve)
        current.stopAt(walker.z - aorta - SHY);
      walker.z -= current.speed * dt;
      if (mitral.inside(walker.z) && beat.mitral < 0.3) {
        walker.z -= THROUGH * dt;
        state.pressed = SQUEEZE;
      }
      const inside = inVein ? vein : heart;
      const radius = inside.radius(walker.z);
      const floor = inside.floorY(walker.z);
      keepNear(walker, inside.centerX(walker.z), radius - 0.45, dt);
      state.eyeY +=
        (floating(walker.z, inside.centerY(walker.z), floor) - state.eyeY) *
        (1 - Math.exp(-(inVein ? 4 : 7) * dt));
      const leaflets = walker.z > valve ? 0.3 * (walker.z - valve) + 0.1 : radius;
      return {
        eyeY: state.eyeY,
        gap: Math.min(state.eyeY - floor, radius, leaflets),
        dark: 1 - awake ** 2,
        crushed: state.pressed > 0,
        done: walker.z < heart.end,
      };
    },
  };
}

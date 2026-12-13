import { createCrouch } from "./human-crouch";
import type { JointAngles } from "./human-joints";
import { blendAngles, lookAngles } from "./human-look-angles";
import type { HumanModel } from "./human-model";
import { POSTURES, type Posture, type PostureName } from "./human-postures";
import { createStrike, type Strike } from "./human-strike";
import type { Swimming } from "./human-swim";

const TRANSITION = 0.5;
const QUICKEST_CYCLE = 0.9;
const DEG = Math.PI / 180;

type Look = {
  readonly heading: number;
  readonly yaw: number;
  readonly pitch: number;
  readonly swimming?: Swimming | null | undefined;
};

type Stride = {
  posture: Posture;
  phase: number;
  sliding: boolean;
  pitch: number;
  lift: number;
};

export type Gait = {
  readonly angles: JointAngles;
  posture(): PostureName;
  choose(next: PostureName): void;
  readonly strike: Strike;
  advance(dt: number, moved: number, fresh: boolean, look: Look, drop: number): Stride;
};

export function createGait(model: HumanModel): Gait {
  const crouch = createCrouch(model);
  const strike = createStrike();
  const angles: JointAngles = {};
  const before: JointAngles = {};
  const after: JointAngles = {};
  const held: JointAngles = {};
  const state: {
    posture: PostureName;
    blend: number;
    pitchHeld: number;
    liftHeld: number;
    pitchFrom: number;
    liftFrom: number;
    phase: number;
  } = {
    posture: "stand",
    blend: 1,
    pitchHeld: 0,
    liftHeld: 0,
    pitchFrom: 0,
    liftFrom: 0,
    phase: 0,
  };
  const stride: Stride = {
    posture: POSTURES.stand,
    phase: 0,
    sliding: false,
    pitch: 0,
    lift: 0,
  };
  return {
    angles,
    posture: () => state.posture,
    strike,
    choose(next) {
      if (next === state.posture) return;
      state.posture = next;
      state.blend = 0;
      blendAngles(held, held, 0, before);
      state.pitchFrom = state.pitchHeld;
      state.liftFrom = state.liftHeld;
    },
    advance(dt, moved, fresh, look, drop) {
      state.blend = fresh ? 1 : Math.min(1, state.blend + dt / TRANSITION);
      const now = POSTURES[state.posture];
      const swims = look.swimming;
      const trunk = swims?.lean ?? now.pitch;
      const speed = moved / Math.max(dt, 1e-3);
      const effort = Math.min(1, speed / Math.max(0.05, now.stride / 2.4));
      state.phase =
        swims?.phase ?? (state.phase + Math.min(moved / now.stride, dt / QUICKEST_CYCLE)) % 1;
      now.angles(state.phase, swims?.effort ?? effort, after);
      const ease = state.blend * state.blend * (3 - 2 * state.blend);
      blendAngles(before, after, ease, angles);
      blendAngles(angles, angles, 0, held);
      lookAngles(angles, look, state.posture, trunk);
      if (state.posture === "stand") crouch(angles, drop * state.blend);
      strike.swing(angles, look.pitch, trunk, dt);
      state.pitchHeld = state.pitchFrom + (trunk - state.pitchFrom) * ease;
      state.liftHeld = state.liftFrom + (now.pelvisHeight - state.liftFrom) * ease;
      stride.posture = now;
      stride.phase = state.phase;
      stride.sliding = state.posture !== "stand" && speed > now.stride / QUICKEST_CYCLE;
      stride.pitch = state.pitchHeld * DEG;
      stride.lift = state.liftHeld;
      return stride;
    },
  };
}

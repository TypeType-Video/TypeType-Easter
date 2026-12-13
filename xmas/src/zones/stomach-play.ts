import * as THREE from "three";
import { clamp, mix, smoothstep } from "../core/ease";
import type { Motion } from "../crawl";
import type { Swimming } from "../human/human-swim";
import { PRONE_ROLL } from "../sill";
import type { Walker, WalkInput } from "../walk";
import type { Stomach } from "./stomach";
import { STOMACH_LENGTH } from "./stomach-shader";
import type { Whirl } from "./whirl";

const FAR = 0.5;
const PRONE = 0.5;
export const TIPS = 0.34;
export const DOORSTEP = 0.45;
const RING_AHEAD = 0.4;
const WELCOME_FROM = 3;
const PASS_REACH = 0.8;
const PLUNGE = 1.5;
const STROKE = 1.9;
const HURRIED = 1.25;
const THRUST = 2.1;
const SYRUP = 2;
const CURRENT = 0.11;
const SHOVE = 1.5;
const SIPHON = 3.4;
const CRUISE = 1.05;
const LOW = 0.12;
const FLOATS = 0.24;
const SOAKED = 0.04;

type Swim = {
  eyeY: number;
  tilt: number;
  roll: number;
  gap: number;
  pushed: boolean;
  passed: boolean;
};
type Look = { readonly yaw: number; readonly pitch: number };

export type StomachPlay = {
  readonly prone: boolean;
  readonly plunging: boolean;
  readonly speed: THREE.Vector3;
  readonly stroke: Swimming;
  readonly motion: Motion;
  enter(walker: Walker, fromY: number, pushed: number): void;
  update(dt: number, walker: Walker, input: WalkInput, look: Look, level: number): Swim;
};

export function createStomachPlay(stomach: Stomach, whirl: Whirl): StomachPlay {
  const state = {
    bathed: 0,
    welcome: 0,
    passed: false,
    clock: 0,
    fallen: PLUNGE,
    prone: false,
    door: 0,
  };
  const at = new THREE.Vector3();
  const speed = new THREE.Vector3();
  const push = new THREE.Vector3();
  const stroke: Swimming = { phase: 0, effort: 0, lean: 40 };
  const motion: Motion = { pace: 1, lift: 0, bend: 0, roll: 0, sway: 0, drag: 0 };
  const turn = new THREE.Euler(0, 0, 0, "YXZ");
  const pylorus = stomach.pylorusZ();
  const swimming = (dt: number, input: WalkInput, look: Look): void => {
    const axis = (input.forward ? 1 : 0) - (input.back ? 1 : 0);
    const side = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    const climb = input.jump ? 1 : 0;
    const wants = Math.min(1, Math.abs(axis) + Math.abs(side) + climb);
    const beat = input.run ? HURRIED : STROKE;
    const might = THRUST * (1 - 0.85 * whirl.swallow);
    stroke.effort += (wants - stroke.effort) * (1 - Math.exp(-4 * dt));
    stroke.phase = (stroke.phase + dt / mix(4.2, beat, stroke.effort)) % 1;
    const p = stroke.phase;
    const pull = smoothstep(0.28, 0.42, p) * (1 - smoothstep(0.6, 0.72, p));
    const kick = smoothstep(0.78, 0.86, p) * (1 - smoothstep(0.94, 1, p));
    push.set(side * 0.7, 0, -(axis < 0 ? 0.6 * axis : axis));
    push.applyEuler(turn.set(look.pitch, -look.yaw, 0)).setY(push.y + 0.8 * climb);
    if (push.lengthSq() > 1) push.normalize();
    speed.addScaledVector(push, dt * might * (0.22 + 0.85 * pull + 1.5 * kick) * (STROKE / beat));
    motion.drag = stroke.effort * pull;
    motion.bend = stroke.effort * (0.035 * pull - 0.03 * kick);
    motion.lift = stroke.effort * 0.012 * (pull - kick);
    const steep = (look.pitch * 180) / Math.PI;
    const lean = mix(40, clamp(60 - 0.5 * steep, 28, 95), stroke.effort);
    stroke.lean += (lean - stroke.lean) * (1 - Math.exp(-2.2 * dt));
  };

  const hold = (): number => {
    const s = stomach.sOf(at.z);
    const [cx, cy] = [stomach.centerX(at.z), stomach.centerY(at.z)];
    const [dx, dy] = [at.x - cx, at.y - cy];
    const a = Math.atan2(dx, dy);
    const wall = stomach.wall(s, a);
    const most = Math.max(0.02, wall - Math.min(0.42, 0.5 * wall));
    const out = Math.hypot(dx, dy);
    if (out > most) {
      const [nx, ny] = [dx / out, dy / out];
      at.x = cx + nx * most;
      at.y = cy + ny * most;
      const into = Math.max(0, speed.x * nx + speed.y * ny);
      speed.x -= into * nx;
      speed.y -= into * ny;
    }
    return wall - Math.min(out, most);
  };

  return {
    get prone() {
      return state.prone;
    },
    get plunging() {
      return state.fallen < PLUNGE && state.bathed < SOAKED;
    },
    speed,
    stroke,
    motion,
    enter(walker, fromY, pushed) {
      Object.assign(state, { bathed: 0, welcome: 0, passed: false, prone: false, fallen: 0 });
      state.door = walker.z;
      at.set(walker.x, fromY, walker.z);
      speed.set(0, 0, -pushed);
    },
    update(dt, walker, input, look, level) {
      state.clock += dt;
      state.fallen += dt;
      const under = smoothstep(-FLOATS, -0.04, level - at.y);
      if (under > 0.5) state.bathed += dt;
      if (state.fallen > PLUNGE && under > 0) swimming(dt, input, look);
      speed.y += dt * (mix(-9.81, 0.015, under) + 0.12 * Math.sin(state.clock * 0.7) * under);
      const sinking = smoothstep(3.6, 2.6, state.fallen);
      speed.y += dt * 3.2 * sinking * under * (level - CRUISE - at.y);
      state.welcome = Math.max(state.welcome, whirl.strength);
      const { waves } = stomach.update(state.clock, state.welcome);
      const pushed = waves.some((s) => {
        const ring = stomach.start - s * STOMACH_LENGTH;
        return s >= 0 && at.z < ring + 0.6 && at.z > ring - RING_AHEAD;
      });
      whirl.stir(dt, at.z, state.bathed);
      const drawn = whirl.swallow * mix(FAR, 1, smoothstep(2.2, 0.9, at.z - pylorus));
      if (at.z < pylorus + PASS_REACH && whirl.swallow > 0.2) state.passed = true;
      const flow = CURRENT + (pushed && whirl.strength === 0 ? SHOVE : 0) + SIPHON * drawn;
      if (under > 0.5 && whirl.strength > 0) whirl.pull(at, speed, dt);
      if (under > 0.5 || drawn > 0) {
        speed.z -= dt * flow * SYRUP;
        const guided = 1 - Math.exp(-4 * drawn * dt);
        at.x += (stomach.centerX(at.z - 0.15) - at.x) * guided;
        at.y += (stomach.centerY(at.z - 0.15) - LOW * drawn - at.y) * guided;
      }
      speed.multiplyScalar(Math.exp(-dt * (SYRUP * under + 0.9 * under * speed.length())));
      at.addScaledVector(speed, dt);
      state.door = Math.max(stomach.start - DOORSTEP, Math.min(state.door, at.z));
      if (at.z > state.door) speed.z = Math.min(0, speed.z);
      at.z = clamp(at.z, state.passed ? pylorus - 1 : pylorus + 0.35, state.door);
      const gap = hold();
      state.prone =
        at.z < pylorus + WELCOME_FROM && stomach.halfWidthAt(at.z, stomach.centerY(at.z)) < PRONE;
      walker.x = at.x;
      walker.z = at.z;
      walker.speed = speed.length();
      const dive = smoothstep(0, 0.25, state.fallen) * (1 - smoothstep(0.9, 2.6, state.fallen));
      const hung = 1 - smoothstep(0, 0.45, state.fallen);
      return {
        eyeY: at.y,
        tilt: -TIPS * hung - 0.5 * dive - 0.12 * whirl.strength * (1 - whirl.swallow),
        roll:
          PRONE_ROLL * hung +
          0.05 * (1 - hung) * Math.sin(state.clock * 0.53) +
          0.14 * dive * Math.sin(state.fallen * 2.4) +
          0.05 * whirl.spin,
        gap,
        pushed,
        passed: state.passed,
      };
    },
  };
}

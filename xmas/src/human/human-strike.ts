import * as THREE from "three";
import { clamp, smooth } from "../core/ease";
import type { JointAngles } from "./human-joints";
import type { Frames } from "./human-kinematics";
import type { Drive } from "./human-ragdoll";

const WIND = 0.06;
const HIT = 0.15;
const HELD = 0.27;
const BACK = 0.7;
const ELBOW_BENT = -118;
const ELBOW_OUT = -10;
const DEG = 180 / Math.PI;

export type Strike = {
  press(hold: number, left: THREE.Vector3, right: THREE.Vector3): void;
  go(at: THREE.Vector3): void;
  drives(goal: Frames): readonly Drive[];
  readonly on: boolean;
  swing(angles: JointAngles, pitch: number, trunk: number, dt: number): void;
};

const from = (a: JointAngles[keyof JointAngles], axis: "x" | "y" | "z"): number => a?.[axis] ?? 0;

export function createStrike(): Strike {
  const state = { time: BACK, reach: 0 };
  const pressed = { hold: 0, left: new THREE.Vector3(), right: new THREE.Vector3() };
  const push = (goal: Frames, part: "handL" | "handR", at: THREE.Vector3): readonly Drive[] => {
    const wrist = goal.get(part);
    if (!wrist) return [];
    const to = { p: wrist.p.clone().lerp(at, pressed.hold), q: wrist.q.clone() };
    return [{ part, to, hz: 7, force: 420 * pressed.hold, torque: 40, carry: 1 }];
  };
  const target = new THREE.Vector3();
  const hand = { p: new THREE.Vector3(), q: new THREE.Quaternion() };
  return {
    get on() {
      return state.time < BACK;
    },
    press(hold, left, right) {
      pressed.hold = hold;
      pressed.left.copy(left);
      pressed.right.copy(right);
    },
    go(at) {
      target.copy(at);
      state.time = 0;
    },
    drives(goal) {
      if (pressed.hold > 0.02)
        return [...push(goal, "handL", pressed.left), ...push(goal, "handR", pressed.right)];
      const wrist = goal.get("handR");
      if (state.time >= BACK || !wrist) return [];
      hand.p.copy(wrist.p).lerp(target, state.reach);
      hand.q.copy(wrist.q);
      return [{ part: "handR", to: hand, hz: 11, force: 900, torque: 90, carry: 2 }];
    },
    swing(angles, pitch, trunk, dt) {
      if (state.time >= BACK) return;
      state.time += dt;
      const t = state.time;
      const hold =
        t < WIND ? smooth(t / WIND) : 1 - smooth(clamp((t - HELD) / (BACK - HELD), 0, 1));
      const out = smooth(clamp((t - WIND) / (HIT - WIND), 0, 1));
      state.reach = out * hold;
      const lift = clamp(-90 - pitch * DEG - trunk, -128, 20);
      const mixed = (a: number, b: number): number => a + (b - a) * hold;
      angles.armR = {
        x: mixed(from(angles.armR, "x"), lift - 8 * (1 - out)),
        y: mixed(from(angles.armR, "y"), 0),
        z: mixed(from(angles.armR, "z"), 4),
      };
      angles.foreR = {
        x: mixed(from(angles.foreR, "x"), ELBOW_BENT + (ELBOW_OUT - ELBOW_BENT) * out),
        y: mixed(from(angles.foreR, "y"), 0),
      };
    },
  };
}

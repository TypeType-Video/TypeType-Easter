import * as THREE from "three";
import { clamp01, mix, settle } from "../core/ease";
import { range } from "../core/range";
import { BONE, boneModel, clawModel, jointModel } from "./drag-arm-model";
import type { Dragged } from "./drag-body";
import { CUES, HALF_BAR, SLABS } from "./drag-time";

const TRUNK = 3;
const CLAW = 0.8;
const HIGH = 2.5;
const FIRST = { x: 0.82, z: 0.1 };
const REACH = 2 * BONE * 0.985;

export type Arms = {
  readonly group: THREE.Group;
  readonly grip: THREE.Vector3;
  update(t: number, body: Dragged, floor: number): void;
};

type Arm = {
  readonly side: -1 | 1;
  readonly bones: readonly THREE.Group[];
  readonly joints: readonly THREE.Group[];
  readonly claw: ReturnType<typeof clawModel>;
  readonly at: THREE.Vector3;
  readonly points: readonly THREE.Vector3[];
};

const UP = new THREE.Vector3(0, 1, 0);
const along = new THREE.Vector3();
const want = new THREE.Vector3();
const turn = new THREE.Quaternion();

function spring(p: number): number {
  return p <= 0 ? 0 : 1 - Math.exp(-p * 5.5) * Math.cos(p * 8);
}

function stretch(bone: THREE.Group, from: THREE.Vector3, to: THREE.Vector3): void {
  along.copy(to).sub(from);
  const far = along.length() || 1e-3;
  bone.position.copy(from);
  bone.quaternion.setFromUnitVectors(UP, along.multiplyScalar(1 / far));
  bone.scale.set(1, far / BONE, 1);
}

function makeArm(side: -1 | 1, group: THREE.Group): Arm {
  const bones = range(0, 2 + TRUNK).map((k) => boneModel(k > 1 ? 0.12 : 0.1));
  const joints = range(0, 2 + TRUNK).map((k) => jointModel(k > 1 ? 0.17 : 0.145));
  const claw = clawModel();
  claw.root.scale.setScalar(CLAW);
  group.add(...bones, ...joints, claw.root);
  const points = range(0, 3 + TRUNK).map(() => new THREE.Vector3());
  return { side, bones, joints, claw, at: new THREE.Vector3(), points };
}

function roofReach(t: number, arm: Arm, body: Dragged, into: THREE.Vector3): number {
  const first = CUES.bursts[arm.side > 0 ? 0 : 1];
  const age = t - first;
  const rise = age <= 0 ? 0 : spring(age / 0.62);
  const x = body.home + arm.side * (FIRST.x + 0.12 * Math.sin(t * 3 + arm.side));
  into.set(x, mix(-1.1, HIGH + 0.06 * Math.sin(t * 5), rise), FIRST.z);
  const down = clamp01((t - CUES.slam + 0.16) / 0.16) ** 2;
  const lift = 0.22 * settle((t - CUES.slam + 0.45) / 0.28) * (1 - down);
  into.y += lift;
  const shoulder = body.shoulders[arm.side > 0 ? 1 : 0];
  want.copy(shoulder).setX(shoulder.x + arm.side * 0.2);
  want.y += 0.03;
  into.lerp(want, down);
  const ready = age < 0.1 ? 0 : settle((age - 0.1) / 0.25);
  return mix(ready * (1 + 0.06 * Math.sin(t * 21)), 0.1, settle((t - CUES.slam + 0.02) / 0.06));
}

function offer(t: number, body: Dragged, into: THREE.Vector3): number {
  const out = settle((t - CUES.offer + 0.35) / 0.45);
  const back = settle((t - CUES.snap - 0.55) / 0.35);
  want.set(body.home + 0.98, body.shoulders[1].y - 0.12, 0.45);
  want.y += 0.05 * Math.sin(t * 2.6);
  const lunge = settle((t - CUES.snap + 0.09) / 0.09) * (1 - settle((t - CUES.snap - 0.4) / 0.3));
  want.lerp(along.copy(body.hand), 0.85 * lunge);
  into.lerp(want, out * (1 - back));
  const calls = 0.55 + 0.45 * Math.cos((t - CUES.offer) * 7.4);
  const shut = settle((t - CUES.snap) / 0.06) * (1 - settle((t - CUES.snap - 0.3) / 0.2));
  return mix(0.1, mix(0.35 + 0.65 * calls, 0, shut), out * (1 - back));
}

function carry(t: number, arm: Arm, body: Dragged, into: THREE.Vector3): number {
  const near = settle((t - CUES.gone + 0.5) / 0.4);
  if (near <= 0) return 0.1;
  const wind = settle((t - CUES.wind) / 0.55);
  const hurl = clamp01((t - CUES.hurl + 0.11) / 0.13) ** 2;
  const gone = settle((t - CUES.hurl) / 0.5);
  want.copy(body.chest);
  want.x += arm.side * (0.27 + 0.35 * gone);
  want.y += 0.75 * wind - 1.75 * hurl + 0.4 * gone;
  want.z = 0.12;
  into.lerp(want, near);
  return mix(0.1, 1, settle((t - CUES.hurl + 0.02) / 0.06));
}

export function createArms(): Arms {
  const group = new THREE.Group();
  const arms = [makeArm(-1, group), makeArm(1, group)];
  const grip = new THREE.Vector3();
  return {
    group,
    grip,
    update(t, body, floor) {
      grip.set(0, 0, 0);
      for (const arm of arms) {
        const { side, at, points, claw } = arm;
        const open = { amount: roofReach(t, arm, body, at) };
        if (side > 0 && t > CUES.offer - 0.4 && t < CUES.snap + 1) open.amount = offer(t, body, at);
        if (t > CUES.gone - 0.5) open.amount = carry(t, arm, body, at);
        grip.addScaledVector(at, 0.5);
        const jerk = SLABS.reduce((sum, cue) => sum + Math.exp(-(((t - cue) / 0.12) ** 2)), 0);
        const base = points[2];
        const bend = points[1];
        const hand = points[0];
        if (!base || !bend || !hand) continue;
        hand.copy(at);
        base.set(
          body.home + side * (0.86 + 0.05 * Math.sin(t * 2.1 + side)),
          at.y - 1.95 - 0.3 * jerk,
          -0.05,
        );
        if (t < HALF_BAR * 3) base.y = Math.max(base.y, floor - 1.6);
        along.copy(hand).sub(base);
        const span = Math.min(along.length(), REACH);
        along.normalize();
        base.copy(hand).addScaledVector(along, -span);
        const high = Math.sqrt(Math.max(0, BONE * BONE - (span * span) / 4));
        want.set(side, 0.1, 0.35);
        want.addScaledVector(along, -want.dot(along)).normalize();
        bend.copy(base).add(hand).multiplyScalar(0.5).addScaledVector(want, high);
        for (const k of range(3, points.length))
          points[k]?.set(
            base.x + side * 0.1 * Math.sin(t * 1.7 + k * 1.3) * (k - 2),
            base.y - BONE * 1.02 * (k - 2),
            -0.05,
          );
        arm.bones.forEach((bone, k) => {
          const low = points[k + 1];
          const top = points[k];
          if (low && top) stretch(bone, low, top);
        });
        arm.joints.forEach((joint, k) => {
          const here = points[k + 1];
          if (here) joint.position.copy(here);
        });
        along.copy(hand).sub(bend).normalize();
        if (t > CUES.slam - 0.1 && t < CUES.offer - 0.3)
          along.lerp(want.set(-side, 0.12, 0.1), 0.8);
        claw.root.position.copy(hand).addScaledVector(along, -0.16);
        claw.root.quaternion.slerp(turn.setFromUnitVectors(UP, along.normalize()), 0.5);
        claw.open(open.amount);
      }
    },
  };
}

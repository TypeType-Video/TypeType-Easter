import * as THREE from "three";
import type { Person, Pose } from "../ending/staff";
import type { RaceWorld } from "./race-world";

const FACE = [
  ["jaw", 1, 0.42],
  ["orbicularis03.L", 1, 0.5],
  ["orbicularis03.R", 1, 0.5],
  ["oculi01.L", 1, 0.45],
  ["oculi01.R", 1, 0.45],
] as const;
const TWIST = [
  ["spine03", 0.28],
  ["neck01", 0.3],
  ["head", 0.42],
] as const;
const FARTHEST = 2.35;
const RAISED: Pose = {
  "upperarm01.L": [0.45, 1, 0.2],
  "lowerarm01.L": [-0.25, 1, 0.1],
  "upperarm01.R": [-0.45, 1, 0.2],
  "lowerarm01.R": [0.25, 1, 0.1],
};
const CHEER: Pose = {
  "upperarm01.L": [0.9, 0.8, 0.1],
  "lowerarm01.L": [0.25, 1, 0.15],
  "upperarm01.R": [-0.9, 0.8, 0.1],
  "lowerarm01.R": [-0.25, 1, 0.15],
};
export type Acting = {
  yaw: number;
  raise: number;
  cheer: number;
  drop: number;
  menace: number;
};

export const freshActing = (): Acting => ({
  yaw: 0,
  raise: 0,
  cheer: 0,
  drop: 0,
  menace: 0,
});

const facing = new THREE.Quaternion();
const parent = new THREE.Quaternion();
const turn = new THREE.Quaternion();
const dir = new THREE.Vector3();
const hand = new THREE.Vector3();
const other = new THREE.Vector3();
const UP = new THREE.Vector3(0, 1, 0);
const ACROSS = new THREE.Vector3(1, 0, 0);

function strike(person: Person, pose: Pose, amount: number): void {
  if (amount < 0.01) return;
  person.root.getWorldQuaternion(facing);
  for (const name in pose) {
    const to = pose[name];
    if (to)
      person.aim(
        name,
        dir
          .set(...to)
          .normalize()
          .applyQuaternion(facing),
        amount,
      );
  }
}

function twist(person: Person, angle: number): void {
  for (const [name, share] of TWIST) {
    const b = person.bone(name);
    if (!b.parent) continue;
    b.parent.getWorldQuaternion(parent);
    person.root.getWorldQuaternion(facing);
    turn.setFromAxisAngle(dir.copy(UP).applyQuaternion(facing), angle * share);
    b.quaternion.premultiply(parent).premultiply(turn).premultiply(parent.invert());
  }
}

export function speak(person: Person, open: number, pain: number, menace: number): void {
  FACE.forEach(([name, , most], i) => {
    const amount = i === 0 ? Math.max(open, pain * 0.6) : i < 3 ? -pain : pain + menace;
    const b = person.bone(name);
    b.quaternion.multiply(turn.setFromAxisAngle(ACROSS, most * amount));
  });
}

function ease(now: number, want: number, dt: number, rate: number): number {
  return now + (want - now) * Math.min(1, dt * rate);
}

export function perform(w: RaceWorld, dt: number): void {
  const { rivals, player, chief: c, acting: a, state, song } = w;
  const me = rivals[0];
  const person = me?.chair.rider;
  if (!me || !person) return;
  if (state.falling > 0) {
    if (c.arm) w.props.toss(c.arm, 2, 4, -3);
    c.arm = null;
    return;
  }
  const { root } = me.chair;
  a.raise = ease(a.raise, c.mood === "raise" ? 1 : 0, dt, 14);
  a.cheer = ease(a.cheer, c.first ? 1 : 0, dt, 6);
  const gap = player.z - me.z;
  const angle = Math.atan2(me.x - player.x, me.z - player.z);
  const watching = !c.first && gap > -2.5 && gap < 12 && (c.mood !== "ride" || c.hold > 1.1);
  const want = watching ? Math.max(-FARTHEST, Math.min(FARTHEST, angle)) : 0;
  a.yaw = ease(a.yaw, want, dt, 9);
  root.updateMatrixWorld(true);
  strike(person, RAISED, a.raise);
  strike(person, CHEER, a.cheer * (0.8 + 0.2 * Math.sin((state.time * Math.PI * 2) / 0.4)));
  twist(person, a.yaw);
  a.menace = ease(a.menace, c.mood === "ride" ? Math.min(0.5, c.rage * 0.12) : 1, dt, 10);
  speak(person, song.mouth(), c.pain, a.menace);
  if (!c.arm) return;
  person.bone("wrist.L").getWorldPosition(hand);
  person.bone("wrist.R").getWorldPosition(other);
  hand.add(other).multiplyScalar(0.5);
  w.props.hold(c.arm, hand, -me.v);
}

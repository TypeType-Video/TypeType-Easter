import * as THREE from "three";
import { mix, settle } from "../core/ease";
import { blendPose, type Person } from "../ending/staff";
import { poseAt } from "./drag-pose";
import { CUES, depthAt, HALF_BAR, SLABS } from "./drag-time";

const FOLLOW = 17;
const FACING = 0.3;
const CATCH = 0.9;
const BONES = [
  "spine01",
  "head",
  "upperarm01.L",
  "lowerarm01.L",
  "upperarm01.R",
  "lowerarm01.R",
  "upperleg01.L",
  "lowerleg01.L",
  "upperleg01.R",
  "lowerleg01.R",
] as const;

export type Dragged = {
  readonly home: number;
  readonly chest: THREE.Vector3;
  readonly hand: THREE.Vector3;
  readonly shoulders: readonly [THREE.Vector3, THREE.Vector3];
  readonly lean: number;
  catch(): void;
  update(dt: number, t: number): void;
  release(): void;
};

function swing(t: number): number {
  const turned = { z: 0 };
  SLABS.forEach((at, k) => {
    const age = t - at;
    if (age <= 0) return;
    const way = k % 2 ? -1 : 1;
    turned.z += way * 0.34 * Math.exp(-age * 1.5) * Math.sin(age * 5.2);
  });
  return turned.z;
}

export function createDragged(person: Person, holder: THREE.Object3D): Dragged {
  const root = person.bone("root");
  const rest = { at: root.position.clone(), turn: root.quaternion.clone() };
  const held = new Map(BONES.map((name) => [name, new THREE.Quaternion()]));
  const caught = {
    at: new THREE.Vector3(),
    turn: new THREE.Quaternion(),
    hips: new THREE.Vector3(),
    hipsTurn: new THREE.Quaternion(),
    lift: 0,
  };
  const want = new THREE.Quaternion();
  const tilt = new THREE.Euler();
  const chest = new THREE.Vector3();
  const hand = new THREE.Vector3();
  const shoulders = [new THREE.Vector3(), new THREE.Vector3()] as const;
  const live = { home: 0, lean: 0 };
  const measure = (): void => {
    holder.updateMatrixWorld(true);
    person.bone("upperarm01.L").getWorldPosition(shoulders[1]);
    person.bone("upperarm01.R").getWorldPosition(shoulders[0]);
    person.bone("wrist.L").getWorldPosition(hand);
    chest.copy(shoulders[0]).add(shoulders[1]).multiplyScalar(0.5);
    chest.y -= 0.13 * Math.cos(holder.rotation.z);
  };
  return {
    chest,
    hand,
    shoulders,
    get home() {
      return live.home;
    },
    get lean() {
      return live.lean;
    },
    catch() {
      for (const [name, turn] of held) turn.copy(person.bone(name).quaternion);
      caught.at.copy(holder.position);
      caught.turn.copy(holder.quaternion);
      caught.hips.copy(root.position);
      caught.hipsTurn.copy(root.quaternion);
      caught.lift = person.root.position.y;
      holder.updateMatrixWorld(true);
      live.home = root.getWorldPosition(new THREE.Vector3()).x;
      live.lean = 0;
      measure();
    },
    update(dt, t) {
      const up = settle(t / CATCH);
      const crushed = settle((t - CUES.slam) / 0.1) * (1 - settle((t - (SLABS[0] ?? 0)) / 0.2));
      const offered = settle((t - CUES.offer) / 0.5) * (1 - settle((t - 13 * HALF_BAR) / 0.3));
      live.lean = swing(t) + 0.2 * offered;
      const sway = 0.1 * Math.sin(t * 1.9) * settle((t - 4) / 2);
      holder.position.set(
        mix(caught.at.x, live.home + sway, up),
        mix(caught.at.y, 0, up) - depthAt(t),
        mix(caught.at.z, 0, up),
      );
      tilt.set(0, FACING + 0.5 * Math.sin(t * 1.4) * settle((t - 3.6) / 1), live.lean, "ZYX");
      holder.quaternion.copy(caught.turn).slerp(want.setFromEuler(tilt), up);
      holder.updateMatrixWorld(true);
      const { a, b, k } = poseAt(t);
      blendPose(person, a, b, k);
      const ease = 1 - Math.exp(-dt * FOLLOW);
      for (const [name, turn] of held) {
        const { quaternion } = person.bone(name);
        quaternion.copy(turn.slerp(quaternion, ease));
      }
      root.position.lerpVectors(caught.hips, rest.at, up);
      root.quaternion.copy(caught.hipsTurn).slerp(rest.turn, up);
      person.root.position.y = mix(caught.lift, 0, up) - 0.34 * crushed;
      measure();
    },
    release() {
      root.position.copy(rest.at);
      root.quaternion.copy(rest.turn);
      person.root.position.y = 0;
      person.rest();
    },
  };
}

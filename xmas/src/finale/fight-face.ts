import * as THREE from "three";
import { materialOf } from "../core/material-of";
import type { Person } from "../ending/staff";

const PARTS = /eyebrow|eyelashes|high-poly/;
const EASE = 3.5;

export type Face = {
  hurt(pain: number): void;
  update(dt: number): void;
};

export function giveEyes(me: Person, donor: Person): void {
  const scale =
    me.bone("levator02.L").position.length() / donor.bone("levator02.L").position.length();
  const shrink = new THREE.Matrix4().makeScale(scale, scale, scale);
  const parts: THREE.SkinnedMesh[] = [];
  donor.root.traverse((node) => {
    if (node instanceof THREE.SkinnedMesh && PARTS.test(materialOf(node).name)) parts.push(node);
  });
  for (const part of parts) {
    const mesh = new THREE.SkinnedMesh(part.geometry, part.material);
    const bones = part.skeleton.bones.map((b) => me.bone(b.name));
    const inverses = part.skeleton.boneInverses.map((m) => shrink.clone().multiply(m));
    mesh.frustumCulled = false;
    mesh.renderOrder = part.renderOrder;
    me.root.add(mesh);
    mesh.bind(new THREE.Skeleton(bones, inverses), part.bindMatrix);
  }
}

export function createFace(person: Person): Face {
  const bones = [
    "jaw",
    "risorius03.L",
    "risorius03.R",
    "orbicularis03.L",
    "orbicularis03.R",
    "orbicularis04.L",
    "orbicularis04.R",
    "oculi01.L",
    "oculi01.R",
  ].map((n) => person.bone(n));
  const rest = bones.map((b) => b.quaternion.clone());
  const turn = new THREE.Quaternion();
  const axis = new THREE.Vector3();
  const state = { want: 0, now: 0 };
  const bend = (k: number, x: number, y: number, z: number, angle: number): void => {
    const b = bones[k];
    const r = rest[k];
    if (!b || !r) return;
    axis.set(x, y, z);
    b.quaternion.copy(r).multiply(turn.setFromAxisAngle(axis, angle));
  };
  return {
    hurt(pain) {
      state.want = Math.max(state.want, Math.min(1, pain));
    },
    update(dt) {
      state.now +=
        (state.want - state.now) * Math.min(1, (state.want > state.now ? 25 : EASE) * dt);
      state.want = Math.max(0, state.want - dt * 1.2);
      const k = state.now;
      bend(0, 1, 0, 0, 0.2 * k);
      bend(1, 0, 0, 1, 0.5 * k);
      bend(2, 0, 0, 1, -0.5 * k);
      bend(3, 1, 0, 0, -0.45 * k);
      bend(4, 1, 0, 0, -0.45 * k);
      bend(5, 1, 0, 0, 0.35 * k);
      bend(6, 1, 0, 0, 0.35 * k);
      bend(7, 1, 0, 0, 0.4 * k);
      bend(8, 1, 0, 0, 0.4 * k);
    },
  };
}

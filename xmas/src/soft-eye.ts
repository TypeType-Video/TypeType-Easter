import * as THREE from "three";

const LASTS = 1.1;
const SLOW = 5;
const FAST = 90;

export type SoftEye = {
  hold(eye: THREE.Object3D): void;
  ease(eye: THREE.Object3D, dt: number): void;
};

export function createSoftEye(): SoftEye {
  const state = { time: LASTS };
  const at = new THREE.Vector3();
  const turn = new THREE.Quaternion();
  return {
    hold(eye) {
      at.copy(eye.position);
      turn.copy(eye.quaternion);
      state.time = 0;
    },
    ease(eye, dt) {
      if (state.time >= LASTS) return;
      state.time += dt;
      const t = Math.min(1, state.time / LASTS);
      const near = 1 - Math.exp(-(SLOW + FAST * t * t * t) * dt);
      at.lerp(eye.position, near);
      turn.slerp(eye.quaternion, near);
      eye.position.copy(at);
      eye.quaternion.copy(turn);
    },
  };
}

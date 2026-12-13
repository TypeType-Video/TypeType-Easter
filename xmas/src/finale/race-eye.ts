import * as THREE from "three";
import { settle } from "../core/ease";
import { IMPACT } from "./sprawl";

const SWING = 0.76;
const eye = new THREE.Vector3();
const aim = new THREE.Vector3();
const low = new THREE.Vector3();
const facing = new THREE.Quaternion();
const look = new THREE.Matrix4();
const roll = new THREE.Quaternion();
const AHEAD = new THREE.Vector3(0, 0, 1);

export function chaseEye(
  camera: THREE.PerspectiveCamera,
  center: THREE.Vector3,
  time: number,
  p: number,
): void {
  const out = settle(time / 0.85);
  const swing = settle((p - SWING) / (1 - SWING));
  const level = IMPACT.eye.y - IMPACT.hips;
  eye.set(0.9 * Math.sin(time * 1.15), 2.9 + 0.3 * Math.sin(time * 1.9), 1.9);
  eye.lerp(low.set(0, level, IMPACT.eye.z), swing).add(center);
  aim
    .set(0, -1.2, -0.15)
    .lerp(low.set(0, level - 0.15, 0), swing)
    .add(center);
  look.lookAt(eye, aim, camera.up);
  facing.setFromRotationMatrix(look);
  const sway = 0.13 * Math.sin(time * 1.4) + 0.012 * p * Math.sin(time * 43);
  facing.multiply(roll.setFromAxisAngle(AHEAD, sway * (1 - swing)));
  camera.position.lerp(eye, out);
  camera.quaternion.slerp(facing, out);
  const wide = 72 - 8 * out;
  camera.fov = wide + (34 - wide) * swing;
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
}

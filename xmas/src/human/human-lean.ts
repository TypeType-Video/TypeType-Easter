import * as THREE from "three";
import { clamp } from "../core/ease";
import type { JointAngles } from "./human-joints";
import type { Frame } from "./human-kinematics";

const MOST = 0.6;
const DEG = Math.PI / 180;
const SIDE = new THREE.Vector3(1, 0, 0);

const across = new THREE.Vector3();
const turn = new THREE.Quaternion();

function leanOf(offset: THREE.Vector3, rise: number): number {
  const now = Math.atan2(offset.y, Math.hypot(offset.x, offset.z));
  const wanted = Math.asin(clamp(rise / Math.max(offset.length(), 1e-3), -1, 1));
  return clamp(now - wanted, -MOST, MOST);
}

export function leanToEye(
  pelvis: Frame,
  offset: THREE.Vector3,
  eye: THREE.Vector3,
  yaw: THREE.Quaternion,
  angles: JointAngles,
): void {
  const lean = leanOf(offset, eye.y - pelvis.p.y);
  turn.setFromAxisAngle(across.copy(SIDE).applyQuaternion(yaw), lean);
  offset.applyQuaternion(turn);
  pelvis.q.premultiply(turn);
  pelvis.p.x = eye.x - offset.x;
  pelvis.p.z = eye.z - offset.z;
  for (const arm of ["armL", "armR"] as const)
    angles[arm] = { ...angles[arm], x: (angles[arm]?.x ?? 0) - lean / DEG };
}

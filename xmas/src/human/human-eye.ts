import * as THREE from "three";
import type { Frames } from "./human-kinematics";
import type { HumanModel } from "./human-model";

const EYE_OVER_HEAD_BONE = new THREE.Vector3(0, 0.058, 0.09);

export type EyeRest = { readonly local: THREE.Vector3; readonly stand: number };

export function measureEye(model: HumanModel): EyeRest {
  const headPiece = model.pieces.get("head");
  const headBone = model.bones.get("head");
  if (!headPiece || !headBone) throw new Error("head missing");
  const rest = headBone.getWorldPosition(new THREE.Vector3()).add(EYE_OVER_HEAD_BONE);
  const lowest = Math.min(
    ...[...model.pieces.values()].map((p) => Math.min(p.a.y, p.b.y) - p.radius),
  );
  return { local: rest.clone().sub(headPiece.centre), stand: rest.y - lowest };
}

export function seeFrom(
  frames: Frames,
  local: THREE.Vector3,
  eye: THREE.Vector3,
  gaze: THREE.Quaternion,
): void {
  const head = frames.get("head");
  if (!head) return;
  eye.copy(local).applyQuaternion(head.q).add(head.p);
  gaze.copy(head.q);
}

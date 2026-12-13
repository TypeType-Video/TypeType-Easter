import * as THREE from "three";
import type { JointAngles } from "./human-joints";
import type { Frames } from "./human-kinematics";
import type { Ragdoll } from "./human-ragdoll";
import type { SegmentName } from "./human-segments";

const LEGS: readonly { readonly foot: SegmentName; readonly all: readonly SegmentName[] }[] = [
  { foot: "footL", all: ["thighL", "shinL", "footL"] },
  { foot: "footR", all: ["thighR", "shinR", "footR"] },
];

const stretched = new THREE.Vector3();
const actual = new THREE.Vector3();

export function unfoldLegs(
  ragdoll: Ragdoll,
  frames: Frames,
  goal: Frames,
  angles: JointAngles,
): void {
  const hips = frames.get("pelvis");
  const wanted = goal.get("pelvis");
  if (!hips || !wanted) return;
  for (const leg of LEGS) {
    const foot = frames.get(leg.foot);
    const behind = goal.get(leg.foot);
    if (!foot || !behind) continue;
    stretched.copy(behind.p).sub(wanted.p);
    actual.copy(foot.p).sub(hips.p);
    if (actual.dot(stretched) < 0) ragdoll.place(hips, angles, leg.all);
  }
}

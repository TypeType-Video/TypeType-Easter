import type * as THREE from "three";
import type { JointAngles } from "./human-joints";
import type { HumanModel } from "./human-model";
import type { SegmentName } from "./human-segments";

const DEG = 180 / Math.PI;
const DEEPEST = 0.55;
const ARM_FORWARD = 45;
const ARM_OUT = 10;
const ELBOW = 60;

export function createCrouch(model: HumanModel): (angles: JointAngles, drop: number) => void {
  const at = (part: SegmentName): THREE.Vector3 => {
    const piece = model.pieces.get(part);
    if (!piece) throw new Error(`${part} missing`);
    return piece.joint;
  };
  const thigh = at("thighL").distanceTo(at("shinL"));
  const shin = at("shinL").distanceTo(at("footL"));
  return (angles, drop) => {
    if (drop <= 0.005) return;
    const h = thigh + shin - Math.min(DEEPEST, drop);
    const knee =
      Math.acos(Math.min(1, (h * h - thigh * thigh - shin * shin) / (2 * thigh * shin))) * DEG;
    const hip =
      Math.acos(Math.min(1, (thigh * thigh + h * h - shin * shin) / (2 * thigh * h))) * DEG;
    const ankle =
      Math.acos(Math.min(1, (shin * shin + h * h - thigh * thigh) / (2 * shin * h))) * DEG;
    const k = Math.min(1, drop / DEEPEST);
    const o = angles;
    for (const s of ["L", "R"] as const) {
      o[`thigh${s}`] = { ...o[`thigh${s}`], x: (o[`thigh${s}`]?.x ?? 0) - hip };
      o[`shin${s}`] = { ...o[`shin${s}`], x: (o[`shin${s}`]?.x ?? 0) + knee };
      o[`foot${s}`] = { ...o[`foot${s}`], x: (o[`foot${s}`]?.x ?? 0) - ankle };
      o[`arm${s}`] = {
        ...o[`arm${s}`],
        x: (o[`arm${s}`]?.x ?? 0) - ARM_FORWARD * k,
        z: (o[`arm${s}`]?.z ?? 0) + ARM_OUT * k,
      };
      o[`fore${s}`] = { ...o[`fore${s}`], x: (o[`fore${s}`]?.x ?? 0) - ELBOW * k };
    }
  };
}

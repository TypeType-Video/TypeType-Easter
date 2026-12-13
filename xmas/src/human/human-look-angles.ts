import { mix, wrapAngle } from "../core/ease";
import type { JointAngles } from "./human-joints";
import type { PostureName } from "./human-postures";
import { clearAngles, SEGMENTS } from "./human-segments";

export function blendAngles(
  a: JointAngles,
  b: JointAngles,
  t: number,
  out: JointAngles,
): JointAngles {
  clearAngles(out);
  for (const { name } of SEGMENTS) {
    if (!a[name] && !b[name]) continue;
    const p = a[name] ?? {};
    const q = b[name] ?? {};
    out[name] = {
      x: mix(p.x ?? 0, q.x ?? 0, t),
      y: mix(p.y ?? 0, q.y ?? 0, t),
      z: mix(p.z ?? 0, q.z ?? 0, t),
    };
  }
  return out;
}

const DEG = 180 / Math.PI;

export function lookAngles(
  angles: JointAngles,
  look: { readonly heading: number; readonly yaw: number; readonly pitch: number },
  posture: PostureName,
  trunkPitch: number,
): void {
  const o = angles;
  const turn = wrapAngle(look.yaw - look.heading) * DEG;
  const spine = (o.abdomen?.x ?? 0) + (o.chest?.x ?? 0);
  const nod = -look.pitch * DEG - trunkPitch - spine;
  const state = { neck: turn };
  if (posture === "stand") {
    const chest = Math.max(-30, Math.min(30, turn * 0.3));
    o.chest = { ...o.chest, y: (o.chest?.y ?? 0) + chest };
    state.neck = turn - chest;
  }
  const [neckMost, chestMost, waistMost] = [-58, -13, -23];
  const spill = Math.min(0, nod - neckMost);
  const chestX = Math.max(chestMost, (o.chest?.x ?? 0) + spill);
  const waistX = Math.max(waistMost, (o.abdomen?.x ?? 0) + spill - (chestX - (o.chest?.x ?? 0)));
  if (posture !== "stand") {
    const arch = chestX - (o.chest?.x ?? 0) + waistX - (o.abdomen?.x ?? 0);
    o.chest = { ...o.chest, x: chestX };
    o.abdomen = { ...o.abdomen, x: waistX };
    for (const arm of ["armL", "armR"] as const) o[arm] = { ...o[arm], x: (o[arm]?.x ?? 0) - arch };
  }
  o.head = { x: Math.max(neckMost, nod), y: state.neck, z: 0 };
}

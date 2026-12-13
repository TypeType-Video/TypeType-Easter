import * as THREE from "three";
import { jointOf } from "./human-joints";
import type { Ragdoll } from "./human-ragdoll";
import type { SegmentName } from "./human-segments";

const DEG = 180 / Math.PI;
const q1 = new THREE.Quaternion();
const q2 = new THREE.Quaternion();

export function jointExcess(
  ragdoll: Ragdoll,
  name: SegmentName,
): { joint: string; degrees: number } {
  const live = { worst: { joint: "", degrees: 0 } };
  const part = ragdoll.parts.get(name);
  const parentName = part?.piece.segment.parent;
  const parent = parentName ? ragdoll.parts.get(parentName) : undefined;
  if (part && parent) {
    const a = parent.body.rotation();
    const b = part.body.rotation();
    q1.set(a.x, a.y, a.z, a.w)
      .invert()
      .multiply(q2.set(b.x, b.y, b.z, b.w));
    if (q1.w < 0) q1.set(-q1.x, -q1.y, -q1.z, -q1.w);
    const spec = jointOf(part.name, part.piece.segment.side).radians;
    const ranges = [spec.x, spec.y, spec.z];
    [q1.x, q1.y, q1.z].forEach((c, k) => {
      const r = ranges[k];
      if (!r) return;
      const angle = 2 * Math.asin(Math.min(1, Math.max(-1, c)));
      const over = Math.max(r[0] - angle, angle - r[1], 0) * DEG;
      if (over > live.worst.degrees)
        live.worst = { joint: `${part.name}.${"xyz"[k]}`, degrees: over };
    });
  }
  return live.worst;
}

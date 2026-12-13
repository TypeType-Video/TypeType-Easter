import type * as THREE from "three";

export type Solid = { box: [number, number, number, number] } | { disc: [number, number, number] };
export const PAPER = 0.2;

export function pushOut(p: THREE.Vector3, solids: readonly Solid[], r = 0.32): void {
  for (const s of solids) {
    if ("disc" in s) {
      const dx = p.x - s.disc[0];
      const dz = p.z - s.disc[1];
      const d = Math.hypot(dx, dz);
      const want = s.disc[2] + r;
      if (d < want && d > 1e-5) {
        p.x = s.disc[0] + (dx / d) * want;
        p.z = s.disc[1] + (dz / d) * want;
      }
      continue;
    }
    const [x0, z0, x1, z1] = s.box;
    const nx = Math.max(x0, Math.min(x1, p.x));
    const nz = Math.max(z0, Math.min(z1, p.z));
    const dx = p.x - nx;
    const dz = p.z - nz;
    const d = Math.hypot(dx, dz);
    if (d > 1e-5) {
      if (d < r) {
        p.x = nx + (dx / d) * r;
        p.z = nz + (dz / d) * r;
      }
      continue;
    }
    const l = p.x - x0;
    const q = x1 - p.x;
    const t = p.z - z0;
    const b = z1 - p.z;
    const k = Math.min(l, q, t, b);
    if (k === l) p.x = x0 - r;
    else if (k === q) p.x = x1 + r;
    else if (k === t) p.z = z0 - r;
    else p.z = z1 + r;
  }
}

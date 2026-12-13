import * as THREE from "three";
import { indices } from "../core/range";

export function outward(g: THREE.BufferGeometry): THREE.BufferGeometry {
  const p = g.getAttribute("position");
  const n = g.getAttribute("normal");
  const sum = new Map<string, THREE.Vector3>();
  const out = new Float32Array(p.count * 3);
  const key = (i: number): string =>
    `${Math.round(p.getX(i) * 500)},${Math.round(p.getY(i) * 500)},${Math.round(p.getZ(i) * 500)}`;
  for (const i of indices(0, p.count)) {
    const k = key(i);
    const v = sum.get(k) ?? new THREE.Vector3();
    v.x += n.getX(i);
    v.y += n.getY(i);
    v.z += n.getZ(i);
    sum.set(k, v);
  }
  for (const i of indices(0, p.count)) {
    const v = sum.get(key(i));
    if (v) {
      const l = v.length() || 1;
      out.set([v.x / l, v.y / l, v.z / l], i * 3);
    }
  }
  g.setAttribute("aOut", new THREE.BufferAttribute(out, 3));
  return g;
}

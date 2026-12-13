import * as THREE from "three";
import { indices } from "./core/range";

export type Trail = {
  readonly points: THREE.Vector3[];
  readonly normals: THREE.Vector3[];
  readonly size: number;
};

export function trail(size: number): Trail {
  return { points: [], normals: [], size };
}

export function lay(t: Trail, p: THREE.Vector3, n: THREE.Vector3, spacing: number): void {
  const head = t.points[0];
  if (head && head.distanceToSquared(p) < spacing * spacing) return;
  const point = t.points.length >= t.size ? t.points.pop() : undefined;
  const nrm = t.normals.length >= t.size ? t.normals.pop() : undefined;
  t.points.unshift((point ?? new THREE.Vector3()).copy(p));
  t.normals.unshift((nrm ?? new THREE.Vector3()).copy(n));
}

export function behind(
  t: Trail,
  from: THREE.Vector3,
  distance: number,
  out: THREE.Vector3,
  normal: THREE.Vector3,
): void {
  const held = { previous: from, left: distance };
  for (const i of indices(0, t.points.length)) {
    const point = t.points[i];
    const n = t.normals[i];
    if (!point || !n) break;
    const gap = held.previous.distanceTo(point);
    if (gap >= held.left && gap > 0) {
      out.copy(held.previous).lerp(point, held.left / gap);
      normal
        .copy(t.normals[Math.max(0, i - 1)] ?? n)
        .lerp(n, held.left / gap)
        .normalize();
      return;
    }
    held.left -= gap;
    held.previous = point;
  }
  out.copy(held.previous);
  normal.copy(t.normals[t.normals.length - 1] ?? normal);
}

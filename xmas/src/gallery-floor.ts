import * as THREE from "three";
import { indices } from "./core/range";
import { END, floorY, type Path, STAIR_END } from "./path";
import { rock } from "./rock";
import { RING } from "./tunnel";

export type Opening = { x: number; z: number; half: number };

export function galleryFloor(path: Path, opening: Opening): THREE.BufferGeometry {
  const positions: number[] = [];
  const index: number[] = [];
  const across = 14;
  const live = { rows: 0 };
  for (const zAt = { z: STAIR_END + 0.02 }; zAt.z >= END - 0.4; zAt.z -= RING) {
    const z = zAt.z;
    const half = path.halfWidth(z) + 0.15;
    const cx = path.centerX(z);
    for (const i of indices(0, across + 1)) {
      const x = cx - half + (2 * half * i) / across;
      const near = Math.max(Math.abs(x - opening.x), Math.abs(z - opening.z)) - opening.half;
      const flat = Math.min(1, Math.max(0, (near - 0.75) / 0.4));
      positions.push(x, floorY(z) + Math.max(0, rock(x * 2, 0.5, z * 2)) * 0.09 * flat, z);
    }
    live.rows += 1;
  }
  for (const r of indices(0, live.rows - 1)) {
    for (const i of indices(0, across)) {
      const a = r * (across + 1) + i;
      const b = a + across + 1;
      const qx = (positions[a * 3] ?? 0) / 2 + (positions[(a + 1) * 3] ?? 0) / 2;
      const qz = (positions[a * 3 + 2] ?? 0) / 2 + (positions[b * 3 + 2] ?? 0) / 2;
      if (
        Math.abs(qx - opening.x) < opening.half + 0.06 &&
        Math.abs(qz - opening.z) < opening.half + 0.06
      )
        continue;
      index.push(a, a + 1, b, a + 1, b + 1, b);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

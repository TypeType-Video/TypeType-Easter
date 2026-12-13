import * as THREE from "three";
import { indices } from "../core/range";

export type TubeAttribute = readonly [values: readonly number[], size: number];

function closeSeam(geometry: THREE.BufferGeometry, rings: number, sides: number): void {
  const normal = geometry.getAttribute("normal");
  const first = new THREE.Vector3();
  const last = new THREE.Vector3();
  for (const r of indices(0, rings)) {
    const a = r * (sides + 1);
    first.fromBufferAttribute(normal, a).add(last.fromBufferAttribute(normal, a + sides));
    first.normalize();
    normal.setXYZ(a, first.x, first.y, first.z);
    normal.setXYZ(a + sides, first.x, first.y, first.z);
  }
}

export function tubeGeometry(
  rings: number,
  sides: number,
  attributes: Readonly<Record<string, TubeAttribute>>,
): THREE.BufferGeometry {
  const index: number[] = [];
  for (const r of indices(0, rings - 1)) {
    for (const i of indices(0, sides)) {
      const a = r * (sides + 1) + i;
      const b = a + sides + 1;
      index.push(a, b, a + 1, a + 1, b, b + 1);
    }
  }
  const geometry = new THREE.BufferGeometry();
  for (const [name, [values, size]] of Object.entries(attributes))
    geometry.setAttribute(name, new THREE.Float32BufferAttribute(values, size));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  closeSeam(geometry, rings, sides);
  return geometry;
}

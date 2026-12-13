import type * as THREE from "three";
import { must } from "./must";

export function materialOf(mesh: THREE.Mesh): THREE.Material {
  const material = mesh.material;
  return Array.isArray(material) ? must(material[0], "material") : material;
}

export function materialAs<T extends THREE.Material>(
  mesh: THREE.Mesh,
  kind: abstract new (...args: never[]) => T,
): T {
  const material = materialOf(mesh);
  if (!(material instanceof kind)) throw new Error(`Expected a ${kind.name}.`);
  return material;
}

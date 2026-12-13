import type * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

export function mergeParts(parts: THREE.BufferGeometry[], what: string): THREE.BufferGeometry {
  const geometry = mergeGeometries(parts);
  if (!geometry) throw new Error(`The ${what} parts do not share the same attributes.`);
  return geometry;
}

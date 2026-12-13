import type * as THREE from "three";

const depths = new WeakMap<THREE.Object3D, number>();

export function depth(node: THREE.Object3D): number {
  const known = depths.get(node);
  if (known !== undefined) return known;
  const found = node.parent ? depth(node.parent) + 1 : 0;
  depths.set(node, found);
  return found;
}

import type * as THREE from "three";

export function* lineage(node: THREE.Object3D | null): Generator<THREE.Object3D> {
  for (const at = { node }; at.node; at.node = at.node.parent) yield at.node;
}

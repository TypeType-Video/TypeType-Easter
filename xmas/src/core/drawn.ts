import * as THREE from "three";

export type Drawn = THREE.Mesh | THREE.Points | THREE.Line | THREE.Sprite;

export function drawn(node: THREE.Object3D): node is Drawn {
  return (
    node instanceof THREE.Mesh ||
    node instanceof THREE.Points ||
    node instanceof THREE.Line ||
    node instanceof THREE.Sprite
  );
}

export function shown(node: THREE.Object3D | null): boolean {
  return node === null || (node.visible && shown(node.parent));
}

export function under(node: THREE.Object3D | null, roots: readonly THREE.Object3D[]): boolean {
  return node !== null && (roots.includes(node) || under(node.parent, roots));
}

export function glassy(node: Drawn): boolean {
  return [node.material]
    .flat()
    .some(
      (material) => material instanceof THREE.MeshPhysicalMaterial && material.transmission > 0,
    );
}

export function kindOf(node: Drawn): string {
  const materials = [node.material].flat().map((material) => material.uuid);
  const geometry = node.geometry;
  const traits = [
    node.type,
    node instanceof THREE.InstancedMesh,
    node instanceof THREE.InstancedMesh && node.instanceColor !== null,
    node instanceof THREE.SkinnedMesh,
    node.receiveShadow,
    node.layers.mask,
    Object.keys(geometry.attributes).sort(),
    Object.entries(geometry.morphAttributes).map(([name, list]) => `${name}${list?.length}`),
  ];
  return `${materials}|${traits}`;
}

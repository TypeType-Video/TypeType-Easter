import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

export function keepLive(...objects: THREE.Object3D[]): void {
  for (const o of objects) o.userData.live = true;
}

function moving(object: THREE.Object3D, root: THREE.Object3D): boolean {
  if (object === root) return false;
  return object.userData.live === true || (object.parent !== null && moving(object.parent, root));
}

function keyOf(mesh: THREE.Mesh, material: THREE.Material): string {
  const names = Object.keys(mesh.geometry.attributes).sort().join(",");
  const indexed = mesh.geometry.index === null ? "flat" : "indexed";
  return `${material.uuid}|${names}|${indexed}|${mesh.castShadow}|${mesh.receiveShadow}|${mesh.renderOrder}`;
}

export function bake(root: THREE.Object3D): void {
  root.updateMatrixWorld(true);
  const into = root.matrixWorld.clone().invert();
  const sets = new Map<string, THREE.Mesh[]>();
  root.traverse((node) => {
    if (!(node instanceof THREE.Mesh) || node instanceof THREE.InstancedMesh) return;
    if (node instanceof THREE.SkinnedMesh || !node.visible || moving(node, root)) return;
    const material = node.material;
    if (Array.isArray(material) || node.geometry.morphAttributes.position) return;
    const key = keyOf(node, material);
    sets.set(key, [...(sets.get(key) ?? []), node]);
  });
  for (const meshes of sets.values()) {
    const first = meshes[0];
    if (!first || meshes.length < 2) continue;
    const parts = meshes.map((m) =>
      m.geometry.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(into, m.matrixWorld)),
    );
    const geometry = mergeGeometries(parts);
    for (const p of parts) p.dispose();
    if (!geometry) continue;
    const merged = new THREE.Mesh(geometry, first.material);
    merged.castShadow = first.castShadow;
    merged.receiveShadow = first.receiveShadow;
    merged.renderOrder = first.renderOrder;
    for (const m of meshes) m.removeFromParent();
    root.add(merged);
  }
}

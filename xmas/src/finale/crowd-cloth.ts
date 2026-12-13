import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { indices } from "../core/range";

const CLOTH = /cloth/i;
const KEPT = ["position", "normal", "skinIndex", "skinWeight"];

type Part = { mesh: THREE.SkinnedMesh; material: THREE.MeshStandardMaterial };

function partOf(node: THREE.Object3D): Part | null {
  if (!(node instanceof THREE.SkinnedMesh) || !node.visible) return null;
  const material = node.material;
  if (!(material instanceof THREE.MeshStandardMaterial) || !CLOTH.test(material.name)) return null;
  if (material.map || material.transparent || node.geometry.morphAttributes.position) return null;
  return { mesh: node, material };
}

function painted(part: Part): THREE.BufferGeometry {
  const source = part.mesh.geometry;
  const geometry = new THREE.BufferGeometry();
  for (const name of KEPT) {
    const attribute = source.getAttribute(name);
    if (attribute) geometry.setAttribute(name, attribute);
  }
  geometry.setIndex(source.index);
  const count = source.getAttribute("position").count;
  const data = new Float32Array(count * 3);
  const { r, g, b } = part.material.color;
  for (const i of indices(0, count)) data.set([r, g, b], i * 3);
  geometry.setAttribute("color", new THREE.BufferAttribute(data, 3));
  return geometry;
}

function matches(part: Part, first: Part): boolean {
  const a = part.mesh;
  const b = first.mesh;
  return (
    a.parent === b.parent &&
    a.skeleton === b.skeleton &&
    a.bindMatrix.equals(b.bindMatrix) &&
    a.matrix.equals(b.matrix) &&
    part.material.side === first.material.side &&
    part.material.emissive.equals(first.material.emissive)
  );
}

export function sewCloth(root: THREE.Object3D): void {
  root.updateMatrixWorld(true);
  const parts: Part[] = [];
  root.traverse((node) => {
    const part = partOf(node);
    if (part) parts.push(part);
  });
  const first = parts[0];
  if (!first) return;
  const same = parts.filter((p) => matches(p, first));
  if (same.length < 2) return;
  const geometry = mergeGeometries(same.map(painted));
  if (!geometry) return;
  const material = first.material.clone();
  material.color.set(0xffffff);
  material.vertexColors = true;
  const mesh = new THREE.SkinnedMesh(geometry, material);
  mesh.matrix.copy(first.mesh.matrix);
  mesh.matrix.decompose(mesh.position, mesh.quaternion, mesh.scale);
  mesh.castShadow = first.mesh.castShadow;
  mesh.receiveShadow = first.mesh.receiveShadow;
  mesh.renderOrder = first.mesh.renderOrder;
  first.mesh.parent?.add(mesh);
  mesh.bind(first.mesh.skeleton, first.mesh.bindMatrix);
  for (const p of same) p.mesh.removeFromParent();
}

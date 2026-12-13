import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

export type Pile = Map<THREE.Material, THREE.BufferGeometry[]>;

const m = new THREE.Matrix4();
const e = new THREE.Euler();
const q = new THREE.Quaternion();
const p = new THREE.Vector3();
const one = new THREE.Vector3(1, 1, 1);

export function put(
  pile: Pile,
  material: THREE.Material,
  geometry: THREE.BufferGeometry,
  x: number,
  y: number,
  z: number,
  ry = 0,
  rx = 0,
  rz = 0,
): void {
  geometry.applyMatrix4(m.compose(p.set(x, y, z), q.setFromEuler(e.set(rx, ry, rz)), one));
  const list = pile.get(material) ?? [];
  list.push(geometry);
  pile.set(material, list);
}

export function merged(pile: Pile): THREE.Group {
  const group = new THREE.Group();
  for (const [material, geometries] of pile) {
    const geometry = mergeGeometries(geometries, false);
    for (const g of geometries) g.dispose();
    if (!geometry) continue;
    const mesh = new THREE.Mesh(geometry, material);
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    group.add(mesh);
  }
  return group;
}

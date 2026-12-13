import * as THREE from "three";
import { BAG, DARK, GREEN_CLOTH, MATTRESS, SHEET, STEEL, WHITE } from "./race-prop-materials";

export function box(
  w: number,
  h: number,
  d: number,
  m: THREE.Material,
  x = 0,
  y = 0,
  z = 0,
): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

export function rod(
  r: number,
  h: number,
  m: THREE.Material,
  x = 0,
  y = 0,
  z = 0,
  sides = 8,
): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, sides), m);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  return mesh;
}

export function caster(x: number, z: number): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  const wheel = rod(0.04, 0.025, DARK, 0, 0.04, 0, 10);
  wheel.rotation.z = Math.PI / 2;
  g.add(wheel, rod(0.008, 0.07, STEEL, 0, 0.1, 0));
  return g;
}

export function group(...children: THREE.Object3D[]): THREE.Group {
  const g = new THREE.Group();
  if (children.length > 0) g.add(...children);
  return g;
}

export function trolley(): THREE.Object3D {
  const g = group();
  for (const x of [-0.22, 0.22])
    for (const z of [-0.4, 0.4]) g.add(rod(0.012, 0.82, STEEL, x, 0.5, z), caster(x, z));
  g.add(box(0.48, 0.02, 0.84, STEEL, 0, 0.9), box(0.48, 0.02, 0.84, STEEL, 0, 0.35));
  for (const x of [-0.24, 0.24]) g.add(box(0.012, 0.04, 0.84, STEEL, x, 0.93));
  for (const z of [-0.42, 0.42]) g.add(box(0.48, 0.04, 0.012, STEEL, 0, 0.93, z));
  g.add(box(0.42, 0.012, 0.7, GREEN_CLOTH, 0, 0.915));
  const handle = rod(0.012, 0.44, STEEL, 0, 0.98, 0.47);
  handle.rotation.z = Math.PI / 2;
  g.add(
    handle,
    box(0.3, 0.12, 0.2, WHITE, 0, 0.42, 0.1),
    box(0.18, 0.08, 0.25, BAG, -0.1, 0.4, -0.22),
  );
  return g;
}

export function stretcher(): THREE.Object3D {
  const g = group();
  for (const x of [-0.3, 0.3])
    for (const z of [-0.85, 0.85]) g.add(rod(0.016, 0.62, STEEL, x, 0.38, z), caster(x, z));
  g.add(
    box(0.66, 0.05, 1.9, STEEL, 0, 0.68),
    box(0.6, 0.12, 1.84, MATTRESS, 0, 0.77),
    box(0.62, 0.02, 1.5, SHEET, 0, 0.84, 0.12),
  );
  for (const x of [-0.33, 0.33]) g.add(box(0.015, 0.22, 1.2, STEEL, x, 0.92, 0.1));
  g.add(box(0.5, 0.02, 1.6, STEEL, 0, 0.18), box(0.4, 0.1, 0.3, BAG, 0.05, 0.24, -0.4));
  return g;
}

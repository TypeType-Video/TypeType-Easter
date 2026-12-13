import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import {
  CASING,
  DOOR_H,
  DOOR_W,
  HINGE_X,
  LEAF_H,
  LEAF_T,
  LEAF_W,
  LINING,
  LOCK_Y,
  SILL,
  WALL,
} from "./room-size";

export function rounded(
  width: number,
  height: number,
  depth: number,
  radius: number,
  material: THREE.Material,
  x: number,
  y: number,
  z: number,
): THREE.Mesh {
  const mesh = new THREE.Mesh(new RoundedBoxGeometry(width, height, depth, 3, radius), material);
  mesh.position.set(x, y, z);
  return mesh;
}

export function doorway(casing: THREE.Material, lining: THREE.Material): THREE.Group {
  const group = new THREE.Group();
  const outer = DOOR_W / 2 + CASING / 2;
  for (const z of [0.012, -WALL - 0.012]) {
    group.add(
      rounded(CASING, DOOR_H + CASING, 0.022, 0.008, casing, -outer, (DOOR_H + CASING) / 2, z),
      rounded(CASING, DOOR_H + CASING, 0.022, 0.008, casing, outer, (DOOR_H + CASING) / 2, z),
      rounded(DOOR_W + CASING * 2, CASING, 0.022, 0.008, casing, 0, DOOR_H + CASING / 2, z),
    );
  }
  const inner = DOOR_W / 2 - LINING / 2;
  group.add(
    rounded(LINING, DOOR_H, WALL, 0.003, lining, -inner, DOOR_H / 2, -WALL / 2),
    rounded(LINING, DOOR_H, WALL, 0.003, lining, inner, DOOR_H / 2, -WALL / 2),
    rounded(DOOR_W, LINING, WALL, 0.003, lining, 0, DOOR_H - LINING / 2, -WALL / 2),
  );
  return group;
}

function panels(material: THREE.Material, face: number): THREE.Group {
  const group = new THREE.Group();
  const stile = 0.085;
  const rise = 0.008;
  const z = face * (LEAF_T / 2 + rise / 2 - 0.002);
  const rail = (height: number, y: number): THREE.Mesh =>
    rounded(LEAF_W - stile * 2 + 0.004, height, rise, 0.003, material, LEAF_W / 2, y, z);
  const upper = LEAF_H - 0.09 - (LOCK_Y + 0.07);
  const lower = LOCK_Y - 0.07 - 0.16;
  group.add(
    rounded(stile, LEAF_H - 0.008, rise, 0.003, material, stile / 2, LEAF_H / 2, z),
    rounded(stile, LEAF_H - 0.008, rise, 0.003, material, LEAF_W - stile / 2, LEAF_H / 2, z),
    rail(0.09, LEAF_H - 0.045),
    rail(0.14, LOCK_Y),
    rail(0.16, 0.08),
    rounded(
      LEAF_W - stile * 2 - 0.05,
      upper - 0.05,
      rise * 0.7,
      0.01,
      material,
      LEAF_W / 2,
      LOCK_Y + 0.07 + upper / 2,
      z * 0.92,
    ),
    rounded(
      LEAF_W - stile * 2 - 0.05,
      lower - 0.05,
      rise * 0.7,
      0.01,
      material,
      LEAF_W / 2,
      0.16 + lower / 2,
      z * 0.92,
    ),
  );
  return group;
}

function lever(metal: THREE.Material, face: number): THREE.Group {
  const rose = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.028, 0.01, 40), metal);
  rose.rotation.x = Math.PI / 2;
  rose.position.z = face * 0.005;
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.01, 0.045, 24), metal);
  neck.rotation.x = Math.PI / 2;
  neck.position.z = face * 0.03;
  const arm = new THREE.Group();
  arm.position.z = face * 0.05;
  const grip = new THREE.Mesh(new THREE.CapsuleGeometry(0.0085, 0.11, 8, 24), metal);
  grip.rotation.z = Math.PI / 2;
  grip.position.x = -0.06;
  arm.add(grip);
  const handle = new THREE.Group();
  handle.add(rose, neck, arm);
  handle.userData.arm = arm;
  return handle;
}

export type Leaf = { hinge: THREE.Group; board: THREE.Mesh; handles: THREE.Group[] };

export function createLeaf(
  casing: THREE.Material,
  slab: THREE.Material,
  metal: THREE.Material,
): Leaf {
  const hinge = new THREE.Group();
  hinge.position.set(HINGE_X, 0, -WALL);
  const leaf = new THREE.Group();
  leaf.position.set(0.003, SILL + 0.003, LEAF_T / 2 + 0.004);
  hinge.add(leaf);
  const board = rounded(LEAF_W, LEAF_H, LEAF_T, 0.006, slab, LEAF_W / 2, LEAF_H / 2, 0);
  leaf.add(board);
  leaf.add(panels(casing, 1), panels(casing, -1));
  for (const y of [0.2, LEAF_H - 0.2]) {
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.1, 20), metal);
    barrel.position.set(-0.003, y, -LEAF_T / 2);
    leaf.add(barrel);
  }
  const handles = [1, -1].map((side) => {
    const handle = lever(metal, side);
    handle.position.set(LEAF_W - 0.07, LOCK_Y, (side * LEAF_T) / 2);
    leaf.add(handle);
    return handle;
  });
  return { hinge, board, handles };
}

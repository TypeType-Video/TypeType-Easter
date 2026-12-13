import * as THREE from "three";
import { indices } from "../core/range";
import {
  BAG,
  BOTTLE,
  DARK,
  FABRIC,
  FOLDERS,
  LEAF,
  POT,
  SHEET,
  SHELL,
  SOIL,
  STEEL,
  WET,
  WHITE,
} from "./race-prop-materials";
import { box, caster, group, rod } from "./race-prop-shapes";

export function linen(): THREE.Object3D {
  const g = group();
  for (const x of [-0.27, 0.27])
    for (const z of [-0.38, 0.38]) g.add(rod(0.014, 0.9, STEEL, x, 0.5, z), caster(x, z));
  g.add(box(0.5, 0.62, 0.72, FABRIC, 0, 0.6), box(0.52, 0.02, 0.78, STEEL, 0, 0.95));
  for (const k of indices(0, 4))
    g.add(
      box(
        0.42,
        0.06,
        0.32,
        k % 2 ? WHITE : SHEET,
        0.02 * (k % 2),
        1.0 + k * 0.06,
        -0.15 + 0.02 * k,
      ),
    );
  return g;
}

export function bin(material: THREE.Material, lid: THREE.Material): THREE.Object3D {
  const g = group(rod(0.17, 0.5, material, 0, 0.25, 0, 16), rod(0.18, 0.04, lid, 0, 0.52, 0, 16));
  g.add(box(0.12, 0.02, 0.06, DARK, 0, 0.02, 0.19));
  return g;
}

export function sign(): THREE.Object3D {
  const g = group();
  for (const s of [-1, 1]) {
    const leaf = box(0.3, 0.6, 0.012, WET, 0, 0.3, s * 0.1);
    leaf.rotation.x = s * 0.17;
    g.add(leaf);
  }
  return g;
}

export function drip(): THREE.Object3D {
  const g = group(rod(0.012, 1.8, STEEL, 0, 0.92, 0), box(0.4, 0.015, 0.015, STEEL, 0, 1.8));
  g.add(box(0.13, 0.22, 0.05, BAG, 0.15, 1.62), rod(0.004, 0.9, SHEET, 0.15, 1.08, 0, 4));
  for (const k of indices(0, 5)) {
    const a = (k * Math.PI * 2) / 5;
    const leg = box(0.3, 0.02, 0.025, STEEL, Math.cos(a) * 0.14, 0.05, Math.sin(a) * 0.14);
    leg.rotation.y = -a;
    g.add(leg, caster(Math.cos(a) * 0.28, Math.sin(a) * 0.28));
  }
  return g;
}

export function seat(): THREE.Object3D {
  const g = group(
    box(0.46, 0.05, 0.44, SHELL, 0, 0.45),
    box(0.46, 0.42, 0.05, SHELL, 0, 0.7, -0.22),
  );
  for (const x of [-0.2, 0.2])
    for (const z of [-0.18, 0.18]) g.add(rod(0.012, 0.44, STEEL, x, 0.22, z));
  return g;
}

export function plant(): THREE.Object3D {
  const g = group(
    rod(0.2, 0.36, POT, 0, 0.18, 0, 14),
    rod(0.18, 0.02, SOIL, 0, 0.36, 0, 14),
    rod(0.02, 0.5, SOIL, 0, 0.6, 0),
  );
  for (const k of indices(0, 7)) {
    const leaf = new THREE.Mesh(new THREE.IcosahedronGeometry(0.16 + 0.05 * (k % 3), 0), LEAF);
    leaf.position.set(Math.cos(k * 2.4) * 0.16, 0.75 + 0.1 * (k % 3), Math.sin(k * 2.4) * 0.16);
    leaf.castShadow = true;
    g.add(leaf);
  }
  return g;
}

export function files(): THREE.Object3D {
  const g = group();
  for (const k of indices(0, 5)) {
    const f = box(
      0.24,
      0.03,
      0.32,
      FOLDERS[k % FOLDERS.length] ?? WHITE,
      0.01 * Math.sin(k * 3),
      0.015 + k * 0.032,
      0.01 * Math.cos(k * 5),
    );
    f.rotation.y = 0.12 * Math.sin(k * 7);
    g.add(f);
  }
  return g;
}

export function bottle(): THREE.Object3D {
  const g = group(
    rod(0.11, 1.05, BOTTLE, 0, 0.52, 0, 16),
    rod(0.11, 0.2, WHITE, 0, 1.12, 0, 16),
    rod(0.03, 0.12, STEEL, 0, 1.28, 0),
  );
  g.add(box(0.12, 0.03, 0.03, DARK, 0, 1.33, 0));
  return g;
}

export function stool(): THREE.Object3D {
  const g = group(rod(0.2, 0.06, DARK, 0, 0.6, 0, 16), rod(0.02, 0.5, STEEL, 0, 0.33, 0));
  for (const k of indices(0, 5)) {
    const a = (k * Math.PI * 2) / 5;
    const leg = box(0.26, 0.02, 0.03, STEEL, Math.cos(a) * 0.12, 0.07, Math.sin(a) * 0.12);
    leg.rotation.y = -a;
    g.add(leg, caster(Math.cos(a) * 0.24, Math.sin(a) * 0.24));
  }
  return g;
}

import * as THREE from "three";
import { type Random, seeded } from "../core/random";
import { indices, range } from "../core/range";
import { shaderOf } from "./pick";
import { pile } from "./pile";
import { LOWER } from "./pool-size";
import type { Solid } from "./solids";
import { TREES, ZC } from "./yard-size";

const LEAVES = ["#6cc24f", "#58b34c", "#82cf58", "#4aa548", "#93d760"];
const RED = ["#ef3b34", "#ff5a3c", "#e02f3f", "#f7a823"];
const SUN = new THREE.Vector3(-0.55, 0.7, 0.45).normalize();

type Leaf = { at: THREE.Vector3; r: number };

function crown(rand: Random): Leaf[] {
  const ring = range(0, 7).map((i): Leaf => {
    const a = (i / 7) * 6.283 + rand() * 0.3;
    const out = 0.95 + rand() * 0.2;
    return {
      at: new THREE.Vector3(Math.cos(a) * out, 2.55 + rand() * 0.35, Math.sin(a) * out),
      r: 0.66 + rand() * 0.16,
    };
  });
  return [
    { at: new THREE.Vector3(0, 2.95, 0), r: 1.12 },
    ...ring,
    { at: new THREE.Vector3(0.25, 3.75, 0.1), r: 0.74 },
    { at: new THREE.Vector3(-0.5, 3.5, -0.3), r: 0.66 },
  ];
}

function skin(leaves: readonly Leaf[], dir: THREE.Vector3): THREE.Vector3 {
  const from = new THREE.Vector3(0, 2.9, 0);
  const far = leaves.map(({ at, r }) => {
    const to = at.clone().sub(from);
    const along = to.dot(dir);
    const miss = to.lengthSq() - along * along;
    return miss > r * r ? 0 : along + Math.sqrt(r * r - miss);
  });
  return from.addScaledVector(dir, Math.max(...far));
}

function apple(tree: ReturnType<typeof pile>, at: THREE.Vector3, r: number, ink: string): void {
  tree.add(new THREE.SphereGeometry(r, 12, 9), ink, at.toArray(), undefined, [1, 0.92, 1]);
  tree.tube("#6b4423", 0.013, 0.1, [at.x, at.y + r * 1.15, at.z], [0, 0, 0.3], undefined, 5);
}

export function sunned(drawn: THREE.Group): THREE.Group {
  const sun = { value: new THREE.Vector3(SUN.x, -SUN.y, -SUN.z) };
  for (const part of drawn.children)
    if (part instanceof THREE.Mesh) shaderOf(part).uniforms.uSunDir = sun;
  return drawn;
}

function grow(seed: number): THREE.Group {
  const rand = seeded(seed);
  const tree = pile();
  const leaves = crown(rand);
  tree
    .tube("#8d5a35", 0.25, 0.9, [0, 0.42, 0], [0, 0, 0.05], 0.17, 12)
    .tube("#8d5a35", 0.175, 1.1, [0.02, 1.35, 0], [0, 0, -0.09], 0.14, 12);
  for (const i of indices(0, 3)) {
    const a = i * 2.1 + rand();
    tree.tube(
      "#8d5a35",
      0.1,
      1,
      [Math.cos(a) * 0.36, 2.05, Math.sin(a) * 0.36],
      [Math.sin(a) * 0.75, 0, -Math.cos(a) * 0.75],
      0.06,
      9,
    );
  }
  leaves.forEach(({ at, r }, i) => {
    tree.ball(LEAVES[i % LEAVES.length] ?? "#58b34c", r, at.toArray(), [1, 0.9, 1]);
  });
  const dir = new THREE.Vector3();
  for (const i of indices(0, 22)) {
    const a = i * 2.4 + rand() * 0.4;
    const y = -0.5 + (i / 22) * 1.1;
    dir.set(Math.cos(a) * Math.sqrt(1 - y * y), y, Math.sin(a) * Math.sqrt(1 - y * y));
    apple(tree, skin(leaves, dir), 0.12 + rand() * 0.025, RED[i % RED.length] ?? "#ef3b34");
  }
  for (const i of indices(0, 5)) {
    const a = i * 1.3 + rand();
    const r = 0.7 + rand() * 1.1;
    apple(
      tree,
      new THREE.Vector3(Math.cos(a) * r, 0.09, Math.sin(a) * r),
      0.11,
      RED[(i + seed) % RED.length] ?? "#ef3b34",
    );
  }
  return sunned(tree.drawn({ pen: 0.07, wob: 0.07, line: 0.022, night: 0.4 }));
}

export function plantOrchard(doorX: number, group: THREE.Group) {
  const kinds = [grow(11), grow(29), grow(47)];
  const solids: Solid[] = [];
  const trees = TREES.map(([far, side, size], i) => {
    const tree = (kinds[i % kinds.length] ?? grow(11)).clone();
    const x = doorX - 0.4 - far;
    tree.position.set(x, LOWER.y, ZC + side);
    tree.rotation.y = i * 2.4;
    tree.scale.setScalar(size);
    group.add(tree);
    solids.push({ disc: [x, ZC + side, 0.24 * size] });
    return tree;
  });
  return { solids, trees };
}

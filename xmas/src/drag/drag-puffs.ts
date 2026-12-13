import * as THREE from "three";
import { range } from "../core/range";
import { chance } from "../finale/slab-shape";
import { STOREY } from "./drag-time";

const COUNT = 90;
const DRAG = 3.4;

type Puff = {
  readonly at: THREE.Vector3;
  readonly v: THREE.Vector3;
  age: number;
  long: number;
  big: number;
};

export type Puffs = {
  readonly mesh: THREE.InstancedMesh;
  ring(x: number, y: number): void;
  slab(k: number): void;
  update(dt: number): void;
  reset(): void;
};

export function createPuffs(): Puffs {
  const mesh = new THREE.InstancedMesh(
    new THREE.IcosahedronGeometry(1, 2),
    new THREE.MeshBasicMaterial({ color: 0x7793ba }),
    COUNT,
  );
  mesh.frustumCulled = false;
  const list: Puff[] = range(0, COUNT).map(() => ({
    at: new THREE.Vector3(),
    v: new THREE.Vector3(),
    age: 9,
    long: 1,
    big: 0,
  }));
  const state = { next: 0 };
  const m = new THREE.Matrix4();
  const puff = (big: number): Puff | undefined => {
    const i = state.next;
    state.next = (i + 1) % COUNT;
    const p = list[i];
    if (!p) return undefined;
    p.age = -0.05 * chance(i, 81);
    p.long = 0.45 + 0.55 * chance(i, 82);
    p.big = big * (0.6 + 0.8 * chance(i, 83));
    return p;
  };
  const write = (): void => {
    list.forEach((p, i) => {
      const k = p.age / p.long;
      const size = k <= 0 || k >= 1 ? 0 : p.big * Math.min(1, k * 7) * (1 - k * k);
      m.makeScale(size, size, size).setPosition(p.at);
      mesh.setMatrixAt(i, m);
    });
    mesh.instanceMatrix.needsUpdate = true;
  };
  write();
  return {
    mesh,
    ring(x, y) {
      for (const n of range(0, 15)) {
        const p = puff(0.13);
        if (!p) return;
        const way = (n / 15) * Math.PI * 2;
        p.at.set(x + Math.cos(way) * 0.25, y + 0.08, 0.1 + Math.sin(way) * 0.25);
        p.v.set(Math.cos(way) * 2.6, 0.5 + 1.2 * chance(n, 84), Math.sin(way) * 1.6);
      }
    },
    slab(k) {
      for (const n of range(0, 26)) {
        const p = puff(0.15);
        if (!p) return;
        const side = n % 2 ? 1 : -1;
        p.at.set(
          side * (1.1 + 0.5 * chance(n, k, 85)),
          -k * STOREY - 0.15,
          -1.4 + 2.5 * chance(n, 86),
        );
        p.v.set(side * (0.6 + 3.2 * chance(n, k, 87)), (chance(n, k, 88) - 0.6) * 3.4, 0.5);
      }
    },
    update(dt) {
      for (const p of list) {
        p.age += dt;
        p.at.addScaledVector(p.v, dt);
        p.v.multiplyScalar(Math.exp(-DRAG * dt));
      }
      write();
    },
    reset() {
      for (const p of list) p.age = 9;
      write();
    },
  };
}

import * as THREE from "three";
import { range } from "../core/range";
import { chance } from "../finale/slab-shape";
import { LOOKS } from "./drag-looks";
import { STOREY, THICK } from "./drag-time";

const COUNT = 260;
const GRAVITY = 15;
const INSIDE = 1.5;
const CONCRETE = 0x827589;

type Chunk = {
  readonly at: THREE.Vector3;
  readonly v: THREE.Vector3;
  readonly axis: THREE.Vector3;
  readonly size: THREE.Vector3;
  angle: number;
  turn: number;
  live: boolean;
};

export type Chunks = {
  readonly mesh: THREE.InstancedMesh;
  spit(x: number, y: number, count: number): void;
  shatter(k: number, speed: number): void;
  update(dt: number, opened: number): void;
  reset(): void;
};

function rock(): THREE.BufferGeometry {
  const shape = new THREE.IcosahedronGeometry(0.5, 0);
  const at = shape.getAttribute("position");
  const corner = new THREE.Vector3();
  for (const k of range(0, at.count)) {
    corner.fromBufferAttribute(at, k);
    const key = Math.round(corner.x * 31 + corner.y * 57 + corner.z * 83);
    corner.multiplyScalar(0.7 + 0.6 * chance(key, 3, 51));
    at.setXYZ(k, corner.x, corner.y, corner.z);
  }
  shape.computeVertexNormals();
  return shape;
}

export function createChunks(): Chunks {
  const mesh = new THREE.InstancedMesh(
    rock(),
    new THREE.MeshStandardMaterial({ roughness: 0.95 }),
    COUNT,
  );
  mesh.frustumCulled = false;
  const tint = new THREE.Color();
  const list: Chunk[] = range(0, COUNT).map(() => ({
    at: new THREE.Vector3(),
    v: new THREE.Vector3(),
    axis: new THREE.Vector3(),
    size: new THREE.Vector3(),
    angle: 0,
    turn: 0,
    live: false,
  }));
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const state = { next: 0 };
  const take = (big: number, color: number): Chunk | undefined => {
    const i = state.next;
    state.next = (state.next + 1) % COUNT;
    const c = list[i];
    if (!c) return undefined;
    const s = big * (0.45 + 0.9 * chance(i, 52) ** 2);
    c.size.set(s * (1 + 0.5 * chance(i, 53)), s * 0.62, s);
    c.axis.set(chance(i, 54) - 0.5, 0.2, chance(i, 55) - 0.5).normalize();
    c.angle = chance(i, 56) * 6;
    c.turn = (chance(i, 57) - 0.5) * 18;
    c.live = true;
    mesh.setColorAt(i, tint.set(color));
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    return c;
  };
  const write = (): void => {
    list.forEach((c, i) => {
      if (!c.live) m.makeScale(0, 0, 0);
      else m.compose(c.at, q.setFromAxisAngle(c.axis, c.angle), c.size);
      mesh.setMatrixAt(i, m);
    });
    mesh.instanceMatrix.needsUpdate = true;
  };
  const reset = (): void => {
    for (const c of list) c.live = false;
    write();
  };
  reset();
  return {
    mesh,
    reset,
    spit(x, y, count) {
      const strong = count > 9 ? 1 : 0.4;
      for (const n of range(0, count)) {
        const c = take(0.19 * (0.6 + 0.4 * strong), n % 3 ? 0x556a94 : CONCRETE);
        if (!c) return;
        const way = (n / count) * Math.PI * 2;
        const out = 0.4 + 2.1 * chance(n, state.next, 58);
        c.at.set(x + Math.cos(way) * 0.22, y + 0.05, 0.1 + Math.sin(way) * 0.2);
        c.v.set(Math.cos(way) * out, 2.4 + 5.2 * chance(n, state.next, 59), Math.sin(way) * out);
        c.v.multiplyScalar(strong);
      }
    },
    shatter(k, speed) {
      const skin = LOOKS[k - 1]?.floor ?? 0x556a94;
      for (const n of range(0, 44)) {
        const c = take(0.3, n % 3 ? CONCRETE : skin);
        if (!c) return;
        const x = (chance(n, k, 60) - 0.5) * 2.9;
        const near = 1 - Math.min(1, Math.abs(x) / 1.5);
        c.at.set(x, -k * STOREY - THICK * chance(n, k, 61), -1.6 + 2.6 * chance(n, k, 62));
        c.v.set(
          x * (0.6 + 1.4 * chance(n, k, 63)),
          n % 5 === 0 ? 2.6 * chance(n, k, 64) : -speed * near * (0.4 + 0.6 * chance(n, k, 65)),
          (chance(n, k, 66) - 0.35) * 1.6,
        );
      }
    },
    update(dt, opened) {
      for (const c of list) {
        if (!c.live) continue;
        const was = c.at.y;
        c.v.y -= GRAVITY * dt;
        c.at.addScaledVector(c.v, dt);
        c.angle += c.turn * dt;
        const k = Math.max(0, Math.ceil(-was / STOREY - 0.02));
        const floor = -k * STOREY + c.size.y * 0.3;
        const open = k < opened && Math.abs(c.at.x) < INSIDE;
        if (c.at.y < floor && was >= floor - 0.05 && !open && k < 5) {
          c.at.y = floor;
          c.v.set(c.v.x * 0.55, Math.abs(c.v.y) * 0.28, c.v.z * 0.5);
          c.turn *= 0.4;
          if (c.v.y < 0.5) c.v.y = 0;
        }
        if (c.at.y < -8 * STOREY) c.live = false;
      }
      write();
    },
  };
}

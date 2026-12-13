import * as THREE from "three";
import { indices } from "../core/range";

const COUNT = 42;
const EACH = 14;
const GRAVITY = 14;

export type Sparks = {
  readonly mesh: THREE.InstancedMesh;
  burst(x: number, y: number, z: number, side: number, speed: number): void;
  update(dt: number): void;
  reset(): void;
};

type Spark = { life: number; readonly at: THREE.Vector3; readonly v: THREE.Vector3 };

const way = new THREE.Vector3();
const FORWARD = new THREE.Vector3(0, 0, 1);

export function createSparks(): Sparks {
  const mesh = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.012, 0.012, 1),
    new THREE.MeshBasicMaterial({ color: 0xffb45a, toneMapped: false }),
    COUNT,
  );
  mesh.frustumCulled = false;
  const list: Spark[] = Array.from({ length: COUNT }, () => ({
    life: 0,
    at: new THREE.Vector3(),
    v: new THREE.Vector3(),
  }));
  const state = { next: 0, live: false };
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const size = new THREE.Vector3();
  const draw = (): void => {
    list.forEach((s, i) => {
      q.setFromUnitVectors(FORWARD, way.copy(s.v).normalize());
      const k = Math.max(0, s.life) / 0.4;
      mesh.setMatrixAt(i, m.compose(s.at, q, size.set(k, k, 0.02 + 0.12 * k)));
    });
    mesh.instanceMatrix.needsUpdate = true;
  };
  draw();
  return {
    mesh,
    burst(x, y, z, side, speed) {
      state.live = true;
      for (const _ of indices(0, EACH)) {
        const s = list[state.next];
        state.next = (state.next + 1) % COUNT;
        if (!s) continue;
        s.life = 0.2 + Math.random() * 0.25;
        s.at.set(x, y + Math.random() * 0.3, z + (Math.random() - 0.5) * 0.5);
        s.v.set(
          side * (Math.random() - 0.3) * 4,
          0.8 + Math.random() * 3.2,
          -speed * (0.75 + Math.random() * 0.4),
        );
      }
    },
    update(dt) {
      if (!state.live) return;
      state.live = false;
      for (const s of list) {
        if (s.life <= 0) continue;
        state.live = true;
        s.life -= dt;
        s.v.y -= GRAVITY * dt;
        s.at.addScaledVector(s.v, dt);
      }
      draw();
    },
    reset() {
      for (const s of list) s.life = 0;
      draw();
    },
  };
}

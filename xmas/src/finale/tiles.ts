import * as THREE from "three";
import { indices } from "../core/range";

const GRAVITY = 22;
const GONE = 60;
const THICK = 0.14;

export type Tiles = {
  readonly mesh: THREE.InstancedMesh;
  lay(i: number, x: number, y: number, z: number, tint?: THREE.Color): void;
  drop(i: number, shake: number): void;
  hide(i: number): void;
  loose(i: number): boolean;
  update(dt: number): void;
};

export function createTiles(count: number, size: number, material: THREE.Material): Tiles {
  const mesh = new THREE.InstancedMesh(
    new THREE.BoxGeometry(size * 0.995, THICK, size * 0.995),
    material,
    count,
  );
  mesh.receiveShadow = true;
  mesh.castShadow = true;
  mesh.frustumCulled = false;
  const rest = new Float32Array(count * 3);
  const age = new Float32Array(count).fill(-1);
  const shakes = new Float32Array(count);
  const spins = Array.from({ length: count }, (_, i) =>
    new THREE.Vector3(Math.sin(i * 12.9898), 0.4, Math.cos(i * 78.233)).normalize(),
  );
  const rates = Float32Array.from({ length: count }, (_, i) => 1.5 + ((i * 7919) % 100) / 30);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const p = new THREE.Vector3();
  const one = new THREE.Vector3(1, 1, 1);
  const none = new THREE.Vector3(0, 0, 0);
  const white = new THREE.Color(1, 1, 1);
  const moving = new Set<number>();
  const home = new THREE.InstancedBufferAttribute(new Float32Array(count * 3), 3);
  mesh.geometry.setAttribute("aHome", home);
  const place = (i: number, scale: THREE.Vector3): void => {
    mesh.setMatrixAt(i, m.compose(p, q, scale));
    mesh.instanceMatrix.needsUpdate = true;
  };
  for (const i of indices(0, count)) {
    mesh.setColorAt(i, white);
    p.set(0, -GONE * 4, 0);
    q.identity();
    place(i, none);
  }
  return {
    mesh,
    lay(i, x, y, z, tint) {
      rest[i * 3] = x;
      rest[i * 3 + 1] = y - THICK / 2;
      rest[i * 3 + 2] = z;
      home.setXYZ(i, x, y, z);
      home.needsUpdate = true;
      age[i] = -1;
      moving.delete(i);
      p.set(x, y - THICK / 2, z);
      q.identity();
      place(i, one);
      if (tint && mesh.instanceColor) {
        mesh.setColorAt(i, tint);
        mesh.instanceColor.needsUpdate = true;
      }
    },
    drop(i, shake) {
      if ((age[i] ?? 0) >= 0) return;
      age[i] = 0;
      shakes[i] = shake;
      moving.add(i);
    },
    hide(i) {
      moving.delete(i);
      place(i, none);
    },
    loose: (i) => (age[i] ?? -1) >= (shakes[i] ?? 0),
    update(dt) {
      for (const i of moving) {
        const t = (age[i] ?? 0) + dt;
        age[i] = t;
        const shake = shakes[i] ?? 0;
        const x = rest[i * 3] ?? 0;
        const y = rest[i * 3 + 1] ?? 0;
        const z = rest[i * 3 + 2] ?? 0;
        const spin = spins[i] ?? one;
        if (t < shake) {
          const k = t / shake;
          p.set(x, y + 0.025 * k * Math.sin(t * 90 + i), z);
          q.setFromAxisAngle(spin, 0.06 * k * Math.sin(t * 60));
          place(i, one);
          continue;
        }
        const f = t - shake;
        p.set(x + spin.x * f * 0.6, y - 0.5 * GRAVITY * f * f, z + spin.z * f * 0.6);
        q.setFromAxisAngle(spin, (rates[i] ?? 2) * f);
        if (p.y < y - GONE) {
          moving.delete(i);
          place(i, none);
        } else place(i, one);
      }
    },
  };
}

import * as THREE from "three";
import { indices } from "../core/range";

const GRAVITY = 22;
const GONE = 40;

export function cascade(p: number): number {
  const k = Math.min(1, Math.max(0, p));
  return k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2;
}

export function rattle(gone: number, noise: number): number {
  return (0.18 + 0.22 * noise) * (1 + 2.2 * (1 - gone));
}

export type Debris = {
  readonly mesh: THREE.InstancedMesh;
  fall(x: number, y: number, z: number, delay: number): void;
  burst(x: number, y: number, z: number, vx: number, vy: number, vz: number, delay: number): void;
  update(dt: number): void;
  reset(): void;
};

type Piece = {
  live: boolean;
  from: THREE.Vector3;
  speed: THREE.Vector3;
  t: number;
  size: number;
  spin: THREE.Vector3;
};

export function createDebris(colors: readonly number[], count = 36): Debris {
  const mesh = new THREE.InstancedMesh(
    new THREE.BoxGeometry(1, 0.35, 0.8),
    new THREE.MeshStandardMaterial({ roughness: 0.8 }),
    count,
  );
  mesh.frustumCulled = false;
  const tints = colors.map((c) => new THREE.Color(c));
  const white = new THREE.Color(1, 1, 1);
  const pieces: Piece[] = Array.from({ length: count }, (_, i) => ({
    live: false,
    from: new THREE.Vector3(),
    speed: new THREE.Vector3(),
    t: 0,
    size: 0.12 + 0.22 * Math.abs(Math.sin(i * 12.9898)),
    spin: new THREE.Vector3(
      Math.sin(i * 1.7),
      Math.cos(i * 2.3),
      Math.sin(i * 0.7) + 0.2,
    ).normalize(),
  }));
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const p = new THREE.Vector3();
  const s = new THREE.Vector3();
  const hide = (i: number): void => {
    mesh.setMatrixAt(i, m.makeScale(0, 0, 0));
    mesh.instanceMatrix.needsUpdate = true;
  };
  for (const i of indices(0, count)) {
    mesh.setColorAt(i, tints[0] ?? white);
    hide(i);
  }
  const state = { next: 0 };
  const launch = (x: number, y: number, z: number, delay: number): Piece | undefined => {
    const i = state.next;
    state.next = (state.next + 1) % count;
    const piece = pieces[i];
    if (!piece) return undefined;
    piece.live = true;
    piece.from.set(x, y, z);
    piece.speed.set(0, 0, 0);
    piece.t = -delay;
    mesh.setColorAt(i, tints[Math.floor(Math.random() * tints.length)] ?? white);
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    return piece;
  };
  return {
    mesh,
    fall(x, y, z, delay) {
      launch(x, y, z, delay);
    },
    burst(x, y, z, vx, vy, vz, delay) {
      launch(x, y, z, delay)?.speed.set(vx, vy, vz);
    },
    update(dt) {
      pieces.forEach((piece, i) => {
        if (!piece.live) return;
        piece.t += dt;
        if (piece.t < 0) return;
        const t = piece.t;
        const drop = 0.5 * GRAVITY * t * t - piece.speed.y * t;
        if (drop > GONE) {
          piece.live = false;
          hide(i);
          return;
        }
        p.set(
          piece.from.x + piece.speed.x * t,
          piece.from.y - drop,
          piece.from.z + piece.speed.z * t,
        );
        q.setFromAxisAngle(piece.spin, t * 5);
        s.setScalar(piece.size);
        mesh.setMatrixAt(i, m.compose(p, q, s));
        mesh.instanceMatrix.needsUpdate = true;
      });
    },
    reset() {
      for (const piece of pieces) piece.live = false;
      for (const i of indices(0, count)) hide(i);
    },
  };
}

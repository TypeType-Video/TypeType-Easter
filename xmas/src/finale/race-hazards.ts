import * as THREE from "three";
import { FINISH, HALF } from "./race-hall";

const WAKE = 17;
const LEAF = 1.15;
const BUSY = 900;

export type Hazard = {
  readonly z: number;
  readonly side: -1 | 1;
  t: number;
  readonly mesh: THREE.Object3D;
  readonly hinge: THREE.Object3D;
};

export type Hazards = {
  readonly group: THREE.Group;
  readonly list: readonly Hazard[];
  update(dt: number, zs: readonly number[]): void;
  blocked(x: number, z: number, reach: number): Hazard | null;
  span(h: Hazard, settled: boolean): number;
  reset(): void;
};

const GREY = new THREE.MeshStandardMaterial({ color: 0xd99a8a, roughness: 0.55 });
const DARK = new THREE.MeshStandardMaterial({ color: 0x8e959b, roughness: 0.45, metalness: 0.6 });
const ROOM = new THREE.MeshStandardMaterial({ color: 0x5d6a70, roughness: 0.9 });
const GLASS = new THREE.MeshStandardMaterial({ color: 0x334048, roughness: 0.1, metalness: 0.3 });
const STEEL = new THREE.MeshStandardMaterial({ color: 0xc4ccd2, metalness: 0.7, roughness: 0.3 });
function door(side: -1 | 1, z: number): { mesh: THREE.Object3D; hinge: THREE.Object3D } {
  const frame = new THREE.Group();
  frame.position.set(side * HALF, 0, z);
  const jamb = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.2, 1.34), DARK);
  jamb.position.set(-side * 0.03, 1.1, 0);
  const room = new THREE.Mesh(new THREE.BoxGeometry(0.02, 2.06, 1.16), ROOM);
  room.position.set(-side * 0.085, 1.05, 0);
  frame.add(jamb, room);
  const hinge = new THREE.Group();
  hinge.position.set(-side * 0.06, 0, -0.58);
  const leaf = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.1, LEAF), GREY);
  leaf.position.set(0, 1.05, LEAF / 2);
  const pane = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.6, 0.22), GLASS);
  pane.position.set(0, 1.45, LEAF / 2 + 0.25);
  const kick = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.26, LEAF - 0.04), STEEL);
  kick.position.set(0, 0.15, LEAF / 2);
  const lever = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.03, 0.16), STEEL);
  lever.position.set(0, 1.0, LEAF - 0.14);
  leaf.castShadow = true;
  hinge.add(leaf, pane, kick, lever);
  frame.add(hinge);
  return { mesh: frame, hinge };
}

export function createHazards(): Hazards {
  const group = new THREE.Group();
  const list: Hazard[] = [];
  const state = { seed: 7 };
  const rnd = (): number => {
    state.seed = (state.seed * 16807) % 2147483647;
    return state.seed / 2147483647;
  };
  for (const walk = { z: -48 }; walk.z > -FINISH + 30; walk.z -= 19 + rnd() * 12) {
    const { z } = walk;
    const side: -1 | 1 = rnd() < 0.5 ? -1 : 1;
    if (rnd() >= (-z > BUSY ? 0.5 : 0.3)) continue;
    const { mesh, hinge } = door(side, z);
    group.add(mesh);
    list.push({ z, side, t: -1, mesh, hinge });
  }
  const swing = (h: Hazard): number => {
    if (h.t < 0) return 0;
    const open = Math.min(1, h.t / 0.35);
    const shut = Math.max(0, Math.min(1, (h.t - 3.2) / 0.8));
    return Math.sin((open * Math.PI) / 2) * (1 - shut);
  };
  const span = (h: Hazard, settled: boolean): number => {
    const k = settled ? 1 : swing(h);
    return LEAF * Math.sin((k * Math.PI) / 2 + 1e-3);
  };
  const pose = (h: Hazard): void => {
    h.hinge.rotation.y = -h.side * (Math.PI / 2) * swing(h);
  };
  return {
    group,
    list,
    update(dt, zs) {
      for (const h of list) {
        if (h.t < 0 && zs.some((z) => z > h.z && z - h.z < WAKE)) h.t = 0;
        if (h.t >= 0) {
          h.t += dt;
          pose(h);
        }
      }
    },
    blocked(x, z, reach) {
      for (const h of list) {
        if (Math.abs(h.z - z) > reach) continue;
        const across = span(h, false);
        if (across < 0.3) continue;
        const inner = h.side * HALF - h.side * across;
        if (h.side > 0 ? x > inner - 0.3 : x < inner + 0.3) return h;
      }
      return null;
    },
    span,
    reset() {
      for (const h of list) {
        h.t = -1;
        pose(h);
      }
    },
  };
}

import * as THREE from "three";
import { indices } from "../core/range";

const COUNT = 6;
const PERCH = 0.98;
const AWAY = 7;

export type RoofPigeons = {
  readonly group: THREE.Group;
  scare(amount: number): void;
  update(dt: number, time: number): void;
};

type Pigeon = {
  bird: THREE.Group;
  head: THREE.Mesh;
  wings: THREE.Mesh[];
  home: THREE.Vector3;
  flight: number;
  way: THREE.Vector3;
};

function makeBird(
  body: THREE.Material,
  dark: THREE.Material,
): Omit<Pigeon, "home" | "flight" | "way"> {
  const bird = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), body);
  trunk.scale.set(1.5, 1, 1);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 6), dark);
  head.position.set(0.09, 0.06, 0);
  const wing = new THREE.BoxGeometry(0.12, 0.01, 0.16);
  const wings = [-1, 1].map((side) => {
    const w = new THREE.Mesh(wing, dark);
    w.position.set(0, 0.03, side * 0.06);
    return w;
  });
  bird.add(trunk, head, ...wings);
  return { bird, head, wings };
}

export function createRoofPigeons(parapetZ: number): RoofPigeons {
  const group = new THREE.Group();
  const body = new THREE.MeshStandardMaterial({ color: 0x827589, roughness: 0.9 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x4e455a, roughness: 0.9 });
  const flock: Pigeon[] = Array.from(indices(0, COUNT), (k) => {
    const parts = makeBird(body, dark);
    const home = new THREE.Vector3(-7 + k * 2.6 + Math.sin(k * 3.1) * 0.6, PERCH, parapetZ);
    parts.bird.position.copy(home);
    parts.bird.rotation.y = k % 2 === 0 ? 0.4 : Math.PI - 0.4;
    group.add(parts.bird);
    return { ...parts, home, flight: -1, way: new THREE.Vector3(Math.sin(k), 1, -1).normalize() };
  });
  return {
    group,
    scare(amount) {
      if (amount < 0.75) return;
      for (const p of flock) if (p.flight < 0) p.flight = 0;
    },
    update(dt, time) {
      flock.forEach((p, k) => {
        if (p.flight < 0) {
          p.head.position.y = 0.06 - 0.04 * Math.max(0, Math.sin(time * 2.3 + k * 1.7) - 0.6);
          return;
        }
        p.flight += dt;
        const out = Math.min(p.flight, AWAY - p.flight, 3);
        p.bird.position.copy(p.home).addScaledVector(p.way, Math.max(0, out) * 4);
        const flap = Math.sin(time * 30 + k) * 0.9;
        p.wings.forEach((w, side) => {
          w.rotation.x = side === 0 ? flap : -flap;
        });
        if (p.flight < AWAY) return;
        p.flight = -1;
        p.bird.position.copy(p.home);
        for (const w of p.wings) w.rotation.x = 0;
      });
    },
  };
}

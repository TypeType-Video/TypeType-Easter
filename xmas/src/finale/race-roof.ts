import * as THREE from "three";
import type { Person } from "../ending/staff";
import { createRoofSet, wholeFloor } from "./roof-set";
import { toonify } from "./toon";

export const ROOF = -47;
const PATTERN = 4;
const DAY = 0xc9cdc4;
const day = new THREE.Color(DAY);
const night = new THREE.Color(0x040d3b);
const tint = new THREE.Color();

type Lights = {
  readonly sky: THREE.HemisphereLight;
  readonly sun: THREE.DirectionalLight;
};

export type RaceRoof = {
  readonly group: THREE.Group;
  put(z: number): number;
  update(dt: number, time: number, at: THREE.Vector3): void;
};

export function createRaceRoof(spectators: readonly Person[]): RaceRoof {
  const set = createRoofSet(spectators);
  const { group } = set;
  group.add(wholeFloor());
  const steam: THREE.Object3D[] = [];
  group.traverse((node) => {
    node.userData.straight = true;
    if (node instanceof THREE.Sprite) steam.push(node);
  });
  for (const s of steam) s.removeFromParent();
  toonify(group);
  group.position.y = ROOF;
  const eye = new THREE.Vector3();
  return {
    group,
    put(z) {
      group.position.z = Math.round(z / PATTERN) * PATTERN;
      return group.position.z;
    },
    update(dt, time, at) {
      set.update(dt, time, 0, eye.copy(at).sub(group.position));
    },
  };
}

export function duskOf(y: number): number {
  return Math.min(1, Math.max(0, (y + 8) / (ROOF + 20)));
}

export function duskAt(scene: THREE.Scene, k: number): void {
  if (scene.background instanceof THREE.Color) scene.background.lerpColors(day, night, k);
  if (!(scene.fog instanceof THREE.Fog)) return;
  scene.fog.color.lerpColors(day, night, k);
  scene.fog.near = 30 + 60 * k;
  scene.fog.far = 140 + 260 * k;
}

export function moonlight({ sky, sun }: Lights, k: number, z: number): void {
  if (k <= 0) return;
  sky.color.lerp(tint.setHex(0x405fa3), k);
  sky.groundColor.lerp(tint.setHex(0x121c43), k);
  sky.intensity += (1.1 - sky.intensity) * k;
  sun.color.lerp(tint.setHex(0x91bdc9), k);
  sun.intensity += (1.6 - sun.intensity) * k;
  sun.position.lerp(sun.target.position.set(-6, ROOF + 9, z + 4), k);
  sun.target.position.set(0, ROOF * k, z);
}

export function daylight({ sky, sun }: Lights): void {
  sky.color.setHex(0xfffaf0);
  sky.groundColor.setHex(0x8f938a);
  sun.color.setHex(0xfffaf2);
}

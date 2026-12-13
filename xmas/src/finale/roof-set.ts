import * as THREE from "three";
import { bake } from "../core/bake";
import type { Person } from "../ending/staff";
import { createEyeLamp } from "./fight-lamp";
import { createRoofCity } from "./roof-city";
import { createRoofCrowd } from "./roof-crowd";
import { type FloorArea, floorPicture } from "./roof-floor";
import { createRoofLaundry } from "./roof-laundry";
import { createRoofPigeons } from "./roof-pigeons";
import { createRoofProps, PARAPET_Z } from "./roof-props";
import { createRoofSky } from "./roof-sky";
import { createRoofStairs } from "./roof-stairs";
import { createRoofTop } from "./roof-top";

export const ROOM = 11;
const DEEP = 5.1;
export const FLOOR_TILE = 0.3;
export const FLOOR_COLS = Math.round(ROOM / FLOOR_TILE);
export const FLOOR_ROWS = Math.round(DEEP / FLOOR_TILE);
export function floorZ(r: number): number {
  return -DEEP / 2 + FLOOR_TILE * (r + 0.5) + 0.3;
}

export const AREA: FloorArea = {
  x0: -ROOM / 2 - 0.5,
  z0: floorZ(0) - FLOOR_TILE,
  width: ROOM + 1,
  depth: FLOOR_ROWS * FLOOR_TILE + 2 * FLOOR_TILE,
};

export type RoofSet = {
  readonly group: THREE.Group;
  cheer(amount: number): void;
  update(dt: number, time: number, open: number, at: THREE.Vector3): void;
};

export function createRoofSet(spectators: readonly Person[]): RoofSet {
  const group = new THREE.Group();
  const sky = createRoofSky();
  const props = createRoofProps();
  const laundry = createRoofLaundry();
  const stairs = createRoofStairs();
  const crowd = createRoofCrowd(spectators);
  const lamp = createEyeLamp();
  const pigeons = createRoofPigeons(PARAPET_Z);
  const city = createRoofCity();
  const top = createRoofTop({
    x0: -ROOM / 2,
    x1: -ROOM / 2 + FLOOR_COLS * FLOOR_TILE,
    z0: floorZ(0) - FLOOR_TILE / 2,
    z1: floorZ(FLOOR_ROWS - 1) + FLOOR_TILE / 2,
  });
  group.add(pigeons.group, sky.group, props.group, laundry.group);
  group.add(stairs.group, crowd.group, lamp.group, city, top);
  for (const still of [city, top, props.group, stairs.group]) bake(still);
  return {
    group,
    cheer(amount) {
      crowd.cheer(amount);
      pigeons.scare(amount);
    },
    update(dt, time, open, at) {
      sky.update(time);
      props.update(dt, time);
      laundry.update(time, 0.5 + 0.5 * Math.sin(time * 0.37) * Math.sin(time * 0.91));
      stairs.update(time);
      crowd.update(dt, time, at);
      pigeons.update(dt, time);
      lamp.look(open, time, at);
    },
  };
}

export function wholeFloor(): THREE.Mesh {
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(AREA.width, AREA.depth).rotateX(-Math.PI / 2),
    new THREE.MeshStandardMaterial({ map: floorPicture(AREA, true), roughness: 0.9 }),
  );
  floor.position.set(AREA.x0 + AREA.width / 2, 0.003, AREA.z0 + AREA.depth / 2);
  return floor;
}

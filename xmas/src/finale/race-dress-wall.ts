import * as THREE from "three";
import { indices } from "../core/range";
import { type Pile, put } from "./merge";
import { DOOR_EVERY, FINISH, HALF } from "./race-hall";

export const HIGH = 3;

export const RAIL = 0.92;

export function onWall(
  pile: Pile,
  material: THREE.Material,
  side: number,
  z: number,
  y: number,
  depth: number,
  height: number,
  along: number,
  out: number,
): void {
  put(pile, material, new THREE.BoxGeometry(depth, height, along), side * (HALF - out), y, z);
}

export function picture(
  pile: Pile,
  material: THREE.Material,
  geometry: THREE.BufferGeometry,
  side: number,
  z: number,
  y: number,
  out: number,
  tilt = 0,
): void {
  put(pile, material, geometry, side * (HALF - out), y, z, -side * (Math.PI / 2), 0, tilt);
}

export type DoorSpot = { readonly side: number; readonly z: number };

export function staticDoors(): DoorSpot[] {
  const spots: DoorSpot[] = [];
  for (const k of indices(0, FINISH / DOOR_EVERY))
    spots.push({ side: k % 2 ? 1 : -1, z: -20 - k * DOOR_EVERY });
  return spots;
}

export type Clear = (side: number, z: number, half: number) => boolean;

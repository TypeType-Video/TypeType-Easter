import * as THREE from "three";
import { indices, range } from "../core/range";
import { merged, type Pile, put } from "./merge";
import { cell, MISC, PLATES } from "./race-atlas";
import { drawOnWalls } from "./race-crayons";
import { hangSigns, paintStripes, pinBoards, ventCeiling } from "./race-dress-boards";
import {
  BASE,
  DAY,
  FRAME,
  GLASS,
  GLOW,
  GREY,
  LEAF,
  PLATE,
  RAILWOOD,
  ROOM_LIT,
  SPILL,
  STEEL,
  WHITE,
} from "./race-dress-materials";
import { type Clear, type DoorSpot, onWall, picture, RAIL, staticDoors } from "./race-dress-wall";
import { FINISH, HALF } from "./race-hall";

function hangDoors(pile: Pile, doors: readonly DoorSpot[], clear: Clear): void {
  doors.forEach((d, i) => {
    const { side, z } = d;
    onWall(pile, FRAME, side, z, 1.1, 0.1, 2.2, 1.34, 0.03);
    onWall(pile, LEAF[i % LEAF.length] ?? WHITE, side, z, 1.05, 0.05, 2.08, 1.16, 0.06);
    onWall(pile, STEEL, side, z, 0.15, 0.055, 0.26, 1.1, 0.065);
    const on = i % 3 !== 1;
    onWall(pile, on ? ROOM_LIT : GLASS, side, z + 0.28, 1.45, 0.056, 0.62, 0.22, 0.066);
    if (on)
      put(
        pile,
        SPILL,
        new THREE.PlaneGeometry(1.1, 0.7),
        side * (HALF - 0.35),
        0.011,
        z,
        0,
        -Math.PI / 2,
      );
    onWall(pile, STEEL, side, z - 0.42, 1.0, 0.05, 0.03, 0.16, 0.12);
    picture(
      pile,
      PLATE,
      cell(new THREE.PlaneGeometry(0.24, 0.12), PLATES, i % 64),
      side,
      z - 0.9,
      1.6,
      0.012,
    );
    if (clear(side, z + 1.15, 0.1)) {
      onWall(pile, WHITE, side, z + 1.15, 1.25, 0.1, 0.24, 0.12, 0.05);
      onWall(pile, GREY, side, z + 1.15, 1.14, 0.06, 0.03, 0.06, 0.1);
    }
    if (i % 5 === 2)
      picture(pile, GLOW, cell(new THREE.PlaneGeometry(0.42, 0.42), MISC, 0), side, z, 2.5, 0.012);
  });
}

function runRails(pile: Pile, clear: Clear): void {
  for (const side of [-1, 1]) {
    for (const z of range(15, -FINISH - 30, -1.5)) {
      if (!clear(side, z - 0.75, 0.75)) continue;
      put(
        pile,
        RAILWOOD,
        new THREE.CylinderGeometry(0.03, 0.03, 1.5, 8),
        side * (HALF - 0.07),
        RAIL,
        z - 0.75,
        0,
        Math.PI / 2,
      );
      onWall(pile, STEEL, side, z - 0.1, RAIL - 0.02, 0.07, 0.02, 0.02, 0.035);
      onWall(pile, BASE, side, z - 0.75, 0.06, 0.02, 0.12, 1.5, 0.01);
    }
  }
}

function openWindows(pile: Pile, clear: Clear): void {
  for (const z of range(-26, -FINISH + 10, -28)) {
    for (const w of indices(0, 4)) {
      const at = z - 4 - w * 2.2;
      if (!clear(1, at, 1)) continue;
      picture(pile, GLOW, cell(new THREE.PlaneGeometry(1.7, 1.3), MISC, 2), 1, at, 1.75, 0.01);
      for (const dz of [-0.88, 0.88]) onWall(pile, WHITE, 1, at + dz, 1.75, 0.08, 1.42, 0.06, 0.04);
      for (const y of [1.08, 2.42])
        onWall(pile, WHITE, 1, at, y, 0.14 + (y < 2 ? 0.1 : 0), 0.06, 1.82, 0.06);
      for (const s of indices(0, 9))
        onWall(pile, WHITE, 1, at - 0.6 + s * 0.15, 0.55, 0.06, 0.5, 0.06, 0.12);
      put(
        pile,
        DAY,
        new THREE.PlaneGeometry(1.6, 1.1),
        HALF - 1.3,
        0.012,
        at - 0.6,
        0,
        -Math.PI / 2,
        0.35,
      );
    }
  }
}

export function createDress(swinging: readonly DoorSpot[]): THREE.Group {
  const pile: Pile = new Map();
  const doors = staticDoors();
  const all = [...doors, ...swinging];
  const clear: Clear = (side, z, half) =>
    !all.some((d) => d.side === side && Math.abs(d.z - z) < 0.8 + half);
  hangDoors(pile, doors, clear);
  runRails(pile, clear);
  openWindows(pile, clear);
  pinBoards(pile, clear);
  drawOnWalls(pile, clear);
  hangSigns(pile);
  ventCeiling(pile);
  paintStripes(pile);
  return merged(pile);
}

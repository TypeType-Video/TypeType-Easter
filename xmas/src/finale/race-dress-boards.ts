import * as THREE from "three";
import { indices } from "../core/range";
import { longPlane } from "./long-plane";
import { type Pile, put } from "./merge";
import { cell, MISC, SIGNS } from "./race-atlas";
import {
  CORK,
  GREY,
  POSTER,
  PRINT,
  RAILWOOD,
  RED,
  SIGN,
  SLAT,
  STEEL,
  STRIPE_BLUE,
  STRIPE_YELLOW,
  WHITE,
} from "./race-dress-materials";
import { type Clear, HIGH, onWall, picture } from "./race-dress-wall";
import { FINISH } from "./race-hall";
import { POSTERS } from "./race-posters";

export function pinBoards(pile: Pile, clear: Clear): void {
  for (const walk = { z: -26, k: 0 }; walk.z > -FINISH + 10; walk.z -= 14, walk.k += 1) {
    const { z, k } = walk;
    const side = -1;
    if (clear(side, z, 1) && k % 3 !== 2) {
      onWall(pile, CORK, side, z, 1.6, 0.03, 0.9, 1.5, 0.015);
      onWall(pile, RAILWOOD, side, z, 1.6, 0.035, 0.96, 1.56, 0.012);
      for (const s of indices(0, 3))
        picture(
          pile,
          POSTER,
          cell(new THREE.PlaneGeometry(0.36, 0.5), POSTERS, (k * 3 + s) % 8),
          side,
          z - 0.45 + s * 0.45,
          1.6 + (s % 2) * 0.05,
          0.036,
          (s - 1) * 0.04,
        );
    } else if (clear(side, z, 0.4)) {
      onWall(pile, RED, side, z, 1.2, 0.2, 0.7, 0.4, 0.1);
      picture(
        pile,
        PRINT,
        cell(new THREE.PlaneGeometry(0.36, 0.36), MISC, 3),
        side,
        z,
        1.75,
        0.012,
      );
    }
    if (k % 6 === 1)
      picture(pile, PRINT, cell(new THREE.CircleGeometry(0.17, 24), MISC, 1), 1, z + 7, 2.45, 0.02);
  }
}

export function hangSigns(pile: Pile): void {
  for (const walk = { z: -45, k: 0 }; walk.z > -FINISH + 20; walk.z -= 47, walk.k += 1) {
    const { z, k } = walk;
    for (const x of [-0.6, 0.6])
      put(pile, STEEL, new THREE.CylinderGeometry(0.008, 0.008, 0.4, 4), x, HIGH - 0.2, z);
    put(pile, GREY, new THREE.BoxGeometry(1.62, 0.38, 0.03), 0, HIGH - 0.55, z);
    put(
      pile,
      SIGN,
      cell(new THREE.PlaneGeometry(1.6, 0.35), SIGNS, (k * 2) % 8),
      0,
      HIGH - 0.55,
      z + 0.017,
    );
    put(
      pile,
      SIGN,
      cell(new THREE.PlaneGeometry(1.6, 0.35), SIGNS, (k * 2 + 1) % 8),
      0,
      HIGH - 0.55,
      z - 0.017,
      Math.PI,
    );
  }
}

export function ventCeiling(pile: Pile): void {
  for (const walk = { z: 7, k: 0 }; walk.z > -FINISH - 30; walk.z -= 6, walk.k += 1) {
    const { z, k } = walk;
    const x = k % 2 ? 1.1 : -1.1;
    put(pile, GREY, new THREE.BoxGeometry(0.6, 0.02, 0.6), x, HIGH - 0.01, z);
    for (const s of indices(0, 5))
      put(pile, SLAT, new THREE.BoxGeometry(0.5, 0.025, 0.03), x, HIGH - 0.02, z - 0.2 + s * 0.1);
    if (k % 2 === 0)
      put(pile, WHITE, new THREE.CylinderGeometry(0.07, 0.07, 0.04, 16), -x, HIGH - 0.02, z - 1.5);
  }
}

export function paintStripes(pile: Pile): void {
  const length = FINISH + 20;
  put(pile, STRIPE_BLUE, longPlane(0.07, length), -0.85, 0.004, 20 - length / 2, 0, -Math.PI / 2);
  put(pile, STRIPE_YELLOW, longPlane(0.05, length), 0.85, 0.004, 20 - length / 2, 0, -Math.PI / 2);
}

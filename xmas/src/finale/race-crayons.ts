import * as THREE from "three";
import type { Cell } from "../dream/brush";
import { crayon } from "../traces/crayon";
import type { Pile } from "./merge";
import { type Clear, picture } from "./race-dress-wall";
import { FINISH } from "./race-hall";

const DRAWN = ["sun", "daisy", "fir"] as const satisfies readonly Cell[];
const EVERY = 34;
const FIRST = -1.1;
const APART = 1.5;

export function drawOnWalls(pile: Pile, clear: Clear): void {
  const wax = DRAWN.map((cell) => crayon(cell, 1));
  for (const walk = { z: FIRST, k: 0 }; walk.z > -FINISH + 12; walk.z -= EVERY, walk.k += 1)
    wax.forEach((material, i) => {
      const side = walk.k % 2 ? -1 : 1;
      const z = walk.z - i * APART;
      const size = 1.12 - (i % 2) * 0.22;
      if (!clear(side, z, 0.5)) return;
      picture(
        pile,
        material,
        new THREE.PlaneGeometry(size, size),
        side,
        z,
        1.5 + (i % 2) * 0.1,
        0.008,
        (i - 1) * 0.08,
      );
    });
}

import * as THREE from "three";
import { indices } from "../core/range";
import type { Person } from "../ending/staff";
import { createDebris } from "./collapse";
import { createDust } from "./dust";
import { createFloor } from "./roof-floor";
import { AREA, createRoofSet, FLOOR_COLS, FLOOR_ROWS, FLOOR_TILE, floorZ, ROOM } from "./roof-set";
import { createTiles, type Tiles } from "./tiles";

export type Room = {
  readonly group: THREE.Group;
  readonly tiles: Tiles;
  crumble(x: number, z: number, delay: number): void;
  cheer(amount: number): void;
  update(dt: number, time: number, open: number, at: THREE.Vector3): void;
  reset(): void;
};

function lights(group: THREE.Group): void {
  const moon = new THREE.DirectionalLight(0x91bdc9, 1.6);
  moon.position.set(-6, 9, 4);
  group.add(moon, moon.target);
  group.add(new THREE.HemisphereLight(0x405fa3, 0x121c43, 1.1));
  const spot = new THREE.SpotLight(0xffd7a0, 45, 14, 0.8, 0.6, 1.2);
  spot.position.set(0, 2.75, -0.5);
  spot.target.position.set(0, 0, 0.6);
  group.add(spot, spot.target);
}

export function createRoom(spectators: readonly Person[]): Room {
  const group = new THREE.Group();
  const roof = createRoofSet(spectators);
  group.add(roof.group);
  lights(group);
  const floor = createFloor(AREA);
  const tiles = createTiles(FLOOR_COLS * FLOOR_ROWS, FLOOR_TILE, floor);
  group.add(tiles.mesh);
  const debris = createDebris([0x556a94, 0x44577f, 0x33427f, 0xae2b45], 64);
  const dust = createDust(0x7793ba, 28);
  group.add(debris.mesh, dust.group);
  const reset = (): void => {
    debris.reset();
    dust.reset();
    for (const r of indices(0, FLOOR_ROWS))
      for (const c of indices(0, FLOOR_COLS))
        tiles.lay(r * FLOOR_COLS + c, -ROOM / 2 + FLOOR_TILE * (c + 0.5), 0, floorZ(r));
  };
  reset();
  return {
    group,
    tiles,
    reset,
    crumble(x, z, delay) {
      const kick = 1.5 + Math.random() * 2.5;
      const side = (Math.random() - 0.5) * 1.6;
      debris.burst(x, 0.02, z, side, kick, (Math.random() - 0.5) * 1.2, delay);
      if (Math.random() < 0.5) dust.puff(x, 0.1, z, 0.5 + Math.random() * 0.5, delay);
    },
    cheer: roof.cheer,
    update(dt, time, open, at) {
      tiles.update(dt);
      debris.update(dt);
      dust.update(dt);
      roof.update(dt, time, open, at);
    },
  };
}

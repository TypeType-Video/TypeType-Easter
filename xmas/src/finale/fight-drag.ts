import type * as THREE from "three";
import { indices } from "../core/range";
import { createDrag, type Drag } from "../drag/drag";
import type { Person } from "../ending/staff";
import type { FightWorld } from "./fight-world";
import type { Wreck } from "./fight-wreck";
import type { PixelLens } from "./pixel-lens";
import { FLOOR_COLS, FLOOR_ROWS, FLOOR_TILE, floorZ, ROOM } from "./roof-set";

const EDGE = 1.4;
const HOLE = { arm: 0.42, body: 1.4 };

function dropTiles({ room, physics }: FightWorld, x: number, reach: number): void {
  for (const r of indices(0, FLOOR_ROWS))
    for (const c of indices(0, FLOOR_COLS)) {
      const away = -ROOM / 2 + FLOOR_TILE * (c + 0.5) - x;
      const deep = floorZ(r) - 0.1;
      const rag = 0.25 * Math.abs(Math.sin(c * 12.9 + r * 4.1));
      const far = reach > 1 ? Math.abs(away) : Math.hypot(away, deep * 0.8);
      if (far + rag > reach || deep > 1.5) continue;
      room.tiles.drop(r * FLOOR_COLS + c, 0.001);
      if (reach > 1) physics.sink(c);
    }
}

export function dragOff(
  w: FightWorld,
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  lens: PixelLens,
  person: Person,
  holder: THREE.Object3D,
  witnesses: readonly Person[],
  wreck: Wreck,
): Drag {
  const { camera, faces, room } = w;
  return createDrag({
    renderer,
    scene,
    camera,
    lens,
    person,
    holder,
    witnesses,
    events: {
      burst(x) {
        dropTiles(w, x, HOLE.arm);
        for (const k of indices(0, 5)) room.crumble(x + (k - 2) * 0.16, 0.1, 0.02 * k);
        faces[0]?.hurt(0.8);
      },
      grab() {
        faces[0]?.hurt(1);
      },
      under() {
        for (const r of indices(0, FLOOR_ROWS))
          if (floorZ(r) > EDGE)
            for (const c of indices(0, FLOOR_COLS)) room.tiles.hide(r * FLOOR_COLS + c);
      },
      open(k, x) {
        faces[0]?.hurt(1);
        if (k > 0) return;
        wreck.clear();
        dropTiles(w, x, HOLE.body);
        for (const n of indices(0, 14)) room.crumble(x + (n - 7) * 0.2, 0.2, 0.01 * n);
      },
    },
  });
}

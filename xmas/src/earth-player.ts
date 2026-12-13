import type * as THREE from "three";
import { prepare } from "./core/prepare";
import { later } from "./core/rush";
import type { Shot } from "./core/shots";
import { createEarthBody } from "./earth-body";
import type { EarthRun } from "./earth-run";
import { BODY_LAYER } from "./player-layer";
import type { Room } from "./room";

export function shotsOf(camera: THREE.Camera): Shot[] {
  return [
    { camera, target: null },
    { camera, target: null, layer: BODY_LAYER },
  ];
}

export async function readyPlayer(
  run: EarthRun,
  room: Room,
  built: (part: number) => void,
): Promise<void> {
  const { renderer, scene, camera, live, descent } = run;
  const earth = await createEarthBody(scene, camera, (z) => descent.floor(z));
  built(0.5);
  await earth.solid(room.solids, [room.leaf]);
  earth.bare([room.floor]);
  built(0.1);
  await later(() => prepare(renderer, scene, shotsOf(camera)));
  built(0.4);
  live.earth = earth;
  Object.assign(window, { __earth: earth });
}

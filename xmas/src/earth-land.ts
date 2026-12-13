import { burrowEye, HATCH_Z, MOUTH } from "./burrow";
import type { Space } from "./descent";
import type { EarthRun } from "./earth-run";
import { DOOR_Z } from "./flesh-earth";
import type { Mine } from "./mine";

const LEAN = 3;
const LOW = 0.4;
const DUCK = [0, 0.2, 0.4, 0.6, 0.8, 1, 1.2] as const;
const RISE = 0.3;

function burrowSpace(world: Mine): Space {
  const { floorY: ground, overhead } = world.burrow;
  return {
    ground,
    overhead: (z) => Math.min(...DUCK.map((ahead) => overhead(z - ahead) + ahead * RISE)),
    lean: LEAN,
    share: LOW,
  };
}

export const LANDED = MOUTH - 0.85;

export function restAt({ descent }: EarthRun, world: Mine, z: number): number {
  return descent.restIn(burrowSpace(world), z, burrowEye(z));
}

export function landIn(run: EarthRun, world: Mine, eye = restAt(run, world, run.walker.z)): void {
  const { descent, walker, portal, live } = run;
  const burrow = world.burrow;
  descent.enter(burrowSpace(world), walker.z, eye);
  portal.bound({
    centerX: burrow.centerX,
    halfWidth: burrow.halfWidth,
    near: HATCH_Z + 0.04,
    far: DOOR_Z - 0.6,
  });
  portal.obstruct([]);
  live.buried = true;
  live.wedged = false;
}

export function buryAt(run: EarthRun, world: Mine, z: number): void {
  const { walker } = run;
  walker.z = z;
  walker.x = world.burrow.centerX(z);
  landIn(run, world);
}

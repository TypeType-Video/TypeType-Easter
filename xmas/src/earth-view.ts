import { burrowEye, DROP, HATCH_Z } from "./burrow";
import { holdEye } from "./burrow-eye";
import { mix, smooth } from "./core/ease";
import { drawEarth } from "./earth-draw";
import type { Stride } from "./earth-move";
import type { EarthRun } from "./earth-run";
import { DOOR_Z } from "./flesh-earth";
import type { Hear } from "./lamps/lamps";
import { floorY } from "./path";
import { BODY_EXPOSURE, BODY_FOV, gapAt, nearing, OVER, PRONE_EYE, PRONE_ROLL } from "./sill";

const CLOSE = 0.8;

function earOf({ live, camera }: EarthRun): Hear {
  return (name, level, at) => {
    const dx = at.x - camera.position.x;
    const dz = at.z - camera.position.z;
    const far = Math.max(0.3, Math.hypot(dx, dz, at.y - camera.position.y));
    const side = dx * Math.cos(camera.rotation.y) - dz * Math.sin(camera.rotation.y);
    live.mine?.tap(name, level / (1 + 0.5 * far * far), (0.7 * side) / far);
  };
}

export function viewOnEarth(
  run: EarthRun,
  { crawling, squeeze, forcing }: Stride,
  dt: number,
  elapsed: number,
  now: number,
): void {
  const { live, walker, input, look, keys, portal, descent, strain, camera, renderer, game } = run;
  const { vignette } = run;
  const view = portal.update(
    Math.min(0.25, elapsed),
    walker,
    look,
    live.audio !== null && keys.pressed,
    live.audio,
  );
  keys.pressed = false;
  const below = descent.update(
    walker.z,
    live.fall ? live.fall.eye : live.buried ? burrowEye(walker.z) : view.eye,
    view.exposure,
    dt,
    live.fall?.ground,
  );
  live.groundY = below.y;
  const sunk = Math.min(1, Math.max(0, (floorY(HATCH_Z) - below.y) / DROP));
  if (live.entering) live.through = Math.max(live.through, nearing(walker.z));
  const within = live.through;
  live.mine?.bury(Math.max(sunk, live.through));
  live.under?.bury(Math.max(sunk, live.through));
  live.posture = strain.update(below.tight, walker, dt, input.run);
  if (squeeze > 0) {
    live.posture.effort = Math.max(live.posture.effort, squeeze);
    live.posture.dim = Math.max(live.posture.dim, 0.6 * squeeze);
  }
  vignette(live.posture.dim * (1 - within), camera.aspect);
  live.audio?.sink(below.depth);
  live.mine?.update(
    below.depth,
    crawling
      ? { ...live.posture, crawling: live.motion.drag, rustle: live.motion.drag * 0.8 }
      : live.posture,
  );
  renderer.toneMappingExposure = mix(below.exposure, BODY_EXPOSURE, within);
  const fov = mix(view.fov + live.posture.fov, BODY_FOV, within);
  if (Math.abs(camera.fov - fov) > 0.01) {
    camera.fov = fov;
    camera.updateProjectionMatrix();
  }
  const sway = crawling ? live.motion.sway : 0;
  const heave = forcing ? Math.sin(now * 0.041) * 0.012 + Math.sin(now * 0.023) * 0.008 : 0;
  const under = live.site ? live.site.burrow.floorY(OVER) + PRONE_EYE : 0;
  camera.position.set(
    walker.x + Math.cos(look.yaw) * sway,
    mix(below.y + below.eye, under, within) +
      (crawling ? live.motion.lift : live.posture.lift) +
      heave * 0.5,
    walker.z + Math.sin(look.yaw) * sway,
  );
  camera.rotation.set(
    look.pitch + (crawling ? live.motion.bend : live.posture.bend),
    -look.yaw,
    (crawling ? live.motion.roll : live.posture.roll) +
      0.24 * squeeze +
      heave +
      PRONE_ROLL * within,
  );
  live.under?.listen(camera, live.buried);
  if (live.buried || live.fall) live.site?.growth.update(walker.z);
  live.site?.creatures.update(
    dt,
    camera,
    walker.x,
    live.site.burrow.centerX(walker.z),
    live.buried || live.fall !== null,
    crawling && live.earth ? live.earth.reach : [],
  );
  game.through = live.through;
  game.door = live.site?.door.open ?? 0;
  game.z = walker.z;
  if (live.steady && !live.fall && walker.moved > 0.05) live.steady = false;
  live.earth?.update(
    dt,
    camera,
    below.y,
    live.bodyYaw,
    live.site && (crawling || live.fall?.down) ? live.site.surface : null,
    live.fall !== null,
    live.steady,
    live.buried ? gapAt(walker.z) : null,
  );
  live.site?.lamps.update(dt, camera.position, earOf(run));
  if (live.fall) descent.dim(1 - CLOSE * smooth(sunk) * (1 - live.fall.landed));
  if (live.site && live.buried && !live.entering)
    descent.dim(holdEye(live.site.burrow, camera, DOOR_Z));
  if (live.entering) descent.hand(within);
  drawEarth(run, dt);
}

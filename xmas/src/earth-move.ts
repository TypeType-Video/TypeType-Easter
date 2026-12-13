import { HATCH_Z, stoop } from "./burrow";
import { stooped } from "./crawl";
import { BOOST } from "./earth-keys";
import { LANDED, landIn, restAt } from "./earth-land";
import type { EarthRun } from "./earth-run";
import { createFall } from "./fall";
import { breathe, DOOR_Z } from "./flesh-earth";
import { followLook } from "./heading";
import { useOpenings } from "./openings";
import { OVER } from "./sill";
import { stepWalker, stride } from "./walk";

export type Stride = { crawling: boolean; squeeze: number; forcing: boolean };

const previous = { x: 0, z: 0 };

export function moveOnEarth(run: EarthRun, dt: number): Stride {
  const { live, walker, input, look, keys, portal, camera } = run;
  live.clock += dt;
  breathe(live.clock);
  previous.x = walker.x;
  previous.z = walker.z;
  const crawling = live.buried && !live.fall;
  const pushing = live.audio !== null && (input.forward || input.back || input.left || input.right);
  const squeeze = live.site && crawling ? live.site.burrow.squeeze(walker.z) : 0;
  if (squeeze > 0.97 && !live.wedged) {
    live.wedged = true;
    live.mine?.startle(0.55);
  }
  const forcing = squeeze > 0.85 && pushing;
  live.bodyYaw = crawling ? followLook(live.bodyYaw, look.yaw, pushing, dt) : look.yaw;
  live.motion = live.site
    ? stooped(
        live.site.crawl.update(dt, pushing, crawling, squeeze, input.run),
        crawling ? stoop(walker.z) : 0,
      )
    : live.motion;
  const bulb = keys.pressed ? live.site?.lamps.strike(camera) : null;
  if (bulb) {
    live.earth?.human.strike(bulb);
    keys.pressed = false;
  }
  if (live.site && useOpenings(live.site, camera, keys.pressed, live.buried, live.audio, dt))
    keys.pressed = false;
  if (live.fall && live.site) {
    const now = live.fall.step(dt, look, live.site.burrow.floorY(walker.z));
    const settle = 1 - Math.exp(-6 * dt);
    const z = HATCH_Z + (LANDED - HATCH_Z) * live.fall.ahead;
    const x = live.fall.ahead > 0 ? live.site.burrow.centerX(walker.z) : live.site.burrow.hatchX;
    walker.x += (x - walker.x) * settle;
    walker.z += live.fall.ahead > 0 ? z - walker.z : (z - walker.z) * settle;
    walker.moved = 0;
    if (now === "hit") {
      live.under?.land();
      live.mine?.startle(0.5);
    }
    if (now === "done") {
      landIn(run, live.site, live.fall.eye);
      live.fall = null;
    }
  } else {
    const pace = crawling ? live.motion.pace : live.posture.pace;
    const running = live.audio
      ? stepWalker(
          walker,
          input,
          live.bodyYaw,
          dt * portal.pace * pace * (keys.boosted ? BOOST : 1),
          crawling ? false : live.posture.canRun,
        )
      : false;
    portal.confine(walker, previous);
    if (live.site && live.buried) {
      const door = live.site.door;
      walker.z = Math.max(walker.z, door.open > 0.55 ? OVER : DOOR_Z + 0.5);
      if (door.open > 0.55 && walker.z < DOOR_Z + 0.25) live.entering = true;
      if (live.entering) {
        walker.z = Math.max(OVER, walker.z - dt * 0.3);
        walker.x += (door.centerX - walker.x) * (1 - Math.exp(-3 * dt));
      }
    }
    const step = stride(
      walker,
      Math.hypot(walker.x - previous.x, walker.z - previous.z),
      dt,
      running,
      live.posture.stride,
    );
    if (step && !crawling) live.audio?.step(step.running, step.foot);
    if (live.site && !live.buried && live.site.hatch.over(walker.x, walker.z)) {
      walker.x = camera.position.x;
      walker.z = camera.position.z;
      const eye = camera.position.y - live.groundY;
      live.fall = createFall(live.groundY, eye, restAt(run, live.site, LANDED));
      live.steady = true;
    }
  }
  return { crawling, squeeze, forcing };
}

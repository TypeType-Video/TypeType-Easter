import * as THREE from "three";
import type { Pose } from "./body-cortex";
import { type BodyRun, headingAlong, NECK_YAW, PRONE_PITCH } from "./body-run";
import { clamp, smoothstep, wrapAngle } from "./core/ease";
import { PRONE_EYE, PRONE_ROLL } from "./sill";
import { stepWalker } from "./walk";
import { RETREAT } from "./zones/esophagus";
import { LENGTH, RADIUS } from "./zones/esophagus-shader";
import type { Reach } from "./zones/skin-play";
import { TIPS } from "./zones/stomach-play";

const DIZZY = 0.45;
const FACES = 3.2;
const reach: Reach = { hold: 0, left: new THREE.Vector3(), right: new THREE.Vector3() };

export function inEsophagus(run: BodyRun, dt: number, pushing: boolean): Pose {
  const { parts, walker, input, state, live } = run;
  const { tube, swim, gulp } = parts;
  const wave = tube.update(state.time, walker.z);
  tube.mouth(smoothstep(-0.9, 0.2, walker.z), false);
  const heading = headingAlong(tube.centerX, walker.z);
  const motion = run.arms.crawl.update(dt, pushing && !state.carried, true, 1, input.run);
  run.idle(run.arms.crawl, dt);
  const before = walker.z;
  stepWalker(walker, input, heading, dt * motion.pace * (state.carried ? 0.3 : 1), false);
  state.carried = wave.carry !== null;
  if (wave.carry !== null) walker.z = Math.min(walker.z, wave.carry);
  walker.z = gulp.swallow(gulp.on ? before : walker.z, dt, input.back);
  tube.hold(gulp.grip, gulp.lid);
  live.carriedFor = state.carried ? live.carriedFor + dt : 0;
  walker.z = Math.min(RETREAT, tube.pass(before, walker.z, dt));
  const k = tube.open(walker.z);
  const lateral = Math.max(0, RADIUS * k - 0.16);
  const cx = tube.centerX(walker.z);
  walker.x = cx + clamp(walker.x - cx, -lateral, lateral);
  const floor = tube.floorY(walker.z);
  const jolt = state.carried
    ? Math.sin(state.time * 9.1) * 0.012 + Math.sin(state.time * 5.3) * 0.008
    : 0;
  state.front = wave.front;
  state.open = k;
  const y = floor + Math.min(PRONE_EYE, (tube.ceilingY(walker.z) - floor) * 0.36) + jolt;
  if (walker.z <= -LENGTH - 0.45) {
    live.zone = "stomach";
    swim.enter(walker, y, gulp.speed);
  }
  state.dark = 0;
  return {
    motion,
    heading,
    y,
    roll: PRONE_ROLL + jolt * 2,
    tilt: -0.06 * Math.min(1, live.carriedFor / 0.6) - TIPS * gulp.lid,
    gap: Math.min(y - floor, tube.ceilingY(walker.z) - y),
  };
}

export function inStomach(run: BodyRun, dt: number, pushing: boolean): Pose {
  const { parts, walker, input, state, live, look } = run;
  const { swim, villi, stomach, gut, chyme, tube, gulp, whirl } = parts;
  gulp.close(dt);
  tube.hold(gulp.grip, gulp.lid);
  const swum = swim.update(dt, walker, input, look, chyme.levelAt(walker.x, walker.z));
  const prone = swim.prone;
  state.free = !prone;
  look.yaw = wrapAngle(look.yaw + DIZZY * whirl.spin * dt);
  look.yaw *= Math.exp(-FACES * whirl.swallow * dt);
  const crawling = run.arms.paddle.update(dt, pushing, prone, -1, input.run);
  run.idle(run.arms.paddle, dt);
  villi.update(walker.z);
  state.carried = swum.pushed;
  state.passed = swum.passed;
  state.pylorus = stomach.pylorusOpen();
  if (swum.passed && walker.z < parts.gutStart - 0.3) {
    live.zone = "intestine";
    state.free = false;
    look.yaw = clamp(wrapAngle(look.yaw), -NECK_YAW, NECK_YAW);
    gut.enter(swum.eyeY, swim.speed.length());
    parts.organ.human.regain();
  }
  look.pitch = Math.max(prone ? PRONE_PITCH : -1.45, look.pitch);
  const { roll, tilt, gap, eyeY } = swum;
  const motion = prone ? crawling : swim.motion;
  return { motion, heading: 0, y: eyeY, roll, tilt, gap };
}

export function inIntestine(run: BodyRun, dt: number, pushing: boolean): Pose {
  const { parts, walker, input, state, live } = run;
  const { intestine, gut, villi, skin, membrane, organ, liver } = parts;
  const heading = headingAlong(intestine.centerX, walker.z);
  const motion = run.arms.creep.update(
    dt,
    pushing && !state.carried,
    true,
    Math.min(1, state.squeezed * 2),
    input.run,
  );
  run.idle(run.arms.creep, dt);
  const before = walker.z;
  stepWalker(walker, input, heading, dt * motion.pace * (state.carried ? 0.3 : 1), false);
  const g = gut.update(dt, walker);
  villi.update(walker.z);
  state.carried = g.carried;
  state.squeezed = g.squeezed;
  state.reflux = g.reflux;
  state.open = intestine.open(walker.z);
  const through = membrane.meet(walker, before, dt, input.back);
  const { hold, left, right } = membrane.reach(reach);
  organ.human.press(through ? 0 : hold, left, right);
  if (through) {
    live.zone = "liver";
    liver.arrive(walker, g.eyeY, membrane.speed);
  }
  const shudder = g.reflux > 0 && g.reflux < 1.1 ? Math.sin(state.time * 11) * 0.015 : 0;
  const gap = Math.min(
    g.eyeY - intestine.floorY(walker.z),
    intestine.ceilingY(walker.z) - g.eyeY,
    skin.gap(walker.z),
  );
  return {
    motion,
    heading,
    y: g.eyeY + shudder,
    roll: 0.12 + shudder * 3 + g.squeezed * 0.1,
    tilt: -0.08 * g.squeezed,
    gap,
  };
}

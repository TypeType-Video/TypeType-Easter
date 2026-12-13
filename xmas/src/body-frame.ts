import * as THREE from "three";
import type { BodyAudio, BodyHearing } from "./body-audio";
import type { Pose } from "./body-cortex";
import { createDive } from "./body-dive";
import { liquidGap } from "./body-glare";
import { createEyeKeeper, wallInSight } from "./body-keep";
import { createLampBlend } from "./body-lamps";
import type { Look } from "./body-look";
import { inHeart, inLiver } from "./body-lower";
import { type BodyRun, NECK_YAW, PRONE_PITCH, type Zone } from "./body-run";
import { createSteady } from "./body-steady";
import { inEsophagus, inIntestine, inStomach } from "./body-upper";
import { clamp, settle } from "./core/ease";
import type { Palm } from "./human/human-hands";
import { BODY_EXPOSURE } from "./sill";

const ALL_FOURS = 0.7;
const RUSH = 11;
const FASTEST = 10;
const THROUGH = 2;
const NO_PALMS: readonly Palm[] = [];
const NO_HANDS: readonly THREE.Vector3[] = [];

function poseIn(run: BodyRun, zone: Zone, dt: number, pushing: boolean): Pose {
  if (zone === "esophagus") return inEsophagus(run, dt, pushing);
  if (zone === "stomach") return inStomach(run, dt, pushing);
  if (zone === "intestine") return inIntestine(run, dt, pushing);
  if (zone === "liver") return inLiver(run, dt, pushing);
  if (zone === "heart") return inHeart(run, dt, pushing);
  return run.legs.onCortex(dt, pushing, run.live.beat);
}

function seesBeyond({ parts, walker, live }: BodyRun): boolean {
  if (live.zone === "intestine") return walker.z < parts.skin.touch + THROUGH;
  if (live.zone === "liver") return walker.z > parts.sinusoid.start;
  return live.zone === "heart" && walker.z < parts.pump.aorta;
}

export function createBodyFrame(
  run: BodyRun,
  renderer: THREE.WebGLRenderer,
  audio: BodyAudio,
): (dt: number, draw?: boolean) => void {
  const { parts, walker, input, look, live, state } = run;
  const { cortex, stomach, swim, organ } = parts;
  const camera = parts.view.eye;
  const reaching = organ.human.palms.map((palm) => palm.at);
  const blend = createLampBlend(run);
  const seen: Look = {
    zone: live.zone,
    gap: 0,
    dark: 0,
    white: 0,
    sunk: 0,
    beyond: false,
    blend: null,
  };
  const heard: BodyHearing = {
    zone: live.zone,
    beat: live.beat,
    squeeze: 0,
    stroke: 0,
    dark: 0,
    wet: parts.chyme.heard,
    torn: 0,
  };
  const dive = createDive(run);
  const steady = createSteady();
  const keepEye = createEyeKeeper(run);
  const meant = new THREE.Vector3();

  return (dt, draw = true) => {
    state.frames += 1;
    state.time += dt;
    const pushing = input.forward || input.back || input.left || input.right;
    renderer.toneMappingExposure = BODY_EXPOSURE;
    live.beat = parts.pump.beat(dt, live.zone === "liver" || live.zone === "heart");
    const pose = poseIn(run, live.zone, dt, pushing);
    const zone = live.zone;
    heard.zone = zone;
    heard.beat = live.beat;
    heard.squeeze = state.squeezed;
    heard.stroke = pose.motion.drag;
    heard.dark = state.dark;
    heard.torn = parts.skin.torn;
    audio.update(dt, heard);
    if (!state.free) {
      look.yaw -= (look.yaw - clamp(look.yaw, -NECK_YAW, NECK_YAW)) * (1 - Math.exp(-1.5 * dt));
      look.pitch = Math.max(
        zone === "cortex" && pose.gap > ALL_FOURS ? -1.45 - pose.tilt : PRONE_PITCH,
        look.pitch,
      );
    }
    seen.zone = zone;
    seen.gap =
      zone === "stomach"
        ? liquidGap(run, dive, pose.gap)
        : Math.min(pose.gap, wallInSight(run, camera));
    seen.dark = state.dark;
    seen.white = state.white;
    seen.sunk = dive.sunk;
    seen.beyond = seesBeyond(run);
    seen.blend = blend();
    parts.dress(seen, dt);
    parts.chyme.update(
      state.time,
      dt,
      state.carried && zone === "stomach" ? 0.4 : 0.02,
      stomach.pylorusZ(),
      camera,
      zone === "stomach",
      swim.speed,
      zone === "stomach" ? reaching : NO_HANDS,
    );
    dive.update(dt);
    const held = steady(pose, dt);
    const turn = held.heading + look.yaw;
    camera.position.set(
      walker.x + Math.cos(turn) * held.sway,
      pose.y + held.lift,
      walker.z + Math.sin(turn) * held.sway,
    );
    camera.rotation.set(look.pitch + held.tilt, -turn, held.roll);
    parts.view.widen(RUSH * settle(parts.current.speed / FASTEST));
    state.zone = zone;
    state.z = walker.z;
    state.x = walker.x;
    const hands = live.leading?.active ? organ.human.palms : NO_PALMS;
    parts.villi.press(hands);
    meant.copy(camera.position);
    const footing = zone === "cortex" && run.legs.onFoot ? cortex.floorY : undefined;
    const lying =
      footing !== undefined && camera.position.y - footing(walker.x, walker.z) > ALL_FOURS
        ? null
        : live.leading;
    organ.update(
      dt,
      camera,
      lying,
      lying?.active ? -held.heading : camera.rotation.y,
      footing,
      zone === "stomach"
        ? dive.liquid
        : parts.bleeding.update(dt, state.time, walker.x, walker.z, hands),
    );
    keepEye(camera.position, meant, dt);
    live.gaze.ease(camera, dt);
    parts.skin.update(dt, camera.position, reaching, live.beat.ventricle);
    if (draw) parts.view.render();
  };
}

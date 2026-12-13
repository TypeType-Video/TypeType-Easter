import RAPIER from "@dimforge/rapier3d-compat";
import * as THREE from "three";
import { createContacts } from "./human-contacts";
import { createCoreDrives } from "./human-drives";
import { measureEye, seeFrom } from "./human-eye";
import { createFloor } from "./human-floor";
import { createGait } from "./human-gait";
import { createHands, type Palm } from "./human-hands";
import { createImprint, type Imprint } from "./human-imprint";
import { deepest, settleInside } from "./human-inside";
import { type Frame, type Frames, forward, newFrames, skin } from "./human-kinematics";
import { leanToEye } from "./human-lean";
import { unfoldLegs } from "./human-legs";
import { dressHuman, type HumanFace } from "./human-look";
import type { HumanModel } from "./human-model";
import { choosePosture } from "./human-posture-choice";
import type { PostureName } from "./human-postures";
import { createRagdoll, type Ragdoll, STEP } from "./human-ragdoll";
import { standOn } from "./human-soles";
import { createSpace } from "./human-space";
import type { HumanStance } from "./human-stance";
import { placeBody, stepFixed } from "./human-step";
import { createWall } from "./human-wall";

export type Human = {
  readonly root: THREE.Group;
  readonly posture: () => PostureName;
  readonly eye: THREE.Vector3;
  readonly gaze: THREE.Quaternion;
  readonly palms: readonly Palm[];
  readonly frames: Frames;
  readonly ragdoll: Ragdoll;
  readonly imprint: Imprint;
  update(dt: number, stance: HumanStance): void;
  strike(at: THREE.Vector3): void;
  press(hold: number, left: THREE.Vector3, right: THREE.Vector3): void;
  regain(): void;
  sink(): { part: string; depth: number };
  readonly face: HumanFace;
};

const GRAVITY = -9.81;
const CARRIED = 0.12;
const ASTRAY = 1;
const ARCH = 0.06;
const HASTE = 1.5;
const HEADROOM = 0.38;
const UP = new THREE.Vector3(0, 1, 0);
const SIDE = new THREE.Vector3(1, 0, 0);

export function createHuman(
  model: HumanModel,
  shader?: Parameters<typeof dressHuman>[1],
  imprint: Imprint = createImprint(),
): Human {
  const face = dressHuman(model, shader);
  const world = new RAPIER.World({ x: 0, y: GRAVITY, z: 0 });
  const ragdoll = createRagdoll(model, world);
  const wall = createWall(world, imprint);
  const floor = createFloor(world);
  const contacts = createContacts(model, wall);
  const root = new THREE.Group();
  root.add(model.scene);

  const { local: eyeLocal, stand: standEye } = measureEye(model);

  const frames = newFrames();
  const goal = newFrames();
  const neutral = newFrames();
  const gait = createGait(model);
  const { angles } = gait;
  const state = { bank: 0, started: false };
  const lastEye = new THREE.Vector3();
  const pelvis: Frame = { p: new THREE.Vector3(), q: new THREE.Quaternion() };
  const core = createCoreDrives(goal, pelvis);
  const hands = createHands(model);
  const space = createSpace(wall);
  const carry = new THREE.Vector3();
  const yawQ = new THREE.Quaternion();
  const pitchQ = new THREE.Quaternion();
  const eyeNow = new THREE.Vector3();
  const normal = new THREE.Vector3();
  const eye = new THREE.Vector3();
  const gaze = new THREE.Quaternion();

  const human: Human = {
    root,
    posture: gait.posture,
    eye,
    gaze,
    palms: hands.palms,
    frames,
    ragdoll,
    imprint,
    sink: () => deepest(ragdoll, wall),
    strike: gait.strike.go,
    press: gait.strike.press,
    regain: () => Object.assign(state, { started: false }),
    face,
    update(dt, stance) {
      wall.surface = stance.surface;
      wall.soft = stance.soft;
      wall.update(stance.eye, stance.squeezing);
      floor.update(stance.eye, stance.ground, stance.floor ?? null, wall.collider() === null);
      yawQ.setFromAxisAngle(UP, stance.heading);

      const r = space.room(stance.eye, yawQ);
      const height = stance.surface ? r.height : stance.eye.y - stance.ground + HEADROOM;
      const through = stance.surface !== null && wall.clearance(stance.eye, normal) < 0;
      world.gravity.y = stance.swimming ? 0 : GRAVITY;
      gait.choose(
        stance.swimming
          ? "swim"
          : through
            ? gait.posture()
            : choosePosture(gait.posture(), height, stance.surface ? r.width : 4, stance),
      );

      const gone = stance.eye.distanceTo(lastEye);
      if (Math.max(gone, stance.eye.distanceTo(eye)) > ASTRAY) state.started = false;
      const moved = state.started
        ? Math.hypot(stance.eye.x - lastEye.x, stance.eye.z - lastEye.z)
        : 0;
      const carried = state.started && (stance.falling || gone > CARRIED);
      if (carried) carry.copy(stance.eye).sub(lastEye);
      const haste = HASTE + gone / Math.max(dt, 1e-3);
      lastEye.copy(stance.eye);
      const stride = gait.advance(
        dt,
        moved,
        !state.started,
        stance,
        standEye - (stance.eye.y - stance.ground),
      );
      pelvis.q.copy(yawQ).multiply(pitchQ.setFromAxisAngle(SIDE, stride.pitch));
      forward(model, { p: pelvis.p.set(0, 0, 0), q: pelvis.q }, angles, neutral);
      const head = neutral.get("head");
      if (!head) return;
      eyeNow.copy(eyeLocal).applyQuaternion(head.q).add(head.p);
      pelvis.p.copy(stance.eye).sub(eyeNow);
      const standing = gait.posture() === "stand";
      const aloft = stance.falling && !stance.surface;
      const under =
        standing || stance.swimming || aloft ? null : space.bed(pelvis.p, stance.eye.y, yawQ);
      if (under !== null) {
        pelvis.p.y = Math.max(under + stride.lift, pelvis.p.y - ARCH);
        if (gait.posture() !== "fours") leanToEye(pelvis, eyeNow, stance.eye, yawQ, angles);
      }
      forward(model, pelvis, angles, goal);
      if (standing && stance.floor)
        standOn(model, goal, { pelvis, angles }, stance.ground, stance.floor);

      if (!state.started || stance.falling) {
        placeBody(ragdoll, wall, imprint, { pelvis, angles, eye: stance.eye });
        state.started = true;
      } else if (carried) {
        ragdoll.shift(carry);
        settleInside(ragdoll, wall);
      }
      ragdoll.pose(angles, stance.swimming || gait.strike.on ? 2.2 : 1);
      const drives = core(
        standing,
        contacts
          .drives(stride.posture, stride.phase, goal, ragdoll, stride.sliding)
          .concat(gait.strike.drives(goal)),
      );
      stepFixed(state, dt, ragdoll, wall, drives, stance.lying ? haste : Number.POSITIVE_INFINITY);
      if (aloft) placeBody(ragdoll, wall, imprint, { pelvis, angles, eye: stance.eye });
      ragdoll.read(frames, state.bank / STEP);
      if (stance.surface && !standing && !stance.swimming)
        unfoldLegs(ragdoll, frames, goal, angles);
      imprint.read(ragdoll);
      hands.hold(contacts.held(), dt);
      skin(model, frames, hands.grip);
      seeFrom(frames, eyeLocal, eye, gaze);
      hands.follow(frames);
    },
  };
  return human;
}

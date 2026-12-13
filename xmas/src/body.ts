import type * as THREE from "three";
import { bodyAudio } from "./body-audio";
import { createCortexLegs } from "./body-cortex";
import { createDoorway, type Doorway } from "./body-doorway";
import { createBodyFrame } from "./body-frame";
import { buildBody } from "./body-parts";
import { type BodyLive, type BodyRun, type BodyState, NECK_YAW, type Zone } from "./body-run";
import { clamp } from "./core/ease";
import { lockPointer } from "./core/pointer-lock";
import type { Release } from "./core/release";
import { later } from "./core/rush";
import type { Crawl } from "./crawl";
import { createSoftEye } from "./soft-eye";
import { createWalker, WALK, walkInput } from "./walk";
import { DOORSTEP } from "./zones/stomach-play";

export type BodyWorld = {
  readonly scene: THREE.Scene;
  readonly state: BodyState;
  frame(dt: number, draw?: boolean): void;
  readonly doorway: Doorway;
  leave(release: Release, keep: readonly THREE.Object3D[]): void;
};

function freshState(): BodyState {
  return {
    time: 0,
    zone: "",
    carried: false,
    z: 0,
    x: 0,
    front: -1000,
    open: 1,
    frames: 0,
    done: false,
    passed: false,
    pylorus: 0,
    squeezed: 0,
    reflux: -1,
    pinned: false,
    dark: 0,
    white: 0,
    loops: 0,
    free: false,
  };
}

function listen(run: BodyRun, audio: { start(): void }): void {
  const { look, state } = run;
  addEventListener("mousemove", (event) => {
    if (document.pointerLockElement === null) return;
    const yaw = look.yaw + event.movementX * WALK.mouseSensitivity;
    look.yaw = state.free
      ? yaw
      : clamp(yaw, Math.min(-NECK_YAW, look.yaw), Math.max(NECK_YAW, look.yaw));
    look.pitch = clamp(look.pitch - event.movementY * WALK.mouseSensitivity, -1.45, 0.85);
  });
  addEventListener("click", () => {
    audio.start();
    lockPointer();
  });
}

function enterAt(run: BodyRun): void {
  const { parts, walker, live } = run;
  if (live.zone === "stomach") {
    walker.z = parts.stomach.start - DOORSTEP;
    walker.x = parts.stomach.centerX(walker.z);
    parts.swim.enter(walker, parts.stomach.centerY(walker.z), 2);
  }
  if (live.zone === "liver") parts.liver.enter(walker);
  if (live.zone === "heart") parts.pump.enter(walker);
  if (live.zone === "cortex") run.legs.enterCortex(walker);
  if (live.zone === "intestine") {
    walker.z = parts.intestine.start - 0.4;
    walker.x = parts.intestine.centerX(walker.z);
    parts.gut.enter(parts.intestine.floorY(walker.z) + 0.2, 0);
  }
}

export async function createBody(
  renderer: THREE.WebGLRenderer,
  seed: number,
  start: Zone,
  built: (part: number) => void = () => {},
): Promise<BodyWorld> {
  const parts = await buildBody(renderer, seed, built);
  const { view, tube, organ } = parts;
  const input = walkInput();
  const walker = createWalker();
  walker.x = tube.centerX(0);
  const look = { yaw: 0, pitch: -0.08 };
  const live: BodyLive = {
    zone: start,
    beat: parts.pump.beat(0, false),
    leading: null,
    carriedFor: 0,
    gaze: createSoftEye(),
  };
  const state = freshState();
  const [crawl, paddle, creep, grip, cling, drift, rush, seep, kneel] = organ.crawls;
  function idle(active: Crawl, dt: number): void {
    live.leading = active;
    for (const arms of organ.crawls) if (arms !== active) arms.update(dt, false, false, 0);
  }
  const legs = createCortexLegs(parts, { rush, kneel }, { view, walker, input, look, state, idle });
  const arms = { crawl, paddle, creep, grip, cling, drift, seep };
  const run: BodyRun = { parts, walker, input, look, live, state, arms, legs, idle };
  const audio = bodyAudio(Math.random);
  listen(run, audio);
  Object.assign(window, {
    __mat: tube.mesh.material,
    __view: view,
    __body: state,
    __look: look,
    __input: input,
    __walker: walker,
    __palms: organ.human.palms,
    __human: organ.human,
    __gutMat: parts.intestine.mesh.material,
    __villiMat: parts.villi.mesh.material,
    __mitral: parts.mitral.group,
  });
  built(0.1);
  const seen = async (): Promise<void> => {
    await view.compile(parts.acts);
    built(0.4);
  };
  await later(() => parts.bleeding.prime());
  await later(seen);
  enterAt(run);
  return {
    scene: parts.scene,
    state,
    frame: createBodyFrame(run, renderer, audio),
    doorway: createDoorway(run, renderer),
    leave(release, keep) {
      audio.stop();
      release.drop([parts.scene], keep, () => organ.human.ragdoll.world.free());
    },
  };
}

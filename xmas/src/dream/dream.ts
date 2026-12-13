import * as THREE from "three";
import { breathe } from "../core/slices";
import { createAudio } from "./audio";
import { makeDrain } from "./drain";
import { makeFeast } from "./feast";
import { MOUTH } from "./feast-size";
import { makeHaul } from "./haul";
import { freshLive } from "./mode";
import { makeNursery } from "./nursery";
import { makeOrbs } from "./orbs";
import { createPlayer } from "./player";
import { makePool } from "./pool";
import { LOWER } from "./pool-size";
import { createRig } from "./rig";
import { makeTube } from "./tube";
import { frame, LONG, Z0 } from "./tube-size";
import { wallPen } from "./tv-words";
import { makeWater } from "./water";
import { makeWhiteRoom } from "./white";
import { wallSheets } from "./white-paint";

export type Dream = Awaited<ReturnType<typeof createDream>>;

const STILL = new THREE.Matrix4();

export function hang(o: THREE.Object3D, m: THREE.Matrix4): void {
  o.matrixAutoUpdate = false;
  o.matrix.copy(m);
  o.matrixWorldNeedsUpdate = true;
}

export async function createDream(renderer: THREE.WebGLRenderer) {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(72, innerWidth / innerHeight, 0.05, 260);
  const fog = new THREE.FogExp2(0, 0.02);
  scene.fog = fog;
  scene.background = fog.color;
  await Promise.all([wallSheets(), wallPen()]);
  const audio = await createAudio();
  const live = freshLive();
  const white = makeWhiteRoom();
  await breathe();
  const nursery = makeNursery();
  await breathe();
  const pool = makePool();
  await breathe();
  const tube = makeTube();
  await breathe();
  const feast = await makeFeast();
  await breathe();
  const player = createPlayer();
  const haul = makeHaul(LOWER.z, audio);
  const drain = makeDrain(pool, audio);
  const water = makeWater(renderer, pool.u, (x, z) =>
    live.mode === "fall" || live.mode === "tube" ? -1e4 : pool.level(x, z),
  );
  const mirror = pool.water.onBeforeRender;
  pool.water.onBeforeRender = (...seen) => {
    mirror.apply(pool.water, seen);
    if (!renderer.getRenderTarget()) water.take();
  };
  pool.group.add(water.bubbles, drain.plug);
  const upper = new THREE.Group();
  upper.add(white.group, nursery.group, pool.group, drain.well, haul.group, tube.group);
  scene.add(upper, feast.group);
  const out = frame(LONG, 0);
  const toFeast = new THREE.Matrix4()
    .makeRotationZ(Math.PI)
    .setPosition(out.pos.x, out.pos.y, Z0 - LONG - MOUTH);
  const fromFeast = toFeast.clone().invert();
  hang(feast.group, toFeast);
  hang(upper, STILL);
  const rig = createRig(scene, out.pos);
  const orbs = makeOrbs(scene);
  player.pos.set(0, 0, 3.4);
  return {
    renderer,
    scene,
    camera,
    fog,
    audio,
    live,
    white,
    nursery,
    pool,
    tube,
    feast,
    player,
    haul,
    drain,
    water,
    upper,
    fromFeast,
    rig,
    orbs,
    still: STILL,
  };
}

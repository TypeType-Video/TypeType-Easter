import * as THREE from "three";
import { materialAs } from "./core/material-of";
import type { Random } from "./core/random";
import { breathe, inSlices } from "./core/slices";
import { type Bleeding, createBleeding } from "./zones/blood-streams";
import { createClots } from "./zones/clots";
import { type Cortex, createCortex, planCortex } from "./zones/cortex";
import { type Current, createCurrent } from "./zones/current";
import { type FleshShader, fleshMaterial, THICK, wearMaps } from "./zones/flesh";
import { fleshMaps, HEART_TONE } from "./zones/flesh-maps";
import { createHeart, type Heart } from "./zones/heart";
import { createHeartPlay, type HeartPlay } from "./zones/heart-play";
import { HEART_DAY, HEART_WALL } from "./zones/heart-shader";
import { createLiverPlay, type LiverPlay } from "./zones/liver-play";
import { createMitral, type Mitral } from "./zones/mitral";
import { createSinusoid, type Sinusoid } from "./zones/sinusoid";
import { LIVER_WALL } from "./zones/sinusoid-materials";
import { createVessel, type Mouth, type Vessel } from "./zones/vessel";

const VEIN = 4.4;
const CAPILLARY = 2.2;
const BEHIND = 0.02;
const BRIM = 0.385;
const EMBER = 1.5;
const ARTERY = 10;
const PIAL = 0.8;
const FLARE = 1.5;
const VILLUS_WALL = 0x9c4a40;
const ARTERY_WALL = 0xa04a42;

export type BloodRoute = {
  readonly capillary: Vessel;
  readonly sinusoid: Sinusoid;
  readonly liver: LiverPlay;
  readonly vein: Vessel;
  readonly heart: Heart;
  readonly mitral: Mitral;
  readonly pump: HeartPlay;
  readonly current: Current;
  readonly artery: Vessel;
  readonly cortex: Cortex;
  readonly bleeding: Bleeding;
};

export async function createBloodRoute(
  scene: THREE.Scene,
  random: Random,
  renderer: THREE.WebGLRenderer,
  soft: (shader: FleshShader) => FleshShader,
  from: Pick<Mouth, "x" | "y" | "z">,
): Promise<BloodRoute> {
  const sinusoid = createSinusoid(
    random,
    new THREE.Vector3(from.x, from.y, from.z - BEHIND - CAPILLARY),
  );

  const out = sinusoid.end;
  const drain: Mouth = {
    x: sinusoid.centerX(out),
    y: sinusoid.centerY(out),
    z: out,
    r: (sinusoid.ceilingY(out) - sinusoid.floorY(out)) / 2,
    color: LIVER_WALL,
    wall: sinusoid.radiusAt,
  };
  const heartAt = new THREE.Vector3(drain.x, 0, out - VEIN);
  const heart = createHeart(random, (shader) => fleshMaterial(soft(shader), THICK), heartAt);
  wearMaps(
    materialAs(heart.mesh, THREE.MeshPhysicalMaterial),
    await inSlices(fleshMaps(random, HEART_TONE, renderer)),
  );
  heart.mesh.add(createClots(heart));
  await breathe();
  const vein = createVessel(random, drain, {
    x: heart.centerX(heart.start),
    y: heart.centerY(heart.start),
    z: heart.start,
    r: heart.radius(heart.start),
    color: HEART_WALL,
    day: HEART_DAY,
    wall: heart.radius,
  });
  const inlet: Mouth = {
    x: sinusoid.centerX(sinusoid.start),
    y: sinusoid.centerY(sinusoid.start),
    z: sinusoid.start,
    r: (sinusoid.ceilingY(sinusoid.start) - sinusoid.floorY(sinusoid.start)) / 2,
    color: LIVER_WALL,
    wall: sinusoid.radiusAt,
  };
  const capillary = createVessel(
    random,
    { ...inlet, z: inlet.z + CAPILLARY, r: 0.34, color: VILLUS_WALL, glow: EMBER, rim: BRIM },
    inlet,
  );
  const current = createCurrent();
  const liver = createLiverPlay(sinusoid, capillary, current);
  const mitral = createMitral(heart);
  const pump = createHeartPlay(heart, mitral, vein, current);

  const exit: Mouth = {
    x: heart.centerX(heart.end),
    y: heart.centerY(heart.end),
    z: heart.end,
    r: heart.radius(heart.end),
    color: HEART_WALL,
    day: HEART_DAY,
    wall: heart.radius,
  };
  const plan = planCortex(random, exit.x, exit.y - PIAL, exit.z - ARTERY);
  const artery = createVessel(
    random,
    exit,
    { x: plan.x, y: plan.y + PIAL, z: plan.start, r: PIAL, color: ARTERY_WALL, day: 1 },
    FLARE,
  );
  await breathe();
  const cortex = await createCortex(random, plan, artery, renderer);
  await breathe();
  const bleeding = createBleeding(renderer, [vein, artery]);
  scene.add(
    capillary.mesh,
    sinusoid.mesh,
    vein.mesh,
    heart.mesh,
    mitral.group,
    artery.mesh,
    cortex.group,
    ...cortex.lights,
    mitral.light,
    ...bleeding.meshes,
  );
  return {
    capillary,
    sinusoid,
    liver,
    vein,
    heart,
    mitral,
    pump,
    current,
    artery,
    cortex,
    bleeding,
  };
}

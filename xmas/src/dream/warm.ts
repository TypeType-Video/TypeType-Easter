import * as THREE from "three";
import { prepare } from "../core/prepare";
import { breathe } from "../core/slices";
import type { Dream } from "./dream";
import { LAKE } from "./nursery-size";
import { LOWER, PLUG, POOL } from "./pool-size";
import { frame, Z0 } from "./tube-size";
import { SHIFT } from "./valley-size";

type Look = (
  shown: readonly THREE.Object3D[],
  from: THREE.Vector3,
  to: THREE.Vector3,
) => Promise<void>;

const MIRRORED = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType });
const BENDS = [10, 34, 60, 84, 96, 116];

function at(x: number, y: number, z: number): THREE.Vector3 {
  return new THREE.Vector3(x, y, z);
}

function wetWater({ camera, pool, water }: Dream): void {
  const z = LAKE.z0 - 4;
  for (const high of [0.02, -2]) {
    camera.position.set(0, pool.state.W + high, z);
    camera.updateMatrixWorld(true);
    water.update(0.016, camera.position, at(0, pool.state.W - 1, z), true, true);
    water.draw(camera, true);
  }
  water.state.wet = 1;
  camera.position.y = pool.state.W + 0.3;
  water.draw(camera, true);
  water.dry();
}

async function lookAbove({ white, nursery, pool }: Dream, look: Look): Promise<void> {
  const door = [white.group, nursery.group];
  await look(door, at(0, 1.6, 0.6), at(0, 1.2, 5));
  await look(door, at(0, 1.6, 4), at(0, 1.2, 0));
  const shore = [nursery.group, pool.group];
  await look(shore, at(0, 1.6, -8 - SHIFT), at(0, 0, -30 - SHIFT));
  await look([nursery.group], at(0, 1.6, -22 - SHIFT), at(0, 1, -5 - SHIFT));
  await look([nursery.group], at(0, 1.6, -40), at(0, 2, -90));
  await look([nursery.group], at(0, 1.6, -60), at(0, 3, 0));
}

async function lookBelow({ nursery, pool, tube, drain, haul }: Dream, look: Look): Promise<void> {
  await look([pool.group, tube.group], at(0, -11, POOL.z0 - 20), at(0, -12, POOL.z1));
  await look([pool.group, nursery.group], at(0, -12, POOL.z0 - 60), at(0, -9, POOL.z0));
  await look([pool.group, drain.well], at(0, -12, PLUG.z + 9), at(0, POOL.y, PLUG.z));
  await look(
    [pool.group, drain.well, tube.group],
    at(0, POOL.y - 2, PLUG.z),
    at(0, POOL.y - 30, PLUG.z - 1),
  );
  const high = LOWER.y + 1.7;
  await look([drain.well, haul.group, tube.group], at(0, high, Z0 - 6), at(0, high, Z0 + 4));
}

async function lookAlong({ rig, tube, pool, feast }: Dream, look: Look): Promise<void> {
  rig.shade(false);
  for (const s of BENDS) {
    const here = frame(s, 0);
    const a = here.pos;
    const b = frame(s + 8, 0).pos;
    const over = (p: THREE.Vector3, high: number): THREE.Vector3 =>
      p.clone().addScaledVector(here.up, high);
    await look([tube.group, feast.group], over(a, 1.5), over(b, 1.2));
    await look([tube.group, pool.group], over(b, 1.5), over(a, 1.2));
  }
  rig.shade(true);
}

async function lookTable({ feast, tube }: Dream, look: Look): Promise<void> {
  const on = (x: number, y: number, z: number): THREE.Vector3 =>
    feast.group.localToWorld(at(x, y, z));
  await look([feast.group], on(0, 1.6, 9), on(0, 4, -20));
  await look([feast.group], on(0, 2.5, -62), on(0, 9, -90));
  await look([feast.group, tube.group], on(0, 1.6, -4), on(0, 3, 12));
}

export async function warmDream(d: Dream, share: (value: number) => void): Promise<void> {
  const { scene, renderer, white, nursery, pool, tube, feast } = d;
  const places = [white.group, nursery.group, pool.group, tube.group, feast.group];
  const seen: { node: THREE.Object3D; shown: boolean; culled: boolean }[] = [];
  const eye = new THREE.PerspectiveCamera(100, innerWidth / innerHeight, 0.05, 260);
  for (const place of places) place.visible = true;
  const away = [white.group, tube.group, feast.group];
  await prepare(renderer, scene, [{ camera: d.camera, target: MIRRORED }], { away });
  share(0.72);
  await prepare(renderer, scene, [{ camera: d.camera, target: null }]);
  share(0.86);
  wetWater(d);
  scene.traverse((node) => {
    seen.push({ node, shown: node.visible, culled: node.frustumCulled });
  });
  const look: Look = async (shown, from, to) => {
    for (const { node } of seen) {
      node.visible = true;
      node.frustumCulled = false;
    }
    for (const place of places) place.visible = shown.includes(place);
    eye.position.copy(from);
    eye.lookAt(to);
    eye.updateMatrixWorld(true);
    renderer.render(scene, eye);
    await breathe();
  };
  await lookAbove(d, look);
  await lookBelow(d, look);
  share(0.95);
  await lookAlong(d, look);
  await lookTable(d, look);
  for (const { node, shown, culled } of seen) {
    node.visible = shown;
    node.frustumCulled = culled;
  }
}

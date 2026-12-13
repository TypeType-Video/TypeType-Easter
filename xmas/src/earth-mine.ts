import * as THREE from "three";
import { prepare } from "./core/prepare";
import type { Random } from "./core/random";
import { later } from "./core/rush";
import { breathe } from "./core/slices";
import { mineSounds } from "./downloads";
import { hearMine } from "./earth-audio";
import { shotsOf } from "./earth-player";
import type { EarthRun } from "./earth-run";
import { tiles } from "./hall";
import { loops } from "./loop";
import { buildMine } from "./mine";
import { loadMineTextures } from "./mine-textures";
import type { Path } from "./path";
import { carveTally } from "./tally";

export async function readyMine(
  run: EarthRun,
  path: Path,
  random: Random,
  seed: number,
): Promise<void> {
  const { renderer, scene, camera, live, portal } = run;
  const [textures, sounds] = await Promise.all([loadMineTextures(renderer), mineSounds()]);
  const annex = new THREE.Group();
  const site = await buildMine(annex, textures, tiles(renderer, 1, 1), random, path);
  carveTally(annex, site.surface, loops(), seed);
  annex.visible = false;
  scene.add(annex);
  await live.earth?.solid([...site.solids, ...site.hatch.frame], [site.hatch.board]);
  if (live.earth) site.lamps.bind(live.earth.human.ragdoll.world);
  await later(() => prepare(renderer, scene, shotsOf(camera), { joining: annex }));
  await breathe();
  annex.visible = true;
  Object.assign(live, sounds, { site });
  hearMine(live);
  portal.obstruct(site.obstacles);
  portal.unlock();
}

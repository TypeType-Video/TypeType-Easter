import { setAudio } from "./core/audio-state";
import type { EarthRun } from "./earth-run";
import { OVER, sillOf } from "./sill";

const SETTLED = 0.01;

export function drawEarth(run: EarthRun, dt: number): void {
  const { live, walker, look, camera, renderer, scene, game } = run;
  const { body, site, earth } = live;
  const sill = body && site && site.door.open > 0 ? sillOf(site) : null;
  if (body && sill) body.doorway.glimpse(camera, sill, dt);
  if (earth) earth.render(renderer, scene, sill !== null);
  else renderer.render(scene, camera);
  if (!body || !sill || !live.entering || walker.z > OVER + SETTLED) return;
  game.stage = "body";
  body.doorway.enter(camera, sill, look);
  if (live.audio) setAudio(live.audio.context, "suspend");
}

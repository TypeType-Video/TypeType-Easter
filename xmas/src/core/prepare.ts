import * as THREE from "three";
import { type Drawn, kindOf } from "./drawn";
import { held } from "./rush";
import { castersOf, compileCasters } from "./shadow-kinds";
import { aim, type Cast, eachShot, type Shot, stageOf, throughGlass } from "./shots";
import { breathe, calm, nextTurn, rushed } from "./slices";

const MOST = 8;
const SHORT = 3;
const AHEAD = 2;

class Batch extends THREE.Object3D {
  constructor(private readonly parts: readonly Drawn[]) {
    super();
  }
  override traverse(visit: (node: THREE.Object3D) => void): void {
    this.parts.forEach(visit);
  }
}

type Programs = NonNullable<THREE.WebGLRenderer["info"]["programs"]>;

function linking(programs: Programs): number {
  return programs.filter(
    (program) =>
      "isReady" in program && typeof program.isReady === "function" && program.isReady() !== true,
  ).length;
}

async function linked(renderer: THREE.WebGLRenderer, spare = 0, known?: Programs): Promise<void> {
  const asked = (): Programs =>
    (renderer.info.programs ?? []).filter((program) => !known?.includes(program));
  const own = known && asked();
  while (held() || linking(own ?? asked()) > spare)
    await new Promise((done) => setTimeout(done, calm() ? 30 : 4));
}

function paced(size: number, spent: number): number {
  return Math.max(1, Math.min(MOST, spent < SHORT ? size * 2 : size >> 1));
}

export async function prepare(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  shots: readonly Shot[],
  cast: Cast = {},
): Promise<void> {
  const stage = stageOf(scene, cast);
  const kinds = [...new Map(stage.parts.map((part) => [kindOf(part), part])).values()];
  const through = throughGlass(stage, shots);
  const each = eachShot(renderer, stage);
  each(new Set(), shots, ({ camera }) => renderer.render(scene, camera));
  if (rushed()) {
    const known = [...(renderer.info.programs ?? [])];
    const all = new Set(stage.parts);
    const casters = castersOf(stage.parts, stage.lights);
    each(all, [...shots, ...through], ({ camera }) => {
      const seen = kinds.filter(({ layers }) => layers.test(camera.layers));
      renderer.compile(new Batch(seen), camera, scene);
      compileCasters(renderer, casters, scene, camera);
    });
    await linked(renderer, 0, known);
    each(all, shots, ({ camera }) => renderer.render(scene, camera));
    return;
  }
  const clock = { size: 1, at: 0 };
  while (clock.at < kinds.length) {
    await linked(renderer, calm() ? 0 : AHEAD);
    await breathe();
    const size = calm() ? 1 : clock.size;
    const on = new Set(kinds.slice(clock.at, clock.at + size));
    clock.at += size;
    const since = performance.now();
    each(on, [...shots, ...through], ({ camera }) => {
      for (const part of on)
        if (part.layers.test(camera.layers)) renderer.compile(part, camera, scene);
    });
    clock.size = paced(clock.size, performance.now() - since);
  }
  await linked(renderer);
  Object.assign(clock, { size: 1, at: 0 });
  const unmet = new Set(kinds);
  while (clock.at < stage.parts.length) {
    const size = calm() ? 1 : clock.size;
    const on = new Set(stage.parts.slice(clock.at, clock.at + size));
    const first = [...on].filter((part) => unmet.delete(part)).length > 0;
    await (first && calm() ? nextTurn() : breathe());
    clock.at += size;
    const since = performance.now();
    each(on, shots, ({ camera }) => renderer.render(scene, camera));
    clock.size = paced(clock.size, performance.now() - since);
  }
}

export async function drawReady(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  shots: readonly Shot[],
): Promise<void> {
  const known = [...(renderer.info.programs ?? [])];
  for (const shot of shots) aim(renderer, shot, () => renderer.compile(scene, shot.camera));
  await linked(renderer, 0, known);
  for (const shot of shots) {
    await breathe();
    aim(renderer, shot, () => renderer.render(scene, shot.camera));
  }
}

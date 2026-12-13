import type * as THREE from "three";
import { createRelease } from "./core/release";
import { createResidency } from "./core/residency";
import { leaveEarth } from "./earth-leave";
import type { EarthRun } from "./earth-run";

export type WorldMemory = {
  step(): void;
  enterBody(): void;
  enterEnding(): void;
};

export function createWorldMemory(renderer: THREE.WebGLRenderer, run: EarthRun): WorldMemory {
  const release = createRelease();
  const residency = createResidency(renderer);
  const { live } = run;
  const state: { scenes: readonly THREE.Object3D[] } = { scenes: [] };
  return {
    step() {
      release.step();
      if (live.ending) {
        const scenes = live.ending.scenes();
        const spent = state.scenes.filter((scene) => !scenes.includes(scene));
        if (spent.length > 0) release.drop(spent, scenes);
        state.scenes = scenes;
        const world = [...(live.left ? [] : [run.scene]), ...(live.body ? [live.body.scene] : [])];
        residency.want([...world, ...live.ending.near()], scenes);
      }
      residency.step();
    },
    enterBody() {
      if (live.body) leaveEarth(run, release, [live.body.scene]);
    },
    enterEnding() {
      if (!live.ending) return;
      leaveEarth(run, release, live.ending.scenes());
      live.body?.leave(release, live.ending.scenes());
      live.body = null;
    },
  };
}

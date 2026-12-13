import type * as THREE from "three";
import type { Release } from "./core/release";
import type { EarthRun } from "./earth-run";

export function leaveEarth(run: EarthRun, release: Release, keep: readonly THREE.Object3D[]): void {
  const { live } = run;
  if (live.left) return;
  live.left = true;
  const audio = live.audio;
  const earth = live.earth;
  live.audio = null;
  live.mine = null;
  live.under = null;
  live.site = null;
  live.earth = null;
  live.samples = [];
  live.effects = [];
  live.mineSamples = [];
  live.burrowSamples = [];
  release.drop([run.scene], keep, () => {
    earth?.human.ragdoll.world.free();
    audio?.stop();
  });
}

import * as THREE from "three";
import { settle } from "../core/ease";
import type { ScreenLook } from "../ending/screen";
import { REPRISES } from "../music/m1-reprises";

export type Stage = "race" | "fight" | "duel" | "home";
export type Trial = "race" | "fight" | "duel";
export const LAST: Trial = "duel";
const LOOP: readonly [number, number] = [4, 12];
export const OUT = 14;
export const FADE = 4.5;
export const WHITE_IN = 1.5;
const SETTLED = 2;
export const CARRY = 1.6;
export const WELL_GLARE = 6;
export const RELEASE_AFTER = 1;
export const PLAYED: Readonly<Record<Stage, number>> = {
  race: 0,
  fight: 1,
  duel: 2,
  home: 2,
};

export type View = { scene: THREE.Scene; camera: THREE.Camera; raw?: boolean };
export type FinaleLive = {
  stage: Stage;
  left: number;
  time: number;
  since: number;
  carryRed: number;
  carryGlare: number;
  shown: View;
  whiteIn: number;
  over: boolean;
};
export type Run = {
  readonly view: View;
  readonly next: Trial;
  play(dt: number, look: ScreenLook, bar: number): string;
};

export function held(trial: Trial): [number, number] {
  return [REPRISES[trial] + LOOP[0], REPRISES[trial] + LOOP[1]];
}

export function whiteView(): View {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xffffff);
  return { scene, camera: new THREE.PerspectiveCamera() };
}

export function whiteOut(live: FinaleLive, look: ScreenLook, home: View): View {
  if (live.since < live.whiteIn) {
    look.flash = settle(live.since / live.whiteIn);
    return live.shown;
  }
  look.flash = 1;
  live.over = live.since > SETTLED;
  return home;
}

export function floorOf(live: FinaleLive, trial: Trial, b: number): number | null {
  if (live.left < 0) return null;
  const out = REPRISES[trial] + OUT;
  if (b < out) return Math.min(0.12, (live.time - live.left) * 0.04);
  return Math.min(1, 0.12 + (0.88 * (b - out)) / 1.5);
}

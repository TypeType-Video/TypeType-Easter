import type * as THREE from "three";
import { keepWhole, stretch } from "./core/whole-canvas";

const LATE = 1 / 52;
const ON_TIME = 1 / 57;
const WINDOW = 0.75;
const STEP = 0.85;
const LOWEST = 0.5;
const PATIENCE = 4;
const MOST_PATIENCE = 40;
const STALL = 0.25;
const USUAL = 0.9;

export type Resolution = { frame(elapsed: number): void };

export function createResolution(renderer: THREE.WebGLRenderer, base: number): Resolution {
  const canvas = renderer.domElement;
  keepWhole(canvas, base);
  renderer.setPixelRatio(base);
  const times: number[] = [];
  const state = { scale: 1, onTime: 0, patience: PATIENCE, tried: false, spent: 0 };
  addEventListener("resize", () => stretch(canvas, base, state.scale));
  function apply(next: number): void {
    state.scale = next;
    renderer.setPixelRatio(base * next);
    stretch(canvas, base, next);
  }
  return {
    frame(elapsed) {
      if (elapsed > STALL) return;
      times.push(elapsed);
      state.spent += elapsed;
      if (state.spent < WINDOW) return;
      times.sort((a, b) => a - b);
      const usual = times.slice(0, Math.ceil(times.length * USUAL));
      const typical = usual.reduce((sum, t) => sum + t, 0) / usual.length;
      times.length = 0;
      state.spent = 0;
      if (typical > LATE) {
        state.onTime = 0;
        if (state.tried) state.patience = Math.min(MOST_PATIENCE, state.patience * 2);
        state.tried = false;
        if (state.scale > LOWEST) apply(Math.max(LOWEST, state.scale * STEP));
        return;
      }
      state.tried = false;
      if (typical > ON_TIME || state.scale >= 1) return;
      state.onTime += 1;
      if (state.onTime < state.patience) return;
      state.onTime = 0;
      state.tried = true;
      apply(Math.min(1, state.scale / STEP));
    },
  };
}

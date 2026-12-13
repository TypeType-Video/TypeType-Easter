import * as THREE from "three";
import { settle } from "../core/ease";
import { createSparks } from "./fight-spark";

const STOP_MIN = 0.045;
const STOP_MAX = 0.13;
const SLOW = 0.25;
const SLOW_IN = 0.25;
const SLOW_HOLD = 0.9;
const SLOW_OUT = 0.8;

export type HitFx = {
  readonly group: THREE.Group;
  readonly shake: THREE.Vector3;
  blow(at: THREE.Vector3, way: number, strength: number, guarded: boolean): void;
  knockOut(): void;
  slam(): void;
  pace(step: number): number;
  update(step: number): void;
  reset(): void;
};

export function createHitFx(): HitFx {
  const group = new THREE.Group();
  const shake = new THREE.Vector3();
  const sparks = createSparks();
  group.add(sparks.group);
  const state = { stop: 0, jolt: 0, slowT: -1, time: 0 };
  return {
    group,
    shake,
    blow(at, way, strength, guarded) {
      const s = guarded ? 0.25 : Math.min(1, strength);
      state.stop = Math.max(state.stop, STOP_MIN + (STOP_MAX - STOP_MIN) * s);
      state.jolt = Math.max(state.jolt, 0.03 + 0.12 * s);
      sparks.burst(at, way, s, guarded);
    },
    knockOut() {
      state.slowT = 0;
    },
    slam() {
      state.jolt = 0.27;
    },
    pace(step) {
      if (state.stop > 0) {
        state.stop = Math.max(0, state.stop - step);
        return 0;
      }
      if (state.slowT < 0) return step;
      state.slowT += step;
      const into = settle(state.slowT / SLOW_IN);
      const out = settle((state.slowT - SLOW_IN - SLOW_HOLD) / SLOW_OUT);
      if (state.slowT > SLOW_IN + SLOW_HOLD + SLOW_OUT) state.slowT = -1;
      return step * (1 - (1 - SLOW) * into * (1 - out));
    },
    update(step) {
      state.time += step;
      state.jolt = Math.max(0, state.jolt - step * 0.9);
      const j = state.jolt * state.jolt * 8;
      shake.set(Math.sin(state.time * 71) * j, Math.cos(state.time * 63) * j, 0);
      sparks.update(step);
    },
    reset() {
      state.stop = 0;
      state.jolt = 0;
      state.slowT = -1;
      shake.set(0, 0, 0);
      sparks.reset();
    },
  };
}

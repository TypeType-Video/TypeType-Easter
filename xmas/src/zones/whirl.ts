import type * as THREE from "three";
import { clamp01, mix, smoothstep } from "../core/ease";
import type { Stomach } from "./stomach";

const AHEAD = 1.15;
const FROM = 3.4;
const PATIENCE = 7;
const RISES = 1.6;
const CORE = 0.36;
const SPIN = 2;
const INFLOW = 0.5;
const COUPLING = 4.5;
const TIP = 0.28;
const DEEP = 0.62;
const TURNS = 3.4;
const WIDE = 0.5;
const REACH = 1.5;
const ORBITS = 1.5;
const SWALLOWS = 1.1;
const FLOATING = 0.7;
const HELD = 0.52;
const FALLS = 0.2;
const EMPTIES = 0.85;

export type Whirl = {
  readonly strength: number;
  readonly swallow: number;
  readonly spin: number;
  readonly drained: number;
  dip(x: number, z: number): number;
  twist(x: number, z: number, out: { x: number; z: number }): void;
  carry(item: { x: number; z: number }, dt: number): void;
  pull(at: THREE.Vector3, speed: THREE.Vector3, dt: number): void;
  stir(dt: number, z: number, bathed: number): void;
  empty(dt: number): void;
};

export function createWhirl(stomach: Stomach): Whirl {
  const z0 = stomach.pylorusZ() + AHEAD;
  const x0 = stomach.centerX(z0);
  const bottom = stomach.centerY(stomach.pylorusZ());
  const state = { clock: -1, turned: 0, drained: 0, spin: 0, rush: 0 };
  const strength = (): number => smoothstep(0, RISES, state.clock);
  const swallow = (): number => smoothstep(ORBITS, ORBITS + SWALLOWS, state.clock - RISES / 2);
  const around = (r: number): number =>
    (SPIN * CORE * (1 - Math.exp(-1.256 * (r / CORE) ** 2))) / Math.max(0.02, r);
  const fading = (r: number): number => 1 - smoothstep(REACH, REACH * 1.6, r);
  return {
    get strength() {
      return strength();
    },
    get swallow() {
      return swallow();
    },
    get spin() {
      return state.spin;
    },
    get drained() {
      return state.drained;
    },
    dip(x, z) {
      const far = ((x - x0) ** 2 + (z - z0) ** 2) / (TIP * TIP);
      return (-DEEP * strength()) / (1 + far);
    },
    twist(x, z, out) {
      const [dx, dz] = [x - x0, z - z0];
      const angle = -state.turned / (1 + (dx * dx + dz * dz) / (WIDE * WIDE));
      const [c, s] = [Math.cos(angle), Math.sin(angle)];
      out.x = dx - (dx * c - dz * s);
      out.z = dz - (dx * s + dz * c);
    },
    carry(item, dt) {
      const [dx, dz] = [item.x - x0, item.z - z0];
      const r = Math.hypot(dx, dz);
      const k = strength() * fading(r);
      if (k <= 0) return;
      const angle = (dt * k * FLOATING * around(r)) / Math.max(0.12, r);
      const closer = 1 - dt * k * 0.16;
      item.x = x0 + (dx * Math.cos(angle) - dz * Math.sin(angle)) * closer;
      item.z = z0 + (dx * Math.sin(angle) + dz * Math.cos(angle)) * closer;
    },
    pull(at, speed, dt) {
      const [dx, dz] = [at.x - x0, at.z - z0];
      const r = Math.max(0.05, Math.hypot(dx, dz));
      const hold = strength() * (1 - swallow());
      const k = hold * fading(r);
      const turning = around(r);
      state.spin = (k * turning) / Math.max(0.25, r);
      if (hold <= 0) return;
      const inward = INFLOW * smoothstep(0.2, 0.5, r) * (1 + 0.8 * smoothstep(0.8, 2.4, r));
      const grip = 1 - Math.exp(-COUPLING * hold * dt);
      speed.x += (mix(-dx / r, (-dz / r) * turning - (dx / r) * inward, k) - speed.x) * grip;
      speed.z += (mix(-dz / r, (dx / r) * turning - (dz / r) * inward, k) - speed.z) * grip;
      speed.y += ((bottom + 0.25 - at.y) * 0.9 - speed.y) * grip;
    },
    stir(dt, z, bathed) {
      if (state.clock < 0 && (z < stomach.pylorusZ() + FROM || bathed > PATIENCE)) state.clock = 0;
      if (state.clock < 0) return;
      state.clock += dt;
      state.turned += dt * TURNS * strength();
      state.rush = FALLS * strength();
      state.drained = Math.min(HELD, state.drained + dt * state.rush);
    },
    empty(dt) {
      if (state.clock < 0) return;
      state.turned += dt * TURNS;
      state.rush += (EMPTIES - state.rush) * (1 - Math.exp(-1.5 * dt));
      state.drained += dt * state.rush * (1 - clamp01((state.drained - 2.2) / 0.3));
    },
  };
}

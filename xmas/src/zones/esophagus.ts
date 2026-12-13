import * as THREE from "three";
import { smoothstep } from "../core/ease";
import type { Random } from "../core/random";
import { indices, rangeTo } from "../core/range";
import { type Surface, surfaceOf } from "../surface";
import { openingOf } from "./esophagus-opening";
import { DOORWAY, esophagusShader, FOLDS, LENGTH, RADIUS } from "./esophagus-shader";
import type { FleshShader } from "./flesh";
import { createLumps } from "./lumps";
import { tubeGeometry } from "./tube-geometry";

export const OUTLET_AT = -LENGTH - 0.55;
const BACK = 2.75;
export const RETREAT = 0.85;
const SIDES = 48;
const RING = 0.05;
const WAVE_SPEED = 0.95;
const WAVE_EVERY = 15;
const FIRST_WAVE = 9;
const CARRY_GAP = 2.0;
const PASSABLE = 0.6;
const BODY = 0.3;
const CATCH = 2;

export type Esophagus = {
  readonly mesh: THREE.Mesh;
  readonly surface: Surface;
  centerX(z: number): number;
  centerY(z: number): number;
  open(z: number): number;
  floorY(z: number): number;
  ceilingY(z: number): number;
  mouth(wide: number, beyond: boolean): void;
  hold(grip: number, lid: number): void;
  update(time: number, player: number): { carry: number | null; front: number };
  pass(before: number, z: number, dt: number): number;
};

export function createEsophagus(
  random: Random,
  material: (shader: FleshShader) => THREE.Material,
  top: number,
): Esophagus {
  const phases = [random(), random(), random(), random()].map((p) => p * Math.PI * 2);
  const centerX = (z: number): number =>
    0.07 * Math.sin(z * 0.9 + (phases[0] ?? 0)) + 0.04 * Math.sin(z * 2.1 + (phases[1] ?? 0));
  const centerY = (z: number): number =>
    top + 0.035 * z + 0.05 * Math.sin(z * 0.7 + (phases[2] ?? 0));
  const uniforms = {
    uPlayer: { value: 0 },
    uWave: { value: -1000 },
    uEnd: { value: -LENGTH },
    uHeld: { value: 0 },
    uMouth: { value: 0 },
    uGrip: { value: 0 },
  };

  const open = openingOf(uniforms);

  const positions: number[] = [];
  const uvs: number[] = [];
  const axis: number[] = [];
  const angles: number[] = [];
  const bumps: number[] = [];
  const lump = createLumps(random);
  const state = { rings: 0 };
  for (const z of rangeTo(BACK, OUTLET_AT - RING, -RING)) {
    const cx = centerX(z);
    const cy = centerY(z);
    for (const i of indices(0, SIDES + 1)) {
      const a = (Math.PI * 2 * i) / SIDES;
      const bump = lump(a, z) * smoothstep(OUTLET_AT, OUTLET_AT + 0.4, z);
      const r = RADIUS + bump;
      positions.push(cx + r * Math.sin(a), cy + r * Math.cos(a), z);
      uvs.push((i / SIDES) * 2, -z * 1.3);
      axis.push(cx, cy);
      angles.push(a);
      bumps.push(bump);
    }
    state.rings += 1;
  }
  const geometry = tubeGeometry(state.rings, SIDES, {
    position: [positions, 3],
    uv: [uvs, 2],
    aAxis: [axis, 2],
    aAngle: [angles, 1],
    aBump: [bumps, 1],
  });
  geometry.computeBoundingSphere();
  if (geometry.boundingSphere) geometry.boundingSphere.radius += 0.5;

  const shader = esophagusShader(uniforms);
  const mesh = new THREE.Mesh(geometry, material(shader));
  mesh.frustumCulled = false;
  const base = surfaceOf(geometry, SIDES, BACK, RING, BACK - 0.2, -LENGTH - 0.3);
  const place = (u: number, v: number, p: THREE.Vector3, n?: THREE.Vector3): void => {
    base.at(u, v, p, n);
    const k = open(p.z);
    const cx = centerX(p.z);
    const cy = centerY(p.z);
    const dx = p.x - cx;
    const dy = p.y - cy;
    const r = Math.hypot(dx, dy);
    const fold = RADIUS * k * (1 - k) * 0.42 * Math.cos(FOLDS * Math.atan2(dx, dy));
    const s = r > 1e-6 ? (r * k + fold) / r : k;
    p.set(cx + dx * s, cy + dy * s, p.z);
  };
  const across = new THREE.Vector3();
  const along = new THREE.Vector3();
  const spare = new THREE.Vector3();
  const surface: Surface = {
    ...base,
    at(u, v, p, n) {
      if (!n) {
        place(u, v, p);
        return;
      }
      place(u + 0.25, v, across);
      place(u, v + 0.25, along);
      place(u, v, p, n);
      spare.crossVectors(across.sub(p), along.sub(p)).normalize();
      n.copy(spare.dot(n) < 0 ? spare.negate() : spare);
    },
  };

  return {
    mesh,
    surface,
    centerX,
    centerY,
    open,
    floorY: (z) => centerY(z) - RADIUS * open(z),
    ceilingY: (z) => centerY(z) + RADIUS * open(z),
    mouth(wide, beyond) {
      uniforms.uMouth.value = wide;
      const first = beyond ? Math.floor((BACK - DOORWAY) / RING) * SIDES * 6 : 0;
      geometry.setDrawRange(first, Number.POSITIVE_INFINITY);
    },
    hold(grip, lid) {
      uniforms.uGrip.value = grip;
      uniforms.uHeld.value = lid;
    },
    pass(before, z, dt) {
      const inside = before < uniforms.uEnd.value + 0.6;
      if (z >= before) return z;
      const next = Math.max(z, before - CATCH * dt);
      if (inside) return next;
      return open(next - BODY) < PASSABLE ? before : next;
    },
    update(time, player) {
      uniforms.uPlayer.value = player;
      const since = time - FIRST_WAVE;
      const travel = (BACK + 0.5 + LENGTH + 2.5) / WAVE_SPEED;
      const into = since < 0 ? -1 : since % WAVE_EVERY;
      const front = into >= 0 && into <= travel ? BACK + 0.5 - into * WAVE_SPEED : -1000;
      uniforms.uWave.value = front;
      const reach = front - CARRY_GAP;
      return { carry: front > -999 && player > reach ? reach : null, front };
    },
  };
}

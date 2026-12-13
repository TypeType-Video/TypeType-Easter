import * as THREE from "three";
import { bell, mix, smoothstep } from "../core/ease";
import type { Random } from "../core/random";
import { indices } from "../core/range";
import { OUTLET } from "./esophagus-shader";
import type { FleshShader } from "./flesh";
import { bulge, rugae } from "./rugae";
import {
  ANTRUM,
  GIRTH,
  JOINS,
  NECK,
  PYLORUS,
  STOMACH_LENGTH,
  stomachShader,
  TUCK,
} from "./stomach-shader";
import { tubeGeometry } from "./tube-geometry";

const DROP = 1.75;
const SIDES = 224;
const RING = 0.028;
const WAVE_EVERY = 23;
const WAVE_SPEED = 0.0675;

export type Stomach = {
  readonly mesh: THREE.Mesh;
  readonly start: number;
  readonly liquidY: number;
  readonly dived: { value: number };
  sOf(z: number): number;
  centerX(z: number): number;
  centerY(z: number): number;
  halfWidthAt(z: number, y: number): number;
  ceilingY(z: number): number;
  floorY(z: number): number;
  wall(s: number, a: number): number;
  pylorusOpen(): number;
  pylorusZ(): number;
  update(time: number, welcome: number): { waves: [number, number] };
};

export function createStomach(
  random: Random,
  material: (shader: FleshShader) => THREE.Material,
  mouth: THREE.Vector3,
): Stomach {
  const { z: start, y: top } = mouth;
  const bend = 0.8 + random() * 0.5;
  const sOf = (z: number): number => (start - z) / STOMACH_LENGTH;
  const centerX = (z: number): number =>
    mouth.x * (1 - smoothstep(0, 0.2, sOf(z))) +
    bend * Math.sin(Math.PI * Math.min(1, Math.max(0, sOf(z))) * 0.9) ** 2;
  const base = top - 2.9;
  const liquidY = top - DROP;
  const girth = (s: number): number =>
    mix(0.3, GIRTH, smoothstep(0, 0.12, s)) * mix(1, NECK, smoothstep(ANTRUM, PYLORUS, s));
  const centerY = (z: number): number => {
    const s = Math.max(0, sOf(z));
    const r = girth(s);
    return mix(top, base + r * mix(0.7, 0.55, smoothstep(0.6, 1.6, r)), smoothstep(0, 0.15, s));
  };
  const dived = { value: 0 };
  const uniforms = {
    uStart: { value: start },
    uWaves: { value: [-1, -1] },
    uPylorus: { value: 0 },
    uLiquid: { value: liquidY },
    uTime: { value: 0 },
    uDived: dived,
  };
  const profile = (s: number): number => {
    const ring = mix(0.16, 0.6, uniforms.uPylorus.value);
    return girth(s) * (s > PYLORUS ? ring : mix(1, ring, bell(s - PYLORUS, 0.025)));
  };
  const squeezeAt = (s: number): number => {
    const live = { q: 0 };
    for (const w of uniforms.uWaves.value)
      if (w >= 0)
        live.q = Math.max(
          live.q,
          mix(0.3, 0.8, smoothstep(ANTRUM, PYLORUS, w)) * bell(s - w, 0.035),
        );
    return live.q;
  };

  const wall = (s: number, a: number): number => {
    const p = profile(s);
    const inner = (p * bulge(s, a, PYLORUS) - rugae(s, a, p)) * (1 - squeezeAt(s));
    return mix(OUTLET + TUCK, inner, smoothstep(0, JOINS, s));
  };

  const positions: number[] = [];
  const uvs: number[] = [];
  const axis: number[] = [];
  const angles: number[] = [];
  const along: number[] = [];
  const state = { rings: 0, pylorus: 0 };
  for (
    const at = { z: start + 0.05 };
    at.z >= start - PYLORUS * STOMACH_LENGTH - RING;
    at.z -= Math.abs(sOf(at.z) - PYLORUS) < 0.07 ? RING / 2 : RING
  ) {
    const z = at.z;
    const s = sOf(z);
    const cx = centerX(z);
    const cy = centerY(z);
    for (const i of indices(0, SIDES + 1)) {
      const a = (Math.PI * 2 * i) / SIDES;
      const r = wall(s, a);
      positions.push(cx + r * Math.sin(a), cy + r * Math.cos(a), z);
      uvs.push((i / SIDES) * 6, -z * 0.9);
      axis.push(cx, cy);
      angles.push(a);
      along.push(s);
    }
    state.rings += 1;
  }
  const geometry = tubeGeometry(state.rings, SIDES, {
    position: [positions, 3],
    uv: [uvs, 2],
    aAxis: [axis, 2],
    aAngle: [angles, 1],
    aS: [along, 1],
  });

  const shader = stomachShader(uniforms);
  const mesh = new THREE.Mesh(geometry, material(shader));
  mesh.frustumCulled = false;

  return {
    mesh,
    start,
    liquidY,
    dived,
    sOf,
    centerX,
    centerY,
    halfWidthAt(z, y) {
      const s = sOf(z);
      const r = profile(s) * (1 - squeezeAt(s));
      const dy = y - centerY(z);
      return Math.sqrt(Math.max(0, r * r - dy * dy));
    },
    ceilingY(z) {
      const s = sOf(z);
      return centerY(z) + profile(s) * (1 - squeezeAt(s));
    },
    floorY(z) {
      const s = sOf(z);
      return centerY(z) - profile(s) * (1 - squeezeAt(s));
    },
    wall,
    pylorusOpen: () => state.pylorus,
    pylorusZ: () => start - PYLORUS * STOMACH_LENGTH,
    update(time, welcome) {
      const waves: [number, number] = [-1, -1];
      for (const i of indices(0, 2)) {
        const since = time - i * WAVE_EVERY;
        const into = since % (WAVE_EVERY * 2);
        const s = ANTRUM - 0.08 + (into * WAVE_SPEED) / STOMACH_LENGTH;
        waves[i] = since >= 0 && s <= PYLORUS + 0.03 ? s : -1;
      }
      uniforms.uWaves.value = waves;
      uniforms.uTime.value = time;
      const nearest = Math.max(...waves);
      const wave =
        nearest > 0
          ? smoothstep(PYLORUS - 0.09, PYLORUS - 0.045, nearest) *
            (1 - smoothstep(PYLORUS - 0.03, PYLORUS - 0.005, nearest))
          : 0;
      state.pylorus = Math.max(wave, welcome);
      uniforms.uPylorus.value = state.pylorus;
      return { waves };
    },
  };
}

import * as THREE from "three";
import { range } from "../core/range";
import { GRIT as NOISE } from "./grit-glsl";
import { breakFloor, chance } from "./slab-shape";

const GONE = 70;

const POSE = `
attribute float aSlab;
attribute float aRaw;
uniform sampler2D slabPose;
varying float vRaw;
varying vec3 vOwn;
vec3 slabTurn(vec4 q, vec3 v) { return v + 2.0 * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
`;

const GRIT = `
varying float vRaw;
varying vec3 vOwn;
${NOISE}`;

const CONCRETE = `
#include <map_fragment>
if (vRaw > 0.5) {
  float grain = 0.55 * gritNoise(vOwn * 9.0) + 0.3 * gritNoise(vOwn * 31.0) + 0.15 * gritNoise(vOwn * 90.0);
  diffuseColor.rgb = mix(vec3(0.2, 0.19, 0.18), vec3(0.56, 0.53, 0.49), grain);
}
`;

export type Slab = {
  readonly mesh: THREE.Mesh;
  drop(cell: number, shake: number): void;
  loose(cell: number): boolean;
  update(dt: number): void;
  reset(): void;
};

export function createSlab(
  cols: number,
  rows: number,
  tile: number,
  left: number,
  start: number,
  map: THREE.Texture,
): Slab {
  const { geometry, owner, pivots, sizes } = breakFloor(cols, rows, tile, left, start);
  const count = pivots.length;
  const data = new Float32Array(count * 8);
  const pose = new THREE.DataTexture(data, count * 2, 1, THREE.RGBAFormat, THREE.FloatType);
  const material = new THREE.MeshStandardMaterial({
    map,
    roughness: 0.42,
    envMapIntensity: 0.6,
    fog: false,
  });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.slabPose = { value: pose };
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>\n${POSE}`)
      .replace(
        "#include <beginnormal_vertex>",
        `vec4 slabAt = texelFetch(slabPose, ivec2(int(aSlab) * 2, 0), 0);
vec4 slabQ = texelFetch(slabPose, ivec2(int(aSlab) * 2 + 1, 0), 0);
vec3 objectNormal = slabTurn(slabQ, normal);`,
      )
      .replace(
        "#include <begin_vertex>",
        "vec3 transformed = slabTurn(slabQ, position) + slabAt.xyz;\nvRaw = aRaw;\nvOwn = position + aSlab;",
      );
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\n${GRIT}`)
      .replace("#include <map_fragment>", CONCRETE);
  };
  material.customProgramCacheKey = () => "slab";
  const mesh = new THREE.InstancedMesh(geometry, material, 1);
  mesh.setMatrixAt(0, new THREE.Matrix4());
  mesh.frustumCulled = false;
  mesh.receiveShadow = true;
  const age = new Float32Array(count).fill(-1);
  const shakes = new Float32Array(count);
  const axes = range(0, count).map((i) =>
    new THREE.Vector3(
      chance(i, 1) - 0.5,
      (chance(i, 2) - 0.5) * 0.3,
      chance(i, 3) - 0.5,
    ).normalize(),
  );
  const moving = new Set<number>();
  const q = new THREE.Quaternion();
  const set = (i: number, x: number, y: number, z: number): void => {
    data.set([x, y, z, 1, q.x, q.y, q.z, q.w], i * 8);
    pose.needsUpdate = true;
  };
  const reset = (): void => {
    age.fill(-1);
    moving.clear();
    q.identity();
    pivots.forEach((p, i) => {
      set(i, p.x, p.y, p.z);
    });
  };
  reset();
  return {
    mesh,
    reset,
    drop(cell, shake) {
      const i = owner[cell] ?? 0;
      if ((age[i] ?? 0) >= 0) return;
      age[i] = 0;
      shakes[i] = shake * (0.8 + 0.12 * (sizes[i] ?? 1));
      moving.add(i);
    },
    loose(cell) {
      const i = owner[cell] ?? 0;
      return (age[i] ?? -1) >= (shakes[i] ?? 0);
    },
    update(dt) {
      for (const i of moving) {
        const t = (age[i] ?? 0) + dt;
        age[i] = t;
        const p = pivots[i];
        const axis = axes[i];
        if (!p || !axis) continue;
        const shake = shakes[i] ?? 0;
        const size = sizes[i] ?? 1;
        const k = Math.min(1, t / shake);
        const sag = 0.05 * k * k;
        const tilt = 0.05 * k * k + 0.012 * k * Math.sin(t * 70 + i);
        const f = Math.max(0, t - shake);
        const pull = 11 + 11 * chance(i, 4);
        const spin = (0.8 + 2.4 * chance(i, 5)) / Math.sqrt(size);
        q.setFromAxisAngle(axis, tilt + spin * f + 0.5 * spin * f * f);
        const y = p.y - sag - 0.5 * pull * f * f;
        set(i, p.x + axis.z * f * 0.5, y, p.z - axis.x * f * 0.5);
        if (y < -GONE) moving.delete(i);
      }
    },
  };
}

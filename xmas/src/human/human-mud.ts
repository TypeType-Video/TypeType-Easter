import type RAPIER from "@dimforge/rapier3d-compat";
import * as THREE from "three";
import { lineage } from "../core/lineage";
import { indices } from "../core/range";
import { FOLLOWS } from "./human-follows";
import type { HumanModel } from "./human-model";
import type { Ragdoll } from "./human-ragdoll";
import type { SegmentName } from "./human-segments";

export type Grime = {
  rate: number;
  dark: [number, number, number];
  light: [number, number, number];
  gloss: number | null;
};
const MUD: Grime = {
  rate: 0.15,
  dark: [0.2, 0.12, 0.06],
  light: [0.34, 0.24, 0.15],
  gloss: null,
};
export const BLOOD: Grime = {
  rate: 0.04,
  dark: [0.11, 0.005, 0.008],
  light: [0.3, 0.02, 0.025],
  gloss: 0.22,
};
const TOUCH = 0.01;

function glsl(c: [number, number, number]): string {
  return `vec3(${c.map((v) => v.toFixed(3)).join(", ")})`;
}

export type Mud = {
  compile(shader: THREE.WebGLProgramParametersWithUniforms): void;
  update(dt: number, wet: boolean, ragdoll: Ragdoll): void;
};

export function createMud(model: HumanModel, grime: Grime = MUD): Mud {
  const bones = model.meshes[0]?.skeleton.bones ?? [];
  const follows = new Map(FOLLOWS.map((f) => [f.bone, f.t >= 0.5 ? f.to : f.from]));
  const segmentOf = bones.map((bone): SegmentName | null => {
    for (const node of lineage(bone)) {
      const segment = follows.get(node.name);
      if (segment) return segment;
    }
    return null;
  });
  const data = new Uint8Array(Math.max(1, bones.length) * 4);
  const texture = new THREE.DataTexture(data, Math.max(1, bones.length), 1, THREE.RGBAFormat);
  texture.needsUpdate = true;
  const level = new Map<SegmentName, number>();
  const state: { own: Set<number> | null } = { own: null };

  const touching = (ragdoll: Ragdoll, collider: RAPIER.Collider): boolean => {
    const { world } = ragdoll;
    state.own ??= new Set([...ragdoll.parts.values()].map((part) => part.collider.handle));
    const live = { on: false };
    world.contactPairsWith(collider, (other) => {
      if (live.on || state.own?.has(other.handle)) return;
      world.contactPair(collider, other, (manifold) => {
        for (const i of indices(0, manifold.numContacts()))
          if (manifold.contactDist(i) < TOUCH) live.on = true;
      });
    });
    return live.on;
  };

  return {
    compile(shader) {
      shader.uniforms.uMud = { value: texture };
      shader.vertexShader = shader.vertexShader
        .replace(
          "#include <common>",
          `#include <common>\nuniform sampler2D uMud;\nvarying float vMud;\nvarying vec3 vBind;`,
        )
        .replace(
          "#include <begin_vertex>",
          `#include <begin_vertex>
vBind = position;
vMud = 0.0;
#ifdef USE_SKINNING
float mudAcross = ${Math.max(1, bones.length).toFixed(1)};
vMud = dot(vec4(
  texture2D(uMud, vec2((skinIndex.x + 0.5) / mudAcross, 0.5)).r,
  texture2D(uMud, vec2((skinIndex.y + 0.5) / mudAcross, 0.5)).r,
  texture2D(uMud, vec2((skinIndex.z + 0.5) / mudAcross, 0.5)).r,
  texture2D(uMud, vec2((skinIndex.w + 0.5) / mudAcross, 0.5)).r), skinWeight);
#endif`,
        );
      shader.fragmentShader = shader.fragmentShader
        .replace(
          "#include <common>",
          `#include <common>
varying float vMud;
varying vec3 vBind;
float mudHash(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
float mudNoise(vec3 p) {
  vec3 i = floor(p);
  vec3 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(mudHash(i), mudHash(i + vec3(1, 0, 0)), f.x), mix(mudHash(i + vec3(0, 1, 0)), mudHash(i + vec3(1, 1, 0)), f.x), f.y),
    mix(mix(mudHash(i + vec3(0, 0, 1)), mudHash(i + vec3(1, 0, 1)), f.x), mix(mudHash(i + vec3(0, 1, 1)), mudHash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}`,
        )
        .replace(
          "#include <color_fragment>",
          `#include <color_fragment>
float mudPatch = 0.6 * mudNoise(vBind * 14.0) + 0.4 * mudNoise(vBind * 41.0);
float mudCover = smoothstep(1.0 - 0.65 * vMud, 1.1 - 0.65 * vMud, mudPatch) * min(1.0, vMud * 3.0);
vec3 mudTone = mix(${glsl(grime.dark)}, ${glsl(grime.light)}, smoothstep(0.45, 0.8, mudNoise(vBind * 23.0)));
diffuseColor.rgb = mix(diffuseColor.rgb, mudTone, 0.9 * mudCover);`,
        );
      if (grime.gloss !== null)
        shader.fragmentShader = shader.fragmentShader.replace(
          "#include <roughnessmap_fragment>",
          `#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, ${grime.gloss.toFixed(2)}, mudCover);`,
        );
    },
    update(dt, wet, ragdoll) {
      if (!wet) return;
      const held = { changed: false };
      for (const part of ragdoll.parts.values()) {
        if (!touching(ragdoll, part.collider)) continue;
        const before = level.get(part.name) ?? 0;
        if (before >= 1) continue;
        level.set(part.name, Math.min(1, before + grime.rate * dt));
        held.changed = true;
      }
      if (!held.changed) return;
      segmentOf.forEach((segment, i) => {
        data[i * 4] = Math.round((segment ? (level.get(segment) ?? 0) : 0) * 255);
      });
      texture.needsUpdate = true;
    },
  };
}

import * as THREE from "three";
import { indices } from "../core/range";
import type { Ragdoll } from "./human-ragdoll";

const CAPSULES = 18;
export const SQUEEZE = 0.005;

export type Imprint = {
  readonly a: THREE.Vector4[];
  readonly b: THREE.Vector4[];
  read(ragdoll: Ragdoll): void;
  depth(p: THREE.Vector3, pad: number): number;
  push(p: THREE.Vector3, outward: THREE.Vector3, pad: number, most: number): void;
};

export function createImprint(): Imprint {
  const a = Array.from({ length: CAPSULES }, () => new THREE.Vector4(0, -1e4, 0, 0));
  const b = Array.from({ length: CAPSULES }, () => new THREE.Vector4(0, -1e4, 0, 0));
  const axis = new THREE.Vector3();
  const centre = new THREE.Vector3();
  const q = new THREE.Quaternion();
  const s = new THREE.Vector3();
  const e = new THREE.Vector3();
  const from = new THREE.Vector3();
  const closest = new THREE.Vector3();
  const bounds = new Float32Array(CAPSULES * 6).fill(Number.POSITIVE_INFINITY);
  const state = { deepest: 0 };
  const nearest = (p: THREE.Vector3, pad: number): number => {
    state.deepest = 0;
    for (const i of indices(0, CAPSULES)) {
      const ai = a[i];
      const bi = b[i];
      if (!ai || !bi) continue;
      const o = i * 6;
      if (p.x < (bounds[o] ?? 0) - pad || p.x > (bounds[o + 3] ?? 0) + pad) continue;
      if (p.y < (bounds[o + 1] ?? 0) - pad || p.y > (bounds[o + 4] ?? 0) + pad) continue;
      if (p.z < (bounds[o + 2] ?? 0) - pad || p.z > (bounds[o + 5] ?? 0) + pad) continue;
      s.set(ai.x, ai.y, ai.z);
      e.set(bi.x, bi.y, bi.z).sub(s);
      const t = Math.min(1, Math.max(0, from.copy(p).sub(s).dot(e) / Math.max(1e-9, e.lengthSq())));
      s.addScaledVector(e, t);
      const d = ai.w + pad - p.distanceTo(s);
      if (d > state.deepest) {
        state.deepest = d;
        closest.copy(s);
      }
    }
    return state.deepest;
  };
  return {
    a,
    b,
    read(ragdoll) {
      const live = { i: 0 };
      for (const part of ragdoll.parts.values()) {
        const ai = a[live.i];
        const bi = b[live.i];
        if (!ai || !bi) break;
        const t = part.body.translation();
        const r = part.body.rotation();
        centre.set(t.x, t.y, t.z);
        q.set(r.x, r.y, r.z, r.w);
        const half = part.piece.a.distanceTo(part.piece.b) / 2;
        axis.copy(part.piece.b).sub(part.piece.a).normalize().applyQuaternion(q);
        ai.set(
          centre.x - axis.x * half,
          centre.y - axis.y * half,
          centre.z - axis.z * half,
          part.piece.radius,
        );
        bi.set(centre.x + axis.x * half, centre.y + axis.y * half, centre.z + axis.z * half, 0);
        const grow = part.piece.radius;
        const o = live.i * 6;
        bounds[o] = Math.min(ai.x, bi.x) - grow;
        bounds[o + 1] = Math.min(ai.y, bi.y) - grow;
        bounds[o + 2] = Math.min(ai.z, bi.z) - grow;
        bounds[o + 3] = Math.max(ai.x, bi.x) + grow;
        bounds[o + 4] = Math.max(ai.y, bi.y) + grow;
        bounds[o + 5] = Math.max(ai.z, bi.z) + grow;
        live.i += 1;
      }
    },
    depth(p, pad) {
      return nearest(p, pad) > 0 ? state.deepest : 0;
    },
    push(p, outward, pad, most) {
      const held = { moved: 0 };
      for (const _ of indices(0, 4)) {
        if (held.moved >= most) return;
        const d = Math.min(most - held.moved, nearest(p, pad));
        if (d <= 1e-4) return;
        p.addScaledVector(outward, d);
        held.moved += d;
      }
    },
  };
}

export const IMPRINT_HEAD = `
uniform vec4 uBodyA[${CAPSULES}];
uniform vec4 uBodyB[${CAPSULES}];
uniform float uImprint;
const float IMPRINT_PAD = 0.015;
float bodyDepth(vec3 p) {
  float deepest = 0.0;
  for (int i = 0; i < ${CAPSULES}; i++) {
    vec3 s = uBodyA[i].xyz;
    vec3 e = uBodyB[i].xyz - s;
    float t = clamp(dot(p - s, e) / max(dot(e, e), 1e-9), 0.0, 1.0);
    deepest = max(deepest, uBodyA[i].w + IMPRINT_PAD - length(p - s - e * t));
  }
  return deepest;
}
vec3 imprintPush(vec3 p, vec3 outward) {
  float moved = 0.0;
  for (int i = 0; i < 4; i++) {
    float d = min(uImprint - moved, bodyDepth(p + outward * moved));
    if (d <= 1e-4) break;
    moved += d;
  }
  return p + outward * moved;
}
`;
export const IMPRINT_BODY = `
transformed = imprintPush(transformed, vec3(dir, 0.0));
`;

export function imprintUniforms(imprint: Imprint, most: number): Record<string, THREE.IUniform> {
  return { uBodyA: { value: imprint.a }, uBodyB: { value: imprint.b }, uImprint: { value: most } };
}

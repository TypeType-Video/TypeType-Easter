import * as THREE from "three";
import { range } from "../core/range";

const COUNT = 140;

const VERTEX = `
#include <common>
attribute vec4 aAt;
attribute float aFade;
varying vec2 vAt;
varying float vFade;
void main() {
  vec3 transformed = aAt.xyz;
  vAt = position.xy;
  vFade = aFade;
  #include <project_vertex>
  mvPosition.xy += position.xy * aAt.w;
  gl_Position = projectionMatrix * mvPosition;
}`;

const FRAGMENT = `
varying vec2 vAt;
varying float vFade;
uniform vec3 tint;
void main() {
  float soft = smoothstep(1.0, 0.0, length(vAt));
  gl_FragColor = vec4(tint, soft * soft * vFade);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export type Dust = {
  readonly mesh: THREE.Mesh;
  puff(x: number, y: number, z: number, many: number, rise?: number): void;
  update(dt: number): void;
  reset(): void;
};

type Puff = { t: number; life: number; size: number; at: THREE.Vector3; v: THREE.Vector3 };

export function createDust(): Dust {
  const at = new THREE.InstancedBufferAttribute(new Float32Array(COUNT * 4), 4);
  const fade = new THREE.InstancedBufferAttribute(new Float32Array(COUNT), 1);
  const geometry = new THREE.PlaneGeometry(2, 2);
  geometry.setAttribute("aAt", at);
  geometry.setAttribute("aFade", fade);
  const mesh = new THREE.InstancedMesh(
    geometry,
    new THREE.ShaderMaterial({
      uniforms: { tint: { value: new THREE.Color(0xcfc8bb) } },
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
      transparent: true,
      depthWrite: false,
    }),
    COUNT,
  );
  const flat = new THREE.Matrix4();
  for (const i of range(0, COUNT)) mesh.setMatrixAt(i, flat);
  mesh.frustumCulled = false;
  mesh.visible = false;
  const puffs: Puff[] = range(0, COUNT).map(() => ({
    t: 1,
    life: 0,
    size: 0,
    at: new THREE.Vector3(),
    v: new THREE.Vector3(),
  }));
  const state = { next: 0 };
  return {
    mesh,
    puff(x, y, z, many, rise = 0.5) {
      mesh.visible = true;
      for (const _ of range(0, many)) {
        const p = puffs[state.next];
        state.next = (state.next + 1) % COUNT;
        if (!p) continue;
        p.t = 0;
        p.life = 1.1 + Math.random() * 1.4;
        p.size = 0.25 + Math.random() * 0.5;
        p.at.set(x + (Math.random() - 0.5) * 0.6, y, z + (Math.random() - 0.5) * 0.6);
        p.v.set(
          (Math.random() - 0.5) * 0.9,
          rise * (0.4 + Math.random()),
          (Math.random() - 0.5) * 0.9,
        );
      }
    },
    update(dt) {
      if (!mesh.visible) return;
      mesh.visible = false;
      puffs.forEach((p, i) => {
        p.t += dt;
        const k = p.life > 0 ? p.t / p.life : 1;
        if (k < 1) mesh.visible = true;
        p.at.addScaledVector(p.v, dt);
        p.v.multiplyScalar(Math.exp(-1.2 * dt));
        at.setXYZW(i, p.at.x, p.at.y, p.at.z, p.size * (0.5 + 1.6 * Math.sqrt(Math.min(1, k))));
        fade.setX(i, k < 1 ? 0.34 * Math.min(1, k * 8) * (1 - k) : 0);
      });
      at.needsUpdate = true;
      fade.needsUpdate = true;
    },
    reset() {
      for (const p of puffs) p.life = 0;
      mesh.visible = false;
    },
  };
}

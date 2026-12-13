import * as THREE from "three";
import { range } from "../core/range";
import { GRIT } from "./grit-glsl";

const COUNT = 90;
const FIRE = 26;

const VERTEX = `
#include <common>
attribute vec4 aAt;
attribute vec3 aLife;
varying vec2 vAt;
varying vec3 vLife;
void main() {
  vec3 transformed = aAt.xyz;
  vLife = aLife;
  float a = aLife.y * 40.0 + aLife.x * (aLife.y - 0.5) * 3.0;
  vAt = position.xy;
  #include <project_vertex>
  mvPosition.xy += mat2(cos(a), sin(a), -sin(a), cos(a)) * position.xy * aAt.w;
  gl_Position = projectionMatrix * mvPosition;
}`;

const FRAGMENT = `
varying vec2 vAt;
varying vec3 vLife;
${GRIT}
void main() {
  float k = vLife.x;
  if (k >= 1.0) discard;
  vec3 at = vec3(vAt * 1.9, vLife.y * 70.0 + k * 1.6);
  float grain = 0.62 * gritNoise(at) + 0.38 * gritNoise(at * 2.7);
  float body = smoothstep(0.0, 0.42, 1.0 - length(vAt) - 0.55 * grain - 0.16 * k);
  float heat = clamp(1.02 - k * (1.35 + 1.1 * vLife.z) + 1.1 * (grain - 0.5), 0.0, 1.0);
  vec3 smoke = mix(vec3(0.05), vec3(0.2, 0.18, 0.17), grain);
  vec3 fire = mix(vec3(0.85, 0.07, 0.0), vec3(1.0, 0.4, 0.03), smoothstep(0.15, 0.55, heat));
  fire = mix(fire, vec3(1.0, 0.62, 0.12), smoothstep(0.62, 1.0, heat));
  vec3 color = mix(smoke, fire, smoothstep(0.08, 0.3, heat));
  float alpha = body * (1.0 - smoothstep(0.55, 1.0, k)) * mix(0.75, 1.0, heat);
  gl_FragColor = vec4(color * alpha, alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

type Puff = {
  t: number;
  life: number;
  size: number;
  readonly at: THREE.Vector3;
  readonly v: THREE.Vector3;
  drift: number;
};

export type Fireball = {
  readonly mesh: THREE.Mesh;
  burst(at: THREE.Vector3, drift: number): void;
  update(dt: number): void;
  reset(): void;
};

export function createFireball(): Fireball {
  const at = new THREE.InstancedBufferAttribute(new Float32Array(COUNT * 4), 4);
  const life = new THREE.InstancedBufferAttribute(new Float32Array(COUNT * 3), 3);
  const geometry = new THREE.PlaneGeometry(2, 2);
  geometry.setAttribute("aAt", at);
  geometry.setAttribute("aLife", life);
  const mesh = new THREE.InstancedMesh(
    geometry,
    new THREE.ShaderMaterial({
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
      transparent: true,
      premultipliedAlpha: true,
      depthWrite: false,
    }),
    COUNT,
  );
  const still = new THREE.Matrix4();
  for (const i of range(0, COUNT)) mesh.setMatrixAt(i, still);
  mesh.frustumCulled = false;
  mesh.visible = false;
  mesh.renderOrder = 3;
  const puffs: Puff[] = range(0, COUNT).map((i) => {
    life.setXYZ(i, 1, Math.random(), Math.random());
    return { t: 1, life: 0, size: 0, at: new THREE.Vector3(), v: new THREE.Vector3(), drift: 0 };
  });
  const state = { next: 0 };
  return {
    mesh,
    burst(from, drift) {
      mesh.visible = true;
      for (const k of range(0, FIRE)) {
        const p = puffs[state.next];
        state.next = (state.next + 1) % COUNT;
        if (!p) continue;
        const way = Math.random() * Math.PI * 2;
        const out = 1.4 + 3.6 * Math.random();
        p.t = 0;
        p.life = 0.55 + 0.75 * Math.random();
        p.size = (k < 8 ? 0.75 : 0.4) * (0.7 + 0.6 * Math.random());
        p.at.copy(from);
        p.v.set(Math.cos(way) * out, 0.6 + 3.4 * Math.random(), Math.sin(way) * out);
        p.drift = drift;
      }
    },
    update(dt) {
      if (!mesh.visible) return;
      mesh.visible = false;
      puffs.forEach((p, i) => {
        p.t += dt;
        const k = p.life > 0 ? Math.min(1, p.t / p.life) : 1;
        if (k < 1) mesh.visible = true;
        p.at.addScaledVector(p.v, dt);
        p.at.z += p.drift * dt;
        p.drift *= Math.exp(-0.8 * dt);
        p.at.y = Math.max(0.2, p.at.y);
        p.v.multiplyScalar(Math.exp(-2.1 * dt));
        at.setXYZW(i, p.at.x, p.at.y, p.at.z, p.size * (0.45 + 1.35 * Math.sqrt(k)));
        life.setX(i, k);
      });
      at.needsUpdate = true;
      life.needsUpdate = true;
    },
    reset() {
      for (const p of puffs) p.life = 0;
      mesh.visible = false;
    },
  };
}

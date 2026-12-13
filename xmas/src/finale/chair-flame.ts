import * as THREE from "three";
import { range } from "../core/range";
import { MOUTH } from "./chair-tanks";

const VERTEX = /* glsl */ `
#include <common>
uniform float time;
uniform float power;
varying vec2 vAt;
varying float vRim;
void main() {
  #include <begin_vertex>
  #include <beginnormal_vertex>
  float along = transformed.z;
  vAt = vec2(atan(transformed.y, transformed.x), along);
  float swell = 1.0 + 0.5 * along * (1.0 - along) * (1.0 + 0.4 * sin(time * 47.0 - along * 13.0));
  transformed.xy *= swell * (0.55 + 0.45 * power);
  transformed.xy += along * along * 0.035 * vec2(sin(time * 31.0 - along * 6.0), cos(time * 37.0 - along * 5.0));
  transformed.z *= 0.12 + 1.5 * power;
  #include <project_vertex>
  vec3 radial = mat3(modelMatrix) * vec3(objectNormal.xy, 0.0);
  vec3 axis = mat3(modelMatrix) * vec3(0.0, 0.0, 1.0);
  #ifdef BENT
    radial = bendTurn(radial, bendAngle);
    axis = bendTurn(axis, bendAngle);
  #endif
  axis = normalize(mat3(viewMatrix) * axis);
  vec3 eye = normalize(-mvPosition.xyz);
  vRim = abs(dot(normalize(mat3(viewMatrix) * radial), normalize(eye - axis * dot(eye, axis) * 0.999)));
}`;

const FRAGMENT = /* glsl */ `
uniform float time;
uniform float power;
varying vec2 vAt;
varying float vRim;
float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
void main() {
  float z = vAt.y;
  float lick = noise(vec2(sin(vAt.x) * 2.0 + 7.0, z * 5.0 - time * 9.0)) * 0.6
    + noise(vec2(cos(vAt.x) * 4.0, z * 11.0 - time * 17.0)) * 0.4;
  float body = (1.0 - smoothstep(0.1, 1.0, z + 0.55 * lick * z)) * pow(clamp(vRim, 0.0, 1.0), 1.2);
  float diamonds = 0.55 + 0.45 * cos(z * 34.0);
  float core = smoothstep(0.55, 1.0, vRim) * (1.0 - smoothstep(0.05, 0.6, z));
  vec3 color = mix(vec3(1.0, 0.36, 0.02), vec3(0.95, 0.09, 0.0), smoothstep(0.25, 0.8, z + 0.3 * lick));
  color = mix(color, vec3(1.0, 0.8, 0.25), core * (0.45 + 0.55 * diamonds));
  color = mix(vec3(0.08, 0.28, 1.0), color, smoothstep(0.0, 0.16, z + 0.08 * lick));
  float cover = clamp(body * (0.7 + 0.8 * power), 0.0, 1.0);
  gl_FragColor = vec4(color * cover, cover * 0.95);
}`;

export type Flame = { readonly group: THREE.Group; burn(power: number, time: number): void };

const shape = new THREE.LatheGeometry(
  range(0, 15).map((k) => {
    const z = k / 14;
    return new THREE.Vector2(0.062 * (1 - z) ** 0.55 * (1 + 0.5 * z) + 0.001, z);
  }),
  16,
).rotateX(Math.PI / 2);

export function createFlame(): Flame {
  const group = new THREE.Group();
  const material = new THREE.ShaderMaterial({
    uniforms: { time: { value: 0 }, power: { value: 0 } },
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    premultipliedAlpha: true,
    transparent: true,
    depthWrite: false,
    side: THREE.FrontSide,
  });
  for (const x of [-MOUTH.x, MOUTH.x]) {
    const jet = new THREE.Mesh(shape, material);
    jet.position.set(x, MOUTH.y, MOUTH.z - 0.03);
    group.add(jet);
  }
  return {
    group,
    burn(power, time) {
      group.visible = power > 0.02;
      Object.assign(material.uniforms, { time: { value: time }, power: { value: power } });
    },
  };
}

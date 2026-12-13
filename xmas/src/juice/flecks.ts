import * as THREE from "three";
import type { Random } from "../core/random";
import { indices } from "../core/range";
import { OVER } from "./deep-glsl";
import { NOISE } from "./place-glsl";

const COUNT = 900;
const BOX = 2.8;

const VERTEX = `
attribute vec4 aSeed;
attribute vec4 aKind;
uniform vec4 uPool;
uniform vec3 uEye;
varying vec2 vQ;
varying vec4 vKind;
varying float vFar, vBlur;
varying vec3 vFrom;
void main() {
  float now = uPool.w;
  vec3 drifting = aSeed.xyz * ${BOX.toFixed(1)} + vec3(0.05 * sin(now * 0.31 + aSeed.w * 40.0), 0.035 * sin(now * 0.23 + aSeed.x * 50.0) + now * 0.006 * (aKind.x - 0.4), -now * 0.018);
  vFrom = mod(drifting - uEye + ${(BOX / 2).toFixed(1)}, ${BOX.toFixed(1)}) - ${(BOX / 2).toFixed(1)};
  vec4 at = viewMatrix * vec4(uEye + vFrom, 1.0);
  vFar = -at.z;
  vBlur = smoothstep(0.4, 0.07, vFar);
  float fibre = step(0.82, aKind.y), size = mix(0.0013, 0.0085, pow(aKind.z, 3.0)) * (1.0 + 4.5 * fibre);
  float turn = aKind.w * 6.283 + 0.25 * sin(now * 0.4 + aSeed.w * 20.0);
  vQ = position.xy;
  vec2 wide = position.xy * (size + 0.004 * vBlur);
  at.xy += mat2(cos(turn), sin(turn), -sin(turn), cos(turn)) * wide;
  vKind = vec4(aKind.x, fibre, aSeed.w * 90.0, size);
  float edge = smoothstep(${(BOX / 2).toFixed(1)}, ${(BOX / 2 - 0.35).toFixed(2)}, length(vFrom));
  float below = smoothstep(0.0, 0.04, uPool.z - uEye.y - vFrom.y);
  gl_Position = edge * below > 0.01 && vFar > 0.03 ? projectionMatrix * at : vec4(2.0, 2.0, 2.0, 1.0);
}`;

const FRAGMENT = `
${OVER}
${NOISE}
varying vec2 vQ;
varying vec4 vKind;
varying float vFar, vBlur;
varying vec3 vFrom;
void main() {
  float ragged = soft(vQ * 2.6 + vKind.z) - 0.5, curd = soft(vQ * 6.0 + vKind.z * 1.7);
  float lump = smoothstep(0.62, mix(0.4, 0.0, vBlur), length(vQ) + 0.6 * ragged * (1.0 - vBlur)) * (0.5 + 0.7 * curd);
  float bow = vQ.y + 0.34 * sin(vQ.x * 2.4 + vKind.z) + 0.12 * sin(vQ.x * 6.0 + vKind.z * 3.0);
  float cord = smoothstep(mix(0.05, 0.3, vBlur), 0.0, abs(bow)) * smoothstep(1.0, 0.55, abs(vQ.x));
  float far = length(vFrom), solid = mix(lump, 0.75 * cord, vKind.y) * mix(0.75, 0.16, vBlur);
  vec3 tone = mix(vec3(0.5, 0.42, 0.2), vec3(0.32, 0.17, 0.06), vKind.x);
  vec3 lit = tone * lampAt(vFrom, far) * exp(-THICK * 1.25 * far) * 0.85;
  float alpha = solid * uncovered(vFar) * exp(-0.8 * far);
  if (alpha < 0.004) discard;
  gl_FragColor = vec4(lit, alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export function createFlecks(
  random: Random,
  uniforms: Readonly<Record<string, THREE.IUniform>>,
): THREE.Mesh {
  const quad = new THREE.PlaneGeometry(2, 2);
  const shape = new THREE.InstancedBufferGeometry();
  shape.index = quad.index;
  shape.setAttribute("position", quad.getAttribute("position"));
  for (const name of ["aSeed", "aKind"]) {
    const values = new Float32Array(COUNT * 4);
    for (const i of indices(0, values.length)) values[i] = random();
    shape.setAttribute(name, new THREE.InstancedBufferAttribute(values, 4));
  }
  shape.instanceCount = COUNT;
  const mesh = new THREE.Mesh(
    shape,
    new THREE.ShaderMaterial({
      uniforms,
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
      transparent: true,
      depthTest: false,
      depthWrite: false,
    }),
  );
  mesh.frustumCulled = false;
  return mesh;
}

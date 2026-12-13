import type * as THREE from "three";
import type { FleshShader } from "./flesh";

export const INTESTINE_RADIUS = 0.31;
export const FLARE = 0.22;
export const MOUTH = 0.45;
export const PLICA_HEIGHT = 0.075;
export const PLICA_SPACING = 0.3;
export const LAID = 0.8;
export const LAID_AT = 0.3;
export const LAID_SPAN = 0.4;
export const SEGMENT = 0.62;
export const SEGMENT_PERIOD = 5;
export const SEGMENT_DEPTH = 0.74;
const BREATH = 0.035;
const BREATH_PERIOD = 4.4;
export const YIELD = 0.95;
export const YIELD_AHEAD = -0.85;
export const YIELD_SPAN = 1.6;

export const INTESTINE_GLSL = `
uniform float uTime;
uniform float uIStart;
uniform vec2 uOrigin;
uniform vec4 uBend;
uniform float uIWave;
uniform float uReflux;
uniform float uRefluxZ;
uniform float uPlayer;
uniform float uIEnd;
float ihash(float n) { return fract(sin(n * 12.9898) * 43758.5453); }
float ibell(float x, float w) { return exp(-(x * x) / (w * w)); }
vec2 icenter(float z) {
  float d = uIStart - z;
  float ease = smoothstep(0.0, 2.5, d);
  return uOrigin + vec2(uBend.x * sin(d * 0.5 + uBend.y) - uBend.x * sin(uBend.y), -0.05 * d + 0.18 * sin(d * 0.37 + uBend.z) - 0.18 * sin(uBend.z)) * ease;
}
float iplica(float z, float a) {
  float u = (uIStart - z) / ${PLICA_SPACING.toFixed(3)};
  float n = floor(u);
  float f = u - n - 0.5;
  float arc = smoothstep(-0.6, -0.1, sin(a + ihash(n + 7.0) * 6.2832));
  float fade = smoothstep(0.4, 1.4, uIStart - z);
  return ${PLICA_HEIGHT.toFixed(3)} * (0.7 + 0.6 * ihash(n)) * arc * ibell(f, 0.12) * fade * (1.0 - ${LAID.toFixed(2)} * ibell(z - uPlayer - ${LAID_AT.toFixed(2)}, ${LAID_SPAN.toFixed(2)}));
}
float isegment(float z) {
  float u = (uIStart - z) / ${SEGMENT.toFixed(3)};
  float n = floor(u + 0.5);
  float f = u - n;
  float beat = 0.5 + 0.5 * sin(6.2832 * uTime / ${SEGMENT_PERIOD.toFixed(1)} + mod(n, 2.0) * 3.1416 + ihash(n + 3.0) * 0.8);
  float fade = smoothstep(1.2, 2.4, uIStart - z);
  return ${SEGMENT_DEPTH.toFixed(3)} * (0.55 + 0.45 * ihash(n + 11.0)) * beat * beat * beat * ibell(f, 0.17) * fade;
}
float iopen(float z) {
  float w = z - uIWave;
  float wave = max(ibell(w - 0.35, 0.3), 0.85 * ibell(w - 1.0, 0.4)) * step(-0.6, w);
  float reflux = 0.0;
  for (int i = 0; i < 3; i++) reflux = max(reflux, ibell(uReflux * 3.0 - float(i) - 0.5, 0.45) * ibell(z - (uRefluxZ - float(i) * 0.55), 0.22));
  return 1.0 - max(max(isegment(z), 0.82 * wave), 0.86 * reflux) * (1.0 - ${YIELD.toFixed(2)} * ibell(z - uPlayer + ${YIELD_AHEAD.toFixed(2)}, ${YIELD_SPAN.toFixed(2)}));
}
float ibreath(float z, float a) {
  float swell = 0.5 - 0.5 * cos(6.2832 * uTime / ${BREATH_PERIOD.toFixed(1)} + z * 1.4);
  return ${BREATH.toFixed(3)} * swell * (0.55 + 0.45 * cos(a)) * smoothstep(0.3, 1.2, uIStart - z);
}
float iradius(float z, float a, float bump) {
  return ibreath(z, a) + (${INTESTINE_RADIUS.toFixed(3)} - iplica(z, a) + bump) * iopen(z) + ${FLARE.toFixed(2)} * (1.0 - smoothstep(0.0, ${MOUTH.toFixed(2)}, uIStart - z));
}
`;

export type IntestineUniforms = Record<string, THREE.IUniform> & {
  uTime: { value: number };
  uIStart: { value: number };
  uIWave: { value: number };
  uReflux: { value: number };
  uRefluxZ: { value: number };
  uPlayer: { value: number };
  uIEnd: { value: number };
};

export function intestineShader(uniforms: IntestineUniforms): FleshShader {
  return {
    uniforms,
    vertexHead: `${INTESTINE_GLSL}\nattribute float aAngle;\nattribute float aBump;\nvarying float vRidge;\nvarying float vShut;`,
    normalBody: `
      float zz = position.z;
      float rr = iradius(zz, aAngle, aBump);
      float drz = (iradius(zz - 0.01, aAngle, aBump) - iradius(zz + 0.01, aAngle, aBump)) / 0.02;
      float dra = (iradius(zz, aAngle + 0.02, aBump) - iradius(zz, aAngle - 0.02, aBump)) / 0.04;
      vec2 dir = vec2(sin(aAngle), cos(aAngle));
      vec2 side = vec2(cos(aAngle), -sin(aAngle));
      objectNormal = -normalize(vec3(dir - side * dra / max(rr, 0.01), drz));
      vRidge = iplica(zz, aAngle) / ${PLICA_HEIGHT.toFixed(3)};
      vShut = 1.0 - iopen(zz);`,
    vertexBody: `
      transformed.xy = icenter(zz) + dir * rr;`,
    fragmentHead: `varying float vRidge;\nvarying float vShut;`,
    fragmentBody: `
      material.diffuseColor *= mix(0.62, 1.12, smoothstep(0.1, 0.9, vRidge)) * mix(vec3(1.0), vec3(0.42, 0.26, 0.26), smoothstep(0.05, 0.5, vShut));
      material.roughness = max(material.roughness, 0.42 + 0.3 * vShut);
      #ifdef USE_CLEARCOAT
      material.clearcoat *= 1.0 - 0.85 * smoothstep(0.05, 0.4, vShut);
      material.clearcoatRoughness = max(material.clearcoatRoughness, 0.45 * vShut);
      #endif
      material.specularF90 *= 1.0 - 0.6 * vShut;`,
  };
}

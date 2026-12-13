import type { FleshShader } from "./flesh";

export const LENGTH = 3.8;
export const RADIUS = 0.25;
export const OUTLET = 0.3;
export const GRIP = 0.42;
export const GRIPPED = 0.34;
export const FOLDS = 7;
export const REST = 0.5;
export const CONTRACT = 0.86;
export const SPHINCTER = 0.32;
export const DOORWAY = 1.15;
const FUNNEL = 0.75;
const FLARE = 1.9;
const BLUSH = 2.6;
const LIP = 0.12;

const GLSL = `
uniform float uPlayer;
uniform float uWave;
uniform float uEnd;
uniform float uHeld;
uniform float uMouth;
uniform float uGrip;
attribute vec2 aAxis;
attribute float aAngle;
attribute float aBump;
varying float vOpen;
varying float vAlong;
float bell(float x, float w) { return exp(-(x * x) / (w * w)); }
float openAt(float z) {
  float d = z - uPlayer;
  float bolus = smoothstep(-0.95, -0.3, d) * (1.0 - smoothstep(1.95, 2.45, d));
  float k = mix(${REST.toFixed(3)}, 1.0, bolus);
  float w = z - uWave;
  float squeeze = max(max(bell(w - 0.45, 0.35), 0.9 * bell(w - 1.25, 0.42)), 0.8 * bell(w - 2.1, 0.5)) * step(0.0, w + 0.6);
  float relax = 0.12 * bell(w + 0.8, 0.45);
  float outlet = smoothstep(uEnd - 0.1, uEnd - 0.5, z);
  float sphincter = smoothstep(uEnd + 0.7, uEnd + 0.25, z) * (1.0 - outlet) * (1.0 - bell(uWave - (uEnd + 0.4), 1.6)) * (1.0 - uHeld);
  k *= (1.0 + relax) * (1.0 - ${CONTRACT.toFixed(3)} * squeeze) * (1.0 - ${GRIP.toFixed(2)} * uGrip * bell(d, ${GRIPPED.toFixed(2)}));
  return mix(min(k, mix(k, ${SPHINCTER.toFixed(3)}, sphincter)), ${(OUTLET / RADIUS).toFixed(3)}, outlet);
}
float radiusAt(float z, float a) {
  float k = openAt(z);
  float flare = 1.0 + uMouth * ${FLARE.toFixed(2)} * smoothstep(${(DOORWAY - FUNNEL).toFixed(2)}, ${DOORWAY.toFixed(2)}, z);
  k = mix(k, max(k, 1.0), uMouth * smoothstep(${(DOORWAY - FUNNEL).toFixed(2)}, ${(DOORWAY - FUNNEL / 2).toFixed(2)}, z));
  return ${RADIUS.toFixed(3)} * k * flare * (1.0 + (1.0 - k) * 0.42 * cos(${FOLDS}.0 * a)) + aBump * k + ${LIP.toFixed(2)} * smoothstep(uEnd - 0.5, uEnd - 0.6, z);
}
`;

export function esophagusShader(uniforms: FleshShader["uniforms"]): FleshShader {
  return {
    uniforms,
    vertexHead: GLSL,
    normalBody: `
      float zz = position.z;
      float rr = radiusAt(zz, aAngle);
      float drz = (radiusAt(zz - 0.02, aAngle) - radiusAt(zz + 0.02, aAngle)) / 0.04;
      float da = 0.02;
      float dra = (radiusAt(zz, aAngle + da) - radiusAt(zz, aAngle - da)) / (2.0 * da);
      vec2 dir = vec2(sin(aAngle), cos(aAngle));
      vec2 side = vec2(cos(aAngle), -sin(aAngle));
      objectNormal = -normalize(vec3(dir - side * dra / max(rr, 0.01), drz));`,
    vertexBody: `
      transformed.xy = aAxis + vec2(sin(aAngle), cos(aAngle)) * rr;
      vOpen = openAt(zz);
      vAlong = zz;`,
    fragmentHead: "varying float vOpen;\nvarying float vAlong;",
    fragmentBody: `
      float blush = smoothstep(0.0, ${BLUSH.toFixed(2)}, ${DOORWAY.toFixed(2)} - vAlong);
      material.diffuseColor *= mix(vec3(0.42, 0.2, 0.18), vec3(1.0), blush);
      float folded = 1.0 - smoothstep(0.55, 0.85, vOpen);
      material.roughness = max(material.roughness, 0.55 * folded);
      #ifdef USE_CLEARCOAT
      material.clearcoatRoughness = max(material.clearcoatRoughness, 0.5 * folded);
      material.clearcoat *= 1.0 - 0.85 * folded;
      #endif
      material.specularF90 *= (1.0 - 0.7 * folded) * mix(0.35, 1.0, blush);
      #ifdef USE_CLEARCOAT
      material.clearcoat *= mix(0.12, 1.0, blush * blush);
      #endif`,
  };
}

import { DRIPS, dripping } from "./drips-glsl";
import { OUTLET } from "./esophagus-shader";
import type { FleshShader } from "./flesh";
import { RUGAE } from "./rugae";

export const STOMACH_LENGTH = 6.5;
export const GIRTH = 2;
export const NECK = 0.2625;
export const ANTRUM = 0.52;
export const PYLORUS = 0.93;
export const JOINS = 0.035;
export const TUCK = 0.045;

const SHAPE = `
${RUGAE}
uniform float uWaves[2];
uniform float uPylorus;
float bell(float x, float w) { return exp(-(x * x) / (w * w)); }
float profile(float s) {
  float dome = smoothstep(0.0, 0.12, s);
  float body = mix(0.3, ${GIRTH.toFixed(2)}, dome);
  float antrum = mix(1.0, ${NECK.toFixed(4)}, smoothstep(${ANTRUM.toFixed(2)}, ${PYLORUS.toFixed(2)}, s));
  float pylorus = s > ${PYLORUS.toFixed(2)} ? mix(0.16, 0.6, uPylorus) : mix(1.0, mix(0.16, 0.6, uPylorus), bell(s - ${PYLORUS.toFixed(2)}, 0.025));
  return body * antrum * pylorus;
}
float squeezeAt(float s) {
  float q = 0.0;
  for (int i = 0; i < 2; i++) {
    float depth = mix(0.3, 0.8, smoothstep(${ANTRUM.toFixed(2)}, ${PYLORUS.toFixed(2)}, uWaves[i]));
    q = max(q, depth * bell(s - uWaves[i], 0.035) * step(0.0, uWaves[i]));
  }
  return q;
}
float wallRadius(float s, float a) {
  float greater = 1.0 + 0.22 * max(0.0, cos(a - 2.4)) * (1.0 - smoothstep(0.85, ${PYLORUS.toFixed(2)}, s));
  float folds = rugae(s, a, profile(s));
  float inner = (profile(s) * greater - folds) * (1.0 - squeezeAt(s));
  return mix(${(OUTLET).toFixed(3)} + ${TUCK.toFixed(3)}, inner, smoothstep(0.0, ${JOINS.toFixed(3)}, s));
}
`;
const GLSL = `
uniform float uStart;
attribute vec2 aAxis;
attribute float aAngle;
attribute float aS;
varying float vSqueeze;
varying float vAbove;
varying float vFold;
varying float vAlong;
uniform float uLiquid;
${SHAPE}
float stomachRadius(float s, float a) { return wallRadius(s, a); }
`;

export function stomachShader(uniforms: FleshShader["uniforms"]): FleshShader {
  return {
    uniforms,
    vertexHead: GLSL,
    normalBody: `
      float rr = stomachRadius(aS, aAngle);
      float ds = 0.004;
      float drs = (stomachRadius(aS + ds, aAngle) - stomachRadius(aS - ds, aAngle)) / (2.0 * ds) / ${STOMACH_LENGTH.toFixed(2)};
      float dra = (stomachRadius(aS, aAngle + 0.02) - stomachRadius(aS, aAngle - 0.02)) / 0.04;
      vec2 dir = vec2(sin(aAngle), cos(aAngle));
      vec2 side = vec2(cos(aAngle), -sin(aAngle));
      objectNormal = -normalize(vec3(dir - side * dra / max(rr, 0.01), drs));
      vSqueeze = squeezeAt(aS);
      vFold = rugae(aS, aAngle, 2.0) / 0.19;
      vAlong = aS;`,
    vertexBody: `
      transformed.xy = aAxis + vec2(sin(aAngle), cos(aAngle)) * rr;
      vAbove = transformed.y - uLiquid;`,
    fragmentHead: `varying float vSqueeze;\nvarying float vAbove;\nvarying float vFold;\nvarying float vAlong;\nuniform float uTime;\nuniform float uDived;\n${DRIPS}`,
    fragmentBody: `
      float ridged = smoothstep(0.12, 0.85, vFold);
      float creased = mix(mix(0.3, 1.12, ridged), 0.85, smoothstep(0.7, 0.9, vAlong));
      material.diffuseColor *= creased * mix(vec3(1.0, 0.72, 0.68), vec3(1.0), ridged);
      material.diffuseColor *= 1.0 - 0.3 * vSqueeze;
      ${dripping}
      totalEmissiveRadiance += material.diffuseColor * vec3(0.2, 0.03, 0.02) * (0.4 + 0.6 * ridged);
      material.diffuseColor *= exp(min(0.0, vAbove) * vec3(1.6, 1.8, 4.5) * (1.0 - uDived));`,
    triplanar: 0.85,
  };
}

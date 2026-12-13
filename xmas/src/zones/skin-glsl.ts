export const SKIN_HEAD = `
varying vec2 vPolar;
varying float vRim;
uniform vec3 uSkinAt;
uniform float uSkinR;
uniform vec3 uFace;
uniform vec3 uHands[2];
uniform float uTorn;
uniform float uSkinTime;
varying vec2 vSkin;
varying float vThin;
varying float vEdge;
float tent(vec2 at, vec3 by, float wide) {
  vec2 d = at - by.xy;
  return by.z * exp(-dot(d, d) / (2.0 * wide * wide));
}
float blend(float a, float b) {
  return 0.5 * (a + b + sqrt((a - b) * (a - b) + 0.004 * min(1.0, 8.0 * max(a, b))));
}
float ragged(float a) {
  return 1.0 + 0.22 * sin(a * 2.0 + 0.7) + 0.13 * sin(a * 5.0 + 2.1) + 0.04 * sin(a * 11.0);
}
vec3 skinAt(float a, float ring) {
  float hole = uTorn * uSkinR * 0.74 * min(1.0, ragged(a) * mix(0.9, 1.15, uTorn));
  float r = mix(hole, uSkinR, ring);
  vec2 at = vec2(sin(a), cos(a)) * r;
  float rim = smoothstep(0.55, 1.0, r / uSkinR);
  float free = 1.0 - rim;
  float push = blend(tent(at, uFace, 0.17), blend(tent(at, uHands[0], 0.11), tent(at, uHands[1], 0.11)));
  push *= free * (1.0 - smoothstep(0.35, 1.0, uTorn));
  float breath = 0.012 * sin(uSkinTime * 1.7 + r * 9.0) * free;
  float flap = uTorn * (1.0 - ring) * (0.09 + 0.05 * sin(a * 5.0 + 1.3) + 0.015 * sin(uSkinTime * 5.0 + a * 4.0));
  return uSkinAt + vec3(at, 0.07 * rim * rim + breath - push - flap);
}
vec3 skinNormal(vec2 polar, vec3 here) {
  vec3 du = skinAt(polar.x + 0.02, polar.y) - here;
  vec3 dv = skinAt(polar.x, polar.y + 0.02) - here;
  return normalize(cross(du, dv) + vec3(0.0, 0.0, 1e-6));
}`;

export const SKIN_SHAPE = `
vec3 here = skinAt(position.x, position.y);
vec3 dv = skinAt(position.x, position.y + 0.02) - here;
vec3 objectNormal = skinNormal(position.xy, here);
vPolar = position.xy;
float rest = uSkinR * 0.02;
vRim = smoothstep(0.35, 0.7, length(here.xy - uSkinAt.xy) / uSkinR);
vSkin = vec2(sin(position.x), cos(position.x)) * position.y * uSkinR;
vThin = smoothstep(1.0, 2.6, length(dv) / rest);
vEdge = uTorn * (1.0 - smoothstep(0.0, 0.12, position.y));`;

export const SKIN_COLOR = `#include <color_fragment>
float hash1 = sin(vSkin.x * 31.0 + 4.0 * sin(vSkin.y * 13.0 + 1.0)) * sin(vSkin.y * 27.0 + 3.0 * sin(vSkin.x * 17.0));
float vein = smoothstep(0.1, 0.0, abs(sin(vSkin.x * 14.0 + 2.6 * sin(vSkin.y * 9.0 + 0.8)) * 0.7 + 0.3 * sin(vSkin.y * 23.0 + 2.0 * sin(vSkin.x * 11.0))));
float hair = smoothstep(0.07, 0.0, abs(sin(vSkin.y * 33.0 + 3.0 * sin(vSkin.x * 21.0 + 2.0))));
diffuseColor.rgb = mix(vec3(0.42, 0.12, 0.11), vec3(0.5, 0.19, 0.16), 0.5 + 0.5 * hash1);
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.26, 0.02, 0.04), 0.75 * vein + 0.35 * hair);
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.42, 0.03, 0.04), vEdge);
diffuseColor.a = mix(0.94, 0.5, vThin) + 0.3 * vein;
diffuseColor.a = min(1.0, max(diffuseColor.a, max(vEdge, vRim)));
vec3 behind = vec3(0.3, 0.02, 0.016) * (0.45 + 0.75 * vThin) * (1.0 + 0.5 * uBeat) * (1.0 - 0.7 * vein) * (1.0 - vEdge);`;

export const SKIN_NORMAL = `#include <normal_fragment_begin>
normal = normalize((viewMatrix * vec4(skinNormal(vPolar, skinAt(vPolar.x, vPolar.y)), 0.0)).xyz) * faceDirection;
nonPerturbedNormal = normal;`;

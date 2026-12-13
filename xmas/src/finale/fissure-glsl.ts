import { GRIT } from "./grit-glsl";

export const VERTEX = `
#include <common>
attribute vec2 aKind;
varying vec3 vLight;
varying vec3 vOwn;
varying vec2 vKind;
varying float vFar;
void main() {
  #include <begin_vertex>
  vLight = color;
  vOwn = position;
  vKind = aKind;
  #include <project_vertex>
  vFar = length(mvPosition.xyz);
}`;

export const FRAGMENT = `
varying vec3 vLight;
varying vec3 vOwn;
varying vec2 vKind;
varying float vFar;
uniform vec3 night;
${GRIT}
void main() {
  float broad = gritNoise(vOwn * 1.3);
  float fine = gritNoise(vOwn * 17.0) * 0.6 + gritNoise(vOwn * 53.0) * 0.4;
  float grain = mix(0.93 + 0.14 * broad, 0.35 + 0.5 * broad + 0.75 * fine, vKind.x);
  vec3 color = vLight * mix(grain, 1.0, vKind.y);
  color = mix(color, night, 0.72 * smoothstep(9.0, 44.0, vFar) * (1.0 - 0.7 * vKind.y));
  gl_FragColor = vec4(color, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

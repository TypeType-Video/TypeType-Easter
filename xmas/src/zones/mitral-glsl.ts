export const ANNULUS = 0.78;

export const GLSL = `
uniform float uOpen;
uniform vec3 uValve;
uniform float uTime;
attribute vec3 aLeaf;
vec3 leafAt(float u, float v, float side) {
  float phi = side > 0.0 ? (u - 0.5) * 3.1416 : 3.1416 + (u - 0.5) * 3.1416;
  float reach = side > 0.0 ? 1.15 : 0.8;
  float scallop = side > 0.0 ? 1.0 : 0.82 + 0.18 * abs(sin(u * 3.0 * 3.1416));
  float vv = v * scallop;
  vec2 rim = vec2(sin(phi), cos(phi)) * ${ANNULUS.toFixed(2)};
  float across = rim.x / ${ANNULUS.toFixed(2)};
  float line = -0.32 * ${ANNULUS.toFixed(2)} * cos(across * 1.5708);
  float cleft = side > 0.0 ? 0.0 : exp(-pow((fract(u * 3.0 + 0.5) - 0.5) / 0.06, 2.0)) * step(0.1, u) * step(u, 0.9);
  float folds = (0.016 * sin(u * 42.0 + sin(vv * 7.0) * 1.5) + 0.008 * sin(vv * 31.0 + u * 9.0)) * smoothstep(0.15, 0.6, vv);
  float ridge = 0.05 * smoothstep(0.82, 1.0, vv);
  vec3 shut = vec3(rim.x * (1.0 - 0.06 * vv), mix(rim.y, line, vv), 0.16 * sin(3.1416 * min(1.0, vv * 1.1)) * cos(phi * 0.5 * side) + folds + ridge - 0.05 * cleft * vv);
  float billow = 0.05 * sin(uTime * 7.0 + u * 6.0) * vv * uOpen;
  vec3 open = vec3(rim * (1.0 - 0.2 * vv + billow), -reach * vv);
  float k = smoothstep(0.0, 1.0, uOpen);
  return uValve + mix(shut, open, k);
}
`;

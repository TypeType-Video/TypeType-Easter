export const JUNCTIONS = `
vec2 cellHash(vec2 p) {
  return fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)))) * 43758.5453);
}
vec2 junction(vec2 q, float around) {
  vec2 i = floor(q);
  vec2 f = fract(q);
  float d1 = 8.0;
  float d2 = 8.0;
  float tone = 0.0;
  for (int y = -1; y <= 1; y++) {
    for (int x = -1; x <= 1; x++) {
      vec2 g = vec2(float(x), float(y));
      vec2 id = vec2(mod(i.x + g.x, around), i.y + g.y);
      vec2 h = cellHash(id);
      vec2 r = g + 0.15 + 0.7 * h - f;
      float d = dot(r, r);
      if (d < d1) {
        d2 = d1;
        d1 = d;
        tone = h.y;
      } else if (d < d2) {
        d2 = d;
      }
    }
  }
  return vec2(sqrt(d2) - sqrt(d1), tone);
}
`;

export const SHUTTING = `
uniform float uShut;
uniform vec4 uCore;
uniform vec2 uSpan;
vec3 shrunk(vec3 at, float z) {
  float t = clamp((uSpan.x - z) / (uSpan.x - uSpan.y), 0.0, 1.0);
  vec2 core = mix(uCore.xy, uCore.zw, t * t * (3.0 - 2.0 * t));
  vec2 arm = at.xy - core;
  return vec3(core + arm * (1.0 - 0.3 * uShut) - vec2(0.0, 2.9 * uShut), at.z);
}`;

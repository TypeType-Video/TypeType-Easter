const GRAIN = `
varying vec2 vUv;
uniform float uSeed;
vec2 turf(vec2 p) { vec3 q = fract(vec3(p.xyx + uSeed) * vec3(0.1031, 0.1030, 0.0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
float grain(vec2 uv, float per) {
  vec2 p = uv * per, i = floor(p), f = fract(p);
  f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  float a = turf(mod(i, per)).x, b = turf(mod(i + vec2(1.0, 0.0), per)).x, c = turf(mod(i + vec2(0.0, 1.0), per)).x, d = turf(mod(i + 1.0, per)).x;
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}
float layers(vec2 uv, float per) { return 0.5 * grain(uv, per) + 0.28 * grain(uv, per * 2.0) + 0.14 * grain(uv, per * 4.0) + 0.08 * grain(uv, per * 8.0); }`;

export const RELIEF = `${GRAIN}
vec3 tiles(vec2 uv, float per) {
  vec2 p = uv * per, i = floor(p), f = fract(p), near = vec2(8.0);
  float who = 0.0;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 c = vec2(float(x), float(y)), r = turf(mod(i + c, per));
    vec2 d = c + 0.12 + 0.76 * r - f;
    float q = dot(d, d);
    if (q < near.x) { near = vec2(q, near.x); who = r.y; } else near.y = min(near.y, q);
  }
  return vec3(sqrt(near.x), sqrt(near.y) - sqrt(near.x), who);
}
vec2 bent(vec2 uv, float per, float by) { return uv + by * (vec2(layers(uv + 0.37, per), layers(uv.yx + 0.71, per)) - 0.5); }
float net(vec2 uv, float per, float thin) {
  vec2 e = tiles(bent(uv, 10.0, 0.09), per).yz;
  return (1.0 - smoothstep(0.0, thin * (0.5 + e.y), e.x)) * smoothstep(0.34, 0.62, layers(uv + 0.13, 5.0));
}
vec3 relief(vec2 uv) {
  vec3 big = tiles(bent(uv, 6.0, 0.17), 11.0), small = tiles(bent(uv, 14.0, 0.05), 46.0);
  float pad = smoothstep(-0.12, 0.6, big.y), bead = smoothstep(-0.15, 0.6, small.y);
  float pit = (1.0 - smoothstep(0.1, 0.26, small.x)) * step(0.45, small.z);
  float tall = 0.5 * pad + 0.13 * bead - 0.1 * pit + 1.1 * layers(uv, 4.0) + 0.3 * layers(uv + 0.5, 16.0);
  return vec3(tall, pad, bead * (1.0 - 0.6 * pit));
}
void main() {
  gl_FragColor = vec4(relief(vUv), max(net(vUv, 5.0, 0.07), 0.6 * net(vUv + 0.5, 11.0, 0.08)));
}`;

export const FINE = `${GRAIN}
vec3 tiles(vec2 uv, float per) {
  vec2 p = uv * per, i = floor(p), f = fract(p), near = vec2(8.0);
  float who = 0.0;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 c = vec2(float(x), float(y)), r = turf(mod(i + c, per));
    vec2 d = c + 0.12 + 0.76 * r - f;
    float q = dot(d, d);
    if (q < near.x) { near = vec2(q, near.x); who = r.y; } else near.y = min(near.y, q);
  }
  return vec3(sqrt(near.x), sqrt(near.y) - sqrt(near.x), who);
}
vec2 bent(vec2 uv, float per, float by) { return uv + by * (vec2(layers(uv + 0.37, per), layers(uv.yx + 0.71, per)) - 0.5); }
float net(vec2 uv, float per, float thin) {
  vec2 e = tiles(bent(uv, 10.0, 0.09), per).yz;
  return (1.0 - smoothstep(0.0, thin * (0.5 + e.y), e.x)) * smoothstep(0.34, 0.62, layers(uv + 0.13, 5.0));
}
void main() { gl_FragColor = vec4(net(vUv + 0.23, 27.0, 0.11)); }`;

const WALL = `${GRAIN}
uniform sampler2D uRelief, uFine;
vec4 here() { return texelFetch(uRelief, ivec2(gl_FragCoord.xy), 0); }`;

export const COLOUR = `${WALL}
uniform vec3 uHigh, uLow, uVessel;
void main() {
  vec4 at = here();
  float fine = texelFetch(uFine, ivec2(gl_FragCoord.xy), 0).x, big = layers(vUv + 0.61, 3.0);
  float lit = clamp(0.36 + 0.3 * at.y + 0.1 * at.z + 1.5 * (big - 0.5) + 0.7 * (layers(vUv + 0.83, 9.0) - 0.5), 0.0, 1.0);
  vec3 c = mix(uLow, uHigh, lit);
  c *= mix(vec3(1.0), vec3(1.08, 0.88, 0.86), grain(vUv + 0.4, 24.0));
  c = mix(c, uVessel * 0.5, 0.75 * at.w);
  c = mix(c, uVessel, 0.6 * fine);
  gl_FragColor = vec4(c, 1.0);
}`;

export const SLOPE = `${WALL}
float tall(ivec2 by) {
  ivec2 size = textureSize(uRelief, 0);
  vec4 at = texelFetch(uRelief, (ivec2(gl_FragCoord.xy) + by) % size, 0);
  return at.x + 0.16 * at.w;
}
void main() {
  float here = tall(ivec2(0)), right = tall(ivec2(1, 0)), above = tall(ivec2(0, 1));
  gl_FragColor = vec4(normalize(vec3(-(right - here) * 14.0, -(above - here) * 14.0, 1.0)) * 0.5 + 0.5, 1.0);
}`;

export const SHEEN = `${WALL}
void main() {
  vec4 at = here();
  float wet = smoothstep(0.35, 0.7, layers(vUv + 0.29, 6.0));
  gl_FragColor = vec4(0.35 + 0.65 * wet, mix(0.52, 0.3, at.y) + 0.1 * (1.0 - wet), at.x * 0.6, 1.0);
}`;

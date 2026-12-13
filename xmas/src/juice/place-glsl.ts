import { ACROSS, ALONG } from "./grid";

export const PLACE = `
uniform highp sampler2D uJuice;
uniform highp sampler2D uShore;
uniform vec4 uPool;
const vec2 JUICE_TEXEL = vec2(${(1 / ACROSS).toFixed(6)}, ${(1 / ALONG).toFixed(6)});
vec4 shoreAt(float v) { return texture2D(uShore, vec2(v, 0.25)); }
vec4 bowlAt(float v) { return texture2D(uShore, vec2(v, 0.75)); }
float juiceDepth(float x, float y, float v) {
  vec4 bowl = bowlAt(v);
  float off = x - bowl.x;
  return max(0.0, y - uPool.z - bowl.y + sqrt(max(0.0, bowl.z * bowl.z - off * off)));
}
float climb(float toShore) { return 0.05 * exp(-max(0.0, toShore) / 0.055); }
float juiceLevel(vec2 at) {
  float v = (uPool.x - at.y) / uPool.y;
  vec4 shore = shoreAt(v);
  float s = (at.x - shore.x) / shore.y;
  return uPool.z + texture2D(uJuice, vec2(s, v)).r;
}`;

export const NOISE = `
float hash1(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec2 hash2(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
float soft(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  return mix(mix(hash1(i), hash1(i + vec2(1.0, 0.0)), f.x), mix(hash1(i + vec2(0.0, 1.0)), hash1(i + vec2(1.0, 1.0)), f.x), f.y);
}`;

export const SCUM = `
vec2 froth(vec2 p, float share, float now) {
  vec2 cell = floor(p), best = vec2(0.0);
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 c = cell + vec2(float(x), float(y));
    vec2 r = hash2(c);
    float life = fract(now * (0.03 + 0.05 * r.x) + r.y);
    float size = 0.5 * (0.35 + 0.65 * hash1(c + 7.7)) * smoothstep(0.0, 0.35, life) * step(life, 0.97) * step(hash1(c + 3.1), share);
    float d = length(p - c - 0.2 - 0.6 * r);
    if (d < size) { float dome = sqrt(size * size - d * d); if (dome > best.x) best = vec2(dome, smoothstep(0.55, 1.0, d / size)); }
  }
  return best;
}
float slime(vec2 p, float now) {
  vec2 w = p + 0.55 * vec2(soft(p * 1.3 + now * 0.02), soft(p.yx * 1.1 - now * 0.017 + 9.0));
  float wide = soft(w * vec2(2.1, 1.2)), cord = 1.0 - abs(2.0 * soft(w * vec2(5.5, 2.3) + 4.0) - 1.0);
  return smoothstep(0.72, 0.98, cord) * smoothstep(0.3, 0.7, wide);
}`;

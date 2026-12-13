import { PLACE } from "./place-glsl";

export const BEAM = `
uniform float uLamp;
uniform vec3 uEye;
uniform vec3 uAim;
const vec3 THICK = vec3(0.62, 0.8, 2.1);
float lampAt(vec3 from, float far) {
  float cone = smoothstep(0.42, 0.99, dot(from / max(far, 1e-3), uAim));
  return uLamp * (0.05 + 0.95 * cone * cone) / (0.16 + far * far);
}`;

export const DEEP_VERTEX = `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

const STEPS = 28;

export const DEEP_FRAGMENT = `
precision highp sampler3D;
${PLACE}
${BEAM}
uniform sampler2D uScene;
uniform highp sampler2D uDepth;
uniform sampler3D uField;
uniform mat4 uBack;
varying vec2 vUv;
vec3 worldAt(vec2 uv, float depth) { vec4 at = uBack * vec4(vec3(uv, depth) * 2.0 - 1.0, 1.0); return at.xyz / at.w; }
float grain(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
float murkAt(vec3 p) {
  float now = uPool.w;
  vec3 swirl = texture(uField, p * 0.11 + vec3(0.0, now * 0.004, now * 0.006)).rgb - 0.5;
  vec3 q = p + 1.1 * swirl;
  float cloud = texture(uField, q * 0.34 + vec3(now * 0.007, 0.0, 0.0)).r;
  float cord = 1.0 - abs(2.0 * texture(uField, q * vec3(0.5, 0.23, 0.5) + 0.3).g - 1.0);
  float thread = 1.0 - abs(2.0 * texture(uField, q * vec3(1.3, 0.5, 1.3) + 0.7).b - 1.0);
  return 0.2 + 1.5 * smoothstep(0.36, 0.72, cloud) + 3.4 * smoothstep(0.9, 1.0, cord) * smoothstep(0.35, 0.6, cloud) + 2.2 * smoothstep(0.93, 1.0, thread);
}
void main() {
  vec3 ray = normalize(worldAt(vUv, 0.5) - uEye);
  vec3 lens = uEye + ray * 0.07;
  float sunk = juiceLevel(lens.xz) - lens.y;
  float under = smoothstep(-0.0015, 0.0015, sunk);
  vec3 seen = texture2D(uScene, vUv).rgb;
  if (under > 0.0) {
    vec2 sway = texture(uField, ray * 0.45 + vec3(0.0, uPool.w * 0.02, 0.0)).rg + 0.4 * texture(uField, ray * 1.3 - uPool.w * 0.015).gb - 0.7;
    vec2 uv = clamp(vUv + 0.03 * sway, 0.001, 0.999);
    float far = min(distance(worldAt(uv, texture2D(uDepth, uv).r), uEye), 7.0);
    vec2 haze = 0.0011 * min(far, 3.0) * vec2(0.5625, 1.0);
    vec3 behind = 0.2 * (texture2D(uScene, uv).rgb + texture2D(uScene, uv + haze).rgb + texture2D(uScene, uv - haze).rgb + texture2D(uScene, uv + haze * vec2(1.0, -1.0)).rgb + texture2D(uScene, uv - haze * vec2(1.0, -1.0)).rgb);
    float jitter = grain(gl_FragCoord.xy), path = 0.0, past = 0.0;
    vec3 glow = vec3(0.0);
    for (int i = 0; i < ${STEPS}; i++) {
      float u = (float(i) + jitter) / ${STEPS.toFixed(1)}, t = far * u * u;
      float thick = murkAt(uEye + ray * t), span = 2.0 * far * u / ${STEPS.toFixed(1)};
      path += thick * span;
      glow += exp(-THICK * (0.45 * path + 1.0 * t)) * thick * lampAt(ray * t, t) * span;
      past = t;
    }
    vec3 veil = glow * vec3(0.027, 0.0182, 0.0038) + vec3(0.0035, 0.0017, 0.0003) * (1.0 - exp(-path));
    vec3 deep = behind * exp(-THICK * (0.35 * path + 0.55 * far)) * 1.05 + veil;
    float rim = exp(-abs(sunk) / 0.004);
    seen = mix(seen, deep * (1.0 - 0.55 * rim), under);
  }
  gl_FragColor = vec4(seen, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export const OVER = `
${BEAM}
uniform highp sampler2D uDepth;
uniform vec2 uScreen;
uniform vec2 uRange;
float uncovered(float own) {
  float z = 2.0 * texture2D(uDepth, gl_FragCoord.xy / uScreen).r - 1.0;
  float there = 2.0 * uRange.x * uRange.y / (uRange.y + uRange.x - z * (uRange.y - uRange.x));
  return smoothstep(0.0, 0.015, there - own);
}`;

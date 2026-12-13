import { STOREY } from "./drag-time";

const COMMON = `
uniform sampler2D uWorld, uWorldZ, uBody, uBodyZ, uArms, uArmsZ;
uniform mat4 uUnproject;
uniform vec3 uEye;
uniform vec2 uLow; uniform vec3 uChest;
uniform float uTime, uCrumble, uRing, uBeat;

vec3 aces(vec3 color) {
  mat3 into = mat3(0.59719, 0.07600, 0.02840, 0.35458, 0.90834, 0.13383, 0.04823, 0.01566, 0.83777);
  mat3 back = mat3(1.60475, -0.10208, -0.00327, -0.53108, 1.10813, -0.07276, -0.07367, -0.00605, 1.07602);
  color = into * (color / 0.6);
  vec3 a = color * (color + 0.0245786) - 0.000090537;
  vec3 b = color * (0.983729 * color + 0.4329510) + 0.238081;
  return clamp(back * (a / b), 0.0, 1.0);
}
vec3 toScreen(vec3 c) { return mix(c * 12.92, 1.055 * pow(max(c, 0.0), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }
vec3 toLinear(vec3 c) { return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(0.04045, c)); }
float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
const float BAYER[16] = float[16](0.0, 8.0, 2.0, 10.0, 12.0, 4.0, 14.0, 6.0, 3.0, 11.0, 1.0, 9.0, 15.0, 7.0, 13.0, 5.0);
float bayer(vec2 p) { ivec2 q = ivec2(mod(p, 4.0)); return BAYER[q.x + q.y * 4] / 16.0 - 0.5; }
vec3 place(sampler2D z, ivec2 p) {
  vec4 q = uUnproject * vec4(((vec2(p) - 0.5) / uLow) * 2.0 - 1.0, texelFetch(z, p, 0).r * 2.0 - 1.0, 1.0);
  return q.xyz / q.w;
}
float away(sampler2D z, ivec2 p) { return distance(place(z, p), uEye); }
vec3 facing(sampler2D z, ivec2 p) {
  vec3 o = place(z, p);
  vec3 r = place(z, p + ivec2(1, 0)) - o, l = o - place(z, p - ivec2(1, 0));
  vec3 u = place(z, p + ivec2(0, 1)) - o, d = o - place(z, p - ivec2(0, 1));
  return normalize(cross(dot(r, r) < dot(l, l) ? r : l, dot(u, u) < dot(d, d) ? u : d));
}
float line(sampler2D z, ivec2 p, float deep) {
  float here = away(z, p);
  vec3 n = facing(z, p);
  float e = 0.0;
  for (int i = 0; i < 4; i++) {
    ivec2 o = i == 0 ? ivec2(1, 0) : i == 1 ? ivec2(0, -1) : i == 2 ? ivec2(-1, 0) : ivec2(0, 1);
    float there = away(z, p + o);
    if (there - here > deep) e = 1.0;
    if (i < 2 && abs(there - here) < deep && dot(facing(z, p + o), n) < 0.72) e = 1.0;
  }
  return e;
}
float outline(sampler2D s, ivec2 p) {
  return 1.0 - min(min(texelFetch(s, p + ivec2(1, 0), 0).a, texelFetch(s, p - ivec2(1, 0), 0).a),
    min(texelFetch(s, p + ivec2(0, 1), 0).a, texelFetch(s, p - ivec2(0, 1), 0).a));
}
float levelOf(float y) { return y > 0.5 ? 0.0 : clamp(ceil(-(y + 0.18) / ${STOREY.toFixed(3)}), 0.0, 5.0); }
`;

function closest(name: string, list: string, count: number): string {
  return `vec3 ${name}(vec3 c) {
  vec3 best = ${list}[0];
  float far = 1e9;
  for (int i = 0; i < ${count}; i++) {
    vec3 d = (${list}[i] - c) * vec3(0.8, 1.0, 0.6);
    float e = dot(d, d);
    if (e < far) { far = e; best = ${list}[i]; }
  }
  return best;
}
`;
}

const MAIN = `
vec3 ramp(float l, vec3 a, vec3 b, vec3 c, vec3 d) { return l < 0.2 ? a : l < 0.42 ? b : l < 0.68 ? c : d; }

vec4 grains(ivec2 p) {
  for (int n = 0; n < 46; n++) {
    ivec2 from = p - ivec2(int(3.0 * sin(float(n) * 0.35 + float(p.x))), n);
    if (from.y < 1 || texelFetch(uBody, from, 0).a < 0.5) continue;
    float seed = hash(vec2(from));
    float age = distance(place(uBodyZ, from), uChest) - uCrumble + 0.16 * seed;
    if (age <= 0.0 || seed < 0.45) continue;
    float risen = age * (60.0 + 190.0 * seed);
    if (abs(risen - float(n)) < 0.9) return vec4(1.0);
  }
  return vec4(0.0);
}

void main() {
  ivec2 p = ivec2(gl_FragCoord.xy);
  float dw = away(uWorldZ, p);
  bool isBody = texelFetch(uBody, p, 0).a > 0.5;
  bool isArm = texelFetch(uArms, p, 0).a > 0.5;
  float loose = 0.0;
  if (isBody && uCrumble < 3.0) {
    float worn = distance(place(uBodyZ, p), uChest) + 0.16 * hash(vec2(p)) - uCrumble;
    if (worn > 0.0) isBody = false;
    else if (worn > -0.05) loose = 1.0;
  }
  float db = isBody ? away(uBodyZ, p) : 1e6;
  float da = isArm ? away(uArmsZ, p) : 1e6;
  bool arm = da < min(dw, db);
  bool body = !arm && db < dw;
  vec3 at = arm ? place(uArmsZ, p) : body ? place(uBodyZ, p) : place(uWorldZ, p);
  vec3 light = arm ? texelFetch(uArms, p, 0).rgb : body ? texelFetch(uBody, p, 0).rgb : texelFetch(uWorld, p, 0).rgb;
  vec3 c = toScreen(aces(light));
  float l = dot(c, vec3(0.3, 0.59, 0.11));
  bool sky = !arm && !body && (dw > 90.0 || (at.z < -2.65 && min(at.y, uEye.y + 2.0) < 0.0));
  float level = sky ? (uEye.y < -2.0 ? 5.0 : 0.0) : levelOf(at.y);
  float rim = body ? outline(uBody, p) : arm ? outline(uArms, p) : 0.0;
  vec3 r;
  if (level < 1.5) {
    float nearer = min(min(away(uWorldZ, p + ivec2(1, 0)), away(uWorldZ, p - ivec2(1, 0))),
      min(away(uWorldZ, p + ivec2(0, 1)), away(uWorldZ, p - ivec2(0, 1))));
    float edge = body || arm ? rim : max(step(0.6 + dw * 0.08, dw - nearer), level > 0.5 ? line(uWorldZ, p, 0.2) : 0.0);
    r = mix(nearFull(clamp(c + bayer(vec2(p)) * 0.03, 0.0, 1.0)), uFull[0], edge * (level > 0.5 || arm ? 1.0 : body ? 0.0 : 1.0));
  } else if (level < 2.5) {
    float edge = body || arm ? rim : line(uWorldZ, p, 0.12);
    r = mix(nearFew(clamp(c * 1.04, 0.0, 1.0)), uFew[0], edge);
  } else if (level < 3.5) {
    float ring = 0.0;
    if (!body && !arm) {
      float d = distance(at.xy, uChest.xy);
      ring = uBeat * step(abs(d - uRing), 0.16) + 0.5 * uBeat * step(abs(d - uRing + 0.55), 0.1);
    }
    vec3 ink = vec3(0.03, 0.005, 0.02);
    if (body) r = ramp(l, vec3(0.24, 0.03, 0.08), vec3(0.68, 0.12, 0.23), vec3(0.96, 0.62, 0.55), vec3(1.0, 0.95, 0.9));
    else if (arm) r = ramp(l * 1.1, ink, vec3(0.42, 0.05, 0.12), vec3(0.83, 0.2, 0.24), vec3(1.0, 0.82, 0.74));
    else r = ramp(l + ring * 0.3, ink, vec3(0.16, 0.03, 0.07), vec3(0.33, 0.05, 0.11), vec3(0.6, 0.09, 0.17));
    r = mix(r, ink, body || arm ? rim : line(uWorldZ, p, 0.1));
  } else {
    float e = body ? max(rim, line(uBodyZ, p, 0.09)) : arm ? max(rim, line(uArmsZ, p, 0.07)) : line(uWorldZ, p, 0.045) * 0.58;
    r = vec3(sky ? 0.0 : e);
  }
  if (sky && uEye.y < -15.0) {
    vec2 cell = vec2(float(p.x), floor((float(p.y) - uTime * 260.0) / 9.0));
    if (hash(cell) > 0.9992) r = vec3(0.45);
  }
  if (loose > 0.5) r = vec3(1.0);
  if (uCrumble < 3.0 && !body) r = mix(r, vec3(1.0), grains(p).r);
  gl_FragColor = vec4(toLinear(r), 1.0);
}`;

export function inkShader(full: number, few: number): string {
  return `${COMMON}
uniform vec3 uFull[${full}];
uniform vec3 uFew[${few}];
${closest("nearFull", "uFull", full)}${closest("nearFew", "uFew", few)}${MAIN}`;
}

export const SHOW_FRAGMENT = `
uniform sampler2D uInked, uHud, uTalk;
uniform vec2 uLow, uWide, uShift, uHudLow, uHudSize, uDrop;
uniform vec4 uBubble;
uniform vec3 uPill;
varying vec2 vUv;

void main() {
  vec2 texel = floor(vUv * uLow + uShift) + 1.0;
  vec3 c = texture2D(uInked, (texel + 0.5) / uWide).rgb;
  vec2 spot = vec2(vUv.x, 1.0 - vUv.y) * uLow;
  vec2 d = floor(spot) - floor(uPill.xy);
  float s = uPill.z;
  if (s > 0.0) {
    vec2 half_ = floor(vec2(3.0, 2.5) * s + 0.5);
    if (abs(d.x + 0.5) < half_.x + 1.0 && abs(d.y + 0.5) < half_.y + 1.0) c = vec3(0.0);
    if (abs(d.x + 0.5) < half_.x && abs(d.y + 0.5) < half_.y) c = d.x < 0.0 ? vec3(0.76, 0.044, 0.102) : vec3(1.0);
  }
  vec2 h = vUv;
  h.y += vUv.x < 0.5 ? uDrop.x : uDrop.y;
  if (h.y < 1.0 && h.y > 0.0) {
    vec4 hud = texture2D(uHud, (floor(h * uHudLow) + 0.5) / uHudSize);
    c = mix(c, hud.rgb, step(0.5, hud.a));
  }
  vec2 t = (spot - uBubble.xy) / uBubble.zw;
  if (t.x > 0.0 && t.x < 1.0 && t.y > 0.0 && t.y < 1.0) {
    vec4 talk = texture2D(uTalk, vec2(t.x, 1.0 - t.y));
    c = mix(c, talk.rgb, step(0.5, talk.a));
  }
  gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
}`;

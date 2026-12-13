import * as THREE from "three";

const ROOF_PALETTE = [
  0x010327, 0x040d3b, 0x0b0d30, 0x09144a, 0x121c43, 0x2f1737, 0x131e56, 0x53253d, 0x273169,
  0x36334f, 0xa71d3b, 0x6d3647, 0x33427f, 0x4e455a, 0xae2b45, 0x44577f, 0x8e4a47, 0x70546d,
  0x405fa3, 0xc65047, 0x556a94, 0x3f74cc, 0x5c78ad, 0x827589, 0xa66f5f, 0x6a7fa1, 0xef6e45,
  0x7793ba, 0xbd8b71, 0xaa967b, 0xc39a5b, 0xeb9960, 0xdba996, 0x91bdc9, 0xf8bb6e, 0xbed4e7,
  0xfdf3a9, 0xe9f1fa, 0xfdfdfb, 0x1d4d44, 0x2f7f6a, 0x5fb39a, 0x8a1420, 0xd8343c, 0x3a2418,
  0x6b4a32, 0x15151c, 0x2a2a36,
];

export function paletteColors(list: readonly number[] = ROOF_PALETTE): THREE.Vector3[] {
  const color = new THREE.Color();
  return list.map((hex) => {
    color.setHex(hex, THREE.LinearSRGBColorSpace);
    return new THREE.Vector3(color.r, color.g, color.b);
  });
}

export const LENS_VERTEX =
  "varying vec2 vUv;\nvoid main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }";

export function inkFragment(colors: number): string {
  return `
uniform sampler2D uImage;
uniform sampler2D uDepth;
uniform vec2 uWide;
uniform float uAmount;
uniform float uNear;
uniform float uFar;
uniform float uInk;
uniform float uDither;
uniform vec3 uPalette[${colors}];

vec3 aces(vec3 color) {
  mat3 into = mat3(0.59719, 0.07600, 0.02840, 0.35458, 0.90834, 0.13383, 0.04823, 0.01566, 0.83777);
  mat3 back = mat3(1.60475, -0.10208, -0.00327, -0.53108, 1.10813, -0.07276, -0.07367, -0.00605, 1.07602);
  color = into * (color / 0.6);
  vec3 a = color * (color + 0.0245786) - 0.000090537;
  vec3 b = color * (0.983729 * color + 0.4329510) + 0.238081;
  return clamp(back * (a / b), 0.0, 1.0);
}

vec3 toScreen(vec3 c) {
  return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
}

vec3 toLinear(vec3 c) {
  return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(0.04045, c));
}

float distanceAt(vec2 texel) {
  float z = texture2D(uDepth, (texel + 0.5) / uWide).r * 2.0 - 1.0;
  return 2.0 * uNear * uFar / (uFar + uNear - z * (uFar - uNear));
}

const float BAYER[16] = float[16](0.0, 8.0, 2.0, 10.0, 12.0, 4.0, 14.0, 6.0, 3.0, 11.0, 1.0, 9.0, 15.0, 7.0, 13.0, 5.0);

float bayer(vec2 p) {
  ivec2 q = ivec2(mod(p, 4.0));
  return BAYER[q.x + q.y * 4] / 16.0 - 0.5;
}

vec3 nearest(vec3 c) {
  vec3 best = uPalette[0];
  float far = 1e9;
  for (int i = 0; i < ${colors}; i++) {
    vec3 d = (uPalette[i] - c) * vec3(0.8, 1.0, 0.6);
    float e = dot(d, d);
    if (e < far) { far = e; best = uPalette[i]; }
  }
  return best;
}

void main() {
  vec2 texel = floor(gl_FragCoord.xy);
  vec3 c = toScreen(aces(texture2D(uImage, (texel + 0.5) / uWide).rgb));
  float here = distanceAt(texel);
  float closest = min(min(distanceAt(texel + vec2(1.0, 0.0)), distanceAt(texel - vec2(1.0, 0.0))),
    min(distanceAt(texel + vec2(0.0, 1.0)), distanceAt(texel - vec2(0.0, 1.0))));
  float edge = step(0.6 + here * 0.08, here - closest) * uInk * uAmount;
  c = mix(c, nearest(clamp(c + bayer(texel) * uDither, 0.0, 1.0)), uAmount);
  gl_FragColor = vec4(toLinear(mix(c, uPalette[0], edge)), 1.0);
}`;
}

export const LENS_FRAGMENT = `
uniform sampler2D uInked;
uniform sampler2D uHud;
uniform vec2 uLow;
uniform vec2 uWide;
uniform vec2 uShift;
uniform vec2 uHudLow;
uniform vec2 uHudSize;
uniform float uAmount;
varying vec2 vUv;

void main() {
  vec2 texel = floor(vUv * uLow + uShift) + 1.0;
  vec3 c = texture2D(uInked, (texel + 0.5) / uWide).rgb;
  vec4 hud = texture2D(uHud, (floor(vUv * uHudLow) + 0.5) / uHudSize);
  c = mix(c, hud.rgb, step(0.5, hud.a) * smoothstep(0.6, 1.0, uAmount));
  gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
}`;

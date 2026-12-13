export const LENS_FRAGMENT = `
uniform sampler2D uImage, uAsleep;
uniform vec2 uSun;
uniform float uShafts, uRush, uHurt, uTime, uWhite, uFrom;
uniform vec3 uTone;
varying vec2 vUv;
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233)) + uTime) * 43758.5453); }
vec3 rushed(vec2 off, float far, float jitter) {
  float amount = uRush * far * far * 0.1;
  vec2 split = off * 0.006 * far * (1.0 + 5.0 * uHurt);
  vec3 sum = vec3(0.0);
  for (int i = 0; i < 7; i++) {
    vec2 p = vUv - off * amount * (float(i) + jitter) / 7.0;
    sum += vec3(texture2D(uImage, p - split).r, texture2D(uImage, p).g, texture2D(uImage, p + split).b);
  }
  return sum / 7.0;
}
vec3 shafts(float jitter) {
  vec3 sum = vec3(0.0);
  vec2 d = (uSun - vUv) / 18.0;
  vec2 p = vUv + d * jitter;
  float weight = 1.0;
  for (int i = 0; i < 16; i++) {
    sum += max(texture2D(uImage, p).rgb - 0.75, 0.0) * weight;
    p += d;
    weight *= 0.92;
  }
  return min(sum / 16.0, vec3(3.0)) * uShafts;
}
vec3 asleep() {
  float gone = 1.0 - uFrom;
  vec2 p = vUv - 0.5;
  float a = 1.1 * gone * gone * exp(-length(p) * 2.5);
  p = mat2(cos(a), sin(a), -sin(a), cos(a)) * p / (1.0 + 0.9 * gone * gone);
  vec3 sum = vec3(0.0);
  for (int i = 0; i < 8; i++) {
    float r = sqrt((float(i) + 0.5) / 8.0) * 0.03 * gone;
    float t = float(i) * 2.3999632;
    sum += texture2D(uAsleep, p + 0.5 + vec2(cos(t), sin(t)) * r).rgb;
  }
  return sum / 8.0;
}
void main() {
  vec2 off = vUv - 0.5;
  float far = length(off);
  float jitter = hash(vUv * 917.0);
  vec3 c = rushed(off, far, jitter);
  if (uShafts > 0.001) c += shafts(jitter);
  c *= uTone;
  c = mix(c, vec3(dot(c, vec3(0.3, 0.6, 0.1))) * vec3(1.5, 0.12, 0.08) + vec3(0.1, 0.0, 0.0), 0.65 * uHurt);
  c *= 1.0 - 0.55 * smoothstep(0.35, 0.85, far);
  c += (jitter - 0.5) * 0.012;
  c = mix(c, vec3(1.25, 1.2, 1.12), uWhite);
  gl_FragColor = vec4(max(c, 0.0), 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  if (uFrom > 0.0) {
    vec3 old = asleep();
    float bright = dot(old, vec3(0.2126, 0.7152, 0.0722));
    float stay = smoothstep(0.0, 1.0, uFrom * (1.6 + bright) - 0.6 * (1.0 - bright));
    gl_FragColor.rgb = mix(gl_FragColor.rgb, old, stay);
  }
}`;

export const SCREEN_FRAGMENT = `
uniform sampler2D uImage;
uniform vec2 uSize;
uniform float uBlur, uGlare, uDouble, uSaturation, uHue, uKaleido, uSegments, uFlash, uVignette, uBands, uZoom, uMist, uRed, uSwirl, uRush, uTime;
uniform float uShafts, uSunX, uSunY, uTear, uTearX, uTearY;
varying vec2 vUv;
vec3 scatter(vec2 uv, vec2 sun, vec2 other, float clear) {
  vec2 wide = vec2(uSize.x / uSize.y, 1.0);
  vec2 step_ = (uv - sun) * (0.55 / 64.0);
  vec2 p = uv - step_ * fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
  float decay = 1.0;
  vec3 sum = vec3(0.0);
  for (int i = 0; i < 64; i++) {
    p -= step_;
    sum += max(texture2D(uImage, p).rgb - 1.6, 0.0) * decay * step(clear, length((p - other) * wide));
    decay *= 0.97;
  }
  return sum / 40.0;
}
vec2 kaleido(vec2 uv) {
  vec2 p = uv - 0.5;
  p.x *= uSize.x / uSize.y;
  float a = atan(p.y, p.x);
  float r = length(p);
  float wedge = 6.2831853 / uSegments;
  a = abs(mod(a + uTime * 0.1, wedge) - wedge * 0.5);
  p = vec2(cos(a), sin(a)) * r;
  p.x *= uSize.y / uSize.x;
  return p + 0.5;
}
vec3 sampled(vec2 uv) {
  if (uBlur <= 0.0) {
    vec3 c = texture2D(uImage, uv).rgb;
    return c + max(c - 0.8, 0.0) * uGlare * 4.0;
  }
  vec3 sum = vec3(0.0);
  vec3 bright = vec3(0.0);
  for (int i = 0; i < 16; i++) {
    float f = float(i) + 0.5;
    float r = sqrt(f / 16.0) * uBlur;
    float a = f * 2.3999632;
    vec3 c = texture2D(uImage, uv + vec2(cos(a), sin(a)) * r / uSize).rgb;
    sum += c;
    bright += max(c - 0.8, 0.0);
  }
  return sum / 16.0 + bright * uGlare * 0.25;
}
vec3 hueTurn(vec3 c, float turn) {
  float a = turn * 6.2831853;
  vec3 k = vec3(0.57735);
  return c * cos(a) + cross(k, c) * sin(a) + k * dot(k, c) * (1.0 - cos(a));
}
vec2 twist(vec2 uv) {
  vec2 p = (uv - 0.5) * vec2(uSize.x / uSize.y, 1.0);
  float r = length(p);
  float a = uSwirl * exp(-r * 2.5) * (1.0 + 0.25 * sin(uTime * 1.3 - r * 9.0));
  p = mat2(cos(a), sin(a), -sin(a), cos(a)) * p;
  return p * vec2(uSize.y / uSize.x, 1.0) + 0.5;
}
void main() {
  vec2 uv = (vUv - 0.5) / uZoom + 0.5;
  if (uSwirl > 0.0) uv = twist(uv);
  uv = mix(uv, kaleido(uv), uKaleido);
  vec2 apart = vec2(uDouble, uDouble * 0.3) / uSize * (1.0 + 0.3 * sin(uTime * 0.7));
  vec3 c = uDouble > 0.0 ? mix(sampled(uv - apart), sampled(uv + apart), 0.5) : sampled(uv);
  if (uRush > 0.0) {
    vec2 d = uv - 0.5;
    float edge = smoothstep(0.12, 0.75, length(d * vec2(uSize.x / uSize.y, 1.0)));
    vec3 smear = c;
    for (int i = 1; i <= 6; i++) smear += texture2D(uImage, 0.5 + d * (1.0 - float(i) * 0.014 * uRush)).rgb;
    c = mix(c, smear / 7.0, edge * min(1.0, uRush));
  }
  if (uShafts > 0.0) c += scatter(uv, vec2(uSunX, uSunY), vec2(uTearX, uTearY), uTear > 0.0 ? 0.2 : 0.0) * uShafts * 3.0;
  if (uTear > 0.0) c += scatter(uv, vec2(uTearX, uTearY), vec2(uSunX, uSunY), 0.09) * uTear * 1.0;
  float grey = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c = max(mix(vec3(grey), c, uSaturation), 0.0);
  c = hueTurn(c, uHue);
  float lit = dot(c, vec3(0.2126, 0.7152, 0.0722));
  float deep = lit * (1.0 - 0.7 * uRed);
  c = mix(c, vec3(1.0, 0.14, 0.08) * deep / (1.0 + deep) * 1.6 + vec3(0.04, 0.0, 0.0), uRed);
  float mist = uMist * (0.75 + 0.25 * sin(uTime * 1.6 + vUv.x * 3.0));
  c = mix(c, vec3(0.82, 0.86, 0.86) * (0.4 + grey), mist * 0.7);
  vec2 off = vUv - 0.5;
  c *= 1.0 - uVignette * smoothstep(0.25, 0.8, length(off * vec2(1.0, uSize.y / uSize.x) * 1.4));
  c = mix(c, vec3(4.0), uFlash);
  float band = uBands * 0.12;
  if (vUv.y < band || vUv.y > 1.0 - band) c = vec3(0.0);
  gl_FragColor = vec4(c, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export const GRIT = `
float gritHash(vec3 p) { return fract(sin(dot(p, vec3(12.99, 78.23, 37.72))) * 43758.55); }
float gritNoise(vec3 p) {
  vec3 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(gritHash(i), gritHash(i + vec3(1, 0, 0)), f.x), mix(gritHash(i + vec3(0, 1, 0)), gritHash(i + vec3(1, 1, 0)), f.x), f.y),
    mix(mix(gritHash(i + vec3(0, 0, 1)), gritHash(i + vec3(1, 0, 1)), f.x), mix(gritHash(i + vec3(0, 1, 1)), gritHash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}
`;

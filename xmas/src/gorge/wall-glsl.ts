import { N } from "./noise";
import { FOLDS, GRIPS } from "./shape";
import { ROOM } from "./wall";

export const SHAPE = `
uniform float uFallen, uMouth, uChamber, uBeat, uTime, uCord, uOpen; uniform vec2 uVoice; uniform vec4 uFold[${FOLDS}]; uniform vec4 uBlast[4]; uniform vec4 uGrip[${GRIPS}]; uniform highp sampler2D uNoise;
float texel(float x, float y) { return texelFetch(uNoise, ivec2(int(x), int(mod(y, ${N}.0))), 0).r; }
float vnoise(vec2 p, float per) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); float x0 = mod(i.x, per), x1 = mod(i.x + 1.0, per); return mix(mix(texel(x0, i.y), texel(x1, i.y), f.x), mix(texel(x0, i.y + 1.0), texel(x1, i.y + 1.0), f.x), f.y); }
float sq(float x) { return x * x; }
float turn(float a, float b) { return abs(mod(a - b + 3.14159265, 6.2831853) - 3.14159265); }
vec3 wall(float a, float z, out float k, out float lumps) {
  float w = uFallen - z, u = fract(a / 6.2831853);
  float muscle = 0.5 + 0.5 * sin(9.0 * a + 1.4 * sin(w * 0.11) + 0.8 * sin(w * 0.043 + 2.0));
  float big = vnoise(vec2(u * 14.0, w * 0.34), 14.0), small = vnoise(vec2(u * 40.0, w * 1.15), 40.0);
  float ringed = pow(max(0.5 + 0.5 * sin(w * 1.05 + 2.2 * big), 1e-5), 3.0);
  lumps = 0.42 * muscle * muscle + 0.62 * big + 0.16 * small + 0.3 * ringed;
  float r = 5.9 - lumps, left = smoothstep(0.0, 0.95, 0.2 - cos(a)), right = smoothstep(-0.2, 0.75, cos(a));
  r -= uVoice.x * left * (0.2 * sin(w * 1.5 + uTime * 46.0) + 0.16) + uVoice.y * right * (0.13 * sin(w * 3.4 + uTime * 80.0) + 0.1);
  r -= uCord * (0.22 * exp(-sq(turn(a, 3.14159265) / 0.3)) * (1.0 + 0.35 * uVoice.x * sin(w * 1.5 + uTime * 46.0)) + 0.12 * exp(-sq(turn(a, 0.0) / 0.22)) * (1.0 + 0.35 * uVoice.y * sin(w * 3.4 + uTime * 80.0)));
  r *= 1.0 - uBeat * 0.085;
  for (int i = 0; i < 4; i++) r += 0.3 * uBlast[i].w * exp(-sq((z - uBlast[i].x) / 2.6));
  float s = -uMouth + uOpen - z;
  r -= uChamber * (0.7 - 0.6 * uCord) * exp(-sq((s + 1.5) / 1.8));
  r = mix(r, ${ROOM} - 1.6 * lumps, uChamber * smoothstep(0.0, 4.5, s));
  r *= mix(1.0, sqrt(max(0.0, 1.0 - sq(max(0.0, s - uOpen - 25.0) / 10.0))), uChamber);
  k = 0.0; vec2 c = vec2(0.0);
  for (int i = 0; i < ${FOLDS}; i++) { if (uFold[i].w <= 0.0) continue; float d = (z - uFold[i].z) / (z > uFold[i].z ? 1.9 : 1.2); float q = exp(-d * d); k = max(k, q * smoothstep(6.0, 3.0, uFold[i].w)); r = mix(r, uFold[i].w * (1.0 + 0.11 * cos(9.0 * a + uFold[i].x * 7.0) + 0.04 * cos(23.0 * a)), q); c = mix(c, uFold[i].xy, q); }
  for (int i = 0; i < ${GRIPS}; i++) { vec4 g = uGrip[i]; if (g.z == 0.0 && g.w <= 0.0) continue; float q = sq(turn(a, g.x) * r) + sq(z - g.y); r -= g.z * exp(-q / 1.3); if (g.w > 0.0) { float d = sqrt(q); r -= 0.55 * g.w * exp(-sq((d - g.w) / 0.34)); r += 1.6 * g.w * exp(-q / (0.45 * g.w * g.w)); } }
  return vec3(c + r * vec2(cos(a), sin(a)), z);
}`;

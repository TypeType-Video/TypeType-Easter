import * as THREE from "three";
import { wrapLighting } from "./flesh";

export const LIVER_WALL = 0x9a6a5e;

const HOLES = `
float shash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
vec2 shash2(vec2 p) { return fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)))) * 43758.5453); }
vec3 noised(vec2 p) {
  vec2 i = floor(p);
  vec2 f = p - i;
  vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  vec2 du = 30.0 * f * f * (f * (f - 2.0) + 1.0);
  float a = shash(i);
  float b = shash(i + vec2(1.0, 0.0));
  float c = shash(i + vec2(0.0, 1.0));
  float d = shash(i + vec2(1.0, 1.0));
  float k4 = a - b - c + d;
  return vec3(a + (b - a) * u.x + (c - a) * u.y + k4 * u.x * u.y, du * vec2(b - a + k4 * u.y, c - a + k4 * u.x));
}
float fenestra(vec2 q) {
  float inPlate = smoothstep(0.6, 0.66, noised(q / 0.7 + 4.0).x);
  vec2 g = floor(q / 0.055);
  vec2 f = q / 0.055 - g;
  float best = 9.0;
  for (int j = -1; j <= 1; j++) {
    for (int i = -1; i <= 1; i++) {
      vec2 o = vec2(float(i), float(j));
      vec2 h = shash2(g + o);
      float r = (0.010 + 0.012 * h.y) / 0.055;
      best = min(best, (length(o + 0.2 + 0.6 * h - f) - r) * 0.055);
    }
  }
  best = mix(9.0, best, inPlate);
  vec2 gap = floor(q / 1.9);
  vec2 gh = shash2(gap + 9.7);
  float gapHole = length(q - (gap + 0.25 + 0.5 * gh) * 1.9) - (0.06 + 0.07 * shash(gap)) * step(0.7, gh.x);
  return min(best, gapHole);
}
`;

const LIVER_JOIN = 0.9;
const PLAIN = new THREE.Color(LIVER_WALL);

export function sinusoidWall(start: number, end: number): THREE.MeshPhysicalMaterial {
  const wall = new THREE.MeshPhysicalMaterial({
    color: 0x8e6a62,
    roughness: 0.38,
    clearcoat: 0.5,
    clearcoatRoughness: 0.12,
    side: THREE.DoubleSide,
  });
  wall.customProgramCacheKey = () => "sinusoid-wall";
  wall.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, {
      uEnds: { value: new THREE.Vector2(start, end) },
      uPlain: { value: PLAIN },
    });
    wrapLighting(shader);
    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        "#include <common>\nattribute vec3 aCoord;\nvarying vec3 vCoord;\nvarying vec3 vAroundV;\nvarying vec3 vAxisV;",
      )
      .replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nvCoord = aCoord;\nvAroundV = normalMatrix * vec3(cos(aCoord.z), -sin(aCoord.z), 0.0);\nvAxisV = normalMatrix * vec3(0.0, 0.0, 1.0);",
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>\nuniform vec2 uEnds;\nuniform vec3 uPlain;\nvarying vec3 vCoord;\nvarying vec3 vAroundV;\nvarying vec3 vAxisV;\n${HOLES}`,
      )
      .replace(
        "#include <normal_fragment_maps>",
        `#include <normal_fragment_maps>
        vec2 slope = vec2(0.0);
        float amp = 0.04;
        float freq = 1.0 / 0.7;
        for (int o = 0; o < 3; o++) {
          slope += amp * freq * noised(vCoord.xy * freq + float(o) * 17.0).yz;
          amp *= 0.32;
          freq *= 3.1;
        }
        slope *= 1.0 - plain;
        normal = normalize(normal - (normalize(vAroundV) * slope.x + normalize(vAxisV) * slope.y) * 1.6);`,
      )
      .replace(
        "#include <clipping_planes_fragment>",
        `#include <clipping_planes_fragment>
        float plain = 1.0 - smoothstep(0.1, ${LIVER_JOIN.toFixed(2)}, min(uEnds.x - vCoord.y, vCoord.y - uEnds.y));
        float hole = fenestra(vCoord.xy) + 0.4 * plain;
        float pixel = length(fwidth(vCoord.xy));
        float fine = smoothstep(0.006, 0.015, pixel);
        if (hole < 0.0 && fine < 0.5) discard;`,
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
        float thin = smoothstep(0.35, 0.75, shash(floor(vCoord.xy / 0.55)) * 0.5 + 0.5 * sin(vCoord.x * 2.1 + sin(vCoord.y * 1.3)) * sin(vCoord.y * 1.7));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.36, 0.17, 0.12), 0.55 * thin);
        diffuseColor.rgb *= mix(1.0, 0.55, fine * smoothstep(0.02, -0.01, hole));
        diffuseColor.rgb *= 0.8 + 0.2 * smoothstep(0.0, 0.03, hole);
        vec2 cq = vCoord.xy / 2.6;
        vec2 cg = floor(cq);
        float c1 = 9.0;
        float c2 = 9.0;
        for (int j = -1; j <= 1; j++) {
          for (int i = -1; i <= 1; i++) {
            vec2 r = vec2(float(i), float(j)) + 0.15 + 0.7 * shash2(cg + vec2(float(i), float(j)) + 31.0) - (cq - cg);
            float d = dot(r, r);
            if (d < c1) { c2 = c1; c1 = d; } else if (d < c2) c2 = d;
          }
        }
        diffuseColor.rgb *= mix(0.62, 1.0, smoothstep(0.0, 0.035, sqrt(c2) - sqrt(c1)));
        diffuseColor.rgb = mix(diffuseColor.rgb, uPlain, plain);`,
      );
  };
  return wall;
}

export function hepatocyteMaterial(): THREE.MeshStandardMaterial {
  const liver = new THREE.MeshStandardMaterial({
    color: 0x86402c,
    roughness: 0.62,
    side: THREE.DoubleSide,
  });
  liver.customProgramCacheKey = () => "sinusoid-hepatocyte";
  liver.onBeforeCompile = (shader) => {
    wrapLighting(shader);
    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        "#include <common>\nattribute vec3 aCoord;\nvarying vec3 vCoord;\nvarying vec3 vAroundV;\nvarying vec3 vAxisV;",
      )
      .replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nvCoord = aCoord;\nvAroundV = normalMatrix * vec3(cos(aCoord.z), -sin(aCoord.z), 0.0);\nvAxisV = normalMatrix * vec3(0.0, 0.0, 1.0);",
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>\nvarying vec3 vCoord;\nvarying vec3 vAroundV;\nvarying vec3 vAxisV;\n${HOLES}`,
      )
      .replace(
        "#include <normal_fragment_maps>",
        `#include <normal_fragment_maps>
        vec2 mq = vCoord.xy / 0.035;
        vec2 mg = floor(mq);
        vec2 mf = mq - mg;
        float md = 9.0;
        vec2 slope = vec2(0.0);
        for (int j = -1; j <= 1; j++) {
          for (int i = -1; i <= 1; i++) {
            vec2 o = vec2(float(i), float(j));
            vec2 r = o + 0.2 + 0.6 * shash2(mg + o) - mf;
            float d = dot(r, r);
            if (d < md) { md = d; slope = r; }
          }
        }
        normal = normalize(normal + (normalize(vAroundV) * slope.x + normalize(vAxisV) * slope.y) * 0.9);
        float seam = abs(fract(vCoord.x / 4.7 + 0.3 * sin(vCoord.y * 0.4)) - 0.5);
        diffuseColor.rgb *= mix(0.45, 1.0, smoothstep(0.0, 0.02, seam)) * (0.75 + 0.5 * (1.0 - md));`,
      );
  };
  return liver;
}

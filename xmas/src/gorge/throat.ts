import * as THREE from "three";
import { seeded } from "../core/random";
import { indices, rangeTo } from "../core/range";
import { inSlices } from "../core/slices";
import { fleshMaps } from "../zones/flesh-maps";
import { noiseMap } from "./noise";
import { FOLDS, GRIPS } from "./shape";
import { SHAPE } from "./wall-glsl";

const AROUND = 144;
const GRID = 0.4;
const RINGS = 400;
export type Throat = Awaited<ReturnType<typeof createThroat>>;
export async function createThroat(renderer: THREE.WebGLRenderer) {
  const maps = await inSlices(
    fleshMaps(
      seeded(11),
      { base: [146, 74, 66], vessel: [70, 22, 40], pale: [206, 142, 122] },
      renderer,
    ),
  );
  const g = new THREE.BufferGeometry();
  const p: number[] = [];
  const ix: number[] = [];
  for (const j of rangeTo(0, RINGS))
    for (const i of rangeTo(0, AROUND)) p.push((i / AROUND) * Math.PI * 2, 5 - j * GRID, 0);
  for (const j of indices(0, RINGS))
    for (const i of indices(0, AROUND)) {
      const a = j * (AROUND + 1) + i;
      const b = a + AROUND + 1;
      ix.push(a, b, a + 1, a + 1, b, b + 1);
    }
  g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
  g.setIndex(ix);
  const v4 = (n: number) => Array.from({ length: n }, () => new THREE.Vector4());
  const v3 = (n: number) => Array.from({ length: n }, () => new THREE.Vector3());
  const u = {
    uFallen: { value: 0 },
    uMouth: { value: 100 },
    uChamber: { value: 1 },
    uBeat: { value: 0 },
    uTime: { value: 0 },
    uCord: { value: 0 },
    uOpen: { value: 5 },
    uNoise: { value: noiseMap },
    uGrip: { value: v4(GRIPS) },
    uBlastTint: { value: new THREE.Vector3(2.6, 1.05, 0.4) },
    uVoice: { value: new THREE.Vector2() },
    uFold: { value: v4(FOLDS) },
    uBlast: { value: v4(4) },
    uMap: { value: maps.map },
    uNormal: { value: maps.normal },
    uRough: { value: maps.rough },
    uAt: { value: v3(8) },
    uTint: { value: v3(8) },
    uReach: { value: new Float32Array(8) },
    uSkin: { value: new THREE.Vector3() },
    uFog: { value: new THREE.Vector3() },
    uGlowL: { value: new THREE.Vector3() },
    uGlowR: { value: new THREE.Vector3() },
    uPulse: { value: new THREE.Vector3() },
  };
  const material = new THREE.ShaderMaterial({
    uniforms: u,
    side: THREE.DoubleSide,
    vertexShader: `${SHAPE}
    varying vec3 vP, vT, vB, vN; varying vec2 vUv2; varying float vK, vLump, vA;
    void main() { float a = position.x, z = position.y + mod(uFallen, ${GRID.toFixed(2)}), k, l, q; vec3 o = wall(a, z, k, l), s = wall(a + 0.03, z, q, q), t = wall(a, z - 0.2, q, q);
      vT = normalize(s - o + vec3(1e-5)); vB = normalize(t - o + vec3(0.0, 0.0, -1e-5)); vN = normalize(cross(vT, vB)); if (dot(vN.xy, o.xy) > 0.0) vN = -vN; vP = o; vK = k; vLump = l; vA = a; vUv2 = vec2(a / 6.2831853 * 10.0, (uFallen - z) / 3.4); gl_Position = projectionMatrix * viewMatrix * vec4(o, 1.0); }`,
    fragmentShader: `${SHAPE}
    uniform sampler2D uMap, uNormal, uRough; uniform vec3 uAt[8], uTint[8], uSkin, uFog, uGlowL, uGlowR, uPulse; uniform float uReach[8]; uniform vec3 uBlastTint;
    varying vec3 vP, vT, vB, vN; varying vec2 vUv2; varying float vK, vLump, vA;
    void main() {
      vec2 wide = vec2(vUv2.x * 0.3 + 0.31, vUv2.y * 0.3); float macro = vnoise(vec2(vA / 6.2831853 * 8.0, vUv2.y * 0.5), 8.0);
      vec3 skin = mix(texture2D(uMap, vUv2).rgb, texture2D(uMap, wide).rgb, 0.4); skin *= mix(0.62, 1.12, macro) * mix(1.12, 0.6, smoothstep(0.2, 1.15, 1.3 - vLump)); skin = mix(skin, skin * vec3(1.35, 1.05, 0.95), vK);
      vec3 nm = texture2D(uNormal, vUv2).xyz * 2.0 - 1.0 + 0.7 * (texture2D(uNormal, wide).xyz * 2.0 - 1.0); nm.xy *= 0.55;
      vec3 n = normalize(normalize(vT) * nm.x + normalize(vB) * nm.y + normalize(vN) * nm.z), flatN = normalize(vN), v = normalize(cameraPosition - vP);
      float wet = texture2D(uRough, vUv2 * 0.7).r, gloss = mix(26.0, 150.0, wet); vec3 c = skin * uSkin;
      for (int i = 0; i < 8; i++) { vec3 l = uAt[i] - vP; float d = length(l); l /= d; float fall = 1.0 / (1.0 + sq(d / uReach[i])); float nl = dot(n, l); vec3 wrap = vec3(max(nl, 0.0)) + vec3(0.5, 0.12, 0.07) * (clamp((nl + 0.6) / 1.6, 0.0, 1.0) - max(nl, 0.0));
        c += skin * uTint[i] * fall * wrap; vec3 h = normalize(l + v); float fres = 0.04 + 0.5 * pow(1.0 - clamp(dot(v, h), 0.0, 0.9999), 5.0); c += uTint[i] * fall * fres * wet * (gloss / 20.0) * pow(max(dot(normalize(mix(n, flatN, 0.35)), h), 1e-4), gloss) * step(0.0, nl + 0.1);
        c += skin * uTint[i] * vec3(1.0, 0.16, 0.08) * fall * vK * 0.32 * max(0.0, -nl); }
      float left = smoothstep(0.25, -0.9, cos(vA)), right = smoothstep(-0.25, 0.9, cos(vA)), far = -vP.z;
      float beam = exp(-far / 26.0);
      c += skin * (uGlowL * uVoice.x * left * (0.55 + 0.45 * sin(vUv2.y * 5.1 + uTime * 46.0)) + uGlowR * uVoice.y * right * (0.6 + 0.4 * sin(vUv2.y * 11.6 + uTime * 80.0))) * beam * (0.5 + vLump);
      c += skin * uPulse * (0.35 + 0.9 * smoothstep(0.5, 1.3, vLump)) * (0.4 + exp(-far / 18.0));
      for (int i = 0; i < 4; i++) { float q = (vP.z - uBlast[i].x) / 5.0; c += skin * uBlastTint * uBlast[i].w * exp(-q * q) * (0.4 + max(0.0, -n.z) + vLump * 0.5); }
      for (int i = 0; i < 10; i++) { vec4 g = uGrip[i]; if (g.z == 0.0 && g.w <= 0.0) continue; float q = sqrt(sq(turn(vA, g.x) * length(vP.xy)) + sq(vP.z - g.y)); c = mix(c, c * vec3(1.5, 1.25, 1.15) + 0.02, 0.6 * abs(g.z) * exp(-sq((q - 0.9) / 0.45))); c *= 1.0 - 0.75 * min(1.0, abs(g.z) * 1.6) * exp(-q * q / 0.12); if (g.w > 0.0) { c = mix(c, vec3(0.012, 0.001, 0.001), smoothstep(g.w * 0.95, g.w * 0.55, q)); c += skin * vec3(1.6, 0.35, 0.25) * 0.5 * exp(-sq((q - g.w * 1.1) / 0.16)); } }
      c = mix(c, uFog, 1.0 - exp(-sq(max(0.0, far) / 110.0)));
      gl_FragColor = vec4(c, 1.0); }`,
  });
  const mesh = new THREE.Mesh(g, material);
  mesh.frustumCulled = false;
  return { mesh, u };
}

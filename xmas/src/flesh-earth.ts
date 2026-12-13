import * as THREE from "three";
import { BURROW_END } from "./burrow";
import { smooth } from "./core/ease";
import { indices } from "./core/range";

export const DOOR_Z = BURROW_END + 1.4;
const FLESH_START = BURROW_END + 6;
const FLESH_FULL = BURROW_END + 2.4;
const BREATH = 5.4;
const SWELL = 0.014;

const LATTICE = 32;
function lattice(): THREE.Data3DTexture {
  const data = new Uint8Array(LATTICE ** 3);
  const state = { seed: 0x9e3779b9 };
  for (const i of indices(0, data.length)) {
    state.seed ^= state.seed << 13;
    state.seed ^= state.seed >>> 17;
    state.seed ^= state.seed << 5;
    data[i] = (state.seed >>> 0) & 255;
  }
  const texture = new THREE.Data3DTexture(data, LATTICE, LATTICE, LATTICE);
  texture.format = THREE.RedFormat;
  texture.minFilter = texture.magFilter = THREE.LinearFilter;
  texture.wrapS = texture.wrapT = texture.wrapR = THREE.RepeatWrapping;
  texture.unpackAlignment = 1;
  texture.needsUpdate = true;
  return texture;
}

const fleshUniforms = {
  fleshTex: { value: lattice() },
  fleshFrom: { value: -FLESH_START },
  fleshTo: { value: -FLESH_FULL },
  fleshBreath: { value: 0 },
  fleshCut: { value: DOOR_Z - 0.06 },
};

export function breathe(time: number): number {
  const t = (time % BREATH) / BREATH;
  const v = t < 0.38 ? smooth(t / 0.38) : t < 0.86 ? 1 - smooth((t - 0.38) / 0.48) : 0;
  fleshUniforms.fleshBreath.value = v;
  return v * SWELL;
}

const COMMON = `
uniform float fleshFrom;
uniform float fleshTo;
uniform float fleshBreath;
uniform float fleshCut;
uniform highp sampler3D fleshTex;
float fleshNoise(vec3 x) {
  vec3 i = floor(x);
  vec3 f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return textureLod(fleshTex, (i + f + 0.5) / ${LATTICE.toFixed(1)}, 0.0).r;
}
float fleshAmount(float z) { return smoothstep(fleshFrom, fleshTo, -z); }
`;

type Shader = THREE.WebGLProgramParametersWithUniforms;

function chain(material: THREE.Material, key: string, extra: (shader: Shader) => void): void {
  const base = material.onBeforeCompile.bind(material);
  material.onBeforeCompile = (shader, renderer) => {
    base(shader, renderer);
    Object.assign(shader.uniforms, fleshUniforms);
    shader.vertexShader = shader.vertexShader.replace(
      "#include <common>",
      `#include <common>\n${COMMON}`,
    );
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <common>",
      `#include <common>\n${COMMON}`,
    );
    extra(shader);
  };
  material.customProgramCacheKey = () => key;
}

export function fleshenEarth(material: THREE.MeshStandardMaterial): void {
  chain(material, "earth-flesh", (shader) => {
    shader.vertexShader = shader.vertexShader.replace(
      "vLayerWeight = layerWeight;",
      `vLayerWeight = layerWeight;
float fleshV = fleshAmount(position.z);
transformed += objectNormal * (fleshBreath * fleshV * ${SWELL.toFixed(4)} * (0.7 + 0.6 * fleshNoise(position * 2.3)));`,
    );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
if (vWorld.z < fleshCut) discard;
float fleshK = fleshAmount(vWorld.z + (fleshNoise(vWorld * 1.7) - 0.5) * 1.6);
float fleshVein = 0.0;
if (fleshK > 0.001) {
  float lum = dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11));
  vec3 meat = mix(vec3(0.15, 0.035, 0.03), vec3(0.3, 0.085, 0.065), fleshNoise(vWorld * 7.0));
  meat = mix(meat, min(meat * vec3(1.9, 2.6, 2.3), vec3(0.42)), smoothstep(0.8, 0.9, fleshNoise(vWorld * 6.1 + 7.0)) * 0.5);
  meat *= (0.72 + 0.56 * fleshNoise(vWorld * 23.0 + 3.1)) * (0.55 + 1.3 * lum);
  float ridge = 1.0 - abs(fleshNoise(vWorld * vec3(5.0, 5.0, 2.2) + 11.0) * 2.0 - 1.0);
  fleshVein = smoothstep(0.955, 0.99, ridge) * smoothstep(0.45, 0.9, fleshK);
  meat = mix(meat, meat * vec3(0.45, 0.5, 0.85), fleshVein * 0.7);
  diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.55, 0.42, 0.38), smoothstep(0.0, 0.4, fleshK));
  diffuseColor.rgb = mix(diffuseColor.rgb, meat, smoothstep(0.3, 1.0, fleshK));
}`,
      )
      .replace(
        "roughnessFactor = mix(roughnessFactor, 0.1, layerPool);",
        "roughnessFactor = mix(roughnessFactor, 0.1, layerPool);\nroughnessFactor = mix(roughnessFactor, 0.26 - 0.1 * fleshVein, fleshK);",
      )
      .replace(
        "#include <clearcoat_normal_fragment_begin>",
        "normal = normalize(mix(normal, nonPerturbedNormal, 0.5 * fleshK * (1.0 - fleshVein)));\n#include <clearcoat_normal_fragment_begin>",
      );
  });
}

export function fleshenRoots(material: THREE.MeshStandardMaterial): void {
  chain(material, "roots-flesh", (shader) => {
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
if (vWorld.z < fleshCut) discard;
float fleshK = fleshAmount(vWorld.z);
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.075, 0.014, 0.016) * (0.8 + 0.4 * fleshNoise(vWorld * 31.0)), smoothstep(0.15, 0.85, fleshK));`,
      )
      .replace(
        "#include <roughnessmap_fragment>",
        "#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.22, fleshK);",
      );
  });
}

export function fleshMeatMaterial(): THREE.MeshPhysicalMaterial {
  const material = new THREE.MeshPhysicalMaterial({
    color: 0x4a120e,
    roughness: 0.42,
    clearcoat: 0.12,
    clearcoatRoughness: 0.35,
  });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, fleshUniforms);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>\n${COMMON}\nvarying vec3 vMeat;`)
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
transformed += objectNormal * fleshBreath * 0.01 * fleshNoise(position * 6.0);
vMeat = (modelMatrix * vec4(transformed, 1.0)).xyz;`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\n${COMMON}\nvarying vec3 vMeat;`)
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
float meatN = fleshNoise(vMeat * 9.0);
diffuseColor.rgb *= 0.6 + 0.8 * meatN;
float meatRidge = 1.0 - abs(fleshNoise(vMeat * vec3(6.0, 6.0, 3.0) + 5.0) * 2.0 - 1.0);
diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.45, 0.5, 0.85), smoothstep(0.955, 0.99, meatRidge) * 0.7);
diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.9, 2.6, 2.3), smoothstep(0.8, 0.9, fleshNoise(vMeat * 7.3 + 2.0)) * 0.45);
diffuseColor.rgb *= 0.8 + 0.35 * fleshNoise(vMeat * vec3(40.0, 40.0, 12.0));`,
      );
  };
  material.customProgramCacheKey = () => "earth-meat";
  return material;
}

import * as THREE from "three";
import { wrapLighting } from "../zones/flesh";
import { NOISE, PLACE, SCUM } from "./place-glsl";

const IOR = 1.36;

const VERTEX_HEAD = `${PLACE}
varying vec2 vCell;
varying vec3 vAt;
varying vec4 vHere;`;

const VERTEX = `
vec4 shore = shoreAt(position.y);
vCell = vec2(0.5 + 0.5 * position.x, position.y);
float toShore = 0.5 * shore.y * (1.0 - abs(position.x));
float lift = texture2D(uJuice, clamp(vCell, vec2(0.5) * JUICE_TEXEL, 1.0 - 0.5 * JUICE_TEXEL)).r;
vec3 transformed = vec3(shore.x + shore.y * vCell.x, uPool.z + lift + climb(toShore), uPool.x - position.y * uPool.y);
vAt = transformed;
vHere = vec4(toShore, shore.y, position.x, shore.z);`;

const FRAGMENT_HEAD = `${PLACE}
varying vec2 vCell;
varying vec3 vAt;
varying vec4 vHere;
uniform sampler2D uSkin;
${NOISE}
${SCUM}
float slimeAt, frothRim, frothOn;
float skinOf(vec2 p, float share) {
  float thread = slime(p, uPool.w);
  vec2 big = froth(p * 19.0, share * share * 0.8, uPool.w), small = froth(p * 47.0 + 5.0, share, uPool.w);
  slimeAt = thread;
  frothOn = max(step(1e-4, big.x), 0.8 * step(1e-4, small.x));
  frothRim = max(big.y * step(1e-4, big.x), 0.7 * small.y * step(1e-4, small.x));
  return 0.012 * thread + max(0.04 * big.x, 0.017 * small.x) + 0.006 * soft(p * 4.0 + uPool.w * 0.05);
}`;

const NORMAL = `
vec2 cell = clamp(vCell, JUICE_TEXEL, 1.0 - JUICE_TEXEL);
vec4 here = texture2D(uJuice, cell);
vec4 acrossBy = (texture2D(uJuice, cell + vec2(JUICE_TEXEL.x, 0.0)) - texture2D(uJuice, cell - vec2(JUICE_TEXEL.x, 0.0))) / (2.0 * JUICE_TEXEL.x * max(0.12, vHere.y));
vec4 alongBy = (texture2D(uJuice, cell + vec2(0.0, JUICE_TEXEL.y)) - texture2D(uJuice, cell - vec2(0.0, JUICE_TEXEL.y))) / (2.0 * JUICE_TEXEL.y * uPool.y);
float slopeX = acrossBy.r, slopeZ = -alongBy.r;
float stretched = length(acrossBy.ba) + length(alongBy.ba);
slopeX += sign(vHere.z) * climb(vHere.x) / 0.055;
vec2 skinAt = vAt.xz - here.ba;
float edge = exp(-max(0.0, vHere.x) / 0.16);
float share = clamp(0.95 * edge * (0.4 + 0.9 * soft(skinAt * 4.0)) + 0.8 * smoothstep(0.58, 0.8, 0.6 * soft(skinAt * 1.1 + 3.0) + 0.4 * soft(skinAt * 4.3)), 0.0, 0.92) * smoothstep(0.75, 0.25, stretched);
float e = 0.004 + 0.0016 * length(vViewPosition);
float rightOf = skinOf(skinAt + vec2(e, 0.0), share), aheadOf = skinOf(skinAt + vec2(0.0, e), share), level = skinOf(skinAt, share);
slopeX += (rightOf - level) / e;
slopeZ += (aheadOf - level) / e;
vec3 up = normalize(vec3(-slopeX, 1.0, -slopeZ));
normal = normalize((viewMatrix * vec4(up, 0.0)).xyz);
float cosIn = clamp(dot(normal, normalize(vViewPosition)), 0.02, 1.0);
float cosOut = sqrt(1.0 - (1.0 - cosIn * cosIn) / ${(IOR * IOR).toFixed(4)});
float path = juiceDepth(vAt.x, vAt.y, vCell.y) / cosOut;`;

const BODY = `
float thick = 1.0 - exp(-2.6 * path);
float cloud = soft(skinAt * 1.7 + 0.8 * soft(skinAt * 3.1)) - 0.5;
vec3 juice = mix(vec3(0.3, 0.17, 0.022), vec3(0.066, 0.058, 0.009), smoothstep(0.05, 0.9, path + 0.5 * cloud));
juice = mix(juice, vec3(0.31, 0.26, 0.11), (0.5 + 0.3 * cloud) * slimeAt);
juice = mix(juice, vec3(0.36, 0.3, 0.13), 0.12 * frothOn + 0.4 * frothRim);
material.diffuseColor = juice;
material.diffuseContribution = juice;
material.roughness = mix(0.09, 0.2, max(slimeAt, 0.6 * frothOn));
float through = (1.0 - thick) * (1.0 - 0.55 * slimeAt) * (1.0 - 0.6 * frothRim);`;

const ROOM = `
vec3 sightline = normalize(vAt - cameraPosition);
vec3 bounce = reflect(sightline, normalize(mix(vec3(0.0, 1.0, 0.0), up, 0.6)));
bounce.y = abs(bounce.y) + 0.02;
vec4 bowl = bowlAt(vCell.y);
vec2 from = vec2(vAt.x - bowl.x, vAt.y - uPool.z - bowl.y);
float qa = dot(bounce.xy, bounce.xy), qb = dot(from, bounce.xy), qc = dot(from, from) - bowl.z * bowl.z;
float far = min(9.0, (-qb + sqrt(max(0.0, qb * qb - qa * qc))) / max(1e-4, qa));
vec3 hit = vAt + bounce * far;
vec3 toHit = hit - cameraPosition;
float reach = dot(toHit, toHit);
vec3 hitSkin = texture2D(uSkin, vec2(atan(hit.x - bowl.x, hit.y - uPool.z - bowl.y) * 1.2, hit.z) * 0.75).rgb;
vec3 lampDir = normalize((viewMatrix * vec4(toHit, 0.0)).xyz);
float beam = smoothstep(0.35, 0.95, -lampDir.z);
vec3 lit = hitSkin * spotLights[0].color * (0.12 + 0.88 * beam) / (3.1416 * (1.0 + reach)) * exp(-0.1 * far);
float fresnel = 0.025 + 0.975 * pow(1.0 - cosIn, 5.0);
outgoingLight = mix(outgoingLight, lit, fresnel * (1.0 - 0.7 * frothOn));
#include <opaque_fragment>`;

export function juiceMaterial(
  uniforms: Readonly<Record<string, THREE.IUniform>>,
): THREE.MeshPhysicalMaterial {
  const material = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.1,
    ior: IOR,
    transmission: 1,
    thickness: 1,
    attenuationColor: new THREE.Color(0.86, 0.6, 0.1),
    attenuationDistance: 0.3,
    depthWrite: false,
  });
  material.dithering = true;
  material.customProgramCacheKey = () => "gastric-juice";
  material.onBeforeCompile = (shader) => {
    wrapLighting(shader);
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>\n${VERTEX_HEAD}`)
      .replace("#include <beginnormal_vertex>", "vec3 objectNormal = vec3(0.0, 1.0, 0.0);")
      .replace("#include <begin_vertex>", VERTEX);
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\n${FRAGMENT_HEAD}`)
      .replace("#include <normal_fragment_maps>", NORMAL)
      .replace(
        "#include <lights_physical_fragment>",
        `#include <lights_physical_fragment>\n${BODY}`,
      )
      .replace(
        "#include <transmission_fragment>",
        THREE.ShaderChunk.transmission_fragment
          .replace("material.transmission = transmission;", "material.transmission = through;")
          .replace("material.thickness = thickness;", "material.thickness = min(path, 0.6);")
          .replace(
            "vec4 transmitted =",
            "material.diffuseContribution = vec3(1.0);\nvec4 transmitted =",
          ),
      )
      .replace("#include <opaque_fragment>", ROOM);
  };
  return material;
}

export function veilMaterial(
  uniforms: Readonly<Record<string, THREE.IUniform>>,
  sunk: number,
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms,
    colorWrite: false,
    transparent: true,
    vertexShader: `${PLACE}
    void main() { vec4 shore = shoreAt(position.y); float s = 0.5 + 0.5 * position.x;
      vec3 at = vec3(shore.x + shore.y * s, uPool.z + texture2D(uJuice, vec2(s, position.y)).r - ${sunk.toFixed(3)}, uPool.x - position.y * uPool.y);
      gl_Position = projectionMatrix * viewMatrix * vec4(at, 1.0); }`,
    fragmentShader: "void main() { gl_FragColor = vec4(0.0); }",
  });
}

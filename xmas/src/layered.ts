import * as THREE from "three";
import { smoothstep } from "./core/ease";
import { hideTextures } from "./core/material-textures";
import { indices } from "./core/range";
import { rock } from "./rock";
import { injectSky } from "./sky-light";

export type Layer = {
  map: THREE.Texture;
  rough: THREE.Texture;
  normal: THREE.Texture | null;
  size: number;
  glow: number;
  tint?: number;
  wet?: number;
};

function band(depth: number, at: number): number {
  return smoothstep(depth - 0.45, depth + 0.45, at);
}

export type Weigh = (x: number, y: number, z: number) => readonly [number, number, number, number];

export function byDepth(depths: readonly [number, number, number]): Weigh {
  return (x, y, z) => {
    const at = -z + rock(x * 1.7, y * 1.7, z * 1.7) * 1.4;
    const a = band(depths[0], at);
    const b = band(depths[1], at);
    const c = band(depths[2], at);
    return [1 - a, a * (1 - b), b * (1 - c), c];
  };
}

export function paint(geometry: THREE.BufferGeometry, weigh: Weigh): THREE.BufferGeometry {
  const position = geometry.getAttribute("position");
  const normal = geometry.getAttribute("normal");
  const weights = new Float32Array(position.count * 4);
  const planar = !geometry.getAttribute("uv") || geometry.userData.planar === true;
  const uv = planar ? new Float32Array(position.count * 2) : null;
  for (const i of indices(0, position.count)) {
    const x = position.getX(i);
    const y = position.getY(i);
    const z = position.getZ(i);
    weights.set(weigh(x, y, z), i * 4);
    if (uv) {
      const nx = Math.abs(normal.getX(i));
      const ny = Math.abs(normal.getY(i));
      const nz = Math.abs(normal.getZ(i));
      uv.set(nx >= ny && nx >= nz ? [z, y] : ny >= nz ? [x, z] : [x, y], i * 2);
    }
  }
  geometry.setAttribute("layerWeight", new THREE.BufferAttribute(weights, 4));
  if (uv) geometry.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  return geometry;
}

export function layered(layers: readonly [Layer, Layer, Layer, Layer]): THREE.MeshStandardMaterial {
  const anyNormal = layers.find((layer) => layer.normal)?.normal ?? null;
  const material = new THREE.MeshStandardMaterial({
    roughness: 1,
    metalness: 0,
    normalMap: anyNormal,
    dithering: true,
  });
  hideTextures(
    material,
    layers.flatMap((layer) => [layer.map, layer.rough, layer.normal ?? layer.map]),
  );
  material.onBeforeCompile = (shader) => {
    layers.forEach((layer, i) => {
      shader.uniforms[`layerMap${i}`] = { value: layer.map };
      shader.uniforms[`layerRough${i}`] = { value: layer.rough };
      shader.uniforms[`layerNormal${i}`] = { value: layer.normal ?? layer.map };
    });
    shader.uniforms.layerSize = {
      value: new THREE.Vector4(...layers.map((layer) => 1 / layer.size)),
    };
    shader.uniforms.layerFlat = {
      value: new THREE.Vector4(...layers.map((layer) => (layer.normal ? 0 : 1))),
    };
    layers.forEach((layer, i) => {
      shader.uniforms[`layerTint${i}`] = { value: new THREE.Color(layer.tint ?? 0xffffff) };
    });
    shader.uniforms.layerWet = {
      value: new THREE.Vector4(...layers.map((layer) => layer.wet ?? 0)),
    };
    shader.uniforms.layerGlow = {
      value: new THREE.Vector4(...layers.map((layer) => layer.glow)),
    };
    const each = (body: (i: number) => string): string =>
      [0, 1, 2, 3].map((i) => `if (layerBlend[${i}] > 0.002) { ${body(i)} }`).join("\n");
    const sample = [0, 1, 2, 3]
      .map(
        (i) =>
          `vec4 layerC${i} = vec4(0.0);\nif (vLayerWeight[${i}] > 0.002) { layerC${i} = texture2D(layerMap${i}, vNormalMapUv * layerSize[${i}]); layerH[${i}] = vLayerWeight[${i}] + dot(layerC${i}.rgb, vec3(0.3, 0.59, 0.11)) * 0.55; }`,
      )
      .join("\n");
    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        "#include <common>\nattribute vec4 layerWeight;\nvarying vec4 vLayerWeight;",
      )
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvLayerWeight = layerWeight;");
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
varying vec4 vLayerWeight;
${[0, 1, 2, 3].map((i) => `uniform sampler2D layerMap${i};\nuniform sampler2D layerRough${i};\nuniform sampler2D layerNormal${i};`).join("\n")}
uniform vec4 layerSize;
uniform vec4 layerFlat;
uniform vec4 layerGlow;
uniform vec4 layerWet;
${[0, 1, 2, 3].map((i) => `uniform vec3 layerTint${i};`).join("\n")}`,
      )
      .replace(
        "#include <map_fragment>",
        `vec4 layerH = vec4(-10.0);
${sample}
float layerTop = max(max(layerH.x, layerH.y), max(layerH.z, layerH.w)) - 0.12;
vec4 layerBlend = max(layerH - layerTop, 0.0);
layerBlend /= max(dot(layerBlend, vec4(1.0)), 1e-4);
vec4 layerColor = layerBlend.x * layerC0 * vec4(layerTint0, 1.0) + layerBlend.y * layerC1 * vec4(layerTint1, 1.0) + layerBlend.z * layerC2 * vec4(layerTint2, 1.0) + layerBlend.w * layerC3 * vec4(layerTint3, 1.0);
float layerWetness = dot(layerBlend, layerWet);
diffuseColor *= layerColor;
diffuseColor.rgb *= 1.0 - 0.25 * layerWetness;
float poolable = dot(layerBlend, step(0.9, layerWet)) * smoothstep(0.75, 0.95, abs(normalize(cross(dFdx(vWorld), dFdy(vWorld))).y));
float poolDepth = dot(layerColor.rgb, vec3(0.3, 0.59, 0.11)) - (0.16 + 0.2 * sin(vWorld.x * 2.3 + sin(vWorld.z * 1.7)) * sin(vWorld.z * 1.9 + 1.3));
float layerPool = poolable * smoothstep(0.025, -0.025, poolDepth);
float layerDamp = poolable * smoothstep(0.14, 0.0, poolDepth);
diffuseColor.rgb *= 1.0 - 0.3 * layerDamp;
diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.45, 0.4, 0.34), 0.85 * layerPool);`,
      )
      .replace(
        "#include <roughnessmap_fragment>",
        `float roughnessFactor = 0.0;
${each((i) => `roughnessFactor += layerBlend[${i}] * texture2D(layerRough${i}, vNormalMapUv * layerSize[${i}]).g;`)}
roughnessFactor = mix(roughnessFactor, 0.2, 0.8 * layerWetness);
roughnessFactor = mix(roughnessFactor, 0.12, 0.5 * layerDamp);
roughnessFactor = mix(roughnessFactor, 0.1, layerPool);`,
      )
      .replace(
        "#include <normal_fragment_maps>",
        `vec3 mapN = vec3(0.0);
${each((i) => `mapN += layerBlend[${i}] * mix(texture2D(layerNormal${i}, vNormalMapUv * layerSize[${i}]).xyz * 2.0 - 1.0, vec3(0.0, 0.0, 1.0), layerFlat[${i}]);`)}
normal = normalize(tbn * mix(mapN, vec3(0.0, 0.0, 1.0), max(0.4 * layerWetness, 0.75 * layerPool)));`,
      )
      .replace(
        "#include <emissivemap_fragment>",
        "totalEmissiveRadiance = layerColor.rgb * dot(layerBlend, layerGlow) * skyLight(vWorld) * exp(-max(0.0, skyDoor - vWorld.z) * 1.6);",
      );
    injectSky(shader);
  };
  return material;
}

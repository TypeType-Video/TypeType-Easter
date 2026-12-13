import * as THREE from "three";
import { shadeAmbient, wrapLighting } from "./flesh";
import { JUNCTIONS, SHUTTING } from "./vessel-glsl";

const CELL_LENGTH = 5;
const JOIN = 1;

type VesselUniforms = {
  readonly uSpan: THREE.IUniform<THREE.Vector2>;
  readonly uDay: THREE.IUniform<THREE.Vector2>;
  readonly uGlow: THREE.IUniform<number>;
  readonly uShut: THREE.IUniform<number>;
  readonly uCore: THREE.IUniform<THREE.Vector4>;
  readonly uPlain: THREE.IUniform<readonly THREE.Color[]>;
};

export function vesselMaterial(
  around: number,
  uniforms: VesselUniforms,
): THREE.MeshPhysicalMaterial {
  const material = new THREE.MeshPhysicalMaterial({
    vertexColors: true,
    roughness: 0.4,
    clearcoat: 0.55,
    clearcoatRoughness: 0.12,
    side: THREE.DoubleSide,
  });
  material.customProgramCacheKey = () => `vessel${around}`;
  material.onBeforeCompile = (shader) => {
    wrapLighting(shader);
    Object.assign(shader.uniforms, uniforms);
    shadeAmbient(
      shader,
      "mix(uDay.x, uDay.y, pow(clamp((uSpan.x - vWall.y) / (uSpan.x - uSpan.y), 0.0, 1.0), 3.0))",
    );
    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        `#include <common>\nattribute vec3 aWall;\nvarying vec2 vWall;\nvarying float vTurn;\nvarying vec3 vAroundV;\nvarying vec3 vAxisV;\n${SHUTTING}`,
      )
      .replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\ntransformed = shrunk(transformed, aWall.y);\nvWall = aWall.xy;\nvTurn = aWall.z / 6.2832;\nvAroundV = normalMatrix * vec3(cos(aWall.z), -sin(aWall.z), 0.0);\nvAxisV = normalMatrix * vec3(0.0, 0.0, 1.0);",
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>\nuniform vec2 uSpan;\nuniform vec2 uDay;\nuniform float uGlow;\nuniform vec3 uPlain[2];\nvarying vec2 vWall;\nvarying float vTurn;\nvarying vec3 vAroundV;\nvarying vec3 vAxisV;\n${JUNCTIONS}`,
      )
      .replace(
        "#include <normal_fragment_maps>",
        `#include <normal_fragment_maps>
        float wu = vWall.x * 9.0 + 0.8 * sin(vWall.y * 1.7);
        float wv = vWall.y * 1.9 + 0.5 * sin(vWall.x * 5.0);
        vec2 slope = 0.025 * vec2(9.0 * cos(wu), 1.36 * cos(wu)) * (0.6 + 0.4 * sin(wv));
        slope += 0.014 * vec2(23.0 * cos(vWall.x * 23.0 - vWall.y * 3.1), -3.1 * cos(vWall.x * 23.0 - vWall.y * 3.1));
        slope += 0.03 * vec2(0.8 * cos(vWall.x * 0.8 + vWall.y * 0.6), 0.6 * cos(vWall.x * 0.8 + vWall.y * 0.6));
        slope *= 1.0 - max(joined.x, joined.y);
        normal = normalize(normal - (normalize(vAroundV) * slope.x + normalize(vAxisV) * slope.y));`,
      )
      .replace(
        "#include <emissivemap_fragment>",
        "#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * uGlow * smoothstep(uSpan.y, uSpan.x, vWall.y);",
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>\ndiffuseColor.rgb *= 0.88 + 0.12 * sin(vWall.x * 9.0 + 0.8 * sin(vWall.y * 1.7));\nvec2 cell = junction(vec2(vTurn * ${around.toFixed(1)}, vWall.y / ${CELL_LENGTH.toFixed(1)}), ${around.toFixed(1)});\ndiffuseColor.rgb *= (0.9 + 0.2 * cell.y) * (1.0 - 0.38 * (1.0 - smoothstep(0.0, 0.07, cell.x)));\nvec2 joined = smoothstep(vec2(${JOIN.toFixed(2)}), vec2(0.1), vec2(uSpan.x - vWall.y, vWall.y - uSpan.y));\ndiffuseColor.rgb = mix(mix(diffuseColor.rgb, uPlain[0], joined.x), uPlain[1], joined.y);`,
      );
  };
  return material;
}

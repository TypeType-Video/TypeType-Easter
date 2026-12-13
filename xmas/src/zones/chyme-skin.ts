import type * as THREE from "three";
import { NOISE } from "../juice/place-glsl";

export function soaked(
  material: THREE.MeshPhysicalMaterial,
  level: { readonly value: number },
): THREE.MeshPhysicalMaterial {
  material.customProgramCacheKey = () => "soaked";
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uSoak = level;
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vOwn;\nvarying float vDry;")
      .replace(
        "#include <project_vertex>",
        "#include <project_vertex>\nvOwn = position * 2.0 + instanceMatrix[3].xyz * 9.0;\nvDry = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).y;",
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>\nuniform float uSoak;\nvarying vec3 vOwn;\nvarying float vDry;\n${NOISE}
        float crumb(vec3 p) { return 0.5 * soft(p.xz * 2.0 + p.y) + 0.3 * soft(p.xy * 5.0 + 3.0) + 0.2 * soft(p.zy * 11.0 + 7.0); }`,
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
        float rough3 = crumb(vOwn), over = vDry - uSoak;
        float slick = smoothstep(0.035, 0.0, over + 0.02 * (rough3 - 0.5));
        diffuseColor.rgb *= (0.5 + 0.8 * rough3) * vec3(1.05, 0.78, 0.46);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.2, 0.135, 0.022), 0.35 + 0.6 * slick);`,
      )
      .replace(
        "#include <normal_fragment_maps>",
        `#include <normal_fragment_maps>
        vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), bx = cross(sy, normal), by = cross(normal, sx);
        float det = dot(sx, bx);
        vec3 grad = sign(det) * (dFdx(rough3) * bx + dFdy(rough3) * by) * 0.007 * (1.0 - 0.8 * slick);
        normal = normalize(abs(det) * normal - grad);`,
      )
      .replace(
        "#include <roughnessmap_fragment>",
        "#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor * (0.7 + 0.5 * rough3), 0.12, slick);",
      );
  };
  return material;
}

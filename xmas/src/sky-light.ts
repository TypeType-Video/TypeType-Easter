import * as THREE from "three";
import { DOOR_Z } from "./path";

const SKY = `
uniform float skyDoor;
varying vec3 vWorld;
float skyLight(vec3 p) {
  float sunk = exp(-max(0.0, -p.y) * 0.42);
  float covered = exp(-max(0.0, skyDoor - p.z) * 0.55);
  return mix(1.0, sunk * covered, step(p.z, skyDoor + 0.02));
}
`;

export function injectSky(shader: THREE.WebGLProgramParametersWithUniforms): void {
  shader.uniforms.skyDoor = { value: DOOR_Z };
  shader.vertexShader = shader.vertexShader
    .replace("#include <common>", "#include <common>\nvarying vec3 vWorld;")
    .replace(
      "#include <project_vertex>",
      "#include <project_vertex>\n#ifdef USE_INSTANCING\nvWorld = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;\n#else\nvWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;\n#endif",
    );
  shader.fragmentShader = shader.fragmentShader
    .replace("#include <common>", `#include <common>\n${SKY}`)
    .replace(
      "#include <aomap_fragment>",
      "#include <aomap_fragment>\nfloat skyVisible = skyLight(vWorld);\nreflectedLight.indirectDiffuse *= skyVisible;\nreflectedLight.indirectSpecular *= skyVisible;",
    );
}

export function sunken<T extends THREE.MeshStandardMaterial>(material: T): T {
  material.onBeforeCompile = injectSky;
  material.dithering = true;
  return material;
}

export function sunkenStandard(
  color: number,
  roughness: number,
  metalness = 0,
): THREE.MeshStandardMaterial {
  return sunken(new THREE.MeshStandardMaterial({ color, roughness, metalness }));
}

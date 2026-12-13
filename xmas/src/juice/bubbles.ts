import * as THREE from "three";
import { clamp01, smoothstep } from "../core/ease";
import type { Random } from "../core/random";
import { indices } from "../core/range";

const COUNT = 16;
const BURST = 0.16;

export type Bubbles = {
  readonly mesh: THREE.InstancedMesh;
  update(
    dt: number,
    level: (x: number, z: number) => number,
    push: (x: number, z: number, size: number, strength: number) => void,
    popped: (size: number, at: THREE.Vector3) => void,
  ): void;
};

export function createBubbles(
  random: Random,
  spot: () => { readonly x: number; readonly z: number; readonly room: number },
): Bubbles {
  const shape = new THREE.SphereGeometry(1, 28, 12, 0, Math.PI * 2, 0, Math.PI * 0.56);
  const burst = new THREE.InstancedBufferAttribute(new Float32Array(COUNT), 1);
  shape.setAttribute("aBurst", burst);
  const material = new THREE.MeshPhysicalMaterial({
    color: 0xb59a48,
    roughness: 0.06,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        "#include <common>\nattribute float aBurst;\nvarying float vBurst;\nvarying vec3 vOn;",
      )
      .replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nvBurst = aBurst;\nvOn = position;",
      );
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying float vBurst;\nvarying vec3 vOn;")
      .replace(
        "#include <opaque_fragment>",
        `float rim = pow(1.0 - abs(dot(normal, normalize(vViewPosition))), 2.2);
        float foot = smoothstep(0.35, -0.05, vOn.y);
        float torn = smoothstep(vBurst * 2.2 - 1.1, vBurst * 2.2 - 0.9, -vOn.y + 0.12 * sin(atan(vOn.z, vOn.x) * 7.0));
        diffuseColor.a = torn * clamp(0.1 + 0.6 * rim + 0.5 * foot + dot(reflectedLight.directSpecular, vec3(0.8)), 0.0, 0.95);
        #include <opaque_fragment>`,
      );
  };
  material.customProgramCacheKey = () => "gastric-bubble";
  const mesh = new THREE.InstancedMesh(shape, material, COUNT);
  mesh.frustumCulled = false;
  mesh.renderOrder = 2;
  const place = () => ({
    ...spot(),
    size: 0.035 + 0.1 * random() ** 2,
    life: 2.2 + 3.5 * random(),
    wait: 5 * random(),
    age: 0,
  });
  const all = Array.from({ length: COUNT }, place);
  const matrix = new THREE.Matrix4();
  const at = new THREE.Vector3();
  const scale = new THREE.Vector3();
  const still = new THREE.Quaternion();
  return {
    mesh,
    update(dt, level, push, popped) {
      for (const i of indices(0, COUNT)) {
        const bubble = all[i];
        if (!bubble) continue;
        bubble.age += dt;
        const t = bubble.age - bubble.wait;
        const size = Math.min(bubble.size, bubble.room * 0.5);
        const grown = size * smoothstep(0, bubble.life, t) ** 0.7;
        const gone = clamp01((t - bubble.life) / BURST);
        at.set(bubble.x, level(bubble.x, bubble.z), bubble.z);
        if (t > 0 && t < bubble.life) push(bubble.x, bubble.z, size * 1.5, 0.9 * size * dt);
        if (t >= bubble.life && t - dt < bubble.life) {
          push(bubble.x, bubble.z, size * 1.3, -1.6 * size);
          popped(size, at);
        }
        burst.setX(i, gone);
        const wobble = 0.04 * Math.sin(t * 5 + i);
        scale
          .set(grown * (1 + wobble), grown * (0.9 - wobble), grown * (1 + wobble))
          .multiplyScalar(t > 0 ? 1 + 0.18 * gone : 0);
        mesh.setMatrixAt(i, matrix.compose(at, still, scale));
        if (gone >= 1) all[i] = place();
      }
      mesh.instanceMatrix.needsUpdate = true;
      burst.needsUpdate = true;
    },
  };
}

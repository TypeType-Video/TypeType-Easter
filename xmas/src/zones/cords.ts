import * as THREE from "three";

const PARTED = `#include <project_vertex>
vec3 strand = (modelViewMatrix * instanceMatrix * vec4(0.0, transformed.y, 0.0, 1.0)).xyz;
float ends = smoothstep(0.5, 0.3, abs(transformed.y));
float near = exp(-dot(strand, strand) / 0.1);
mvPosition.xy += ends * 0.3 * near * strand.xy / max(0.02, length(strand.xy));
gl_Position = projectionMatrix * mvPosition;`;

export type Cords = {
  readonly mesh: THREE.InstancedMesh;
  tie(k: number, a: THREE.Vector3, b: THREE.Vector3, radius: number): void;
};

function cordMaterial(): THREE.Material {
  const material = new THREE.MeshStandardMaterial({ color: 0x7c6658, roughness: 0.55 });
  material.customProgramCacheKey = () => "cord";
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace("#include <project_vertex>", PARTED);
  };
  return material;
}

export function createCords(count: number): Cords {
  const mesh = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(1, 0.55, 1, 8, 16, true),
    cordMaterial(),
    count,
  );
  mesh.frustumCulled = false;
  const mid = new THREE.Vector3();
  const matrix = new THREE.Matrix4();
  const turn = new THREE.Quaternion();
  const up = new THREE.Vector3(0, 1, 0);
  const span = new THREE.Vector3();
  return {
    mesh,
    tie(k, a, b, radius) {
      span.subVectors(b, a);
      turn.setFromUnitVectors(up, span.clone().normalize());
      matrix.compose(
        mid.addVectors(a, b).multiplyScalar(0.5),
        turn,
        new THREE.Vector3(radius, span.length(), radius),
      );
      mesh.setMatrixAt(k, matrix);
    },
  };
}

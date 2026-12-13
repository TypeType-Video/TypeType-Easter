import * as THREE from "three";
import { injectSky } from "./sky-light";

const BEND_FROM = -0.035;
const BEND_TO = 0.02;

const DECLARE = `#include <common>
attribute vec4 bendX;
attribute vec4 bendY;
attribute vec4 bendZ;`;

const NORMAL = `#include <beginnormal_vertex>
float bendFront = smoothstep(${BEND_FROM.toFixed(3)}, ${BEND_TO.toFixed(3)}, position.z);
mat4 bendLocal = mat4(vec4(bendX.xyz, 0.0), vec4(bendY.xyz, 0.0), vec4(bendZ.xyz, 0.0), vec4(bendX.w, bendY.w, bendZ.w, 1.0));
objectNormal = normalize(mix(mat3(bendLocal) * objectNormal, objectNormal, bendFront));`;

const VERTEX = `#include <begin_vertex>
transformed = mix((bendLocal * vec4(transformed, 1.0)).xyz, transformed, bendFront);`;

export type RatBodies = {
  begin(): void;
  put(front: THREE.Matrix4, rear: THREE.Matrix4): void;
  end(): void;
};

export function ratBodies(
  group: THREE.Group,
  geometry: THREE.BufferGeometry,
  capacity: number,
): RatBodies {
  const columns = ["bendX", "bendY", "bendZ"].map((name) => {
    const attribute = new THREE.InstancedBufferAttribute(new Float32Array(capacity * 4), 4);
    attribute.setUsage(THREE.DynamicDrawUsage);
    geometry.setAttribute(name, attribute);
    return attribute;
  });
  const material = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.5,
    vertexColors: true,
    dithering: true,
    sheen: 0.8,
    sheenRoughness: 0.35,
    sheenColor: new THREE.Color(0x4a3a2a),
    specularIntensity: 0.6,
  });
  material.onBeforeCompile = (shader) => {
    injectSky(shader);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", DECLARE)
      .replace("#include <beginnormal_vertex>", NORMAL)
      .replace("#include <begin_vertex>", VERTEX);
  };
  const mesh = new THREE.InstancedMesh(geometry, material, capacity);
  mesh.frustumCulled = false;
  mesh.count = 0;
  group.add(mesh);
  const inverse = new THREE.Matrix4();
  const local = new THREE.Matrix4();
  const state = { n: 0 };
  return {
    begin() {
      state.n = 0;
    },
    put(front, rear) {
      if (state.n >= capacity) return;
      mesh.setMatrixAt(state.n, front);
      local.multiplyMatrices(inverse.copy(front).invert(), rear);
      const e = local.elements;
      columns.forEach((column, c) => {
        column.setXYZW(
          state.n,
          e[c * 4] ?? 0,
          e[c * 4 + 1] ?? 0,
          e[c * 4 + 2] ?? 0,
          e[12 + c] ?? 0,
        );
      });
      state.n += 1;
    },
    end() {
      mesh.count = state.n;
      mesh.instanceMatrix.needsUpdate = true;
      for (const column of columns) column.needsUpdate = true;
    },
  };
}

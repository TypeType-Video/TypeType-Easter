import * as THREE from "three";
import { lineage } from "../core/lineage";
import { indices } from "../core/range";
import type { HumanModel } from "./human-model";

const UNDER_CLOTH = 0.008;
const UNDER_BOOT = 0.014;

export type HumanLook = {
  readonly name: string;
  compile(shader: THREE.WebGLProgramParametersWithUniforms, material: THREE.Material): void;
};

export type HumanFace = { show: boolean };

export function dressHuman(model: HumanModel, extra?: HumanLook): HumanFace {
  const face = { value: 0 };
  for (const mesh of model.meshes) {
    headWeights(mesh);
    const colors = mesh.geometry.getAttribute("color");
    if (colors !== undefined) {
      mesh.geometry.setAttribute("covered", colors);
      mesh.geometry.deleteAttribute("color");
    }
    const covered = mesh.geometry.getAttribute("covered") !== undefined;
    const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const material of materials) {
      if (!(material instanceof THREE.MeshStandardMaterial)) continue;
      material.vertexColors = false;
      material.transparent = false;
      material.depthWrite = true;
      material.alphaTest = covered ? 0 : 0.5;
      material.side = covered ? THREE.FrontSide : THREE.DoubleSide;
      material.onBeforeCompile = (shader) => {
        shader.uniforms.uFace = face;
        shader.vertexShader = shader.vertexShader
          .replace(
            "#include <common>",
            "#include <common>\nattribute float head;\nvarying float vHead;",
          )
          .replace("#include <begin_vertex>", "#include <begin_vertex>\nvHead = head;");
        shader.fragmentShader = shader.fragmentShader
          .replace(
            "#include <common>",
            "#include <common>\nuniform float uFace;\nvarying float vHead;",
          )
          .replace(
            "#include <clipping_planes_fragment>",
            "#include <clipping_planes_fragment>\nif (vHead > 0.5 && uFace < 0.5) discard;",
          );
        if (covered) {
          shader.vertexShader = shader.vertexShader
            .replace(
              "#include <common>",
              "#include <common>\nattribute vec4 covered;\nvarying float vBoot;",
            )
            .replace(
              "#include <skinning_vertex>",
              `#include <skinning_vertex>\nvBoot = covered.g;\ntransformed -= normalize(objectNormal) * (covered.r * ${UNDER_CLOTH.toFixed(4)} + covered.g * ${UNDER_BOOT.toFixed(4)});`,
            );
          shader.fragmentShader = shader.fragmentShader
            .replace("#include <common>", "#include <common>\nvarying float vBoot;")
            .replace(
              "#include <clipping_planes_fragment>",
              "#include <clipping_planes_fragment>\nif (vBoot > 0.5) discard;",
            );
        }
        extra?.compile(shader, material);
      };
      material.customProgramCacheKey = () =>
        `human-${extra?.name ?? "plain"}-${covered ? "skin" : "cloth"}`;
      material.needsUpdate = true;
    }
  }
  return {
    get show() {
      return face.value > 0.5;
    },
    set show(on) {
      face.value = on ? 1 : 0;
    },
  };
}

function headWeights(mesh: THREE.SkinnedMesh): void {
  const head = mesh.skeleton.bones.find((b) => b.name === "head");
  const index = mesh.geometry.getAttribute("skinIndex");
  const weight = mesh.geometry.getAttribute("skinWeight");
  const out = new Float32Array(index.count);
  if (head) {
    const under = new Set<number>();
    mesh.skeleton.bones.forEach((bone, i) => {
      for (const b of lineage(bone)) if (b === head) under.add(i);
    });
    for (const v of indices(0, index.count)) {
      for (const k of indices(0, 4))
        if (under.has(index.getComponent(v, k))) out[v] = (out[v] ?? 0) + weight.getComponent(v, k);
    }
  }
  mesh.geometry.setAttribute("head", new THREE.BufferAttribute(out, 1));
}

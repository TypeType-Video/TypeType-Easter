import * as THREE from "three";
import { indices } from "../core/range";
import { ink, type Screen } from "./pixel";

export type Bone = { x: number; y: number; w: number; h: number; px: number };
export function createBones(sheet: Screen, max: number) {
  const g = new THREE.BufferGeometry();
  const at = new THREE.BufferAttribute(new Float32Array(max * 12), 3);
  const uv = new THREE.BufferAttribute(new Float32Array(max * 8), 2);
  const ix: number[] = [];
  at.setUsage(THREE.DynamicDrawUsage);
  uv.setUsage(THREE.DynamicDrawUsage);
  for (const i of indices(0, max)) {
    const a = i * 4;
    ix.push(a, a + 1, a + 2, a + 2, a + 1, a + 3);
  }
  g.setAttribute("position", at);
  g.setAttribute("uv", uv);
  g.setIndex(ix);
  const mesh = new THREE.Mesh(g, ink(sheet));
  mesh.frustumCulled = false;
  const used = { n: 0 };
  const along = new THREE.Vector3();
  const side = new THREE.Vector3();
  const mid = new THREE.Vector3();
  return {
    mesh,
    begin(): void {
      used.n = 0;
    },
    put(a: THREE.Vector3, b: THREE.Vector3, o: Bone, eye: THREE.Vector3, flip = 1): void {
      if (used.n >= max) return;
      const i = used.n++ * 4;
      along.copy(b).sub(a).normalize();
      mid.copy(a).add(b).multiplyScalar(0.5).sub(eye);
      side
        .crossVectors(along, mid)
        .normalize()
        .multiplyScalar((flip * o.w * o.px) / 2);
      at.setXYZ(i, a.x - side.x, a.y - side.y, a.z - side.z);
      at.setXYZ(i + 1, a.x + side.x, a.y + side.y, a.z + side.z);
      at.setXYZ(i + 2, b.x - side.x, b.y - side.y, b.z - side.z);
      at.setXYZ(i + 3, b.x + side.x, b.y + side.y, b.z + side.z);
      const u0 = o.x / sheet.w;
      const u1 = (o.x + o.w) / sheet.w;
      const v0 = 1 - o.y / sheet.h;
      const v1 = 1 - (o.y + o.h) / sheet.h;
      uv.setXY(i, u0, v0);
      uv.setXY(i + 1, u1, v0);
      uv.setXY(i + 2, u0, v1);
      uv.setXY(i + 3, u1, v1);
    },
    end(): void {
      g.setDrawRange(0, used.n * 6);
      at.needsUpdate = true;
      uv.needsUpdate = true;
    },
  };
}

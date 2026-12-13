import * as THREE from "three";
import { PX } from "./pixel";

export function createBits(max: number) {
  const mesh = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(PX, PX),
    new THREE.MeshBasicMaterial({ color: 0xffffff }),
    max,
  );
  const o = new THREE.Object3D();
  const c = new THREE.Color();
  const used = { n: 0 };
  mesh.frustumCulled = false;
  mesh.setColorAt(0, c);
  return {
    mesh,
    begin(): void {
      used.n = 0;
    },
    put(x: number, y: number, z: number, size: number, r: number, g: number, b: number): void {
      if (used.n >= max || z > -2) return;
      o.position.set(x, y, z);
      o.scale.setScalar(size * Math.min(1, (-z - 2) / 6));
      o.updateMatrix();
      mesh.setMatrixAt(used.n, o.matrix);
      mesh.setColorAt(used.n, c.setRGB(r, g, b));
      used.n++;
    },
    end(): void {
      mesh.count = used.n;
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    },
  };
}

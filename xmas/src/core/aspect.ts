import type * as THREE from "three";

export function fitAspect(camera: THREE.PerspectiveCamera): void {
  const want = innerWidth / innerHeight;
  if (Math.abs(camera.aspect - want) < 1e-3) return;
  camera.aspect = want;
  camera.updateProjectionMatrix();
}

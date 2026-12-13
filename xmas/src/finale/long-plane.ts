import * as THREE from "three";

const CELL = 0.84;

export function longPlane(width: number, height: number): THREE.PlaneGeometry {
  return new THREE.PlaneGeometry(width, height, Math.ceil(width / CELL), Math.ceil(height / CELL));
}

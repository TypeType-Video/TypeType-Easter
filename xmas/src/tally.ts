import * as THREE from "three";
import { MOUTH, SIDES } from "./burrow";
import { range, rangeTo } from "./core/range";
import { tallyCanvas } from "./loop";
import type { Surface } from "./surface";

const AT = MOUTH - 4;
const LONG = 0.62;
const ROWS = 8;
const COLS = 6;

export function carveTally(
  scene: THREE.Object3D,
  surface: Surface,
  count: number,
  seed: number,
): void {
  if (count <= 0) return;
  const texture = new THREE.CanvasTexture(tallyCanvas(count, seed));
  texture.colorSpace = THREE.SRGBColorSpace;
  const material = new THREE.MeshLambertMaterial({
    map: texture,
    bumpMap: texture,
    bumpScale: 0.6,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -2,
  });
  const positions: number[] = [];
  const uvs: number[] = [];
  const index: number[] = [];
  const point = new THREE.Vector3();
  const normal = new THREE.Vector3();
  const from = surface.ringOf(AT);
  const span = LONG / surface.step;
  for (const r of rangeTo(0, ROWS)) {
    for (const c of rangeTo(0, COLS)) {
      const u = SIDES / 2 - 2.2 + (c / COLS) * 4.4;
      surface.at(u, from + (r / ROWS) * span, point, normal);
      point.addScaledVector(normal, 0.018);
      positions.push(point.x, point.y, point.z);
      uvs.push(r / ROWS, c / COLS);
    }
  }
  for (const r of range(0, ROWS)) {
    for (const c of range(0, COLS)) {
      const a = r * (COLS + 1) + c;
      const b = a + COLS + 1;
      index.push(a, b, a + 1, a + 1, b, b + 1);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  scene.add(new THREE.Mesh(geometry, material));
}

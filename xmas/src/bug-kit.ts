import * as THREE from "three";
import type { Body } from "./surface";

export type Batch = { begin(): void; put(matrix: THREE.Matrix4): void; end(): void };

export function batch(
  group: THREE.Group,
  geometry: THREE.BufferGeometry,
  material: THREE.Material,
  capacity: number,
): Batch {
  const mesh = new THREE.InstancedMesh(geometry, material, capacity);
  mesh.frustumCulled = false;
  mesh.count = 0;
  group.add(mesh);
  const state = { n: 0 };
  return {
    begin() {
      state.n = 0;
    },
    put(matrix) {
      if (state.n < capacity) mesh.setMatrixAt(state.n++, matrix);
    },
    end() {
      mesh.count = state.n;
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}

const frame = new THREE.Matrix4();
const local = new THREE.Matrix4();
const turn = new THREE.Quaternion();
const euler = new THREE.Euler(0, 0, 0, "YZX");
const at = new THREE.Vector3();
const size = new THREE.Vector3();
const lift = new THREE.Vector3();

export function pose(b: Body, height: number, stretch = 1): THREE.Matrix4 {
  frame.makeBasis(b.right, b.normal, b.forward);
  lift.copy(b.position).addScaledVector(b.normal, height);
  frame.setPosition(lift);
  if (stretch !== 1) frame.multiply(local.makeScale(1, 1 / Math.sqrt(stretch), stretch));
  return frame;
}

export function limb(
  base: THREE.Matrix4,
  out: THREE.Matrix4,
  x: number,
  y: number,
  z: number,
  side: number,
  swing: number,
  droop: number,
  length: number,
  thick: number,
): THREE.Matrix4 {
  at.set(x * side, y, z);
  euler.set(0, side > 0 ? -swing : Math.PI + swing, -droop);
  turn.setFromEuler(euler);
  size.set(length, thick, thick);
  local.compose(at, turn, size);
  return out.multiplyMatrices(base, local);
}

const xAxis = new THREE.Vector3();
const yAxis = new THREE.Vector3();
const zAxis = new THREE.Vector3();

export function link(
  out: THREE.Matrix4,
  from: THREE.Vector3,
  to: THREE.Vector3,
  up: THREE.Vector3,
  thick: number,
  over = 1.15,
): THREE.Matrix4 {
  xAxis.subVectors(from, to);
  const length = Math.max(1e-5, xAxis.length());
  xAxis.divideScalar(length);
  yAxis.copy(up).addScaledVector(xAxis, -up.dot(xAxis)).normalize();
  zAxis.crossVectors(xAxis, yAxis);
  out.makeBasis(xAxis, yAxis, zAxis);
  out.scale(size.set(length * over, thick, thick));
  out.setPosition(to);
  return out;
}

export function segment(
  out: THREE.Matrix4,
  from: THREE.Vector3,
  to: THREE.Vector3,
  up: THREE.Vector3,
  scale: number,
): THREE.Matrix4 {
  zAxis.subVectors(from, to).normalize();
  yAxis.copy(up).addScaledVector(zAxis, -up.dot(zAxis)).normalize();
  xAxis.crossVectors(yAxis, zAxis);
  out.makeBasis(xAxis, yAxis, zAxis);
  out.scale(size.set(scale, scale, scale));
  out.setPosition(to);
  return out;
}

const hip = new THREE.Vector3();
const knee = new THREE.Vector3();
const foot = new THREE.Vector3();
const up = new THREE.Vector3();

export function leg(
  into: Batch,
  out: THREE.Matrix4,
  base: THREE.Matrix4,
  side: number,
  x: number,
  y: number,
  z: number,
  angle: number,
  length: number,
  ground: number,
  lift: number,
  thick: number,
): void {
  const dx = side * Math.cos(angle);
  const dz = Math.sin(angle);
  hip.set(side * x, y, z).applyMatrix4(base);
  knee
    .set(side * x + dx * length * 0.42, y + length * 0.3 + lift, z + dz * length * 0.42)
    .applyMatrix4(base);
  foot.set(side * x + dx * length, ground + lift * 0.6, z + dz * length).applyMatrix4(base);
  up.setFromMatrixColumn(base, 1).normalize();
  into.put(link(out, knee, hip, up, thick));
  into.put(link(out, foot, knee, up, thick * 0.7, 1.05));
}

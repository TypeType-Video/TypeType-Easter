import * as THREE from "three";
import { type Burrow, HATCH_Z, HOLE, MOUTH, SIDES } from "./burrow";
import { clamp, smooth } from "./core/ease";
import { mergeParts } from "./core/merge";
import { indices, range } from "./core/range";
import { FRAME_DEPTH } from "./hatch";
import { floorY } from "./path";
import { rock } from "./rock";

const ROUGH = 0.035;
const CELL = 0.06;

type Face = (x: number, y: number, z: number) => readonly [number, number];

function wall(
  width: number,
  height: number,
  seed: number,
  turn: (geometry: THREE.BufferGeometry) => void,
  at: THREE.Vector3,
  face: Face,
  rough = ROUGH,
): THREE.BufferGeometry {
  const geometry = new THREE.PlaneGeometry(
    width,
    height,
    Math.ceil(width / CELL),
    Math.ceil(height / CELL),
  );
  const position = geometry.getAttribute("position");
  for (const i of indices(0, position.count)) {
    const x = position.getX(i);
    const y = position.getY(i);
    const edge = smooth(
      clamp(Math.min(width / 2 - Math.abs(x), height / 2 - Math.abs(y)) / 0.08, 0, 1),
    );
    position.setZ(i, -(0.5 + 0.5 * rock(x * 3 + seed, y * 3, seed)) * rough * edge);
  }
  turn(geometry);
  geometry.translate(at.x, at.y, at.z);
  const moved = geometry.getAttribute("position");
  const uv = geometry.getAttribute("uv");
  for (const i of indices(0, moved.count))
    uv.setXY(i, ...face(moved.getX(i), moved.getY(i), moved.getZ(i)));
  geometry.computeVertexNormals();
  return geometry;
}

function lintel(
  tube: THREE.BufferGeometry,
  hx: number,
  bottom: number,
  top: number,
  cy: number,
): THREE.BufferGeometry {
  const ring = tube.getAttribute("position");
  const inner: THREE.Vector2[] = [];
  const outer: THREE.Vector2[] = [];
  const sides: number[] = [];
  for (const i of indices(0, SIDES + 1)) {
    const point = new THREE.Vector2(ring.getX(i), ring.getY(i));
    const dx = point.x - hx;
    const dy = point.y - cy;
    const tx = dx > 1e-6 ? HOLE / dx : dx < -1e-6 ? -HOLE / dx : Number.POSITIVE_INFINITY;
    const ty =
      dy > 1e-6 ? (top - cy) / dy : dy < -1e-6 ? (bottom - cy) / dy : Number.POSITIVE_INFINITY;
    const t = Math.min(tx, ty);
    inner.push(point);
    outer.push(new THREE.Vector2(hx + dx * t, cy + dy * t));
    sides.push(tx <= ty ? Math.sign(dx) * 1 : Math.sign(dy) * 2);
  }
  const positions: number[] = [];
  const triangle = (a: THREE.Vector2, b: THREE.Vector2, c: THREE.Vector2): void => {
    positions.push(a.x, a.y, MOUTH, b.x, b.y, MOUTH, c.x, c.y, MOUTH);
  };
  for (const i of indices(0, SIDES)) {
    const a = inner[i];
    const b = inner[i + 1];
    const p = outer[i];
    const q = outer[i + 1];
    if (!a || !b || !p || !q) continue;
    triangle(a, p, b);
    triangle(b, p, q);
    const from = sides[i] ?? 0;
    const to = sides[i + 1] ?? 0;
    if (from !== to) {
      const vertical = Math.abs(from) === 1 ? from : to;
      const horizontal = Math.abs(from) === 2 ? from : to;
      triangle(p, new THREE.Vector2(hx + vertical * HOLE, horizontal > 0 ? top : bottom), q);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute(
    "uv",
    new THREE.Float32BufferAttribute(
      positions.flatMap((value, k) => (k % 3 === 2 ? [] : [value])),
      2,
    ),
  );
  geometry.computeVertexNormals();
  if (geometry.getAttribute("normal").getZ(0) < 0) {
    for (const k of range(0, positions.length, 9)) {
      for (const c of indices(0, 3))
        [positions[k + 3 + c], positions[k + 6 + c]] = [
          positions[k + 6 + c] ?? 0,
          positions[k + 3 + c] ?? 0,
        ];
    }
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute(
      "uv",
      new THREE.Float32BufferAttribute(
        positions.flatMap((value, k) => (k % 3 === 2 ? [] : [value])),
        2,
      ),
    );
    geometry.computeVertexNormals();
  }
  geometry.setIndex(Array.from({ length: positions.length / 3 }, (_, k) => k));
  return geometry;
}

export function shaftGeometry(burrow: Burrow, tube: THREE.BufferGeometry): THREE.BufferGeometry {
  const hx = burrow.hatchX;
  const top = floorY(HATCH_Z) + 0.015 - FRAME_DEPTH;
  const bottom = burrow.floorY(HATCH_Z);
  const height = top - bottom;
  const cy = (top + bottom) / 2;
  const mouthCentre = (burrow.floorY(MOUTH - 0.001) + burrow.ceilingY(MOUTH - 0.001)) / 2;
  const sideFace: Face = (_, y, z) => [z, y];
  const endFace: Face = (x, y) => [x, y];
  const parts = [
    wall(
      2 * HOLE,
      height,
      1.7,
      (g) => g.rotateY(Math.PI / 2),
      new THREE.Vector3(hx - HOLE, cy, HATCH_Z),
      sideFace,
    ),
    wall(
      2 * HOLE,
      height,
      4.1,
      (g) => g.rotateY(-Math.PI / 2),
      new THREE.Vector3(hx + HOLE, cy, HATCH_Z),
      sideFace,
    ),
    wall(
      2 * HOLE,
      height,
      7.3,
      (g) => g.rotateY(Math.PI),
      new THREE.Vector3(hx, cy, HATCH_Z + HOLE),
      endFace,
    ),
    wall(
      2 * HOLE,
      2 * HOLE,
      9.9,
      (g) => g.rotateX(-Math.PI / 2),
      new THREE.Vector3(hx, bottom, HATCH_Z),
      (x, _, z) => [hx - x, -z],
      0,
    ),
    lintel(tube, hx, bottom, top, mouthCentre),
  ];
  return mergeParts(parts, "shaft");
}

import * as THREE from "three";
import { mergeParts } from "./core/merge";
import { indices } from "./core/range";
import { DOOR_Z, END, floorY, type Path, RISE, RUN, roofSag, STAIR_TOP, STEPS } from "./path";
import { rock } from "./rock";

export const RING = 0.1;
const CORNER = 0.22;
const SINK = 0.25;

type Profile = { x: number; y: number; nx: number; ny: number }[];

function profile(path: Path, z: number): Profile {
  const half = path.halfWidth(z);
  const cx = path.centerX(z);
  const bottom = floorY(z) - SINK;
  const top = path.ceilingY(z);
  const points: Profile = [];
  const wall = (side: number): void => {
    const steps = Math.max(4, Math.ceil((top - bottom) / 0.12));
    for (const i of indices(0, steps + 1)) {
      const y = bottom + (top - CORNER - bottom) * (i / steps);
      points.push({ x: cx + side * half, y, nx: -side, ny: 0 });
    }
  };
  wall(-1);
  {
    for (const i of indices(1, 6 + 1)) {
      const a = Math.PI - (i / 7) * (Math.PI / 2);
      points.push({
        x: cx - half + CORNER + Math.cos(a) * CORNER,
        y: top - CORNER + Math.sin(a) * CORNER,
        nx: -Math.cos(a),
        ny: -Math.sin(a),
      });
    }
    const span = Math.ceil((2 * (half - CORNER)) / 0.12);
    for (const i of indices(0, span + 1))
      points.push({
        x: cx - half + CORNER + (2 * (half - CORNER) * i) / span,
        y: top,
        nx: 0,
        ny: -1,
      });
    for (const i of indices(1, 6 + 1)) {
      const a = Math.PI / 2 - (i / 7) * (Math.PI / 2);
      points.push({
        x: cx + half - CORNER + Math.cos(a) * CORNER,
        y: top - CORNER + Math.sin(a) * CORNER,
        nx: -Math.cos(a),
        ny: -Math.sin(a),
      });
    }
  }
  const right: Profile = [];
  const before = points.length;
  wall(1);
  right.push(...points.splice(before).reverse());
  points.push(...right);
  return points;
}

export function tunnelGeometry(path: Path): THREE.BufferGeometry {
  const rings: Profile[] = [];
  const zs: number[] = [];
  for (const zAt = { z: DOOR_Z + 0.05 }; zAt.z >= END - 0.4; zAt.z -= RING) {
    const z = zAt.z;
    zs.push(z);
    rings.push(profile(path, z));
  }
  const positions: number[] = [];
  const uvs: number[] = [];
  const index: number[] = [];
  const offsets: number[] = [];
  rings.forEach((ring, r) => {
    offsets.push(positions.length / 3);
    const z = zs[r] ?? 0;
    const amount = roofSag(z);
    const arcs: number[] = [];
    ring.forEach((p, k) => {
      const before = ring[k - 1];
      arcs.push((arcs[k - 1] ?? 0) + (before ? Math.hypot(p.x - before.x, p.y - before.y) : 0));
    });
    const middle = (arcs[arcs.length - 1] ?? 0) / 2;
    for (const arc of arcs) uvs.push(arc - middle, -z);
    for (const p of ring) {
      const d = rock(p.x, p.y, z) * amount * 2;
      const edge = Math.min(1, Math.max(0, (p.y - (floorY(z) - SINK)) / 0.3));
      positions.push(
        p.x - p.nx * d * edge,
        p.y - p.ny * d * edge,
        z + rock(p.y, z, p.x) * amount * 0.6,
      );
    }
  });
  for (const r of indices(0, rings.length - 1)) {
    const a = rings[r];
    const b = rings[r + 1];
    const oa = offsets[r];
    const ob = offsets[r + 1];
    if (!a || !b || oa === undefined || ob === undefined) continue;
    const strip = (fromA: number, toA: number, fromB: number, toB: number): void => {
      const na = toA - fromA;
      const nb = toB - fromB;
      const state = { i: 0, j: 0 };
      while (state.i < na || state.j < nb) {
        const advanceA =
          state.j >= nb || (state.i < na && (state.i + 1) / na <= (state.j + 1) / nb);
        if (advanceA) {
          index.push(oa + fromA + state.i, ob + fromB + state.j, oa + fromA + state.i + 1);
          state.i += 1;
        } else {
          index.push(oa + fromA + state.i, ob + fromB + state.j, ob + fromB + state.j + 1);
          state.j += 1;
        }
      }
    };
    strip(0, a.length - 1, 0, b.length - 1);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

export function faceGeometry(path: Path): THREE.BufferGeometry {
  const geometry = new THREE.PlaneGeometry(2.6, 2.2, 40, 34);
  const position = geometry.getAttribute("position");
  const uv = geometry.getAttribute("uv");
  const z = END - 0.32;
  const cx = path.centerX(END);
  const floor = floorY(END) - SINK;
  for (const i of indices(0, position.count)) {
    const x = cx + position.getX(i);
    const y = floor + 1.1 + position.getY(i);
    position.setXYZ(i, x, y, z + rock(x * 1.4, y * 1.4, 3.3) * 0.35);
    uv.setXY(i, x, y);
  }
  geometry.computeVertexNormals();
  return geometry;
}

export function stairGeometry(path: Path): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const landing = new THREE.BoxGeometry(
    2 * path.halfWidth(DOOR_Z) + 0.2,
    0.6,
    DOOR_Z + 0.16 - STAIR_TOP,
  );
  landing.translate(0, -0.3, (DOOR_Z + 0.16 + STAIR_TOP) / 2);
  parts.push(landing);
  for (const i of indices(1, STEPS + 1)) {
    const z = STAIR_TOP - (i - 0.5) * RUN;
    const width = 2 * path.halfWidth(z) + 0.2;
    const height = 0.6;
    const box = new THREE.BoxGeometry(width, height, RUN + 0.004, 1, 1, 1);
    box.translate(path.centerX(z), -i * RISE - height / 2, z);
    parts.push(box);
  }
  const merged = mergeParts(parts, "stair");
  merged.userData.planar = true;
  return merged;
}

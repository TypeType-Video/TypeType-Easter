import * as THREE from "three";
import { BURROW_END, type Burrow, LUMP, MOUTH, opening, RING, SIDES, WIDEST_TILE } from "./burrow";
import { clamp, smooth } from "./core/ease";
import { indices, range } from "./core/range";
import { rock } from "./rock";
import { type Surface, surfaceOf } from "./surface";

export function burrowGeometry(burrow: Burrow): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const index: number[] = [];
  const girths: number[] = [];
  const live = { rings: 0 };
  for (const zAt = { z: MOUTH }; zAt.z >= BURROW_END; zAt.z -= RING) {
    const z = zAt.z;
    const box = 1 - opening(z);
    const size = smooth(clamp((z - BURROW_END) / 0.6, 0, 1));
    const rough = size * smooth(clamp((MOUTH - z) / 0.35, 0, 1)) * (1 - 0.6 * burrow.squeeze(z));
    const floor = burrow.floorY(z);
    const ceiling = burrow.ceilingY(z);
    const mid = (floor + ceiling) / 2;
    const half = (ceiling - floor) / 2;
    const width = burrow.halfWidth(z);
    const cx = burrow.centerX(z);
    const power = 2 / (2.6 + 2.4 * box);
    const held = { along: 0, lastX: 0, lastY: 0 };
    const ring: number[] = [];
    for (const i of indices(0, SIDES + 1)) {
      const t = (Math.PI * 2 * i) / SIDES;
      const sx = Math.sin(t);
      const cy = Math.cos(t);
      const ux = Math.sign(sx) * Math.abs(sx) ** power;
      const uy = Math.sign(cy) * Math.abs(cy) ** power;
      const bareX = cx + width * size * ux;
      const bareY = Math.max(floor - 0.03, mid + half * size * uy);
      const onFloor = uy < -0.8 ? 0.25 : 1;
      const lump =
        (rock(bareX * 2.3, bareY * 2.3, z * 2.3) * LUMP * 2 +
          rock(bareX * 0.7, bareY * 0.7, z * 0.7) * 0.08) *
        onFloor *
        rough;
      const x = bareX - ux * lump;
      const y = bareY - uy * lump;
      if (i > 0) held.along += Math.hypot(x - held.lastX, y - held.lastY);
      held.lastX = x;
      held.lastY = y;
      ring.push(x, y, z + rock(x, y, z * 3) * 0.03 * rough, held.along);
    }
    const middle = ring[(SIDES / 2) * 4 + 3] ?? held.along / 2;
    girths.push(held.along);
    for (const i of indices(0, SIDES + 1)) {
      positions.push(ring[i * 4] ?? 0, ring[i * 4 + 1] ?? 0, ring[i * 4 + 2] ?? 0);
      uvs.push((ring[i * 4 + 3] ?? 0) - middle, -z);
    }
    live.rings += 1;
  }
  const mean = girths.reduce((sum, g) => sum + g, 0) / Math.max(1, girths.length);
  const round = Math.max(1, Math.round(mean / WIDEST_TILE)) * WIDEST_TILE;
  girths.forEach((girth, r) => {
    const stretch = Math.min(4, round / Math.max(girth, 1e-3));
    for (const i of indices(0, SIDES + 1))
      uvs[(r * (SIDES + 1) + i) * 2] = (uvs[(r * (SIDES + 1) + i) * 2] ?? 0) * stretch;
  });
  for (const r of indices(0, live.rings - 1)) {
    for (const i of indices(0, SIDES)) {
      const a = r * (SIDES + 1) + i;
      const b = a + SIDES + 1;
      index.push(a, b, a + 1, a + 1, b, b + 1);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return straightenCaps(inward(geometry, burrow));
}

function straightenCaps(geometry: THREE.BufferGeometry): THREE.BufferGeometry {
  const position = geometry.getAttribute("position");
  const normal = geometry.getAttribute("normal");
  const uv = geometry.getAttribute("uv");
  for (const i of indices(0, position.count)) {
    const z = position.getZ(i);
    if (z > BURROW_END + 0.6) continue;
    const x = position.getX(i);
    const y = position.getY(i);
    const nx = Math.abs(normal.getX(i));
    const ny = Math.abs(normal.getY(i));
    const nz = Math.abs(normal.getZ(i));
    if (nx >= ny && nx >= nz) uv.setXY(i, z, y);
    else if (nz >= ny) uv.setXY(i, x, y);
    else uv.setXY(i, x, z);
  }
  return geometry;
}

function inward(geometry: THREE.BufferGeometry, burrow: Burrow): THREE.BufferGeometry {
  const position = geometry.getAttribute("position");
  const normal = geometry.getAttribute("normal");
  const score = range(0, position.count, 7).reduce((sum, i) => {
    const z = position.getZ(i);
    const ax = burrow.centerX(z) - position.getX(i);
    const ay = (burrow.floorY(z) + burrow.ceilingY(z)) / 2 - position.getY(i);
    return sum + ax * normal.getX(i) + ay * normal.getY(i);
  }, 0);
  if (score >= 0) return geometry;
  const index = geometry.getIndex();
  if (!index) return geometry;
  const flipped = Array.from(index.array);
  for (const i of range(0, flipped.length, 3))
    [flipped[i + 1], flipped[i + 2]] = [flipped[i + 2] ?? 0, flipped[i + 1] ?? 0];
  geometry.setIndex(flipped);
  geometry.computeVertexNormals();
  return geometry;
}

export function burrowSurface(geometry: THREE.BufferGeometry): Surface {
  return surfaceOf(geometry, SIDES, MOUTH, RING, MOUTH, BURROW_END + 1.2);
}

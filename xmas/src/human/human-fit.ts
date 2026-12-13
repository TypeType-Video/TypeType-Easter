import type * as THREE from "three";
import { indices, rangeTo } from "../core/range";

const CELL = 0.02;

type Points = THREE.BufferAttribute | THREE.InterleavedBufferAttribute;
type Grid = Map<string, number[]>;

function key(x: number, y: number, z: number): string {
  return `${Math.floor(x / CELL)},${Math.floor(y / CELL)},${Math.floor(z / CELL)}`;
}

function gridOf(points: Points, keep: (i: number) => boolean): Grid {
  const grid: Grid = new Map();
  for (const i of indices(0, points.count)) {
    if (!keep(i)) continue;
    const k = key(points.getX(i), points.getY(i), points.getZ(i));
    const cell = grid.get(k);
    if (cell) cell.push(i);
    else grid.set(k, [i]);
  }
  return grid;
}

function nearest(
  grid: Grid,
  points: Points,
  x: number,
  y: number,
  z: number,
  most: number,
): number {
  const state = { best: -1, least: Number.POSITIVE_INFINITY };
  for (const reach of rangeTo(1, most)) {
    if (state.best >= 0) break;
    const span = rangeTo(-reach, reach);
    for (const dx of span)
      for (const dy of span)
        for (const dz of span) {
          for (const j of grid.get(key(x + dx * CELL, y + dy * CELL, z + dz * CELL)) ?? []) {
            const d =
              (points.getX(j) - x) ** 2 + (points.getY(j) - y) ** 2 + (points.getZ(j) - z) ** 2;
            if (d < state.least) {
              state.least = d;
              state.best = j;
            }
          }
        }
  }
  return state.best;
}

export function fitShoes(meshes: readonly THREE.SkinnedMesh[]): void {
  const shoes = meshes.find((m) => /shoes/.test(m.name));
  if (!shoes || shoes.geometry.userData.fitted === true) return;
  const body = meshes.find((m) => m.geometry.getAttribute("color") !== undefined);
  if (!body) return;
  const covered = body.geometry.getAttribute("color");
  const skin = body.geometry.getAttribute("position");
  const shoe = shoes.geometry.getAttribute("position");
  const facing = shoes.geometry.getAttribute("normal");

  const shoeGrid = gridOf(shoe, () => true);
  for (const i of indices(0, skin.count)) {
    if (covered.getY(i) >= 0.5) continue;
    const x = skin.getX(i);
    const y = skin.getY(i);
    const z = skin.getZ(i);
    const j = nearest(shoeGrid, shoe, x, y, z, 1);
    if (j < 0) continue;
    const behind =
      (x - shoe.getX(j)) * facing.getX(j) +
      (y - shoe.getY(j)) * facing.getY(j) +
      (z - shoe.getZ(j)) * facing.getZ(j);
    if (behind < 0) covered.setY(i, 1);
  }
  covered.needsUpdate = true;

  const skinGrid = gridOf(skin, (i) => covered.getY(i) >= 0.5);
  const from = {
    index: body.geometry.getAttribute("skinIndex"),
    weight: body.geometry.getAttribute("skinWeight"),
  };
  const to = {
    index: shoes.geometry.getAttribute("skinIndex"),
    weight: shoes.geometry.getAttribute("skinWeight"),
  };
  for (const i of indices(0, shoe.count)) {
    const best = nearest(skinGrid, skin, shoe.getX(i), shoe.getY(i), shoe.getZ(i), 4);
    if (best < 0) continue;
    for (const c of indices(0, 4)) {
      to.index.setComponent(i, c, from.index.getComponent(best, c));
      to.weight.setComponent(i, c, from.weight.getComponent(best, c));
    }
  }
  to.index.needsUpdate = true;
  to.weight.needsUpdate = true;
  shoes.geometry.userData.fitted = true;
}

import * as THREE from "three";
import { range } from "../core/range";
import type { Baker } from "./fissure-bake";
import { chance } from "./slab-shape";

export const STOREY = 3.55;
export const OUT = 7.4;
export const THICK = 0.34;
const STEP = 0.46;

const CONCRETE = new THREE.Color(0x868c94);
const RUST = new THREE.Color(0x7a4226);
const CEILING = new THREE.Color(0xd9d8d0);
const PIPES = [0xb4693a, 0x3f6f9c, 0xa8342c, 0xb9bec2].map((c) => new THREE.Color(c));
const CABLE = new THREE.Color(0x17181b);

function wave(level: number, side: number, z: number): number {
  const a = Math.sin(z * 0.21 + level * 2.1 + side) * 0.55;
  const b = Math.sin(z * 0.57 + level * 4.7 - side * 2) * 0.35;
  return a + b;
}

export function edgeAt(level: number, side: number, z: number): number {
  const k = Math.round(z / STEP);
  const bite = (chance(k, level * 3 + side, 11) - 0.5) * 0.5;
  if (level === 0) return 2.24 + 0.16 * chance(k, side, 12);
  return Math.max(2.35, 2.95 + 0.07 * level + wave(level, side, k * STEP) + bite);
}

export function cutSlab(
  bake: Baker,
  level: number,
  side: -1 | 1,
  from: number,
  to: number,
  floor: (z: number) => THREE.Color,
): void {
  const top = -level * STOREY;
  const first = Math.round(from / STEP);
  const last = Math.round(to / STEP);
  for (const k of range(last, first)) {
    const za = k * STEP;
    const zb = za + STEP;
    const [a, b] = [edgeAt(level, side, za), edgeAt(level, side, zb)];
    const lip = 0.16 + 0.5 * chance(k, level, 13);
    const color = floor(za);
    const low = top - THICK;
    const bulge = (n: number): number => (chance(n, level, 14) - 0.6) * 0.22;
    const mid = [a + bulge(k), b + bulge(k + 1)] as const;
    const deep = [a + 0.1 + 0.2 * chance(k, 2, 15), b + 0.1 + 0.2 * chance(k + 1, 2, 15)] as const;
    const x = (n: number): number => side * n;
    if (level > 0) {
      bake.quad(
        [x(a), top, za],
        [x(b), top, zb],
        [x(b + lip), top, zb],
        [x(a + lip), top, za],
        CONCRETE,
        1,
      );
      bake.quad(
        [x(a + lip), top + 0.004, za],
        [x(b + lip), top + 0.004, zb],
        [x(OUT), top, zb],
        [x(OUT), top, za],
        color,
        0.1,
      );
    }
    bake.quad(
      [x(a), top, za],
      [x(b), top, zb],
      [x(mid[1]), top - 0.16, zb],
      [x(mid[0]), top - 0.16, za],
      CONCRETE,
      1,
    );
    bake.quad(
      [x(mid[0]), top - 0.16, za],
      [x(mid[1]), top - 0.16, zb],
      [x(deep[1]), low, zb],
      [x(deep[0]), low, za],
      CONCRETE,
      1,
    );
    bake.quad(
      [x(deep[0]), low, za],
      [x(deep[1]), low, zb],
      [x(OUT), low, zb],
      [x(OUT), low, za],
      CEILING,
      0.15,
    );
    if (chance(k, level + side, 16) < 0.5) {
      const l = 0.15 + 0.55 * chance(k, level, 17);
      const rod = new THREE.CylinderGeometry(0.009, 0.009, l, 5).rotateZ(Math.PI / 2);
      rod.rotateZ(side * (0.1 + 0.5 * chance(k, 5, 18))).rotateY(chance(k, 6, 19) - 0.5);
      bake.solid(rod.translate(x(a - l / 2 + 0.08), top - 0.1 - 0.12 * chance(k, 7, 20), za), RUST);
    }
    if (chance(k, level + side, 21) < 0.075) hang(bake, x(a + 0.25), low, za, k + level);
    if (chance(k, level + side, 22) < 0.09) {
      const g = new THREE.CylinderGeometry(0.05, 0.05, 2.6, 10).rotateZ(Math.PI / 2);
      const pipe = PIPES[Math.floor(chance(k, level, 23) * PIPES.length)] ?? CEILING;
      bake.solid(g.translate(x(a + 0.95), low - 0.13, za), pipe);
    }
  }
}

function hang(bake: Baker, x: number, y: number, z: number, seed: number): void {
  const l = 0.5 + 1.7 * chance(seed, 1, 24);
  const sway = (chance(seed, 2, 25) - 0.5) * 0.6;
  const line = new THREE.CatmullRomCurve3([
    new THREE.Vector3(x, y, z),
    new THREE.Vector3(x + sway * 0.2, y - l * 0.5, z + sway * 0.4),
    new THREE.Vector3(x + sway, y - l, z + sway * 0.3),
  ]);
  bake.solid(new THREE.TubeGeometry(line, 8, 0.013, 5), CABLE);
}

export function cutWall(
  bake: Baker,
  level: number,
  side: -1 | 1,
  z: number,
  low: THREE.Color,
  high: THREE.Color,
): void {
  const base = -level * STOREY;
  const top = base + STOREY - THICK;
  const rows = 8;
  const tall = (top - base) / rows;
  const jag = (j: number): number =>
    edgeAt(level, side, z) +
    0.15 +
    0.75 * chance(j, level * 7 + side, z) +
    0.12 * j * chance(z, level);
  for (const j of range(0, rows)) {
    const [a, b] = [jag(j), jag(j + 1)];
    const [ya, yb] = [base + j * tall, base + (j + 1) * tall];
    const color = j < 3 ? low : high;
    const x = (n: number): number => side * n;
    for (const face of [-0.07, 0.07])
      bake.quad(
        ...((side * face > 0
          ? [
              [x(a), ya, z + face],
              [x(OUT), ya, z + face],
              [x(OUT), yb, z + face],
              [x(b), yb, z + face],
            ]
          : [
              [x(a), ya, z + face],
              [x(b), yb, z + face],
              [x(OUT), yb, z + face],
              [x(OUT), ya, z + face],
            ]) as [V, V, V, V]),
        color,
      );
    bake.quad(
      [x(a), ya, z - 0.07],
      [x(a), ya, z + 0.07],
      [x(b), yb, z + 0.07],
      [x(b), yb, z - 0.07],
      CONCRETE,
      1,
    );
  }
}

type V = readonly [number, number, number];

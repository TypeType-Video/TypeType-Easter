import * as THREE from "three";
import { indices } from "../core/range";

type Point = readonly [number, number, number];

const CAP_TOP = 0.2;

const PEAR = [
  [0.0, -0.1],
  [0.026, -0.096],
  [0.058, -0.077],
  [0.083, -0.042],
  [0.09, -0.004],
  [0.079, 0.038],
  [0.052, 0.08],
  [0.039, 0.112],
  [0.037, 0.13],
] as const;
const CAP = [
  [0.041, 0.118],
  [0.046, 0.126],
  [0.041, 0.138],
  [0.047, 0.148],
  [0.042, 0.16],
  [0.047, 0.17],
  [0.04, 0.186],
  [0.018, 0.206],
  [0.0, 0.208],
] as const;

const lathe = (of: readonly (readonly [number, number])[]): THREE.BufferGeometry =>
  new THREE.LatheGeometry(
    new THREE.SplineCurve(of.map(([x, y]) => new THREE.Vector2(x, y)))
      .getPoints(26)
      .map((p) => new THREE.Vector2(Math.max(0, p.x), p.y)),
    28,
  );

const thread = (at: readonly Point[], r: number, n: number): THREE.BufferGeometry =>
  new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3(at.map((p) => new THREE.Vector3(...p))),
    n,
    r,
    6,
  );

export function cordOf(length: number, radius: number): THREE.BufferGeometry {
  const kinks = Array.from(
    indices(0, 9),
    (i): Point => [
      Math.sin(i * 2.4) * 0.006 * Math.min(1, 8 - i),
      CAP_TOP + (i / 8) * (length - CAP_TOP),
      Math.cos(i * 1.7) * 0.005 * Math.min(1, 8 - i),
    ],
  );
  return thread(kinks, radius, 60);
}

export type BulbShape = {
  readonly pear: THREE.BufferGeometry;
  readonly cap: THREE.BufferGeometry;
  readonly filament: THREE.BufferGeometry;
  readonly posts: readonly THREE.BufferGeometry[];
};

export function bulbShape(): BulbShape {
  const curl = Array.from(
    indices(0, 15),
    (i): Point => [
      (i / 14 - 0.5) * 0.074,
      0.012 + (i % 2 ? 0.014 : -0.01),
      Math.sin(i * 1.9) * 0.008,
    ],
  );
  const post = (d: number): THREE.BufferGeometry =>
    thread(
      [
        [d * 0.012, 0.12, 0],
        [d * 0.018, 0.07, 0],
        [d * 0.037, 0.004, 0],
      ],
      0.002,
      12,
    );
  return {
    pear: lathe(PEAR),
    cap: lathe(CAP),
    filament: thread(curl, 0.0042, 90),
    posts: [post(-1), post(1)],
  };
}

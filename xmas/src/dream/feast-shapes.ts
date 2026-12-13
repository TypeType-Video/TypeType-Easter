import * as THREE from "three";
import type { P, V } from "./feast-size";

export const ball = (
  p: P,
  ink: string,
  r: number,
  at: V,
  scale: V = [1, 1, 1],
  turn: V = [0, 0, 0],
): void => {
  p.add(new THREE.SphereGeometry(r, 40, 26), ink, at, turn, scale);
};
export const drum = (p: P, ink: string, r: number, h: number, at: V, turn?: V, top = r): void => {
  p.tube(ink, r, h, at, turn, top, 48);
};
export const lathe = (pts: [number, number][], seg = 56): THREE.BufferGeometry =>
  new THREE.LatheGeometry(
    pts.map(([x, y]) => new THREE.Vector2(x, y)),
    seg,
  );
export const along = (
  pts: V[],
  r: number,
  seg = 24,
  round = 10,
  closed = false,
): THREE.BufferGeometry =>
  new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3(
      pts.map((v) => new THREE.Vector3(...v)),
      closed,
    ),
    seg,
    r,
    round,
    closed,
  );

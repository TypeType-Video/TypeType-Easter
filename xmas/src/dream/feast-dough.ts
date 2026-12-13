import * as THREE from "three";
import type { Random } from "../core/random";
import { indices } from "../core/range";
import type { Pile } from "./pile";

export function cakeTools(gap: number, rand: Random, p: Pile) {
  const half = (side: number, R: number, inner: number, rough: number): THREE.Shape => {
    const s = new THREE.Shape();
    const pts: [number, number][] = [];
    const a0 = Math.acos(gap / R);
    for (const i of indices(0, 44 + 1)) {
      const a = -a0 + (i / 44) * a0 * 2;
      pts.push([Math.cos(a) * R, Math.sin(a) * R]);
    }
    if (inner > 0) {
      const b0 = Math.acos(gap / inner);
      for (const i of indices(0, 44 + 1)) {
        const a = b0 - (i / 44) * b0 * 2;
        pts.push([Math.cos(a) * inner, Math.sin(a) * inner]);
      }
    } else {
      const top = Math.sin(a0) * R;
      for (const i of indices(1, 34))
        pts.push([gap + (rand() - 0.35) * rough, top - (i / 34) * top * 2]);
    }
    pts.forEach(([x, y], i) => {
      if (i) s.lineTo(x * side, y);
      else s.moveTo(x * side, y);
    });
    s.closePath();
    return s;
  };
  const slab = (ink: string, R: number, y: number, h: number, rough: number, inner = 0): void => {
    for (const side of [-1, 1])
      p.add(
        new THREE.ExtrudeGeometry(half(side, R, inner, rough), {
          depth: h,
          bevelEnabled: false,
          curveSegments: 1,
        }),
        ink,
        [0, y, 0],
        [-Math.PI / 2, 0, 0],
      );
  };
  const tier = (
    R: number,
    y: number,
    rows: [string, number, number][],
    coat: string,
    drip: string,
  ): number => {
    const live = { at: y };
    for (const [ink, h, rough] of rows) {
      slab(ink, R, live.at, h, rough);
      live.at += h;
    }
    slab(coat, R + 0.75, y, live.at - y + 0.1, 0, R - 0.02);
    slab(coat, R + 0.75, live.at, 0.75, 0.25);
    slab(drip, R + 0.95, live.at + 0.5, 0.55, 0.5);
    for (const i of indices(0, 46)) {
      const a = (i / 46) * 6.283 + rand() * 0.06;
      const x = Math.cos(a) * (R + 0.72);
      const z = Math.sin(a) * (R + 0.72);
      const l = 0.8 + rand() * 2.8;
      if (Math.abs(x) < gap + 0.5) continue;
      p.add(new THREE.CapsuleGeometry(0.62, l, 6, 12), drip, [x, live.at + 0.55 - l / 2, z]);
    }
    for (const side of [-1, 1])
      for (const i of indices(0, R * 1.1)) {
        const z = -R + 1 + i * 1.8 + rand() * 0.5;
        const l = 0.5 + rand() * 1.9;
        if (Math.abs(z) < R - 0.8)
          p.add(new THREE.CapsuleGeometry(0.42, l, 6, 12), drip, [
            side * (gap + 0.12),
            live.at + 0.6 - l / 2,
            z,
          ]);
      }
    return live.at + 1.05;
  };
  return tier;
}

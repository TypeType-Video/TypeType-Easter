import { smoothstep } from "../core/ease";
import type { Random } from "../core/random";
import { indices, rangeTo } from "../core/range";

const GYRUS = 2.4;
const CROWN = 0.3;
const DOME = 0.004;
const LANDING = 8;

export type CortexGround = {
  readonly start: number;
  readonly end: number;
  height(x: number, z: number): number;
};

type Noise = (x: number, y: number) => number;

function gradientNoise(random: Random): Noise {
  const perm = new Uint8Array(512);
  const order = Array.from({ length: 256 }, (_, i) => i);
  for (const i of rangeTo(255, 1, -1)) {
    const j = Math.floor(random() * (i + 1));
    [order[i], order[j]] = [order[j] ?? 0, order[i] ?? 0];
  }
  for (const i of indices(0, 512)) perm[i] = order[i & 255] ?? 0;
  const gx = new Float32Array(256);
  const gy = new Float32Array(256);
  for (const i of indices(0, 256)) {
    const a = random() * Math.PI * 2;
    gx[i] = Math.cos(a);
    gy[i] = Math.sin(a);
  }
  const fade = (t: number): number => t * t * t * (t * (t * 6 - 15) + 10);
  const corner = (ix: number, iy: number, dx: number, dy: number): number => {
    const h = perm[(perm[ix & 255] ?? 0) + (iy & 255)] ?? 0;
    return (gx[h] ?? 0) * dx + (gy[h] ?? 0) * dy;
  };
  return (x, y) => {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const fx = x - ix;
    const fy = y - iy;
    const u = fade(fx);
    const v = fade(fy);
    const a =
      corner(ix, iy, fx, fy) + (corner(ix + 1, iy, fx - 1, fy) - corner(ix, iy, fx, fy)) * u;
    const b =
      corner(ix, iy + 1, fx, fy - 1) +
      (corner(ix + 1, iy + 1, fx - 1, fy - 1) - corner(ix, iy + 1, fx, fy - 1)) * u;
    return a + (b - a) * v;
  };
}

type Lobe = { spacing: number; angle: number; stretch: number; warp: number };

export function cortexGround(
  random: Random,
  x0: number,
  y0: number,
  start: number,
  length: number,
): CortexGround {
  const end = start - length;
  const middle = start - length * (0.4 + random() * 0.1);
  const swing = random() * Math.PI * 2;
  const lobe = (): Lobe => ({
    spacing: 6 + random() * 3,
    angle: random() * Math.PI,
    stretch: 1.2 + random() * 0.7,
    warp: 0.5 + random() * 0.5,
  });
  const lobes = [lobe(), lobe()] as const;
  const line = gradientNoise(random);
  const twist = gradientNoise(random);
  const deep = gradientNoise(random);
  const field = (x: number, z: number, l: Lobe): number => {
    const c = Math.cos(l.angle);
    const s = Math.sin(l.angle);
    const u = (c * x + s * z) / l.spacing;
    const v = (-s * x + c * z) / (l.spacing * l.stretch);
    return line(
      u + l.warp * twist(u * 0.37, v * 0.37),
      v + l.warp * twist(v * 0.37 + 17, u * 0.37),
    );
  };
  const toSulcus = (x: number, z: number, l: Lobe): number => {
    const e = 0.05;
    const n = field(x, z, l);
    const dx = (field(x + e, z, l) - n) / e;
    const dz = (field(x, z + e, l) - n) / e;
    return Math.abs(n) / Math.max(0.05, Math.hypot(dx, dz));
  };
  const seam = (x: number): number => middle + 3 * Math.sin((x - x0) * 0.07 + swing);
  const swell = (x: number, z: number): number => 0.3 * deep(z * 0.03 + 5, x * 0.03);
  return {
    start,
    end,
    height(x, z) {
      const fromLanding = Math.hypot(x - x0, z - start);
      const weight = smoothstep(LANDING * 0.5, LANDING, fromLanding);
      const state = { h: 0 };
      if (weight > 0) {
        const mix = smoothstep(-2, 2, z - seam(x));
        const d =
          mix > 0.999
            ? toSulcus(x, z, lobes[0])
            : mix < 0.001
              ? toSulcus(x, z, lobes[1])
              : toSulcus(x, z, lobes[0]) * mix + toSulcus(x, z, lobes[1]) * (1 - mix);
        const depth = 2.5 + 0.75 * (1 + deep(x * 0.05, z * 0.05));
        const k = 1 - Math.min(1, d / GYRUS);
        state.h =
          weight * (-depth * (1 - Math.sqrt(1 - k * k)) + CROWN * smoothstep(GYRUS, 2 * GYRUS, d));
      }
      return y0 + state.h - DOME * (x - x0) ** 2 + swell(x, z) - swell(x0, start);
    },
  };
}

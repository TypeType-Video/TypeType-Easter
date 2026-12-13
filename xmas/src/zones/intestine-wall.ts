import { bell, smoothstep } from "../core/ease";
import {
  type IntestineUniforms,
  LAID,
  LAID_AT,
  LAID_SPAN,
  PLICA_HEIGHT,
  PLICA_SPACING,
  SEGMENT,
  SEGMENT_DEPTH,
  SEGMENT_PERIOD,
  YIELD,
  YIELD_AHEAD,
  YIELD_SPAN,
} from "./intestine-shader";

export type IntestineWall = {
  standing(z: number, a: number): number;
  laid(z: number): number;
  plica(z: number, a: number): number;
  open(z: number): number;
};

function hash(n: number): number {
  const s = Math.sin(n * 12.9898) * 43758.5453;
  return s - Math.floor(s);
}

export function intestineWall(start: number, uniforms: IntestineUniforms): IntestineWall {
  const standing = (z: number, a: number): number => {
    const u = (start - z) / PLICA_SPACING;
    const n = Math.floor(u);
    const f = u - n - 0.5;
    const arc = smoothstep(-0.6, -0.1, Math.sin(a + hash(n + 7) * 6.2832));
    return (
      PLICA_HEIGHT * (0.7 + 0.6 * hash(n)) * arc * bell(f, 0.12) * smoothstep(0.4, 1.4, start - z)
    );
  };
  const laid = (z: number): number => LAID * bell(z - uniforms.uPlayer.value - LAID_AT, LAID_SPAN);
  const plica = (z: number, a: number): number => standing(z, a) * (1 - laid(z));
  const open = (z: number): number => {
    const u = (start - z) / SEGMENT;
    const n = Math.floor(u + 0.5);
    const beat =
      0.5 +
      0.5 *
        Math.sin(
          (6.2832 * uniforms.uTime.value) / SEGMENT_PERIOD + (n % 2) * Math.PI + hash(n + 3) * 0.8,
        );
    const segment =
      SEGMENT_DEPTH *
      (0.55 + 0.45 * hash(n + 11)) *
      beat ** 3 *
      bell(u - n, 0.17) *
      smoothstep(1.2, 2.4, start - z);
    const w = z - uniforms.uIWave.value;
    const wave = Math.max(bell(w - 0.35, 0.3), 0.85 * bell(w - 1, 0.4)) * (w >= -0.6 ? 1 : 0);
    const reflux = Math.max(refluxPulse(z, 0), refluxPulse(z, 1), refluxPulse(z, 2));
    return (
      1 -
      Math.max(segment, 0.82 * wave, 0.86 * reflux) *
        (1 - YIELD * bell(z - uniforms.uPlayer.value + YIELD_AHEAD, YIELD_SPAN))
    );
  };
  function refluxPulse(z: number, i: number): number {
    return (
      bell(uniforms.uReflux.value * 3 - i - 0.5, 0.45) *
      bell(z - (uniforms.uRefluxZ.value - i * 0.55), 0.22)
    );
  }
  return { standing, laid, plica, open };
}

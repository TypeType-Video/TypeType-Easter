import { mix, smoothstep } from "../core/ease";

const TALL = 0.19;
const PI = Math.PI;

function crest(phase: number): number {
  return Math.sqrt(Math.abs(Math.sin(phase)) + 0.004);
}

export function rugae(s: number, a: number, girth: number): number {
  const wander =
    0.75 * Math.sin(9 * s + 2 * a) +
    0.5 * Math.sin(17 * s - 3 * a + 1.3) +
    0.22 * Math.sin(38 * s + 5 * a + 0.4);
  const many = crest(6 * a + wander + 3 * s);
  const few = crest(4.5 * a - 0.8 * wander + 1.1 - 4 * s);
  const which = smoothstep(0.3, 0.7, 0.5 + 0.5 * Math.sin(3 * a + 8 * s + 0.9));
  const swollen = 0.82 + 0.18 * Math.sin(31 * s + 4 * a + 2 * wander);
  return (
    TALL *
    mix(many, few, which) *
    swollen *
    smoothstep(0.35, 1.5, girth) *
    (1 - smoothstep(0.7, 0.88, s))
  );
}

export const RUGAE = `
float crest(float phase) { return sqrt(abs(sin(phase)) + 0.004); }
float rugae(float s, float a, float girth) {
  float wander = 0.75 * sin(9.0 * s + 2.0 * a) + 0.5 * sin(17.0 * s - 3.0 * a + 1.3) + 0.22 * sin(38.0 * s + 5.0 * a + 0.4);
  float many = crest(6.0 * a + wander + 3.0 * s);
  float few = crest(4.5 * a - 0.8 * wander + 1.1 - 4.0 * s);
  float which = smoothstep(0.3, 0.7, 0.5 + 0.5 * sin(3.0 * a + 8.0 * s + 0.9));
  float swollen = 0.82 + 0.18 * sin(31.0 * s + 4.0 * a + 2.0 * wander);
  return ${TALL.toFixed(3)} * mix(many, few, which) * swollen * smoothstep(0.35, 1.5, girth) * (1.0 - smoothstep(0.7, 0.88, s));
}`;

export function bulge(s: number, a: number, pylorus: number): number {
  return 1 + 0.22 * Math.max(0, Math.cos(a - 0.764 * PI)) * (1 - smoothstep(0.85, pylorus, s));
}

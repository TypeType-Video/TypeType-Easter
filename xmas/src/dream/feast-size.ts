import * as THREE from "three";
import { ramp } from "./glsl";
import type { Pile } from "./pile";

export type V = [number, number, number];
export type P = Pile;
export type Round = { x: number; z: number; r: number; h: number };
export const CAKE = { z: -50, r: 15.8, gap: 2.3 };
export const WICKS: V[] = [
  [12.5, 21.6, -5],
  [18, 15.4, 2],
  [-13, 23.4, -73],
  [-18.5, 16.6, -78],
  [17, 19.4, -70],
  [0, 27.5, CAKE.z],
];

export const LAMP = new THREE.Vector3(-2.6, 2.75, -97);
export const MOUTH = 12.5;
export const WIDE = 25;
export const OUT = -121;
export const ROLL = { y: 4.7, r: 8.4, back: 62 };
const SWELL = 0.24;
export const cloth = (x: number, z: number): number =>
  SWELL *
  (1 + Math.sin(z * 0.31 + 1.3 * Math.sin(x * 0.11))) *
  (0.55 + 0.45 * Math.sin(x * 0.19 + z * 0.07)) *
  ramp(9, 1, z) *
  ramp(-112, -92, z);
export const CLOTH = `float sm(float a,float b,float v){ float t=clamp((v-a)/(b-a),0.,1.); return t*t*(3.-2.*t); } float cloth(vec2 q){ return ${SWELL}*(1.+sin(q.y*.31+1.3*sin(q.x*.11)))*(.55+.45*sin(q.x*.19+q.y*.07))*sm(9.,1.,q.y)*sm(-112.,-92.,q.y); }`;
export const GLASSES = [
  { x: 10.5, z: -66.5, r: 6, ink: "#f0334a", s: 1 },
  { x: -4.6, z: -79.5, r: 6, ink: "#ffb52e", s: 1.08 },
  { x: 3.8, z: -89, r: 5.5, ink: "#a45df0", s: 0.9 },
] as const;

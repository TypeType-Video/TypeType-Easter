import type * as THREE from "three";

export const N = 256;
export const SIZE = 18;
export const FULL = "varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }";
export type Bubble = { p: THREE.Vector3; v: number; r: number; k: number; on: boolean };

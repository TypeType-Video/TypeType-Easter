import * as THREE from "three";
import { indices, range } from "../core/range";
import { HALO } from "./fir-lights";
import { G } from "./glsl";
import { INK } from "./ink";
import { PLUG, POOL } from "./pool-size";
import { frame } from "./tube-size";
import { SHIFT } from "./valley-size";

const INKS = [INK.yellow, "#4aa8ff", "#ff6fae", "#ff4a3d"];
const SIZE = 256;
const VERTEX = `varying vec2 vUv;
void main(){
  vUv=uv;
  vec4 v=viewMatrix*modelMatrix*vec4(0.,0.,0.,1.);
  v.xy+=position.xy*2.4*length(modelMatrix[0].xyz);
  gl_Position=projectionMatrix*v;
}`;
const FRAGMENT = `varying vec2 vUv;
uniform sampler2D uMap,uHalo;
uniform vec3 uInk;
uniform float uOn,uTime,uK;
void main(){
  float t=floor(uTime*6.);
  float a=t*1.3;
  vec2 q=(vUv-.5)*2.1;
  q=mat2(cos(a),-sin(a),sin(a),cos(a))*q+.5;
  float s=texture2D(uMap,clamp(q,0.,1.)).a;
  float h=texture2D(uHalo,vUv).a;
  vec3 c=mix(uInk,vec3(1.),.22*uK)*s+uInk*h*uK;
  gl_FragColor=vec4(c*uOn,s*uOn);
#include <colorspace_fragment>
}`;

type Held = "there" | "held" | "set";
export type Orb = ReturnType<typeof makeOrb>;

function scribble(i: number): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = SIZE;
  canvas.height = SIZE;
  const g = canvas.getContext("2d");
  if (!g) return canvas;
  g.strokeStyle = "#fff";
  g.lineCap = "round";
  for (const k of indices(0, 3)) {
    g.globalAlpha = 0.75;
    g.lineWidth = 7 - k * 2;
    g.beginPath();
    for (const a of range(0, 46, 0.25)) {
      const r = 26 + 58 * Math.abs(Math.sin(a * 0.83 + i)) + (Math.random() - 0.5) * 6;
      g.lineTo(128 + Math.cos(a) * r, 128 + Math.sin(a * 1.07) * r);
    }
    g.stroke();
  }
  return canvas;
}

function makeOrb(at: THREE.Vector3, i: number, card: THREE.PlaneGeometry) {
  const u = {
    uMap: { value: new THREE.CanvasTexture(scribble(i)) },
    uInk: { value: new THREE.Color(INKS[i]) },
    uOn: { value: 0 },
    uTime: G.uTime,
    uHalo: { value: HALO },
    uK: { value: 0.8 },
  };
  const m = new THREE.Mesh(
    card,
    new THREE.ShaderMaterial({
      uniforms: u,
      transparent: true,
      depthWrite: false,
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
      premultipliedAlpha: true,
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
    }),
  );
  m.renderOrder = 7;
  m.frustumCulled = false;
  const state: { held: Held; since: number } = { held: "there", since: 0 };
  return { at, m, u, pos: at.clone(), state };
}

export function makeOrbs(scene: THREE.Scene): Orb[] {
  const card = new THREE.PlaneGeometry(0.36, 0.36);
  const bend = frame(81.5, 0.1);
  const spots = [
    new THREE.Vector3(1.9, 1.05, -23.8 - SHIFT),
    new THREE.Vector3(0, POOL.y + 1.5, PLUG.z + 9),
    new THREE.Vector3(),
    new THREE.Vector3(),
  ];
  const orbs = spots.map((at, i) => makeOrb(at, i, card));
  for (const orb of orbs) scene.add(orb.m);
  orbs[2]?.at.copy(bend.pos).addScaledVector(bend.up, 1.25);
  return orbs;
}

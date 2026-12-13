import * as THREE from "three";
import { indices } from "../core/range";
import { shaded } from "./glsl";
import { LAKE } from "./nursery-size";
import { pick } from "./pick";
import { POOL } from "./pool-size";

export function lineWell(
  u: {
    uW: { value: number };
    uDry: { value: number };
    uReal: { value: number };
    uFoot: { value: THREE.Vector3 };
    uRipple: { value: number };
    uFade: { value: number };
    uRip: { value: THREE.Texture | null };
    uRipAt: { value: THREE.Vector3 };
    uGrab: { value: THREE.Texture | null };
    uRes: { value: THREE.Vector2 };
    uVort: { value: THREE.Vector4 };
    uSpin: { value: number };
    uSuck: { value: number };
  },
  face: (
    shape: THREE.Shape | [number, number],
    at: [number, number, number],
    turn: [number, number, number],
    m?: THREE.Material,
  ) => THREE.Mesh,
) {
  const well = shaded(
    `vec2 m=abs(vN.x)>.5?vW.zy:vW.xy; float a=wax(m,.5,.07,.82),b=wax(m+3.,-.6,.09,.7); vec3 c=mix(vec3(.96,.96,.93),vec3(.21,.52,.9),a); c=mix(c,vec3(.36,.74,.94),b*.8); float under=smoothstep(.0,-1.8,vW.y); gl_FragColor=vec4(c*mix(vec3(.9),vec3(.4,.75,.85),under)*uFade+carried(vW,vN)*.5,1.);`,
    u,
    {},
    "uniform float uFade;",
  );
  const wh = -POOL.top;
  const wy = POOL.top / 2;
  const wz = (LAKE.z0 + LAKE.z1) / 2;
  const wl = LAKE.z0 - LAKE.z1;
  face([wl, wh], [-LAKE.x, wy, wz], [0, Math.PI / 2, 0], well);
  face([wl, wh], [LAKE.x, wy, wz], [0, -Math.PI / 2, 0], well);
  face([2 * LAKE.x, wh], [0, wy, LAKE.z1], [0, 0, 0], well);
  face([2 * LAKE.x, wh], [0, wy, LAKE.z0], [0, Math.PI, 0], well);
}
export function tunnelGeo(r: number, straight: number, depth: number): THREE.BufferGeometry {
  const pts: [number, number, number, number][] = [];
  const n = 14;
  for (const i of indices(0, n + 1)) {
    const a = Math.PI + (i / n) * Math.PI;
    pts.push([Math.cos(a) * r, Math.sin(a) * r, -Math.cos(a), -Math.sin(a)]);
  }
  for (const i of indices(0, n + 1)) {
    const a = (i / n) * Math.PI;
    pts.push([Math.cos(a) * r, straight + Math.sin(a) * r, -Math.cos(a), -Math.sin(a)]);
  }
  pts.push(pick(pts, 0));
  const pos: number[] = [];
  const nor: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  pts.forEach(([x, y, a, b], i) => {
    pos.push(x, y, 0, x, y, depth);
    nor.push(a, b, 0, a, b, 0);
    uv.push(0, 0, 0, 0);
    if (i) {
      const k = i * 2;
      idx.push(k - 2, k, k - 1, k, k + 1, k - 1);
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

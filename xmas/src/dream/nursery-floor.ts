import * as THREE from "three";
import { asset } from "../core/asset";
import { straight } from "./bricks";
import { HOLE, NX, NZ0, NZ1 } from "./nursery-size";
import type { Pile } from "./pile";
import type { Solid } from "./solids";
import { SHIFT } from "./valley-size";
import { after, groundMaterial } from "./world";

export function layFloor(
  add: (
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    x: number,
    y: number,
    z: number,
    ry?: number,
    rx?: number,
  ) => THREE.Mesh,
) {
  const fl = new THREE.Shape(
    [
      [-NX, -NZ0 - 0.32],
      [NX, -NZ0 - 0.32],
      [NX, -NZ1],
      [-NX, -NZ1],
    ].map(([x, y]) => new THREE.Vector2(x, y)),
  );
  fl.holes.push(
    new THREE.Path(
      [
        [-HOLE.x, -HOLE.z0],
        [HOLE.x, -HOLE.z0],
        [HOLE.x, -HOLE.z1],
        [-HOLE.x, -HOLE.z1],
      ].map(([x, y]) => new THREE.Vector2(x, y)),
    ),
  );
  const real = new THREE.TextureLoader().load(asset("dream/bois.avif"));
  real.wrapS = real.wrapT = THREE.RepeatWrapping;
  real.colorSpace = THREE.SRGBColorSpace;
  real.anisotropy = 8;
  const floor = add(
    new THREE.ShapeGeometry(fl),
    after(
      groundMaterial(
        `vec2 q=vec2(vW.x,vW.z+${SHIFT.toFixed(1)}); float row=floor(q.x/.42); float plank=h21(vec2(row,floor((q.y+row*1.7)/2.1))); ink=mix(vec3(.93,.66,.36),vec3(.98,.78,.48),plank); m=vec2(vW.z,vW.x); key=.1+plank*.04; pen=.06; float r=length(q-vec2(0.,-11.5))+.06*(vn(q*2.5)-.5); if(r<2.6){ float k=floor(r/.37); ink=k<1.?vec3(.95,.27,.25):k<2.?vec3(1.,.55,.2):k<3.?vec3(1.,.80,.16):k<4.?vec3(.30,.74,.38):k<5.?vec3(.25,.56,.92):k<6.?vec3(.66,.38,.88):vec3(.97,.95,.88); key=.1*k; m=q; pen=.05; }`,
        { uReal: { value: real }, uBare: { value: 0 } },
        "uniform sampler2D uReal; uniform float uBare;",
      ),
      `
   if(r>=2.6){ float seam=min(abs(fract(q.x/.42)-.5),.5); seam=.5-seam; float cross_=abs(fract((q.y+row*1.7)/2.1)-.5); cross_=.5-cross_; float l=max(smoothstep(.05,.02,seam),smoothstep(.012,.004,cross_))*step(.34,tooth(m)); c=mix(c,mix(rainbow(vW,.1)*drawnAt(vW,.2)*.8,vec3(.50,.27,.12)*uTint*uL,step(.5,day)),l*.85);
    float bare=smoothstep(.50,.62,fbm(q*.42+3.)+.10*(strokes(q,.5,.05)-.5)); vec3 wood=texture2D(uReal,vW.zx*.42).rgb; float sheen=pow(max(dot(reflect(normalize(vW-cameraPosition),vec3(0.,1.,0.)),uSunDir),0.),24.); wood=(wood*1.25*mix(vec3(.42,.46,.66),vec3(1.08,1.,.88),1.-dark)+vec3(1.,.85,.6)*sheen*.35*(1.-dark))*uTint*uL; c=mix(c,wood,bare*smoothstep(.6,1.,day)); }`,
    ),
    0,
    0,
    0,
    0,
    -Math.PI / 2,
  );
  floor.receiveShadow = true;
}
export function fenceYard(solids: Solid[], group: THREE.Group) {
  for (const [a, b, c, d] of [
    [-NX - 1, NZ1 - 1, -NX, 0],
    [NX, NZ1 - 1, NX + 1, 0],
    [-NX - 1, NZ1 - 1, NX + 1, NZ1],
    [-40, -0.25, -1.75, 0.3],
    [1.75, -0.25, 40, 0.3],
    [-NX, NZ1, -HOLE.x, HOLE.z0 + 0.4],
    [HOLE.x, NZ1, NX, HOLE.z0 + 0.4],
  ] as const)
    solids.push({ box: [a, b, c, d] });
  for (const e of [-1, 1])
    group.add(straight(e * HOLE.x, HOLE.z0 + 0.2, e * NX, HOLE.z0 + 0.2, [0, 1], 0.95, 0.3));
}
export function frameWindows(toy: Pile, windows: number[]) {
  toy.place(0, 0, 0);
  for (const z of windows) {
    const x = NX - 0.02;
    for (const d of [-1, 1])
      toy.box("#fffdf6", [0.16, 1.56, 0.1], [x, 1.86, z + d * 1.52], undefined, 0.015);
    toy
      .box("#fffdf6", [0.34, 0.07, 3.3], [x - 0.08, 1.07, z], undefined, 0.02)
      .box("#fffdf6", [0.07, 3, 0.07], [x + 0.03, 2.6, z], undefined, 0.01)
      .box("#fffdf6", [0.07, 0.07, 3], [x + 0.03, 2.58, z], undefined, 0.01);
    toy.add(
      new THREE.TorusGeometry(1.52, 0.06, 10, 40, Math.PI),
      "#fffdf6",
      [x, 2.6, z],
      [0, Math.PI / 2, 0],
    );
  }
}

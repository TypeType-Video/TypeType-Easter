import * as THREE from "three";
import { CELLS } from "./brush";
import { atlasTexture } from "./decals";
import { G } from "./glsl";
import { LOWER } from "./pool-size";

export const FLOOR = LOWER.y + 0.014;
export type Fish = {
  mesh: THREE.Mesh;
  u: { uAt: { value: THREE.Vector4 }; uTurn: { value: THREE.Vector3 } };
  late: number;
  size: number;
  s: number;
  x: number;
  h: number;
  vs: number;
  vx: number;
  vh: number;
  a: number;
  va: number;
  roll: number;
  to: number;
  amp: number;
  wait: number;
  out: boolean;
};
export function cutFish(card: THREE.PlaneGeometry, group: THREE.Group) {
  return [
    [0, 0.95, 0],
    [0.15, 0.7, 0.52],
    [0.3, 0.8, 0.93],
    [0.5, 0.6, 0.14],
    [0.65, 1.05, 0.62],
    [0.85, 0.66, 0.8],
    [1.05, 0.74, 0.3],
    [1.35, 0.56, 0.98],
  ].map(([late = 0, size = 0.5, hue = 0]): Fish => {
    const u = {
      uMap: { value: atlasTexture() },
      uAt: { value: new THREE.Vector4() },
      uTurn: { value: new THREE.Vector3() },
      uHue: { value: hue },
      uFloor: { value: FLOOR },
      uTime: G.uTime,
    };
    const mesh = new THREE.Mesh(
      card,
      new THREE.ShaderMaterial({
        uniforms: u,
        side: THREE.DoubleSide,
        alphaToCoverage: true,
        vertexShader: `uniform vec4 uAt; uniform vec3 uTurn; uniform float uFloor; varying vec2 vUv; varying float vLit; void main(){ vUv=uv;  vec3 see=cameraPosition-uAt.xyz; see.y=0.; see/=max(length(see),.01); vec3 n0=normalize(vec3(0.,.62,0.)+see*.78),flatX=normalize(vec3(see.z,0.,-see.x)),flatY=cross(n0,flatX); float h=.75*sin(uTurn.x); float flip=cos(uTurn.x)<0.?-1.:1.; vec3 ahead=flatX*flip*cos(h)+flatY*sin(h),across=cross(n0,ahead); float c=cos(uTurn.y),s=sin(uTurn.y); vec3 side=across*c+n0*s,out_=n0*c-across*s; float q=position.x*2.; float bend=uTurn.z*(q*q-.30+.35*q); vec3 w=uAt.xyz+(ahead*position.x*(1.-.22*abs(uTurn.z))+side*position.y+out_*bend*.34)*uAt.w; w.y+=uAt.w*.25*(abs(side.y)+abs(ahead.y)*.8); w.y=max(w.y,uFloor+.02*uAt.w*(position.y+.5)); vLit=.5+.5*abs(out_.y)-.22*uTurn.z*q; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`,
        fragmentShader: `uniform sampler2D uMap; uniform float uHue; varying vec2 vUv; varying float vLit; void main(){ vec2 p=clamp(vUv,.01,.99),at=vec2((${(CELLS.indexOf("fish") % 4).toFixed(1)}+p.x)/4.,1.-(${Math.floor(CELLS.indexOf("fish") / 4).toFixed(1)}+1.-p.y)/4.); vec4 t=texture2D(uMap,at); float around=textureLod(uMap,at,4.2).a; if(around<.12) discard; vec3 k=t.rgb/max(t.a,.02); float a=uHue*6.28318; vec3 ax=vec3(.57735); k=clamp(k*cos(a)+cross(ax,k)*sin(a)+ax*dot(ax,k)*(1.-cos(a)),0.,1.); vec3 c=mix(vec3(.985,.975,.95),k,t.a)*(.74+.3*vLit); gl_FragColor=vec4(c,smoothstep(.12,.24,around));\n#include <colorspace_fragment>\n}`,
      }),
    );
    mesh.frustumCulled = false;
    mesh.visible = false;
    group.add(mesh);
    return {
      mesh,
      u,
      late,
      size,
      s: 0,
      x: 0,
      h: 0,
      vs: 0,
      vx: 0,
      vh: 0,
      a: 0,
      va: 0,
      roll: 0,
      to: 0,
      amp: 1,
      wait: 0,
      out: false,
    };
  });
}

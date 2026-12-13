import * as THREE from "three";
import { G, HASH, HEAD, TAIL } from "./glsl";

export const W = {
  uDayR: { value: 0 },
  uDayO: { value: new THREE.Vector2(0, -66) },
  uReach: { value: 0 },
  uL: { value: 1 },
  uTint: { value: new THREE.Vector3(1, 1, 1) },
  uSunDir: { value: new THREE.Vector3(0.62, 0.66, 0.42).normalize() },
};

export const WORLD = `uniform float uDayR,uReach,uL; uniform vec2 uDayO; uniform vec3 uTint,uSunDir;
float strokes(vec2 m,float a,float w){ vec2 q=mat2(cos(a),-sin(a),sin(a),cos(a))*m; return vn(vec2(q.x/(w*13.),q.y/w)); }
float dayAt(vec3 p){ float d=distance(p.xz,uDayO)+p.y*.45+10.*(vn(p.xz*.14+p.y*.1)-.5)+3.*(vn(p.xy*.6+p.z*.5)-.5); return smoothstep(0.,4.,uDayR-d); }
float drawnAt(vec3 p,float key){ float d=-p.z+3.*(h11(key*91.+3.)-.5)+p.y*.55+1.2*(vn(p.xy*1.4+p.z)-.5); return smoothstep(0.,4.5,uReach-d); }
vec3 rainbow(vec3 p,float k){ return hsl(fract(p.x*.034+p.y*.065+p.z*.043+k*.13),.95,.62); }

vec3 wonder(vec3 ink,vec2 m,float key,vec3 p,vec3 n,float pen,float night){
  float lit=clamp(dot(n,uSunDir)*.55+.52,0.,1.),day=dayAt(p); float an=mix(.2,1.3,h11(key*31.+1.));
  vec3 c=vec3(0);
  if(day>.001){ float a=wax(m+key*17.,an,pen,.82),b=wax(m+key*29.+3.,an-1.5-.4*h11(key*57.),pen*1.35,mix(.80,.42,lit)); c=mix(vec3(.975,.965,.935),ink,a*.96); c=mix(c,ink*mix(vec3(.46,.44,.66),vec3(.84,.84,.88),lit),b*mix(.92,.40,lit)); c*=mix(.80,1.04,lit)*uTint*uL; }
  float s=drawnAt(p,key),st=strokes(m+key*7.,an,pen*.42); vec3 k=vec3(.007,.006,.011)*(.5+tooth(m)); k+=rainbow(p,key)*s*(night+.10)*smoothstep(.70,.78,st+.10*s);
  float off=smoothstep(0.,.10,day*1.1-strokes(m,an+.4,pen*.9)); vec3 glowing=k+rainbow(p,key)*smoothstep(0.,.3,day)*(1.-day)*.35*step(.5,st);
  return mix(glowing,c,off)+carried(p,n)*mix(vec3(.16),c,off)*.9;
}

vec2 sheetOf(vec3 q,vec3 n){ vec3 a=abs(n); return a.y>max(a.x,a.z)*1.15?q.xz:a.x>a.z?q.zy:q.xy; }`;

const SHAKE = `uniform vec2 uWob; vec3 shake(vec3 p,float k){ return (vec3(vn(p.yz*uWob.y+k*9.),vn(p.zx*uWob.y+k*9.+4.),vn(p.xy*uWob.y+k*9.+8.))-.5)*uWob.x; }`;
const PLACE = `mat4 M=modelMatrix; float key=KEY;
#ifdef USE_INSTANCING
 M=M*instanceMatrix; key=fract(float(gl_InstanceID)*.618+.1);
#endif
`;

type Look = {
  pen?: number;
  wob?: number;
  line?: number;
  night?: number;
  ink?: string;
  side?: THREE.Side;
  instanced?: boolean;
};

export function waxMaterial({
  pen = 0.05,
  wob = 0.03,
  night = 0.5,
  ink,
  side = THREE.FrontSide,
  instanced = false,
}: Look = {}): THREE.ShaderMaterial {
  const own = !ink && !instanced;
  return new THREE.ShaderMaterial({
    uniforms: {
      ...G,
      ...W,
      uPen: { value: pen },
      uNight: { value: night },
      uWob: { value: new THREE.Vector2(wob, 1.7) },
      uInk: { value: new THREE.Color(ink ?? "#ffffff") },
    },
    vertexColors: own,
    side,
    vertexShader: `${HASH}${SHAKE} ${own ? "attribute float aKey;" : ""} varying vec3 vW,vN,vC,vM,vO; varying vec2 vUv; varying float vK; uniform vec3 uInk; void main(){ ${PLACE.replace("KEY", own ? "aKey" : "0.37")} vUv=uv; vK=key; vC=${own ? "color" : "uInk"};
#ifdef USE_INSTANCING_COLOR
 vC*=instanceColor;
#endif
 vec3 p=position+shake(position,abs(key)); vM=${instanced ? "(instanceMatrix*vec4(p,1.)).xyz" : "p"}; vO=${instanced ? "mat3(instanceMatrix)*normal" : "normal"}; vec4 w=M*vec4(p,1.); vW=w.xyz; vN=normalize(mat3(M)*normal); gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `${HEAD}${WORLD} varying vec3 vC,vM,vO; varying float vK; uniform float uPen,uNight; void main(){ vec3 n=normalize(gl_FrontFacing?vN:-vN); float k=abs(vK); vec3 c=wonder(vC,sheetOf(vM,vO),k,vW,n,uPen,uNight); if(vK<0.){ float s=drawnAt(vW,k); c=mix(c,vC*(.75+.35*wax(sheetOf(vM,vO),.5,uPen,.9)),s); } gl_FragColor=vec4(c,1.); ${TAIL}}`,
  });
}

export function lineMaterial({
  wob = 0.03,
  line = 0.022,
  instanced = false,
}: Look = {}): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: { ...G, ...W, uLine: { value: line }, uWob: { value: new THREE.Vector2(wob, 1.7) } },
    side: THREE.BackSide,
    vertexColors: !instanced,
    vertexShader: `${HASH}${SHAKE} attribute vec3 aOut; ${instanced ? "" : "attribute float aKey;"} uniform float uLine,uTime; varying vec3 vW,vN,vC,vM; varying vec2 vUv; varying float vK; void main(){ ${PLACE.replace("KEY", instanced ? "0.37" : "abs(aKey)")} vUv=uv; vK=key; vC=${instanced ? "vec3(1)" : "color"};
#ifdef USE_INSTANCING_COLOR
 vC*=instanceColor;
#endif
 vec3 p=position+shake(position,key); vM=p; vN=aOut; vec4 w=M*vec4(p,1.); float far=distance(w.xyz,cameraPosition),tick=floor(uTime*5.+key*9.); float t=vn(p.xy*3.+p.z*2.3+tick*1.7); w.xyz+=normalize(mat3(M)*aOut)*uLine*(.55+.9*t)*(1.+far*.05); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `${HEAD}${WORLD} varying vec3 vC,vM; varying float vK; void main(){ float day=dayAt(vW),s=drawnAt(vW,vK),g=tooth(vM.xy+vM.zz*.7); if(g<.30) discard; vec3 c; if(day>.5) c=mix(vC*vC*.30,vec3(.10,.09,.16),.45)*uTint*(.35+.65*uL); else { if(s<.25+.6*vn(vM.xy*5.+vM.z*4.)) discard; c=rainbow(vW,vK)*(.65+.5*s); } gl_FragColor=vec4(c,1.); ${TAIL}}`,
  });
}

export function groundMaterial(
  body: string,
  uniforms: Record<string, THREE.IUniform> = {},
  head = "",
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.lights), ...G, ...W, ...uniforms },
    lights: true,
    vertexShader: `#include <common>
#include <shadowmap_pars_vertex>
varying vec3 vW,vN; varying vec2 vUv; void main(){ vUv=uv;
#include <beginnormal_vertex>
#include <defaultnormal_vertex>
#include <begin_vertex>
#include <project_vertex>
#include <worldpos_vertex>
#include <shadowmap_vertex>
 vW=(modelMatrix*vec4(position,1.)).xyz; vN=normalize(mat3(modelMatrix)*normal); }`,
    fragmentShader: `#include <common>
#include <packing>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
${HEAD}${WORLD}${head}
void main(){ vec2 m=vW.xz; vec3 ink=vec3(1.); float pen=.09,key=.2; vec3 c=vec3(0.); ${body}
 c=wonder(ink,m,key,vW,vec3(0.,1.,0.),pen,.0); float day=dayAt(vW); float dark=1.-getShadowMask(); c=mix(c,c*vec3(.52,.58,.86),dark*day*(.35+.65*wax(m,.8,.07,.8))*.85);
 AFTER gl_FragColor=vec4(c,1.); ${TAIL}}`,
  });
}
export const after = (m: THREE.ShaderMaterial, code: string): THREE.ShaderMaterial => {
  m.fragmentShader = m.fragmentShader.replace("AFTER", code);
  return m;
};

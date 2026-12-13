import * as THREE from "three";
import { G, HEAD } from "./glsl";
import type { Pile } from "./pile";

export const T = {
  uBlank: { value: 0 },
  uAirC: { value: new THREE.Color(0.3, 0.13, 0.2) },
  uAirD: { value: 0.0052 },
  uPaper: { value: new THREE.Color(0.945, 0.942, 0.93) },
  uWick: { value: Array.from({ length: 6 }, () => new THREE.Vector4(0, -99, 0, 0)) },
};
const VARY = "varying vec3 vP,vL;";
export const COMMON = `${VARY} uniform float uBlank,uAirD; uniform vec3 uAirC,uPaper; uniform vec4 uWick[6];

float gone(vec3 p,float k){ vec2 m=p.xz*.35+p.y*.3; float n=.45*k+.33*vn(m)+.22*vn(vec2(dot(m,vec2(.8,.6))*.8,dot(m,vec2(-.6,.8))*9.)); return smoothstep(0.,.07,uBlank*1.10-n-.0005); }

vec3 candle(vec3 p,vec3 n){ vec3 c=vec3(0); for(int i=0;i<6;i++){ vec3 d=uWick[i].xyz-p; float l=length(d); float f=.92+.08*sin(uTime*7.+float(i)*2.)*sin(uTime*4.3+float(i)); c+=vec3(1.,.66,.30)*uWick[i].w*f*(.30+.70*max(0.,dot(n,d/l)))/(1.+l*l*.0065); } return c; }
vec3 crayon(vec3 ink,vec2 m,vec3 p,vec3 n,float key,float pen){
  vec3 warm=candle(p,n); float lit=clamp(.40+.26*n.y+.10*n.x+.10*n.z+dot(warm,vec3(.45)),0.,1.15); float an=mix(.2,1.3,h11(key*31.+1.));
  float a=wax(m+key*47.,an,pen,.86),b=wax(m+key*79.+9.,an-1.5,pen*1.35,mix(.86,.45,lit));
  vec3 pap=mix(ink,vec3(1.,.95,.86),.72)*(.50+.50*lit); vec3 c=mix(pap,ink*(.58+.50*lit),a*.95); c=mix(c,ink*vec3(.36,.28,.50),b*smoothstep(1.,.30,lit)*.80); return c*(vec3(.64,.58,.82)+warm*.60)+carried(vW,n)*.20*ink; }
vec2 side(vec3 q,vec3 n){ vec3 a=abs(n); return a.y>max(a.x,a.z)*1.15?q.xz:a.x>a.z?q.zy:q.xy; }`;
export const AIR = `{ float fd=distance(vW,cameraPosition)*uAirD; gl_FragColor.rgb=mix(gl_FragColor.rgb,mix(uAirC,uPaper,smoothstep(.25,.9,uBlank)),1.-exp(-fd*fd)); }
 #include <colorspace_fragment>
`;
const PUT =
  "vUv=uv; vP=p; vL=normal; vec4 w=modelMatrix*vec4(p,1.); vW=w.xyz; vN=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*viewMatrix*w;";

export function inked(
  body: string,
  uniforms: Record<string, THREE.IUniform> = {},
  extra: THREE.ShaderMaterialParameters = {},
  head = "",
  move = "",
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: { ...G, ...T, ...uniforms },
    vertexShader: `varying vec3 vW,vN,vP,vL; varying vec2 vUv; ${move || "vec3 moved(vec3 p){ return p; }"} void main(){ vec3 p=moved(position); ${PUT} }`,
    fragmentShader: `${HEAD}${COMMON}${head}\nvoid main(){\n${body}\n${AIR}}`,
    ...extra,
  });
}
export const WOB = `float h21(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); } float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
 uniform float uWob; vec3 wob(vec3 p,float k){ return p+(vec3(vn(p.yz*.55+k*9.),vn(p.zx*.55+k*9.+4.),vn(p.xy*.55+k*9.+8.))-.5)*uWob; }`;

export function giant(things: Pile, { pen = 0.3, line = 0.085, wob = 0.22 } = {}): THREE.Group {
  const u = { ...G, ...T, uPen: { value: pen }, uLine: { value: line }, uWob: { value: wob } };
  const fill = new THREE.ShaderMaterial({
    uniforms: u,
    vertexColors: true,
    vertexShader: `${WOB} attribute float aKey; varying vec3 vW,vN,vP,vL,vC; varying vec2 vUv; varying float vK; void main(){ vK=aKey; vC=color; vec3 p=wob(position,abs(aKey)); vUv=vec2(0.); vP=p; vL=normal; vec4 w=modelMatrix*vec4(p,1.); vW=w.xyz; vN=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `${HEAD}${COMMON} varying vec3 vC; varying float vK; uniform float uPen; void main(){ float k=abs(vK); vec3 n=normalize(vL); vec2 m=side(vP,n); vec3 c=crayon(vC,m,vP,n,k,uPen); if(vK<0.) c=vC*(.82+.34*wax(m,.5,uPen,.9)); float g=gone(vP,k); if(g>.995) discard; gl_FragColor=vec4(mix(c,uPaper,g),1.); ${AIR}}`,
  });
  const edge = new THREE.ShaderMaterial({
    uniforms: u,
    side: THREE.BackSide,
    vertexColors: true,
    vertexShader: `${WOB} attribute vec3 aOut; attribute float aKey; uniform float uLine,uTime; varying vec3 vW,vN,vP,vL,vC; varying vec2 vUv; varying float vK; void main(){ vK=abs(aKey); vC=color; vUv=vec2(0.); vec3 p=wob(position,vK); vP=p; vL=aOut; vN=aOut; float tick=floor(uTime*4.+vK*9.); vec4 w=modelMatrix*vec4(p,1.); float far=distance(w.xyz,cameraPosition); w.xyz+=normalize(mat3(modelMatrix)*aOut)*uLine*(.5+.9*vn(p.xy*.6+p.z*.5+tick*1.7))*(.45+far*.022); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `${HEAD}${COMMON} varying vec3 vC; varying float vK; void main(){ if(tooth(vP.xy*.5+vP.zz*.35)<.28) discard; float g=gone(vP,vK); if(g>.6) discard; gl_FragColor=vec4(mix(vC*vC*.22,vec3(.07,.04,.10),.5),1.); ${AIR}}`,
  });
  return things.paired(fill, edge);
}

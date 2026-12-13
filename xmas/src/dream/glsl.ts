import * as THREE from "three";

export const G = {
  uTime: { value: 0 },
  uFogC: { value: new THREE.Color(0) },
  uFogD: { value: 0 },
  uCarry: { value: [0, 1, 2, 3].map(() => new THREE.Vector4(0, -999, 0, 0)) },
  uCarryC: { value: [0, 1, 2, 3].map(() => new THREE.Color(0)) },
};

export const HASH = `
float h11(float p){ p=fract(p*.1031); p*=p+33.33; p*=p+p; return fract(p); }
float h21(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ return vn(p)*.5+vn(p*2.03+7.1)*.25+vn(p*4.1+3.7)*.125+vn(p*8.3+1.3)*.0625+.03; }
`;
export const NOISE = `${HASH}
float tooth(vec2 m){ float w=max(fwidth(m.x),fwidth(m.y)); float l=max(0.,log2(max(w,1e-6)*330.)); float i=floor(l); vec2 p=m*150.*exp2(-i); float a=vn(p)*.6+vn(p*2.1+3.)*.4,b=vn(p*.5)*.6+vn(p*1.05+3.)*.4; return mix(a,b,l-i); }

float wax(vec2 m,float a,float width,float press){
  vec2 q=mat2(cos(a),-sin(a),sin(a),cos(a))*m; q.y+=(vn(q*vec2(1.1,.5)/(width*9.))-.5)*width*1.5;
  float row=q.y/width,id=floor(row),len=width*16.*(.6+.8*h11(id+7.)); float seg=floor(q.x/len+h11(id)*9.); float r=h21(vec2(id,seg)); float w=fwidth(row);
  float f=abs(fract(row)-.5)*2.+.34*(vn(vec2(q.x/width*.9,id*7.3+seg))-.5); float band=1.-smoothstep(.66+.30*r-w,.86+.30*r+w,f); band=mix(band,.84,clamp(w*1.4-.5,0.,1.));
  float th=mix(.70,.30,press)-.10*(r-.5); return band*smoothstep(th-.10,th+.09,tooth(m))*(.80+.20*r);
}
vec3 hsl(float h,float s,float l){ vec3 r=clamp(abs(mod(h*6.+vec3(0,4,2),6.)-3.)-1.,0.,1.); return l+s*(r-.5)*(1.-abs(2.*l-1.)); }
`;
const CARRY = `
uniform vec4 uCarry[4]; uniform vec3 uCarryC[4];
vec3 carried(vec3 p,vec3 n){ vec3 c=vec3(0); for(int i=0;i<4;i++){ vec3 d=uCarry[i].xyz-p; float l=dot(d,d); c+=uCarryC[i]*uCarry[i].w*(.35+.65*max(0.,dot(n,d)/sqrt(l+1e-4)))/(1.+l*1.6); } return c; }
`;
export const HEAD = `uniform float uTime,uFogD; uniform vec3 uFogC; varying vec3 vW,vN; varying vec2 vUv;${NOISE}${CARRY}`;
export const VERT = `varying vec3 vW,vN; varying vec2 vUv; void main(){ vUv=uv; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vN=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*viewMatrix*w; }`;
export const TAIL = `
  float fd=distance(vW,cameraPosition)*uFogD; gl_FragColor.rgb=mix(gl_FragColor.rgb,uFogC*gl_FragColor.a,1.-exp(-fd*fd));
  #include <colorspace_fragment>
`;

export function shaded(
  body: string,
  uniforms: Record<string, THREE.IUniform> = {},
  extra: THREE.ShaderMaterialParameters = {},
  head = "",
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: { ...G, ...uniforms },
    vertexShader: VERT,
    fragmentShader: `${HEAD}${head}\nvoid main(){\n${body}\n${TAIL}}`,
    ...extra,
  });
}
export const ramp = (a: number, b: number, v: number): number => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
export const toward = (now: number, to: number, rate: number, dt: number): number =>
  to + (now - to) * Math.exp(-rate * dt);

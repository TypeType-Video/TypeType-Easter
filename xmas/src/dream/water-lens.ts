import * as THREE from "three";
import { G, NOISE } from "./glsl";
import { slot } from "./pick";
import { FULL } from "./water-size";

export function makeLens(
  shared: {
    uRip: { value: THREE.Texture | null };
    uRipAt: { value: THREE.Vector3 };
    uGrab: { value: THREE.Texture | null };
    uRes: { value: THREE.Vector2 };
    uW: { value: number };
  },
  quad: THREE.PlaneGeometry,
) {
  const lu = {
    uScene: slot(),
    uInv: { value: new THREE.Matrix4() },
    uEye: { value: new THREE.Vector3() },
    uW: { value: 0 },
    uTime: G.uTime,
    uWet: { value: 0 },
    uCross: { value: 9 },
    uStir: { value: 0 },
    uRip: shared.uRip,
    uRipAt: shared.uRipAt,
    uAspect: { value: 1 },
  };
  const lens = new THREE.Scene();
  lens.add(
    new THREE.Mesh(
      quad,
      new THREE.ShaderMaterial({
        depthTest: false,
        depthWrite: false,
        uniforms: lu,
        vertexShader: FULL,
        fragmentShader: `varying vec2 vUv; uniform sampler2D uScene,uRip; uniform mat4 uInv; uniform vec3 uEye,uRipAt; uniform float uW,uTime,uWet,uCross,uStir,uAspect; ${NOISE}
    vec3 see(vec2 u){ return texture2D(uScene,clamp(u,.001,.999)).rgb; }
    float film(vec2 p){ float t=uTime; vec2 q=vec2(p.x*uAspect*3.2,p.y*1.1+t*.34); float n=fbm(q+vec2(.35*vn(vec2(p.x*5.,p.y*2.+t*.5)),0.)); float run=vn(vec2(p.x*uAspect*13.+2.*vn(vec2(p.y*3.,9.)),p.y*1.6+t*1.15)); return n*.75+run*.45; }
    vec3 bead(vec2 p,float n,float fall){ vec2 g=vec2(p.x*uAspect*n,p.y*n*.62+uTime*fall); vec2 id=floor(g); float r=h21(id+3.); vec2 f=fract(g)-.5-vec2(r-.5,h21(id+8.)-.5)*.5; f.y*=1.35+.3*step(0.,f.y); float R=.07+.19*h21(id+21.)*h21(id+41.); float life=smoothstep(r*.9,r*.9+.1,uWet)*step(.52,h21(id+33.)); float d=length(f)/R; float in_=smoothstep(1.,.86,d)*life; return vec3(f/R*sqrt(max(0.,1.-d*d*.6)),1.)*in_; }
    void main(){ vec4 a=uInv*vec4(vUv*2.-1.,.5,1.); vec3 dir=normalize(a.xyz/a.w-uEye); vec3 P=uEye+dir*(.24/max(.45,dot(dir,normalize((uInv*vec4(0.,0.,.5,1.)).xyz/(uInv*vec4(0.,0.,.5,1.)).w-uEye))));
     float h=uW+(vn(P.xz*5.+uTime*.9)-.5)*.030+(vn(P.xz*13.-uTime*1.4)-.5)*.010+uStir*.05*sin(P.x*16.+P.z*11.+uTime*7.)+clamp(texture2D(uRip,(P.xz-uRipAt.xy)*uRipAt.z+.5).r,-.032,.032); float s=P.y-h;
     vec2 u=vUv; vec3 c; float w=.006;
     if(s<0.){ float deep=smoothstep(0.,-.5,s); vec2 o=vec2(sin(vUv.y*8.+uTime*1.5)+.6*sin(vUv.y*17.-uTime*2.1+vUv.x*5.),cos(vUv.x*9.*uAspect-uTime*1.2)+.6*sin(vUv.x*15.+uTime*1.8))*.0023*(1.+3.*uStir); o+=(vec2(vn(vUv*6.+uTime*.6),vn(vUv*6.-uTime*.5+20.))-.5)*.010; o.y+=.05*exp(s*34.)*smoothstep(0.,.2,1.-vUv.y); o*=smoothstep(0.,.10,min(min(vUv.x,1.-vUv.x),min(vUv.y,1.-vUv.y))); u+=o; vec2 k=(vUv-.5)*.0045*(1.+dot(vUv-.5,vUv-.5)*3.); c=vec3(see(u+k).r,see(u).g,see(u-k).b);
       vec2 e=vec2(2.2/900.); vec3 soft=(see(u+e)+see(u-e)+see(u+vec2(e.x,-e.y))+see(u+vec2(-e.x,e.y)))*.25; float edge=dot(vUv-.5,vUv-.5); c=mix(c,soft,.35+.6*smoothstep(.10,.42,edge)); float light=smoothstep(-.7,.9,dir.y); c*=mix(vec3(.74,.88,.96),vec3(1.,1.04,1.02),light); c*=1.-.55*smoothstep(.16,.56,edge); c+=vec3(.02,.05,.06)*light;
       float band=exp(s*55.); c=mix(c,c*vec3(.55,.80,.86)+vec3(.05,.15,.17),band*.8); }
     else { vec2 o=vec2(0.); if(uWet>.002){ float e=.004,f=film(vUv),fx=film(vUv+vec2(e,0.))-f,fy=film(vUv+vec2(0.,e))-f; float sheet=smoothstep(.45,1.,uWet); o+=vec2(fx,fy)/e*.0034*sheet; vec3 b1=bead(vUv,9.,.16),b2=bead(vUv+.37,17.,.05); vec3 b=b1+b2*(1.-b1.z); o-=b.xy*.085; float glint=b.z*smoothstep(.45,.9,dot(normalize(vec3(b.xy,.6)),normalize(vec3(-.5,.7,.5)))); o*=smoothstep(0.,.10,min(min(vUv.x,1.-vUv.x),min(vUv.y,1.-vUv.y))); u+=o; vec2 k=o*.12; c=vec3(see(u+k).r,see(u).g,see(u-k).b); c*=1.-.14*b.z*smoothstep(.5,1.,length(b.xy)); c+=glint*.10; } else c=see(u); }
     // the skin of the water where it meets the eye: dark lip, then a thread of light
     float near=smoothstep(.16,.0,abs(s)); if(near>0.){ float lip=exp(-pow((s-.006)/.0075,2.)),thread=exp(-pow((s+.004)/.0032,2.)); vec3 m=see(vec2(u.x,1.-u.y*.9)+vec2(0.,s*3.)); c=mix(c,m*vec3(.34,.58,.64),lip*.85); c+=vec3(.75,.95,1.)*thread*(.45+.55*vn(vec2(P.x*30.+P.z*24.,uTime*2.)));  }
     gl_FragColor=vec4(c,1.); }`,
      }),
    ),
  );
  return { lu, lens };
}

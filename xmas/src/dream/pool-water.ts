import * as THREE from "three";
import { Reflector } from "three/addons/objects/Reflector.js";
import type { Random } from "../core/random";
import { indices } from "../core/range";
import { G, HEAD, TAIL } from "./glsl";
import { LAKE } from "./nursery-size";
import { shaderOf } from "./pick";
import { POOL } from "./pool-size";
import { f } from "./pool-stone";

export function layWater(
  X: number,
  L: number,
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
  zc: number,
) {
  const water = new Reflector(new THREE.PlaneGeometry(2 * X, L, 84, 300), {
    textureWidth: 1024,
    textureHeight: 576,
    clipBias: 0.003,
    multisample: 0,
    shader: {
      name: "lake",
      uniforms: {
        color: { value: null },
        tDiffuse: { value: null },
        textureMatrix: { value: null },
      },
      vertexShader: `uniform mat4 textureMatrix; uniform vec4 uVort; varying vec4 vR; varying vec3 vW,vN; varying vec2 vUv; void main(){ vUv=uv; vec4 w=modelMatrix*vec4(position,1.); vec2 o=w.xz-uVort.xy; vec3 q=position; float fall=uVort.z/(1.+dot(o,o)/(uVort.w*uVort.w)); q.z=max(q.z-fall,${f(POOL.y + 0.02)}-w.y); vR=textureMatrix*vec4(position,1.); w=modelMatrix*vec4(q,1.); vW=w.xyz; vN=vec3(0,1,0); gl_Position=projectionMatrix*viewMatrix*w; }`,
      fragmentShader: `uniform sampler2D tDiffuse,uRip,uGrab; uniform vec3 color,uFoot,uRipAt; uniform vec2 uRes; uniform float uW,uReal,uRipple,uLight,uSpin; uniform vec4 uVort; varying vec4 vR; ${HEAD}
     float swell(vec2 p){ return (vn(p*.55+uTime*.22)+vn(p*1.3-uTime*.36+7.)*.42+vn(p*2.9+uTime*.55)*.15+vn(p*6.3-uTime*.8)*.045)*.34; }
     float strokeish(vec2 p){ vec2 q=mat2(.8,-.6,.6,.8)*p; return vn(vec2(q.x*.9,q.y*9.)); }
     float pond(vec2 p){ vec2 q=(p-uRipAt.xy)*uRipAt.z+.5; vec2 b=min(q,1.-q); return texture2D(uRip,q).r*smoothstep(0.,.05,min(b.x,b.y)); }
     vec3 scene(vec2 u){ return pow(texture2D(uGrab,clamp(u,.002,.998)).rgb,vec3(2.2)); }
     void main(){ vec2 p=vW.xz,o0=p-uVort.xy; float r0=dot(o0,o0),w0=uVort.w*uVort.w,on0=smoothstep(0.,2.,uVort.z); if(uVort.z>.01&&vW.y<${f(POOL.y + 0.06)}) discard; float an=-uSpin*(.40+.42/(1.+r0/30.)); vec2 sw=uVort.xy+mat2(cos(an),sin(an),-sin(an),cos(an))*o0; vec2 slope=o0*2.*uVort.z/w0/pow(1.+r0/w0,2.); float arm=atan(o0.y,o0.x)/6.28318*4.+1.5*log(r0+1.)-uSpin*.64,foam=smoothstep(.30,.12,abs(fract(arm+.25*vn(sw*.9))-.5))*smoothstep(.30,.5,tooth(sw)+.25*vn(sw*2.))*on0*exp(-r0*.006)*(.35+.65*vn(sw*1.3)); float d=distance(p,uFoot.xz),e=.045,k=.0703; vec2 g=vec2(swell(sw+vec2(e,0.))-swell(sw-vec2(e,0.)),swell(sw+vec2(0.,e))-swell(sw-vec2(0.,e)))/(2.*e)*(1.+.4*on0); g=mat2(cos(an),-sin(an),sin(an),cos(an))*g; vec2 r2=vec2(pond(p+vec2(k,0.))-pond(p-vec2(k,0.)),pond(p+vec2(0.,k))-pond(p-vec2(0.,k)))/(2.*k); float calm=exp(-distance(p,cameraPosition.xz)*.025); g=g*(.35+.65*calm)*.62+r2*1.25; g+=slope; vec3 n=normalize(vec3(-g.x,1.,-g.y)),v=normalize(cameraPosition-vW); bool below=dot(vec3(-slope.x,1.,-slope.y),v)<0.; vec2 suv=gl_FragCoord.xy/uRes; vec3 sun=normalize(vec3(.35,.80,-.42)); vec3 soft=normalize(vec3(slope.x*.25-g.x,1.,slope.y*.25-g.y)); soft.xz+=slope*-.06/(1.+length(slope)); vec2 bend=(viewMatrix*vec4(soft.x,0.,soft.z,0.)).xy;
      if(below){ vec3 dn=-n,ray=refract(-v,dn,1.33); float win=step(.01,dot(ray,ray)); float up=abs(dot(v,n)); float rim=smoothstep(.66,.72,up)*smoothstep(.86,.70,up); vec2 rim2=min(suv,1.-suv); float keep=smoothstep(0.,.16,min(rim2.x,rim2.y)); vec3 above=scene(suv-bend*.16*keep); float fr=mix(1.,.04+.96*pow(1.-up,3.),win); vec3 mir=reflect(-v,dn); float t=(vW.y-(${f(POOL.y)}))/max(-mir.y,.12); vec2 hit=p+mir.xz*t; vec3 deep=mix(vec3(.03,.30,.46),vec3(.16,.62,.78),exp(-t*.07))*(.75+.5*vn(hit*.5)+.35*pow(vn(hit*1.3+uTime*.4),3.)); deep=mix(deep,uFogC*1.1,.35); float glint=pow(max(dot(normalize(ray+vec3(0.,.0001,0.)),sun),0.),40.)*win; vec3 c=mix(above*vec3(.94,1.04,1.04)*1.12+.03,deep,clamp(fr,0.,1.)); c+=vec3(.9,1.,.92)*(rim*.16+glint*.9)*uLight; c+=vec3(.6,.95,1.)*pow(clamp(length(g-slope)*1.5,0.,1.),3.)*.4; c=mix(c,vec3(.93,1.,1.),foam*.6); gl_FragColor=vec4(c,1.); }
      else { vec3 ray=refract(-v,n,1./1.33); vec3 far=vec3((${f(POOL.x)}*sign(ray.x)-vW.x)/(abs(ray.x)>.001?ray.x:.001),(${f(POOL.y)}-vW.y)/min(ray.y,-.05),60.); float way=clamp(min(far.x<0.?99.:far.x,far.y),0.,60.); float shallow=smoothstep(0.,1.2,way);
       vec2 o=bend*.17*shallow*(1.-.6*on0)*mix(1.,.45,smoothstep(4.,26.,distance(vW,cameraPosition)))*smoothstep(0.,.18,min(min(suv.x,1.-suv.x),min(suv.y,1.-suv.y))); vec3 bg=vec3(scene(suv+o*1.06).r,scene(suv+o).g,scene(suv+o*.94).b); float lit=.25+.75*uLight; vec3 body=bg*exp(-way*vec3(.22,.050,.032))+vec3(.015,.27,.40)*lit*(1.-exp(-way*.105)); body+=vec3(.05,.22,.24)*lit*clamp(g.x*.6+g.y*.4+.1,0.,1.)*shallow;
       float fr=.02+.98*pow(1.-max(dot(n,v),0.),5.); vec4 rr=vR; rr.xy+=(n.xz*.42)*rr.w*.42; vec3 refl=texture2DProj(tDiffuse,rr).rgb; vec3 h=normalize(v+sun); float spec=pow(max(dot(n,h),0.),700.)*5.+pow(max(dot(n,h),0.),90.)*.22; vec3 c=mix(body,refl,clamp(fr*1.12,0.,1.))+vec3(1.,.95,.82)*spec*lit+carried(vW,n)*.12;
       float at=smoothstep(.0,1.,uReal*9.-d-2.2*(vn(p*1.4)-.5)); vec3 paper=vec3(.97,.965,.94); float a=wax(p,.35,.13,.86),b=wax(p+9.,-.5,.16,.74),k3=wax(p+3.,1.4,.2,.5); vec3 ink=mix(paper,vec3(.19,.50,.91),a); ink=mix(ink,vec3(.35,.73,.96),b*.75); ink=mix(ink,vec3(.13,.36,.78),k3*.45); vec2 f0=p*vec2(1.1,1.6); float cr=abs(fract(f0.y+.13*sin(f0.x*4.+floor(f0.y)*2.))-.5); float dash=step(.42,h21(vec2(floor(f0.x*.9+floor(f0.y)*.37),floor(f0.y)))); ink=mix(ink,vec3(.96,.98,1.),smoothstep(.06,.02,cr)*dash*.75*step(.35,tooth(p)+.1)); ink*=vec3(uLight)+vec3(1.,.66,.2)*.10*(1.-uLight)+carried(vW,vec3(0,1,0)); float edge=smoothstep(0.,.35,at)*smoothstep(1.,.65,at); float torn=smoothstep(.35,.65,at+.35*(strokeish(p)-.5)); c=mix(ink,c,torn)+vec3(.75,.95,1.)*edge*.22*(.2+uLight); c=mix(c,vec3(.97,1.,1.),foam*.85); gl_FragColor=vec4(c,1.); }
      ${TAIL}}`,
    },
  });
  const lamp = { value: 0 };
  const wm = shaderOf(water);
  wm.side = THREE.DoubleSide;
  wm.transparent = true;
  wm.depthWrite = false;
  wm.uniforms = { ...wm.uniforms, ...G, ...u, uLight: lamp };
  wm.needsUpdate = true;
  water.rotation.x = -Math.PI / 2;
  water.position.set(0, u.uW.value, zc);
  water.renderOrder = 3;
  return { water, lamp };
}
export function shineBeams(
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
  beamLight: { value: number },
  rand: Random,
  group: THREE.Group,
) {
  const beams = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(1, 1).translate(0, -0.5, 0),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: { ...G, ...u, uLight: beamLight },
      vertexShader:
        "varying vec3 vW,vN; varying vec2 vUv; void main(){ vUv=uv; vN=vec3(0.,1.,0.); vec4 w=modelMatrix*instanceMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }",
      fragmentShader: `${HEAD} uniform float uW,uLight; void main(){ float e=smoothstep(0.,.3,vUv.x)*smoothstep(1.,.7,vUv.x); float a=e*pow(vUv.y,1.3)*(.35+.65*wax(vec2(vUv.x*2.,vUv.y*9.),1.5,.05,.6))*(.6+.4*sin(uTime*.5+vW.x*2.)); a*=step(vW.y,uW)*uLight*smoothstep(.0,-1.5,cameraPosition.y-uW)*smoothstep(1.5,5.,distance(vW,cameraPosition))*smoothstep(.2,-3.5,vW.y-uW); gl_FragColor=vec4(vec3(.85,1.,.80)*a*.062,1.);
 #include <colorspace_fragment>
 }`,
    }),
    14,
  );
  const tiltQ = new THREE.Quaternion();
  for (const i of indices(0, 14)) {
    tiltQ.setFromEuler(
      new THREE.Euler(0.16 + rand() * 0.1, (rand() - 0.5) * 0.9, (rand() - 0.5) * 0.22),
    );
    beams.setMatrixAt(
      i,
      new THREE.Matrix4().compose(
        new THREE.Vector3((rand() - 0.5) * 12, 0, LAKE.z0 - 0.5 - rand() * 8),
        tiltQ,
        new THREE.Vector3(1.1 + rand() * 1.8, 15 + rand() * 3, 1),
      ),
    );
  }
  beams.frustumCulled = false;
  beams.renderOrder = 4;
  group.add(beams);
}

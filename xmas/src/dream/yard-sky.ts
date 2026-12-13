import * as THREE from "three";
import { shaded } from "./glsl";
import { shaderOf } from "./pick";
import { LOWER } from "./pool-size";
import { FLIPPED, TREES, ZC } from "./yard-size";

export const R = 90;
const SUN = new THREE.Vector3(-0.76, 0.31, 0.6).normalize();
const BOW = new THREE.Vector3(-0.72, -0.1, -0.78).normalize();
const vec = (v: THREE.Vector3): string => `vec3(${v.toArray().map((n) => n.toFixed(4))})`;

const MEADOW = `
   vec3 meadow(vec3 cam,vec3 d){ float t=(${LOWER.y.toFixed(1)}-cam.y)/min(d.y,-.0001); vec2 g=(cam+d*t).xz; float far=min(t,400.);
    vec3 c=mix(vec3(.84,.95,.66),vec3(.50,.81,.36),wax(g,1.3+.3*vn(g*.2),.16,.88)); c=mix(c,vec3(.28,.66,.34),wax(g+3.,1.8,.24,.6)*.6); c=mix(c,vec3(.98,.90,.40),smoothstep(.72,.8,vn(g*2.2))*.5);
    c*=mix(vec3(1.),vec3(.80,.88,.97),smoothstep(.52,.62,fbm(g*.07+vec2(uSky*.06,0.)))*(.5+.5*wax(g,.6,.2,.8)));
    for(int i=0;i<${TREES.length};i++){ float s=length(g-uTrees[i].xy)/uTrees[i].z; if(s<1.2) c=mix(c,c*vec3(.50,.66,.78),smoothstep(1.06,.86,s+.2*(vn(g*3.)-.5))*(.45+.55*wax(g,.5,.09,.8))*.8); }
    return mix(c,vec3(.75,.91,.80),1.-exp(-far*.018)); }`;

const CLOUD = `
   float puff(vec2 q,float k){ float d=length(q-vec2(0.,.06))-.58; d=min(d,length(q-vec2(-.60,-.12))-.36-.12*h11(k+1.)); d=min(d,length(q-vec2(.62,-.10))-.38-.12*h11(k+2.)); d=min(d,length(q-vec2(-1.04,-.22))-.22); d=min(d,length(q-vec2(1.08,-.22))-.24); d=min(d,length(q-vec2(.30,.34))-.34-.1*h11(k+4.)); return max(d,-q.y-.40); }
   vec3 clouds(vec3 sky,float a,float e,float n,float high,float size,float speed,float k){ float u=(a/6.28318+.5)*n+uSky*speed; float id=mod(floor(u),n)+k*31.; float tick=floor(uTime*6.)+id; float up=high*(.8+.45*h11(id+5.));
    vec2 q=vec2((fract(u)-.5)*6.28318/n*cos(up)+(h11(id)-.5)*(6.28318/n*cos(up)-2.8*size),e-up)/size; if(abs(q.x)>1.6||abs(q.y)>1.2) return sky; q*=1.+.025*sin(uTime*1.3+id*2.); q+=.045*(vec2(vn(q*4.+tick*3.1),vn(q*4.+tick*5.3+9.))-.5);
    float f=puff(q,id),in1=smoothstep(.015,-.015,f); vec3 c=mix(vec3(.90,.96,1.),vec3(1.),wax(q*.5,.4,.07,.85)); c=mix(c,vec3(.74,.84,.98),smoothstep(-.02,-.34,q.y)*(.35+.65*wax(q*.5+3.,.7,.06,.6))); float line=smoothstep(.055,.025,abs(f+.02))*step(.28,tooth(q*.6)); return mix(mix(sky,c,in1),vec3(.36,.57,.90),line*.85); }`;

const SKY = `
   float stroke(vec2 p,vec2 a,vec2 b){ vec2 q=p-a,v=b-a; return length(q-v*clamp(dot(q,v)/dot(v,v),0.,1.)); }
   vec3 birds(vec3 sky,float a,float e){ for(int i=0;i<5;i++){ float k=float(i),at=mod(k*.21+uSky*.035+h11(k+2.)*.6,3.6)-1.8; vec2 p=vec2(a-at,e-.30-.09*k-.03*sin(uTime*.7+k)); if(abs(p.x)>.1||abs(p.y)>.08) continue; float s=.030+.008*h11(k),f=sin(floor(uTime*14.)/14.*7.+k*2.)*.55+.25; p.x=abs(p.x); vec2 mid=vec2(s*.55,s*(.35+.4*f)),tip=vec2(s*1.25,s*f*.7); float l=min(stroke(p,vec2(0.),mid),stroke(p,mid,tip)); sky=mix(sky,vec3(.24,.25,.40),smoothstep(.0052,.0028,l)); } return sky; }
   vec3 heaven(vec3 d){ float a=atan(d.z,-d.x),e=asin(clamp(d.y,-1.,1.)); vec2 m=vec2(a*9.,e*14.); float tick=floor(uTime*6.);
    vec3 sky=mix(vec3(.90,.97,.99),vec3(.45,.75,.97),smoothstep(0.,.9,e+.1)*.6+.4*wax(m,.15,.5,.86)); sky=mix(sky,vec3(.30,.62,.95),wax(m+8.,-.3,.7,.5)*.4*smoothstep(.1,.6,e));
    float bow=(acos(clamp(dot(d,${vec(BOW)}),-1.,1.))-.50)/.15; if(bow>0.&&bow<1.) sky=mix(sky,hsl(.80*(1.-floor(bow*6.)/5.)*.95,.85,.70),.72*wax(vec2(a*4.,bow*1.2),.1,.16,.9)*smoothstep(.0,.12,e));
    sky=clouds(sky,a,e,9.,.24,.075,.035,1.); sky=birds(sky,a,e);
    vec3 right=normalize(cross(${vec(SUN)},vec3(0.,1.,0.))),top=cross(right,${vec(SUN)}); vec2 q=vec2(dot(d,right),dot(d,top)); float sd=acos(clamp(dot(d,${vec(SUN)}),-1.,1.)),sa=atan(q.y,q.x)+uSky*.10+.05*sin(tick*2.1);
    float disc=smoothstep(.135,.127,sd+.008*(vn(vec2(sa*5.,tick))-.5)),id=floor(sa*2.0690),beat=.5+.5*sin(uTime*2.4+mod(id,2.)*3.14); float ray=smoothstep(.165,.175,sd)*smoothstep(.235+.05*beat,.222+.05*beat,sd+.02*vn(vec2(id,tick)))*smoothstep(.25,.17,abs(fract(sa*2.0690)-.5));
    vec3 gold=mix(vec3(1.,.93,.5),vec3(1.,.79,.10),wax(q*9.,.5,.09,.9)); gold=mix(gold,vec3(1.,.60,.12),smoothstep(.012,.006,abs(sd-.128))*step(.3,tooth(q*5.))); sky=mix(sky,gold,max(disc,ray)*step(0.,d.x*${SUN.x.toFixed(2)}+d.z*${SUN.z.toFixed(2)}+.5)); sky+=vec3(1.,.82,.4)*exp(-sd*5.)*.16;
    sky=clouds(sky,a,e,6.,.46,.13,.030,2.); sky=clouds(sky,a,e,4.,.84,.22,.026,3.);
    float back=.085+.035*sin(a*2.+2.)+.02*sin(a*5.); vec3 hc=mix(vec3(.78,.86,.95),vec3(.62,.80,.86),wax(m*2.+5.,.6,.5,.85)); sky=mix(hc,sky,smoothstep(back-.004,back+.004,e)); float hill=.045+.035*sin(a*3.)+.02*sin(a*7.+1.); hc=mix(vec3(.74,.92,.66),vec3(.50,.79,.50),wax(m*2.,.8,.5,.85)); return mix(hc,sky,smoothstep(hill-.004,hill+.004,e)); }`;

export function raiseSky(doorX: number, group: THREE.Group, uWide: { value: number }) {
  const uSky = { value: 0 };
  const uTrees = {
    value: TREES.map(
      ([far, side, size]) => new THREE.Vector3(doorX - 0.4 - far, ZC + side, 1.9 * size),
    ),
  };
  const mat = shaded(
    `if(abs(vW.z-(${ZC.toFixed(2)}))>uWide+.05) discard; vec3 eye=flipped(cameraPosition),d=normalize(flipped(vW)-eye); gl_FragColor=vec4(d.y<0.?meadow(eye,d):heaven(d),1.);\n#include <colorspace_fragment>\n return;`,
    { uWide, uSky, uTrees },
    { side: THREE.BackSide },
    `uniform float uWide,uSky; uniform vec3 uTrees[${TREES.length}]; ${FLIPPED}${MEADOW}${CLOUD}${SKY}`,
  );
  const dome = new THREE.Mesh(new THREE.BoxGeometry(R, R, R), mat);
  dome.position.set(doorX - 0.16 - R / 2, LOWER.y + R / 2 - 2, ZC);
  const near = dome.geometry.getAttribute("position");
  const index = dome.geometry.index;
  const keep: number[] = [];
  if (index)
    for (const walk = { i: 0 }; walk.i < index.count; walk.i += 3) {
      const v = [0, 1, 2].map((k) => index.getX(walk.i + k));
      if (!v.every((k) => near.getX(k) > R / 2 - 0.1)) keep.push(...v);
    }
  dome.geometry.setIndex(keep);
  const path = (w: number, low: number, top: number): THREE.Vector2[] => [
    new THREE.Vector2(-w, low),
    new THREE.Vector2(w, low),
    new THREE.Vector2(w, top),
    new THREE.Vector2(-w, top),
  ];
  const hole = new THREE.Shape(path(R / 2, -2, R - 2));
  hole.holes.push(new THREE.Path(path(0.56, 0, 2.2)));
  const panel = new THREE.Mesh(new THREE.ShapeGeometry(hole), mat.clone());
  shaderOf(panel).side = THREE.BackSide;
  shaderOf(panel).uniforms = mat.uniforms;
  panel.position.set(doorX - 0.16, LOWER.y, ZC);
  panel.rotation.y = Math.PI / 2;
  group.add(dome, panel);
  return { dome, uSky };
}

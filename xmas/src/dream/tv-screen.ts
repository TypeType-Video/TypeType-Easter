import * as THREE from "three";
import { indices } from "../core/range";
import { shaded } from "./glsl";
import { makeLogo } from "./tv-logo";
import { makeWords } from "./tv-words";
import { GLASS } from "./white-size";

const BULGE = 0.055;

function bulged(): THREE.BufferGeometry {
  const g = new THREE.PlaneGeometry(GLASS.w, GLASS.h, 28, 24);
  const at = g.getAttribute("position");
  for (const i of indices(0, at.count)) {
    const x = (at.getX(i) / GLASS.w) * 2;
    const y = (at.getY(i) / GLASS.h) * 2;
    at.setZ(i, BULGE * (1 - x * x) * (1 - y * y));
  }
  g.computeVertexNormals();
  return g;
}

const HEAD = `uniform sampler2D uFilm,uLogo,uWords; uniform float uPage,uSnow,uLift,uSpot; uniform vec2 uOpen;
 float box(vec2 p,vec2 b,float r){ vec2 q=abs(p)-b+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; }
 vec4 placed(sampler2D t,vec2 p,vec2 at,vec2 size){ vec2 u=(p-at)/size+.5; return texture2D(t,u)*step(abs(u.x-.5),.5)*step(abs(u.y-.5),.5); }`;

const BODY = `vec2 size=vec2(${GLASS.w.toFixed(3)},${GLASS.h.toFixed(3)}),p=(vUv-.5)*size;
 float tick=floor(uTime*6.); float rim=box(p,size*.5-.022,.11); if(rim>0.) discard;
 vec3 n=normalize(vN),e=normalize(cameraPosition-vW);
 vec2 q=(vUv-.5)*(1.+.14*dot(vUv-.5,vUv-.5)); vec2 m=q*size;
 vec2 shake=(vec2(vn(m*9.+tick*3.1),vn(m*9.+tick*5.3+40.))-.5)*.004;
 float pen=wax(m+tick*.37,.42,.017,.86);
 vec3 film=pow(texture2D(uFilm,q+.5+shake).rgb,vec3(2.2)); film=mix(vec3(dot(film,vec3(.3,.6,.1))),film,1.18)*(.74+.42*pen);
 vec3 ink=vec3(.010,.009,.013)+vec3(.016,.013,.022)*wax(m+tick*.13,-.6,.02,.7);
 vec4 logo=placed(uLogo,m+shake,vec2(0.,mix(.0,.275,uLift)),vec2(mix(.86,.36,uLift))); vec4 words=texture2D(uWords,q+.5+shake*.8);
 vec3 page=ink*(1.-logo.a)+logo.rgb*1.12; page=page*(1.-words.a)+words.rgb*1.3;
 vec3 pic=mix(film,page,uPage);
 float f=vn(vec2(m.x*16.+tick*31.,m.y*90.+tick*17.)); vec3 snow=vec3(.05,.045,.06)+vec3(.62,.60,.58)*smoothstep(.45,.60,f)*tooth(m+tick); pic=mix(pic,snow,uSnow);
 pic*=.90+.10*sin(m.y*640.)*smoothstep(.0015,.0005,fwidth(m.y)); pic*=smoothstep(0.,-.09,rim)*.45+.55;
 vec2 o=abs(vUv-.5)*2.; float in_=smoothstep(uOpen.x+.02,uOpen.x-.02,o.x)*smoothstep(uOpen.y+.012,uOpen.y-.012,o.y)*step(.0005,uOpen.x);
 float thin=1.-smoothstep(.0,.5,min(uOpen.x,uOpen.y)); pic=mix(pic,vec3(1.,.97,.90),thin*.9);
 vec3 base=vec3(.028,.024,.036)*(.6+.8*wax(m,.9,.03,.7)); vec3 l=lightAt(vW,n); vec3 c=base*(.4+l)*min(1.,uBright*1.6+uScreen.w);
 c=mix(c,pic,in_); c+=vec3(1.,.96,.88)*uSpot*(exp(-dot(p,p)*5200.)*1.2+exp(-length(p)*26.)*.16);
 c+=vec3(1.,.93,.80)*uBright*.35*smoothstep(.985,.998,dot(reflect(-e,n),normalize(uBulb-vW)));
 gl_FragColor=vec4(c,1.);`;

export function makeScreen(u: Record<string, THREE.IUniform>, light: string) {
  const logo = makeLogo();
  const words = makeWords();
  const film: { value: THREE.Texture } = { value: logo.texture };
  const own = {
    ...u,
    uFilm: film,
    uLogo: { value: logo.texture },
    uWords: { value: words.texture },
    uPage: { value: 0 },
    uSnow: { value: 0 },
    uLift: { value: 0 },
    uSpot: { value: 0 },
    uOpen: { value: new THREE.Vector2() },
  };
  const mesh = new THREE.Mesh(bulged(), shaded(BODY, own, {}, `${HEAD}${light}`));
  return { mesh, logo, words, u: own };
}

import * as THREE from "three";
import { type Random, seeded } from "../core/random";
import { indices } from "../core/range";
import { sheet } from "./brush";
import { FLOWERS, type Flower } from "./drawn-flowers";
import { G } from "./glsl";
import { pick } from "./pick";
import { LOWER } from "./pool-size";
import { YARD } from "./tube-size";
import { FLIPPED, TREES, ZC } from "./yard-size";

const COUNT = 1700;
const FLIES = 16;
const PATCHES = 78;
const KINDS = Object.keys(FLOWERS);
const BLOOMS: readonly (readonly [Flower, number, number])[] = [
  ["pink", 0.6, 1.1],
  ["white", 0.5, 0.95],
  ["poppy", 0.6, 1.1],
  ["cornflower", 0.6, 1.05],
  ["red", 0.55, 0.95],
  ["sunflower", 1.5, 2.2],
  ["purple", 0.55, 1],
  ["rose", 0.55, 0.95],
  ["lavender", 0.7, 1.15],
  ["gold", 0.55, 0.95],
  ["bells", 0.65, 1.05],
  ["dandelion", 0.45, 0.8],
  ["rye", 0.8, 1.3],
];

type Patch = { x: number; z: number; bloom: (typeof BLOOMS)[number] };

function spotIn(rand: Random, near: number): [number, number] {
  const r = near + rand() ** 0.72 * (YARD - 1 - near);
  const a = (rand() - 0.5) * Math.PI * 0.98;
  return [Math.cos(a) * r, Math.sin(a) * r];
}

function chosen(rand: Random, patches: readonly Patch[], x: number, z: number) {
  const roll = rand();
  if (roll < 0.3) return ["tuft", 0.35, 0.75] as const;
  if (roll < 0.315) return ["mushroom", 0.3, 0.5] as const;
  if (roll < 0.5) return pick(BLOOMS, Math.floor(rand() * BLOOMS.length));
  const far = (p: Patch): number => Math.hypot(p.x - x, p.z - z);
  return patches.reduce((a, b) => (far(b) < far(a) ? b : a)).bloom;
}

export function sowFlowers(doorX: number, uWide: { value: number }): THREE.Mesh {
  const rand = seeded(70);
  const total = COUNT + FLIES;
  const geo = new THREE.InstancedBufferGeometry();
  const card = new THREE.PlaneGeometry(1, 1);
  card.translate(0, 0.5, 0);
  geo.index = card.index;
  for (const n of ["position", "uv"]) geo.setAttribute(n, card.getAttribute(n));
  const spot = new Float32Array(total * 4);
  const look = new Float32Array(total * 2);
  const patches = Array.from({ length: PATCHES }, (_, i): Patch => {
    const [x, z] = spotIn(rand, 1);
    return { x, z, bloom: pick(BLOOMS, i % BLOOMS.length) };
  });
  const put = (i: number, x: number, z: number, high: number, kind: string): void => {
    spot.set([doorX - 0.4 - x, ZC + z, high, rand() * 6.28], i * 4);
    look.set([KINDS.indexOf(kind), rand()], i * 2);
  };
  for (const live = { i: 0 }; live.i < COUNT; ) {
    const [x, z] = spotIn(rand, 0.7);
    const trodden = Math.abs(z) < 0.75 && x < 4.6;
    if (trodden || TREES.some(([far, side]) => Math.hypot(far - x, side - z) < 0.5)) continue;
    const [kind, low, top] = chosen(rand, patches, x, z);
    put(live.i, x, z, low + rand() * (top - low), kind);
    live.i += 1;
  }
  for (const i of indices(COUNT, total)) put(i, ...spotIn(rand, 3), 0.3, "butterfly");
  geo.setAttribute("aSpot", new THREE.InstancedBufferAttribute(spot, 4));
  geo.setAttribute("aLook", new THREE.InstancedBufferAttribute(look, 2));
  geo.instanceCount = total;
  const map = new THREE.CanvasTexture(sheet(Object.values(FLOWERS), 512));
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  map.premultiplyAlpha = true;
  const flowers = new THREE.Mesh(
    geo,
    new THREE.ShaderMaterial({
      uniforms: { ...G, uMap: { value: map }, uWide },
      side: THREE.DoubleSide,
      alphaToCoverage: true,
      vertexShader: `attribute vec4 aSpot; attribute vec2 aLook; uniform float uTime,uWide; varying vec2 vUv,vL; varying float vF; ${FLIPPED}
       void main(){ vUv=uv; vL=aLook; vec3 p=vec3(aSpot.x,${LOWER.y.toFixed(1)}-.03,aSpot.y),eye=flipped(cameraPosition); vec2 d=normalize(eye.xz-p.xz);
        vec3 side=normalize(vec3(d.y,0.,-d.x)*.8+vec3(cos(aSpot.w),0.,sin(aSpot.w))*.35); float gust=sin(uTime*.9+aSpot.x*.22+aSpot.y*.13); float sway=(sin(uTime*1.7+aSpot.x*.5+aSpot.w)*.07+gust*.09)*uv.y*uv.y; vec3 w;
        if(aLook.x>${(KINDS.indexOf("butterfly") - 0.5).toFixed(1)}){ float t=uTime*.5+aSpot.w*9.; p+=vec3(sin(t)*1.6,1.2+.35*sin(t*2.3)+.5*aLook.y,cos(t*.8)*1.6); float beat=.25+.75*abs(cos(uTime*9.+aSpot.w*5.)); w=p+side*position.x*aSpot.z*beat+vec3(0.,position.y*aSpot.z,0.); }
        else w=p+side*(position.x+sway)*aSpot.z+vec3(0.,position.y*aSpot.z*.86,0.);
        vF=distance(w,eye); gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(w,1.); if(abs(aSpot.y-(${ZC.toFixed(2)}))>uWide-1.) gl_Position=vec4(0.,0.,9.,1.); }`,
      fragmentShader: `uniform sampler2D uMap; varying vec2 vUv,vL; varying float vF; void main(){ vec2 c=vec2(mod(floor(vL.x+.5),4.),floor((vL.x+.5)/4.)); vec4 t=texture2D(uMap,vec2((c.x+clamp(vUv.x,.01,.99))/4.,1.-(c.y+1.-mix(.14,.99,vUv.y))/4.)); if(t.a<.28) discard; vec3 col=t.rgb/max(t.a,.01)*(.93+.1*vL.y); col=mix(col,vec3(.75,.91,.80),1.-exp(-vF*.013)); gl_FragColor=vec4(col,smoothstep(.28,.6,t.a));\n#include <colorspace_fragment>\n}`,
    }),
  );
  flowers.frustumCulled = false;
  return flowers;
}

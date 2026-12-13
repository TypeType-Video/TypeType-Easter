import * as THREE from "three";
import { indices } from "../core/range";
import { crestAt, DEEP, FALLS, frontAt, POUR } from "./feast-flood-size";
import { inked } from "./feast-ink";
import { CLOTH, WIDE } from "./feast-size";
import { ramp } from "./glsl";

const RINGS = 60;
const ROUND = 96;
const DROPS = 46;
const INK = "vec3(.97,.55,.07)";

function polar(): THREE.BufferGeometry {
  const at: number[] = [];
  const index: number[] = [];
  for (const i of indices(0, RINGS + 1))
    for (const k of indices(0, ROUND + 1)) {
      at.push(Math.sqrt(i / RINGS), (k / ROUND) * Math.PI * 2, 0);
      if (i === RINGS || k === ROUND) continue;
      const a = i * (ROUND + 1) + k;
      index.push(a, a + 1, a + ROUND + 1, a + 1, a + ROUND + 2, a + ROUND + 1);
    }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(at, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(new Float32Array(at.length), 3));
  geo.setIndex(index);
  return geo;
}

function drops(): THREE.BufferGeometry {
  const blob = new THREE.IcosahedronGeometry(1, 1);
  const geo = new THREE.InstancedBufferGeometry();
  for (const n of ["position", "normal"]) geo.setAttribute(n, blob.getAttribute(n));
  const go = indices(0, DROPS).reduce<number[]>((list, i) => {
    const a = i * 2.4;
    const out = 2.5 + ((i * 0.618) % 1) * 6;
    list.push(Math.cos(a) * out, 8 + ((i * 0.381) % 1) * 9, Math.sin(a) * out, (i * 0.273) % 1);
    return list;
  }, []);
  geo.setAttribute("aGo", new THREE.InstancedBufferAttribute(new Float32Array(go), 4));
  geo.instanceCount = DROPS;
  return geo;
}

export function makeFlood(group: THREE.Group) {
  const u = {
    uFront: { value: 0 },
    uCrest: { value: 0 },
    uAge: { value: -1 },
    uSpan: { value: new THREE.Vector2(0, 0) },
  };
  const both = { side: THREE.DoubleSide };
  const flood = new THREE.Mesh(
    polar(),
    inked(
      `vec2 o=vP.xz-vec2(${POUR.x.toFixed(1)},${POUR.z.toFixed(1)}); float a=atan(o.y,o.x); float r=length(o); if(abs(vP.x)>${WIDE.toFixed(1)}) discard; vec3 n=normalize(cross(dFdx(vP),dFdy(vP))); if(n.y<0.) n=-n; vec2 m=vec2(a*7.,r*.8-uAge*1.6);
       float calm=1.-smoothstep(.15,.5,vDeep); if(tooth(vP.xz*.8)<.30*calm) discard;
       vec3 c=crayon(${INK},vP.xz,vP,n,.37,.3); c=mix(c,c*vec3(.78,.50,.34),wax(m,.2,.34,.6)*(.35+.4*(1.-calm))); c=mix(c,vec3(1.,.86,.42),wax(m+6.,-.5,.2,.45)*.45);
       float foam=smoothstep(1.5,.35,vBack+.8*(vn(vP.xz*1.6+uAge)-.5))*(.35+.65*smoothstep(0.,.7,uCrest)); c=mix(c,vec3(1.,.97,.88)*(.72+.3*n.y),foam*step(.22,tooth(vP.xz*1.3))); c=mix(c,vec3(.40,.17,.05),smoothstep(.30,.10,vBack)*.8);
       gl_FragColor=vec4(mix(c,uPaper,gone(vP,.35)),1.);`,
      u,
      both,
      `uniform float uFront,uCrest,uAge; varying float vDeep,vBack;`,
      `${CLOTH}${DEEP} varying float vDeep,vBack; vec3 moved(vec3 p){ float f=front(p.y),r=f*p.x; vBack=f-r; vDeep=deep(vBack); vec2 q=vec2(${POUR.x.toFixed(1)},${POUR.z.toFixed(1)})+vec2(cos(p.y),sin(p.y))*r; return vec3(q.x,cloth(q)+vDeep+.02,q.y); }`,
    ),
  );
  const rope = new THREE.CylinderGeometry(1, 1, 1, 14, 30, true);
  const stream = new THREE.Mesh(
    rope,
    inked(
      `if(vAlong<uSpan.x||vAlong>uSpan.y) discard; vec3 n=normalize(vN); vec2 m=vec2(atan(vL.x,vL.z)*1.4,vAlong*9.-uAge*14.); vec3 c=crayon(${INK},m,vP,n,.61,.22); c=mix(c,vec3(1.,.93,.70),wax(m+3.,1.5,.16,.5)*.6); c=mix(c,c*.35,smoothstep(.42,.12,abs(dot(n,normalize(cameraPosition-vW))))); gl_FragColor=vec4(mix(c,uPaper,gone(vP,.35)),1.);`,
      u,
      both,
      "uniform vec2 uSpan; uniform float uAge; varying float vAlong;",
      `uniform float uAge; varying float vAlong; vec3 moved(vec3 p){ float k=.5-p.y; vAlong=k; float w=mix(1.9,1.05,sqrt(k))*(1.+.16*sin(k*13.-uAge*15.)); return vec3(mix(${POUR.from.toFixed(1)},${POUR.x.toFixed(1)},sqrt(k))+p.x*w,${POUR.lip.toFixed(1)}*(1.-k),${POUR.z.toFixed(1)}+p.z*w); }`,
    ),
  );
  const spray = new THREE.Mesh(
    drops(),
    inked(
      `vec3 n=normalize(vL); vec3 c=crayon(${INK},vP.xy*2.,vP,n,.2,.1); c=mix(c,vec3(1.,.95,.8),smoothstep(.5,.9,n.y)); gl_FragColor=vec4(mix(c,uPaper,gone(vP,.35)),1.);`,
      u,
      {},
      "",
      `attribute vec4 aGo; uniform float uAge; vec3 moved(vec3 p){ float t=uAge-${FALLS.toFixed(2)}-aGo.w*1.5; vec3 c=vec3(${POUR.x.toFixed(1)},.3,${POUR.z.toFixed(1)})+aGo.xyz*t-vec3(0.,14.*t*t,0.); float on=step(0.,t)*step(0.,c.y); return c+p*on*(.16+.3*fract(aGo.w*7.)); }`,
    ),
  );
  for (const o of [flood, stream, spray]) {
    o.frustumCulled = false;
    group.add(o);
  }
  return (spilt: number): void => {
    const on = spilt >= 0;
    flood.visible = spilt > FALLS;
    stream.visible = on && spilt < 4;
    spray.visible = on && spilt < 4;
    u.uAge.value = spilt;
    u.uFront.value = frontAt(spilt);
    u.uCrest.value = crestAt(spilt);
    u.uSpan.value.set(ramp(0.95, 1.9, spilt), ramp(0.5, FALLS, spilt) * 1.01);
  };
}

import * as THREE from "three";
import { indices } from "../core/range";
import { CLINK, TOAST } from "./feast-folk-acts";
import { TABLE } from "./feast-folk-seats";
import { inked } from "./feast-ink";
import { cloth } from "./feast-size";

const MANY = 34;
const PULL = 22;
const HIGH = 33;
const SOAK = 6.5;
const ORANGE = "vec3(.98,.58,.08)";
const at = TABLE.find((guest) => guest.role === "toast")?.z ?? 0;

type Drop = { readonly go: readonly number[]; readonly land: readonly number[] };

const part = (i: number, k: number): number => (i * k + 0.37) % 1;

const DROPS: readonly Drop[] = Array.from(indices(0, MANY), (i) => {
  const a = part(i, 0.618) * Math.PI * 2;
  const out = 0.6 + part(i, 0.414) * 3.6;
  const up = 2 + part(i, 0.273) * 9;
  const wait = part(i, 0.757) ** 2 * 0.9;
  const size = 0.22 + part(i, 0.531) ** 2 * 0.62;
  const x = Math.cos(a) * 1.4;
  const z = at + Math.sin(a) * 2.6;
  const fall = (up + Math.sqrt(up * up + 2 * PULL * HIGH)) / PULL;
  const [vx, vz] = [Math.cos(a) * out, Math.sin(a) * out];
  const spot = [x + vx * fall, z + vz * fall] as const;
  return {
    go: [x, z, vx, vz, up, wait, size, fall],
    land: [spot[0], cloth(...spot) + 0.05, spot[1], wait + fall, size * 2.6, i],
  };
});

export const LANDINGS = DROPS.map(({ go, land: [x = 0, , z = 0, when = 0] }) => ({
  x,
  z,
  when,
  size: go[6] ?? 0,
}));

export const sinceClink = (time: number): number => (((time - CLINK) % TOAST) + TOAST) % TOAST;

function many(of: THREE.BufferGeometry, data: Record<string, number[]>, size: number) {
  const geo = new THREE.InstancedBufferGeometry();
  geo.index = of.index;
  for (const n of ["position", "normal", "uv"]) geo.setAttribute(n, of.getAttribute(n));
  for (const [n, list] of Object.entries(data))
    geo.setAttribute(n, new THREE.InstancedBufferAttribute(new Float32Array(list), size));
  geo.instanceCount = MANY;
  return geo;
}

export function makeDrops(group: THREE.Group) {
  const u = { uAge: { value: 99 } };
  const falling = new THREE.Mesh(
    many(
      new THREE.IcosahedronGeometry(1, 2),
      { aFrom: DROPS.flatMap((d) => d.go.slice(0, 4)), aHow: DROPS.flatMap((d) => d.go.slice(4)) },
      4,
    ),
    inked(
      `vec3 n=normalize(vN); vec3 c=crayon(${ORANGE},vP.xy*1.6,vP,n,.3,.14); c=mix(c,vec3(1.,.55,.06),.45); c=mix(c,vec3(1.,.96,.80),smoothstep(.80,.92,n.y)); c=mix(c,vec3(.45,.18,.04),smoothstep(.42,.16,abs(dot(n,normalize(cameraPosition-vW))))); gl_FragColor=vec4(mix(c,uPaper,gone(vP,.35)),1.);`,
      u,
      {},
      "",
      `attribute vec4 aFrom,aHow; uniform float uAge; vec3 moved(vec3 p){ float t=uAge-aHow.y; float on=step(0.,t)*step(t,aHow.w); float v=aHow.x-${PULL.toFixed(1)}*t; float tail=1.+min(.9,abs(v)*.022); vec3 q=p*aHow.z*on; q.y*=tail*(1.+.35*smoothstep(0.,1.,p.y)); q.xz*=mix(1.,.55,smoothstep(0.,1.,p.y)); return vec3(aFrom.x+aFrom.z*t,${HIGH.toFixed(1)}+aHow.x*t-${(PULL / 2).toFixed(1)}*t*t,aFrom.y+aFrom.w*t)+q; }`,
    ),
  );
  const flat = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
  const stains = new THREE.Mesh(
    many(
      flat,
      {
        aSpot: DROPS.flatMap((d) => d.land.slice(0, 3)),
        aWhen: DROPS.flatMap((d) => d.land.slice(3)),
      },
      3,
    ),
    inked(
      `float t=uAge-vWhen.x; if(t<0.||t>${SOAK.toFixed(1)}) discard; vec2 q=vUv*2.-1.; float a=atan(q.y,q.x),r=length(q); float edge=(.74+.07*sin(a*3.+vWhen.z*2.)+.05*sin(a*7.+vWhen.z))*(.35+.65*smoothstep(0.,.16,t)); if(r>edge) discard; float dry=smoothstep(${(SOAK - 3).toFixed(1)},${SOAK.toFixed(1)},t); if(tooth(vP.xz*.9)<dry*1.05-.05) discard; vec3 c=crayon(${ORANGE},vP.xz*1.4,vP,vec3(0.,1.,0.),.3,.2); c=mix(c,vec3(1.,.52,.04),.55); c=mix(c,vec3(.72,.28,.03),smoothstep(edge-.14,edge-.04,r)*.75); c=mix(c,vec3(1.,.95,.78),smoothstep(.16,.08,length(q-vec2(-.18,.2)))); gl_FragColor=vec4(mix(c,uPaper,gone(vP,.35)),1.);`,
      u,
      { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 },
      "uniform float uAge; varying vec3 vWhen;",
      "attribute vec3 aSpot,aWhen; varying vec3 vWhen; vec3 moved(vec3 p){ vWhen=aWhen; return aSpot+p*aWhen.y; }",
    ),
  );
  for (const o of [falling, stains]) {
    o.frustumCulled = false;
    group.add(o);
  }
  return (time: number): void => {
    const age = time < CLINK ? 99 : sinceClink(time);
    u.uAge.value = age;
    falling.visible = age < 5;
    stains.visible = age < 12;
  };
}

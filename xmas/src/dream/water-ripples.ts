import * as THREE from "three";
import { indices } from "../core/range";
import { G } from "./glsl";
import { slot } from "./pick";
import { POOL } from "./pool-size";
import { FULL, N, SIZE } from "./water-size";

export function stirWater(
  near: boolean,
  feet: THREE.Vector3,
  cell: number,
  wu: {
    uPrev: { value: THREE.Texture | null };
    uShift: { value: THREE.Vector2 };
    uHit: { value: THREE.Vector4[] };
  },
  centre: THREE.Vector2,
  W: number,
  last: THREE.Vector3,
  dt: number,
  hits: { x: number; z: number; r: number; w: number }[],
  hall: boolean,
  st: {
    now: number;
    wet: number;
    was: boolean;
    breath: number;
    drip: number;
    crossed: number;
    speed: number;
    next: number;
    stir: number;
  },
  out: { plunge: boolean; gush: boolean; drip: number; breath: boolean },
  renderer: THREE.WebGLRenderer,
  pair: THREE.WebGLRenderTarget<THREE.Texture<unknown, THREE.TextureEventMap>>[],
  sim: THREE.Scene,
  cam: THREE.OrthographicCamera,
  shared: {
    uRip: { value: THREE.Texture | null };
    uRipAt: { value: THREE.Vector3 };
    uGrab: { value: THREE.Texture | null };
    uRes: { value: THREE.Vector2 };
    uW: { value: number };
  },
) {
  if (near) {
    const x = Math.round(feet.x / cell) * cell;
    const z = Math.round(feet.z / cell) * cell;
    wu.uShift.value.set(
      centre.x > 1e8 ? 9 : (x - centre.x) / SIZE,
      centre.x > 1e8 ? 9 : (z - centre.y) / SIZE,
    );
    centre.set(x, z);
    const cut = feet.y < W - 0.02 && feet.y + 1.75 > W;
    if (cut) {
      const d = Math.min(1, (W - feet.y) / 0.9);
      const move = Math.min(
        1.6,
        Math.hypot(feet.x - last.x, feet.z - last.z) / Math.max(dt, 0.004) / 1.5,
      );
      const drop = Math.abs(feet.y - last.y) / Math.max(dt, 0.004);
      const p = G.uTime.value;
      hits.unshift({
        x: feet.x + Math.sin(p * 5.2) * 0.13 * move,
        z: feet.z + Math.cos(p * 3.9) * 0.1,
        r: 0.24 + 0.14 * d,
        w:
          (0.01 * move * (1 + 0.8 * Math.sin(p * 10.5)) +
            0.011 * Math.min(1.4, drop) * Math.sin(p * 8)) *
          (0.35 + 0.65 * d) *
          Math.min(1, dt * 60),
      });
    }
    if (hall && W > POOL.y - 0.1) {
      st.drip -= dt;
      if (st.drip < 0) {
        st.drip = 0.5 + Math.random() * 1.6;
        const dx = (Math.random() - 0.5) * 12;
        const dz = -Math.random() * 8 + 1;
        if (Math.abs(feet.x + dx) < POOL.x - 0.5) {
          hits.push({ x: feet.x + dx, z: feet.z + dz, r: 0.11, w: -0.16 });
          out.drip = 1 / (1 + Math.hypot(dx, dz) * 0.35);
        }
      }
    }
    for (const i of indices(0, 4)) {
      const h = hits[i];
      const u = wu.uHit.value[i];
      if (u)
        u.set(
          h ? (h.x - x) / SIZE + 0.5 : 0,
          h ? (h.z - z) / SIZE + 0.5 : 0,
          h ? h.r / SIZE : 0.1,
          h ? h.w : 0,
        );
    }
    hits.length = 0;
    const steps = dt > 0.024 ? 2 : 1;
    const auto = renderer.autoClear;
    renderer.autoClear = false;
    for (const _ of indices(0, steps)) {
      const a = pair[st.now];
      const b = pair[1 - st.now];
      if (!a || !b) break;
      wu.uPrev.value = a.texture;
      renderer.setRenderTarget(b);
      renderer.render(sim, cam);
      st.now = 1 - st.now;
      wu.uShift.value.set(0, 0);
      for (const u of wu.uHit.value) u.w = 0;
    }
    renderer.setRenderTarget(null);
    renderer.autoClear = auto;
    shared.uRip.value = pair[st.now]?.texture ?? null;
    shared.uRipAt.value.set(x, z, 1 / SIZE);
  }
}
export function makeRipples(renderer: THREE.WebGLRenderer) {
  const target = (): THREE.WebGLRenderTarget =>
    new THREE.WebGLRenderTarget(N, N, {
      type: THREE.HalfFloatType,
      format: THREE.RGBAFormat,
      depthBuffer: false,
      magFilter: THREE.LinearFilter,
      minFilter: THREE.LinearFilter,
    });
  const pair = [target(), target()];
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const quad = new THREE.PlaneGeometry(2, 2);
  const st = {
    now: 0,
    wet: 0,
    was: false,
    breath: 2.5,
    drip: 1,
    crossed: 9,
    speed: 0,
    next: 0,
    stir: 0,
  };
  const last = new THREE.Vector3();
  const centre = new THREE.Vector2(1e9, 0);
  const wu = {
    uPrev: slot(),
    uShift: { value: new THREE.Vector2() },
    uHit: { value: [0, 1, 2, 3].map(() => new THREE.Vector4(0, 0, 0.1, 0)) },
  };
  const sim = new THREE.Scene();
  sim.add(
    new THREE.Mesh(
      quad,
      new THREE.ShaderMaterial({
        depthTest: false,
        depthWrite: false,
        uniforms: wu,
        vertexShader: FULL,
        fragmentShader: `varying vec2 vUv; uniform sampler2D uPrev; uniform vec2 uShift; uniform vec4 uHit[4];
    void main(){ vec2 u=vUv+uShift; float e=${(1 / N).toFixed(6)}; vec4 c=texture2D(uPrev,u); float s=texture2D(uPrev,u+vec2(e,0.)).r+texture2D(uPrev,u-vec2(e,0.)).r+texture2D(uPrev,u+vec2(0.,e)).r+texture2D(uPrev,u-vec2(0.,e)).r; float d=texture2D(uPrev,u+vec2(e,e)).r+texture2D(uPrev,u-vec2(e,e)).r+texture2D(uPrev,u+vec2(-e,e)).r+texture2D(uPrev,u+vec2(e,-e)).r; float lap=(s*4.+d-20.*c.r)/6.; float h=c.r+(c.r-c.g)*.994+.16*lap; h*=.9985;
     for(int i=0;i<4;i++){ float r=distance(vUv,uHit[i].xy)/uHit[i].z; h+=uHit[i].w*(1.-r*r*.9)*exp(-r*r*2.2); } vec2 b=min(vUv,1.-vUv); float edge=smoothstep(0.,.06,min(b.x,b.y)); if(any(lessThan(u,vec2(0.)))||any(greaterThan(u,vec2(1.)))){ h=0.; c.r=0.; } gl_FragColor=vec4(clamp(h,-.6,.6)*mix(.9,1.,edge),c.r,0.,1.); }`,
      }),
    ),
  );
  const clear = (): void => {
    for (const t of pair) {
      renderer.setRenderTarget(t);
      renderer.setClearColor(0, 0);
      renderer.clear();
    }
    renderer.setRenderTarget(null);
  };
  clear();
  return { quad, st, last, wu, centre, pair, sim, cam };
}

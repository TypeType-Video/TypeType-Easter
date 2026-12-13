import * as THREE from "three";
import { indices } from "../core/range";
import { N, pipeMesh, R } from "./drain-pipe";
import { setPlug } from "./drain-plug";
import { makeRide } from "./drain-ride";
import type { DrainState, Ears, Sea } from "./drain-state";
import { ramp, shaded, toward } from "./glsl";
import { PLUG, POOL } from "./pool-size";

export function makeDrain(sea: Sea, ears: Ears) {
  const plug = new THREE.Group();
  const well = new THREE.Group();
  const { u, data, tex, LINKS, chain, M, buoy, ring, disc } = setPlug(sea, plug);
  well.add(
    pipeMesh(
      shaded(
        `float s=vUv.x,t=vUv.y; vec2 m=vec2(s,t*2.); vec3 c=vec3(.972,.966,.945)*(.95+.07*fbm(m*1.3)); vec2 g=m/.4; vec2 e=abs(fract(g+.05*vec2(vn(m*2.),vn(m*2.+9.)))-.5); float line=max(smoothstep(.44,.485,e.x),smoothstep(.44,.485,e.y))*step(.38,tooth(m)); c=mix(c,vec3(.45,.72,.82),line*.6);
    float fold=abs(fract(s/4.+.5)-.5)*4.; c*=1.-.16*smoothstep(.08,.0,fold)-.07*smoothstep(.9,.0,fold);
    float lane=t*9.+.5*sin(s*.5+t*3.),id=floor(lane),n=h11(id+31.); float run=smoothstep(.16,.34,vn(vec2(id*7.3,s*.16-uTime*(1.2+n)))-.30)*smoothstep(.34,.18,abs(fract(lane)-.5+.2*sin(s*1.1+id))); c=mix(c,hsl(fract(n*5.3),.85,.62),run*step(.30,tooth(m))*(.35+.6*uFlow));
    float w=vn(vec2(t*7.+sin(s*.4),s*.32-uTime*7.))*.6+vn(vec2(t*19.,s*.6-uTime*11.))*.4; c=mix(c,c*vec3(.60,.88,.97),smoothstep(.42,.72,w)*uFlow*.8); c+=vec3(.9,1.,1.)*smoothstep(.70,.86,w)*uFlow*.55;
    gl_FragColor=vec4(c+carried(vW,vN)*.12,1.);`,
        u,
        { side: THREE.DoubleSide },
        "uniform float uFlow;",
      ),
    ),
  );
  const st: DrainState = {
    phase: "plug",
    rub: 0,
    on: false,
    t: 0,
    a: 0,
    a0: 0,
    r0: 0,
    y0: 0,
    u: 0,
    v: 0,
    speed: 0,
    tick: 0,
    gone: 0,
    jolt: 0,
  };
  const wipe = (x: number, z: number, r: number, v: number): void => {
    const cx = ((x + R) / (2 * R)) * N;
    const cz = ((z - PLUG.z + R) / (2 * R)) * N;
    const n = (r / (2 * R)) * N;
    const live = { sum: 0, all: 0 };
    for (const j of indices(0, N))
      for (const i of indices(0, N)) {
        const k = j * N + i;
        const d = Math.hypot(i + 0.5 - cx, j + 0.5 - cz) / n;
        if (d < 1) data[k] = Math.max(data[k] ?? 0, Math.round(255 * v * (1 - d * d * d)));
        if (Math.hypot(i + 0.5 - N / 2, j + 0.5 - N / 2) < N / 2) {
          live.all += 1;
          if ((data[k] ?? 0) > 130) live.sum += 1;
        }
      }
    st.rub = live.sum / live.all;
    tex.needsUpdate = true;
  };
  const links = (time: number, eye: THREE.Vector3): void => {
    const gone = st.gone;
    const top = sea.level(2.2, PLUG.z + 1.4) - 0.15 - POOL.y;
    for (const i of indices(0, LINKS)) {
      const k = i / (LINKS - 1);
      const late = Math.max(0, gone - 0.25 - k * 0.9);
      const y = 1.0 + k * (top - 1.0) - 11 * late * late;
      const s = k * (1 - Math.min(1, late));
      const live = {
        x: 2.2 * s + Math.sin(time * 0.7 + i * 0.16) * 0.34 * s,
        z: PLUG.z + 1.4 * s + Math.cos(time * 0.6 + i * 0.13) * 0.3 * s,
      };
      const ex = live.x - eye.x;
      const ez = live.z - eye.z;
      const near = Math.max(0.05, Math.hypot(ex, ez));
      const off = Math.max(0, 1.1 - near) * ramp(0, 3, i);
      live.x += (ex / near) * off;
      live.z += (ez / near) * off;
      chain.setMatrixAt(i, M.makeTranslation(live.x, POOL.y + y, live.z));
    }
    chain.instanceMatrix.needsUpdate = true;
    buoy.visible = gone < 1.4;
    const e = chain.instanceMatrix.array;
    const o = (LINKS - 1) * 16;
    buoy.position.set(e[o + 12] ?? 0, (e[o + 13] ?? 0) + 0.3, e[o + 14] ?? 0);
    ring.position.y = POOL.y + 0.13 - 12 * gone * gone;
  };
  const makeRidePart = makeRide(links, st, wipe, ears, u, disc, sea);
  return {
    plug,
    well,
    state: st,
    PLUG,

    ...makeRidePart,
    settle(dt: number): void {
      u.uFlow.value = toward(u.uFlow.value, 0.12, 0.22, dt);
      st.speed = toward(st.speed, 0, 2.5, dt);
    },
  };
}

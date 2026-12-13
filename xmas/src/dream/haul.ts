import * as THREE from "three";
import { ramp, shaded, toward } from "./glsl";
import { cutFish, type Fish, FLOOR } from "./haul-fish";
import { LOWER } from "./pool-size";

type Ears = { slap(v: number): void; crash(): void };

export function makeHaul(Z0: number, ears: Ears) {
  const group = new THREE.Group();
  const card = new THREE.PlaneGeometry(1, 1, 16, 3);
  const st = { t: -1, v: 0, low: 0, roll: 0 };
  const pu = { uGo: { value: 0 } };
  const list = cutFish(card, group);
  const LONG = 11;
  const puddle = new THREE.Mesh(
    new THREE.PlaneGeometry(4.2, LONG).rotateX(-Math.PI / 2),
    shaded(
      `vec2 m=vec2(vW.x,${Z0.toFixed(2)}-vW.z); float d=m.y/${LONG.toFixed(1)}; float edge=.62-.45*d+.5*(fbm(m*vec2(1.1,.55))-.5)+.22*(vn(m*2.7)-.5); float wide=1.-smoothstep(edge-.02,edge+.02,abs(m.x)/2.1); float drops=smoothstep(.80,.83,vn(m*3.3+4.))*step(d,.97); float on=max(wide,drops)*step(m.y,uGo*${LONG.toFixed(1)}+1.2*(vn(vec2(m.x*2.,3.))-.5)); if(on<.5) discard;
    vec3 c=mix(vec3(.80,.93,.98),vec3(.34,.70,.95),wax(m,.35,.07,.82)); c=mix(c,vec3(.16,.46,.88),wax(m+4.,-.5,.10,.5)*.6); float rim=smoothstep(.10,.0,edge-abs(m.x)/2.1)*wide; c=mix(c,vec3(.13,.36,.80),rim*step(.34,tooth(m))*.8); float glint=vn(m*vec2(3.,1.4)+vec2(uTime*.35,-uTime*.5))*vn(m*vec2(5.,2.)-vec2(uTime*.4,0.)); c+=vec3(.8,.95,1.)*smoothstep(.42,.60,glint)*.55; gl_FragColor=vec4(c,1.);`,
      pu,
      { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 },
      "uniform float uGo;",
    ),
  );
  puddle.position.set(0, LOWER.y + 0.006, Z0 - LONG / 2);
  puddle.frustumCulled = false;
  group.add(puddle);
  const spit = (f: Fish, i: number): void => {
    const r = Math.random;
    f.out = true;
    f.mesh.visible = true;
    f.s = -0.3;
    f.x = (r() - 0.5) * 1.8;
    f.h = 0.5 + r() * 0.9;
    f.vs = 2.6 + ((i * 0.618) % 1) * 4.6;
    f.vx = (r() - 0.5) * 2.4;
    f.vh = r() * 1.6;
    f.a = r() * 6.3;
    f.va = (r() - 0.5) * 14;
    f.to = Math.PI * Math.round(r() * 4);
  };
  return {
    group,
    state: st,

    land(v: number): void {
      st.t = 0;
      st.v = v;
      ears.crash();
    },
    update(dt: number, s: number, x: number, near: boolean): void {
      if (st.t >= 0) {
        st.t += dt;
        const t = st.t;
        st.v *= Math.exp(-2.1 * dt);
        if (st.v < 0.12) st.v = 0;
        st.low = ramp(0, 0.12, t) * (1 - ramp(2.5, 4.1, t));
        st.roll =
          0.95 * ramp(0, 0.5, t) * (1 - ramp(2.3, 3.8, t)) +
          0.13 * Math.sin(t * 11) * Math.exp(-2.4 * t);
        pu.uGo.value = toward(pu.uGo.value, 1, 1.6, dt);
      }
      if (!near || st.t < 0) return;
      list.forEach((f, i) => {
        if (!f.out) {
          if (st.t > f.late) spit(f, i);
          else return;
        }
        const ground = f.h <= 0.001;
        f.h += f.vh * dt;
        f.vh -= 9.8 * dt;
        if (f.h <= 0) {
          if (f.vh < -0.7)
            ears.slap(Math.min(1, -f.vh / 4) / (1 + Math.hypot(f.s - s, f.x - x) * 0.3));
          f.h = 0;
          f.vh = f.vh < -2.6 ? -f.vh * 0.28 : 0;
          const k = Math.exp(-4.2 * dt);
          f.vs *= k;
          f.vx *= k;
          f.va *= Math.exp(-6 * dt);
        }
        f.s += f.vs * dt;
        f.x += f.vx * dt;
        f.a += f.va * dt;
        if (Math.abs(f.x) > 1.75) {
          f.x = 1.75 * Math.sign(f.x);
          f.vx *= -0.5;
        }
        f.s = Math.max(0.6, f.s);
        if (f.s < 0.7) f.vs = Math.abs(f.vs);
        const dx = f.x - x;
        const ds = f.s - s;
        const d = Math.hypot(dx, ds);
        if (d < 0.5 && st.low < 0.4) {
          f.vx += (dx / Math.max(d, 0.05)) * 9 * dt;
          f.vs += (ds / Math.max(d, 0.05)) * 9 * dt;
          f.wait = Math.min(f.wait, 0.05);
        }
        f.roll += (f.to - f.roll) * (1 - Math.exp(-13 * dt));
        f.amp = toward(f.amp, 0.22, 2.2, dt);
        f.wait -= dt;
        if (ground && f.wait < 0) {
          const r = Math.random;
          f.wait = r() < 0.6 ? 0.22 + r() * 0.3 : 0.7 + r() * 1.5;
          f.vh = 1.1 + r() * 2;
          f.va = (r() - 0.5) * 13;
          f.vs += (r() - 0.56) * 1.5;
          f.vx += (r() - 0.5) * 1.5;
          if (r() < 0.55) f.to += Math.PI * (r() < 0.5 ? 1 : -1);
          f.amp = 1;
        }
        f.u.uAt.value.set(f.x, FLOOR + f.h + 0.02 + i * 0.002, Z0 - f.s, f.size);
        f.u.uTurn.value.set(f.a, f.roll, f.amp * Math.sin(st.t * (17 + i * 1.7) + i * 2));
      });
    },
  };
}

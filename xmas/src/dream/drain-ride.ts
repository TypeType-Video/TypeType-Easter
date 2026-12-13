import * as THREE from "three";
import { DROP, LEN, nearest, pipe, R } from "./drain-pipe";
import type { DrainState, Ears, Sea } from "./drain-state";
import { ramp, toward } from "./glsl";
import type { Player } from "./player";
import { LOWER, PLUG, POOL } from "./pool-size";
import { V } from "./vec";

const HITS = [0.12, 1.15, 2.05, 2.85, 3.55, 4.2, 4.8, 5.35, 5.85];

export function makeRide(
  links: (time: number, eye: THREE.Vector3) => void,
  st: DrainState,
  wipe: (x: number, z: number, r: number, v: number) => void,
  ears: Ears,
  u: {
    uRub: { value: THREE.DataTexture };
    uEat: { value: number };
    uFlow: { value: number };
    uShaft: { value: number };
  },
  disc: THREE.Mesh<THREE.CircleGeometry, THREE.ShaderMaterial, THREE.Object3DEventMap>,
  sea: Sea,
) {
  const from = { pos: V(0, 0, 0), yaw: 0, pitch: 0, sway: 0 };
  const last = V(0, 0, 0);
  const basis = new THREE.Quaternion();
  const flat = new THREE.Quaternion();
  const right = V(1, 0, 0);
  return {
    scrape(dt: number, p: THREE.Vector3, tap: boolean, time: number): boolean {
      links(time, p);
      const dx = p.x - PLUG.x;
      const dz = p.z - PLUG.z;
      const d = Math.hypot(dx, dz);
      const moved = Math.hypot(p.x - last.x, p.z - last.z);
      last.copy(p);
      if (d < R + 0.3 || p.z < PLUG.z - 5) st.on = true;
      if (!st.on) return false;
      if (d < R + 0.5) {
        if (moved > 0.004 || tap) wipe(p.x, p.z, tap ? 1.1 : 0.72, 1);
        st.tick -= moved;
        if (tap || st.tick < 0) {
          st.tick = 0.42;
          ears.scrub(0.7 + st.rub);
        }
      }
      u.uEat.value += dt * (0.018 + 0.11 * st.rub + (p.z < PLUG.z - 5 ? 0.05 : 0));
      const k = Math.min(1, Math.max(st.rub / 0.5, u.uEat.value / 0.5));
      u.uShaft.value = toward(u.uShaft.value, 0.85 * k, 3, dt);
      const pull =
        d > 0.6 ? (0.12 + 1.3 * k * ramp(16, 5, d) + (p.z < PLUG.z - 5 ? 1.1 : 0)) * dt : 0;
      p.x -= (dx / Math.max(d, 0.1)) * pull;
      p.z -= (dz / Math.max(d, 0.1)) * pull;
      if (k < 1) return false;
      st.phase = "whirl";
      st.t = 0;
      st.a0 = Math.atan2(dz, dx);
      st.r0 = d;
      st.y0 = p.y;
      disc.visible = false;
      ears.glop();
      return true;
    },

    whirl(dt: number, player: Player, time: number): void {
      const was = st.t;
      st.t += dt;
      st.gone += dt;
      links(time, player.pos);
      const t = st.t;
      const p = player.pos;
      const w = 0.7 + 4.0 * ramp(0.2, 5, t);
      st.a += w * dt;
      st.speed = w / 4.7;
      const v = sea.u.uVort.value;
      v.z = 15.5 * ramp(0.3, 2.8, t);
      v.w = 2.1 + 1.7 * ramp(2.6, 6.2, t);
      sea.state.W = -0.02 - 3.4 * ramp(0.4, 2.4, t) - 12 * ramp(2, 7, t);
      sea.u.uSpin.value += (0.6 + 4.4 * ramp(0.1, 4.6, t)) * dt;
      sea.u.uSuck.value = ramp(1.3, 7, t);
      u.uShaft.value = toward(u.uShaft.value, 0, 1.6, dt);
      u.uFlow.value = 1;
      for (const [k, at] of HITS.entries())
        if (was < at && t >= at) {
          const e = k % 2 ? -1 : 1;
          const f = 0.7 + 0.09 * k;
          player.knock(e * 4.6 * f, ((k % 3) - 1) * 2.6 * f, -e * 3 * f);
          ears.knock(f);
          st.jolt = 1;
        }
      player.shake = 0.35 + 0.95 * ramp(0.6, 5, t);
      const a = st.a0 + st.a;
      const out = st.r0 + (6.4 - st.r0) * ramp(0.05, 1.5, t);
      const r = out + (0.1 - out) * ramp(2.7, 7, t);
      p.x = PLUG.x + Math.cos(a) * r;
      p.z = PLUG.z + Math.sin(a) * r;
      const high = st.y0 + 6.6 * ramp(0.02, 1.4, t) - 4 * ramp(3, 6.4, t);
      const ride = Math.max(
        sea.level(p.x, p.z) - 1.45 + 0.62 * Math.sin(t * 4.7),
        POOL.y - 1.0 - 3 * ramp(1.9, 0.9, r),
      );
      const free = ramp(1.9, 3.1, t);
      p.y = high + (Math.min(high, ride) - high) * free;
      const fx = -Math.cos(a) * 0.9 - Math.sin(a) * 0.34;
      const fz = -Math.sin(a) * 0.9 + Math.cos(a) * 0.34;
      const yaw = nearest(player.yaw, Math.atan2(fx, -fz));
      const k = 1 - Math.exp(-2.8 * ramp(0.5, 2.4, t) * dt);
      player.yaw += w * dt * ramp(0.5, 1.9, t) + (yaw - player.yaw) * k;
      player.pitch +=
        (-0.1 - 0.75 * ramp(3.2, 6.2, t) - player.pitch) *
        (1 - Math.exp(-1.8 * ramp(0.5, 2.4, t) * dt));
      player.sway = 0.34 * ramp(0.9, 4, t);
      if (r < 1.1 && t > 5.4) {
        st.phase = "fall";
        st.u = Math.max(0.2, POOL.y - p.y);
        st.v = 7;
        st.t = 0;
        from.pos.copy(p);
        from.yaw = player.yaw;
        from.pitch = player.pitch;
        from.sway = player.sway;
      }
    },

    fall(dt: number, player: Player): boolean {
      const was = st.u;
      st.t += dt;
      st.gone += dt;
      st.v = st.u < DROP - 1 ? Math.min(19, st.v + 17 * dt) : toward(st.v, 12.5, 2, dt);
      st.u += st.v * dt;
      st.speed = 0.55 + 0.6 * (st.v / 19);
      const k = ramp(0, 0.6, st.t);
      const q = pipe(st.u);
      for (const [n, at] of [7, 15, 23, 29, 34].entries())
        if (was < at && st.u >= at) {
          const e = n % 2 ? -1 : 1;
          player.knock(e * 5.4, e * 2.2, -e * 3);
          ears.knock(1);
          st.jolt = 1;
        }
      player.shake = 1.5;
      basis.setFromRotationMatrix(
        new THREE.Matrix4().makeBasis(right, q.up, q.ahead.clone().negate()),
      );
      player.basis.copy(flat.identity()).slerp(basis, k);
      player.pos.copy(from.pos);
      from.pos.y -= st.v * dt * (1 - k);
      player.pos.lerp(q.at.addScaledVector(q.up, -LOWER.flat), k);
      player.yaw = from.yaw + (nearest(from.yaw, 0) - from.yaw) * k;
      player.pitch = from.pitch * (1 - k);
      player.sway = from.sway * (1 - k) + 2 * Math.PI * ramp(1, LEN - 1.5, st.u);
      if (st.u < LEN) return false;
      st.phase = "done";
      player.yaw = 0;
      player.sway = 0;
      player.vf = 0;
      player.vs = 0;
      return true;
    },
  };
}

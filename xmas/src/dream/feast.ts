import * as THREE from "three";
import { breathe } from "../core/slices";
import { hemCloth, layCloth, setChairs } from "./feast-cloth";
import { makeDrops } from "./feast-drops";
import { makeFlood } from "./feast-flood";
import { crestAt, deepAt, frontAt, POUR, rushAt } from "./feast-flood-size";
import { seatFolk } from "./feast-folk";
import { hangGarland } from "./feast-garland";
import { lightCandles, pourGlasses } from "./feast-glasses";
import { giant, T } from "./feast-ink";
import { raiseDome, unrollPaper } from "./feast-roll";
import { CAKE, cloth, GLASSES, LAMP, MOUTH, ROLL, WICKS, WIDE } from "./feast-size";
import { CORNERS } from "./feast-solids";
import { makeThings } from "./feast-things";
import { ramp } from "./glsl";
import { pushOut, type Solid } from "./solids";

const SPILLS = POUR.z - 1.2;

export async function makeFeast() {
  const group = new THREE.Group();
  const u = { uShut: { value: 0 }, uBeat: { value: 0 } };
  const { things, rounds, boxes } = makeThings();
  await breathe();
  T.uWick.value.forEach((v, i) => {
    const w = WICKS[i];
    if (w) v.set(w[0], w[1] - 0.5, w[2], i === 5 ? 0.9 : 1.05);
  });
  for (const g of GLASSES) rounds.push({ x: g.x, z: g.z, r: 3.9 * g.s, h: 22 });
  group.add(giant(things));
  await breathe();

  const hands = layCloth(rounds, u, group);
  const flood = makeFlood(group);
  const drip = makeDrops(group);
  await breathe();
  const folk = await seatFolk(group, hands);

  hemCloth(group);
  await breathe();

  setChairs(group);

  const cap = unrollPaper(u, group);

  pourGlasses(group);
  await breathe();

  const { instanced, flames, fire } = lightCandles();
  hangGarland(u, instanced, flames, group, fire);

  await breathe();
  const dome = raiseDome(group);

  const solids: Solid[] = [
    ...rounds.map((r): Solid => ({ disc: [r.x, r.z, r.r] })),
    ...boxes.map((b): Solid => ({ box: b })),
    ...CORNERS,
  ];
  const state = { far: MOUTH, blank: 0, shut: 0, time: 0, spilt: -1 };
  return {
    group,
    state,
    lamp: LAMP,
    solids,
    cap,

    keep(p: THREE.Vector3): void {
      if (p.z > MOUTH - 0.4 && Math.abs(p.x) < ROLL.r + 0.3 && p.z < ROLL.back + 0.4) {
        if (Math.abs(p.x) < 1.6 && state.shut === 0) {
          p.x = Math.max(-1.1, Math.min(1.1, p.x));
          p.z = Math.min(MOUTH + 4, p.z);
        } else if (p.z < MOUTH + 1) p.z = MOUTH - 0.4;
        else if (p.z > ROLL.back - 0.5) p.z = ROLL.back + 0.4;
        else p.x = Math.sign(p.x) * (ROLL.r + 0.3);
      }
      const d = Math.hypot(p.x, p.z - CAKE.z);
      const R = CAKE.r + 1.45;
      const lane = CAKE.gap - 0.5;
      if (d < R) {
        if (Math.abs(p.x) < CAKE.gap + 0.12) p.x = Math.max(-lane, Math.min(lane, p.x));
        else {
          p.x *= R / d;
          p.z = CAKE.z + ((p.z - CAKE.z) * R) / d;
        }
      }
      if (state.blank < 0.97) pushOut(p, solids, 0.45);
      p.x = Math.max(0.8 - WIDE, Math.min(WIDE - 0.8, p.x));
      p.z = Math.min(67.6, p.z);
      p.y = cloth(p.x, p.z);
    },
    wet: (p: THREE.Vector3): boolean =>
      Math.hypot(p.x - POUR.x, p.z - POUR.z) < frontAt(state.spilt) - 0.4,
    carry(p: THREE.Vector3, dt: number): number {
      const t = state.spilt;
      const dx = p.x - POUR.x;
      const dz = p.z - POUR.z;
      const far = Math.hypot(dx, dz) || 1;
      const behind = frontAt(t) - far;
      if (t < 0 || behind < -0.3) return 0;
      const force = ramp(0.25, 1.1, crestAt(t)) * (1 - ramp(3, 8, behind));
      const go = Math.min(10, rushAt(t)) * force * dt;
      p.x += (dx / far) * go;
      p.z += (dz / far) * go;
      p.y += Math.max(0, deepAt(behind, t) - 0.75) * 0.8;
      return force;
    },
    update(dt: number, cam: THREE.Vector3, p: THREE.Vector3 | null, beat: number): void {
      dome.position.copy(cam);
      state.time += dt;
      if (state.spilt >= 0) state.spilt += dt;
      else if (p && p.z < SPILLS && p.z > POUR.z - 12) state.spilt = 0;
      folk.update(state.time, state.spilt);
      flood(state.spilt);
      drip(state.time);
      if (p) state.far = Math.min(state.far, p.z);
      const faded = state.blank > 0.45 && p ? state.blank + dt * 0.15 : 0;
      state.blank = Math.min(1, Math.max(faded, (-86 - state.far) / 32));
      T.uBlank.value = state.blank;
      state.shut = Math.min(1, Math.max(0, state.shut + (p && state.far < 2 ? dt * 0.4 : 0)));
      u.uShut.value = ramp(0, 1, state.shut);
      u.uBeat.value +=
        (Math.max(0, 1 - (beat % 3) * 1.4) - u.uBeat.value) * (1 - Math.exp(-12 * dt));
    },
  };
}

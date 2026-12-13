import type * as THREE from "three";
import { mix, smoothstep } from "../core/ease";
import { indices } from "../core/range";
import { mouth } from "./depth";
import { type Moment, shotsBefore } from "./moment";
import type { Spot } from "./path";
import type { Thing } from "./thing";
import type { Throat } from "./throat";

const LAMPS = 8;
const FIXED = 3;
const BLAST_SPEED = 110;

export type Eye = { readonly x: number; readonly y: number };

export function lampPower(m: Moment): number {
  if (m.after >= 0) return 0;
  const reach = 5 * (0.3 + 0.7 * smoothstep(10, 45, m.far)) * m.flare[0];
  const calm = (1 - 0.5 * m.duel) * (1 - 0.45 * m.white);
  const end = 1 - 0.35 * smoothstep(63, 64.5, m.bar);
  return (
    (1 - 0.93 * m.heart) * smoothstep(0, 0.02, m.t) * (1.5 + 0.8 * m.beat + reach) * calm * end
  );
}

export function createLights({ u }: Throat) {
  const ats = u.uAt.value;
  const tints = u.uTint.value;
  const reach = u.uReach.value;
  const used = { lamps: FIXED };
  const put = (
    i: number,
    far: number,
    x: number,
    y: number,
    z: number,
  ): THREE.Vector3 | undefined => {
    ats[i]?.set(x, y, z);
    reach[i] = far;
    return tints[i];
  };
  const shape = (m: Moment): void => {
    const s = m.shape;
    u.uFallen.value = s.fallen;
    u.uMouth.value = s.mouth;
    u.uChamber.value = s.chamber;
    u.uTime.value = m.t;
    u.uBeat.value = s.beat;
    u.uCord.value = s.cord;
    u.uOpen.value = s.open;
    u.uVoice.value.set(s.left, s.right);
    u.uFold.value.forEach((fold, n) => {
      const { x, y, z, r } = s.folds[n] ?? { x: 0, y: 0, z: 0, r: 0 };
      fold.set(x, y, z, r);
    });
  };
  const blasts = (m: Moment): void => {
    const strength = (1 - 0.72 * m.duel) * smoothstep(1, 22, m.far) * (1 - m.inside);
    for (const who of [0, 1] as const) {
      const shots = shotsBefore(m.t, who, 2);
      for (const k of [0, 1]) {
        const age = m.t - (shots[k] ?? -9);
        const live = age < 1.4 && m.after < 0;
        const level = live ? Math.exp(-age * 1.6) * (who ? 0.4 : 1) * strength : 0;
        const z = -mouth(m.t - age) + age * (BLAST_SPEED + m.far);
        u.uBlast.value[who * 2 + k]?.set(z, 0, 0, level);
      }
    }
  };
  const colours = (m: Moment, power: number): void => {
    const { heart, duel } = m;
    u.uSkin.value.setScalar(0.012 * (1 - heart));
    u.uFog.value.set(0.3, 0.075, 0.028).multiplyScalar(power * 0.14 * (1 - heart) + 0.01);
    u.uGlowL.value.set(2.2, 0.5, 0.12).multiplyScalar(0.4 * (1 - heart));
    u.uGlowR.value
      .set(0.55 + 1.2 * (1 - duel), 0.4 + 0.1 * duel, 1.7 * duel + 0.12)
      .multiplyScalar(0.45 * (1 - heart));
    const red = m.pulse * (0.7 + 0.7 * smoothstep(44, 51, m.bar)) + 0.004;
    u.uPulse.value.set(2.6, 0.2, 0.14).multiplyScalar(red);
    u.uBlastTint.value.set(2, 1.35, 0.7);
  };
  const lamps = (m: Moment, power: number, eye: Eye): void => {
    const { duel, white, heart, head, little } = m;
    put(0, 10 + m.far * 0.1, head.x * 0.8, head.y + 1.5, 3.5 * (1 - m.inside) - m.far)
      ?.set(2.9, 1.9 + 0.5 * white, 1.05 + 0.6 * white)
      .multiplyScalar(power);
    const second = put(
      1,
      11,
      little.x * duel,
      mix(-5, 3, duel),
      duel > 0.5 ? little.z - 1 : -m.far - 27,
    );
    if (duel > 0.5)
      second?.set(0.7, 1.15, 2.3).multiplyScalar((2 * duel - 1) * (0.9 + 5 * m.flare[1]));
    else
      second
        ?.set(3.4, 1.5 + 0.8 * white, 0.5 + 1.2 * white)
        .multiplyScalar(power * 1.5 * (1 - 2 * duel));
    const mine =
      (0.4 + 0.5 * m.beat) *
      (1 - 0.94 * heart) *
      (1 - 0.35 * duel) *
      (1 - 0.3 * white) *
      smoothstep(0, 0.5, m.t) *
      (1 - m.inside);
    put(2, 9, eye.x * 0.4, eye.y * 0.4 + 1.2, 1.5)
      ?.set(0.95 + 0.1 * white, 0.5 + 0.42 * white, 0.36 + 0.5 * white)
      .multiplyScalar(mine);
  };
  const leave = ({ after }: Moment): void => {
    const light = smoothstep(0.15, 2.3, after);
    put(0, 14, 0, 0, -70 + 62 * light)
      ?.set(3.2, 3.3, 3.2)
      .multiplyScalar(1.2 + 7 * light);
    tints[2]?.set(3, 1.3, 0.5).multiplyScalar(3 * Math.exp(-after * 2.5) + 0.2);
    u.uFog.value.set(0.7, 0.72, 0.7).multiplyScalar(0.05 + 1.3 * light);
  };
  return {
    draw(m: Moment, eye: Eye): void {
      const power = lampPower(m);
      used.lamps = FIXED;
      shape(m);
      blasts(m);
      colours(m, power);
      lamps(m, power, eye);
      if (m.after >= 0) leave(m);
    },
    carry(o: Thing, spot: Spot): void {
      if (used.lamps >= LAMPS || o.kind !== "shell" || o.model === "bed") return;
      const tint = put(used.lamps, 2.4, spot.x, spot.y, spot.z);
      const heat = (o.model === "ball" ? 1.5 : 0.5) * (1.3 - spot.k * 0.7) * o.r * 0.48;
      if (o.model === "lamp") tint?.set(3, 2.8, 2.4);
      else if (o.who) tint?.set(0.5, 0.9, 2).multiplyScalar(heat);
      else tint?.set(2.2, 0.75, 0.2).multiplyScalar(heat);
      used.lamps += 1;
    },
    end(): void {
      for (const i of indices(used.lamps, LAMPS)) tints[i]?.set(0, 0, 0);
    },
  };
}

import * as THREE from "three";
import { ramp, toward } from "./glsl";
import { pick } from "./pick";
import { hangYardDoor, layPrints } from "./tube-door";
import { drawTunnel } from "./tube-drawings";
import { layPaper } from "./tube-paper";
import { bump } from "./tube-place";
import { DOOR_S, frame, LONG, Z0 } from "./tube-size";
import { standWaxes } from "./tube-waxes";

export function makeTube() {
  const group = new THREE.Group();
  const u = {
    uFront: { value: -2 },
    uMelt: { value: 0 },
    uChord: { value: 0 },
    uLead: { value: 0 },
    uHue: { value: new THREE.Vector3(0.58, 0.9, 0.12) },
    uDoor: { value: 0 },
  };
  const paperUntil = layPaper(u, group);

  const { list, art } = drawTunnel(group);

  const { live, STEPS, m4, soles } = layPrints(group);

  const { field, doorX, hinge } = hangYardDoor(group);

  const waxes = standWaxes(group);

  const state = {
    front: -2,
    melt: 0,
    chord: 0,
    open: 0,
    push: 0,
    lit: new Float32Array(list.length),
  };
  const HUES: readonly (readonly [number, number, number])[] = [
    [0.56, 0.92, 0.12],
    [0.62, 0.9, 0.16],
    [0.7, 0.85, 0.16],
    [0.8, 0.85, 0.12],
    [0.9, 0.9, 0.1],
    [0.95, 0.95, 0.12],
    [0.04, 0.95, 0.1],
    [0.9, 0.9, -0.14],
  ];
  return {
    group,
    u,
    state,
    field,
    doorX,
    bump(s: number, x: number): [number, number] {
      return bump(waxes.lumps, s, x);
    },
    seenFromField(outside: boolean): void {
      field.widen(outside);
      paperUntil(outside ? 43 : LONG);
      art.mesh.visible = !outside;
      waxes.solid.visible = !outside;
    },
    stamp(s: number, x: number, foot: number): void {
      const f = frame(s, x + foot * 0.11);
      const i = live.trod % STEPS;
      m4.makeBasis(f.right, f.ahead, f.up).setPosition(f.pos.addScaledVector(f.up, 0.012));
      soles.setMatrixAt(i, m4);
      soles.setColorAt(i, new THREE.Color().setHSL((live.trod * 0.137) % 1, 0.82, 0.55));
      live.trod += 1;
      soles.count = Math.min(STEPS, live.trod);
      soles.instanceMatrix.needsUpdate = true;
      if (soles.instanceColor) soles.instanceColor.needsUpdate = true;
    },
    update(dt: number, s: number, inside: boolean, chordTime: number): void {
      if (inside) state.front = Math.max(state.front, s);
      u.uFront.value = toward(u.uFront.value, state.front, 2.2, dt);
      u.uLead.value = toward(u.uLead.value, ramp(8, 22, state.front) * 34, 0.6, dt);
      state.melt = toward(state.melt, ramp(6, 22, state.front), 0.8, dt);
      u.uMelt.value = state.melt;
      const h = pick(HUES, Math.floor(chordTime / 6.8) % 8);
      const v = u.uHue.value;
      v.set(toward(v.x, h[0], 0.45, dt), toward(v.y, h[1], 0.45, dt), toward(v.z, h[2], 0.45, dt));
      list.forEach((d, i) => {
        const ds = Z0 - d.at.z;
        const want = state.front + 5 > ds ? 1 : 0;
        const now = state.lit[i] ?? 0;
        if (want && now < 1) {
          state.lit[i] = Math.min(1, now + dt * 0.7);
          art.setLit(i, state.lit[i] ?? 0);
        }
      });
      state.push += ((state.front > DOOR_S - 5.5 ? 1 : 0) - state.open) * 5.5 * dt;
      state.push *= Math.exp(-2.4 * dt);
      state.open = Math.max(0, state.open + state.push * dt);
      hinge.rotation.z = (-Math.min(1, state.open) * Math.PI) / 2;
      field.update(dt);
    },
  };
}

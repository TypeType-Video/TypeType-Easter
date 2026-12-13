import * as THREE from "three";
import { seeded } from "../core/random";
import { indices } from "../core/range";
import { makeFir } from "./fir";
import { ramp, shaded, toward } from "./glsl";
import { chalk } from "./nursery-chalk";
import { gatherGuests, pinDrawings } from "./nursery-drawings";
import { fenceYard, frameWindows, layFloor } from "./nursery-floor";
import { fillShelves, setTables } from "./nursery-furniture";
import { cutFlakes, hangFlakes, hangPaperChains, tieBalloons } from "./nursery-hung";
import { buildPlayground, pitchTent, seatBear } from "./nursery-play";
import { FIR, NX, NZ0, NZ1, PRIMARY } from "./nursery-size";
import { fillBallPit, layTrack, layTrain, scatterToys, stackPresents } from "./nursery-toys";
import { raiseFront, raiseWalls, SHEET } from "./nursery-walls";
import { pick, slot } from "./pick";
import { pile } from "./pile";
import type { Solid } from "./solids";
import { makeValley } from "./valley";
import { SHIFT } from "./valley-size";
import { makeSky } from "./valley-sky";
import { W } from "./world";

export function makeNursery() {
  const whole = new THREE.Group();
  const group = new THREE.Group();
  const trailU = { uTrail: slot() };
  const valley = makeValley(trailU);
  const sky = makeSky();
  const rand = seeded(5);
  const solids: Solid[] = [];
  const LEN = NZ0 - NZ1;
  const MID = (NZ0 + NZ1) / 2;
  group.position.z = -SHIFT;
  whole.add(group, valley.group, sky.mesh);
  const { add, windows } = raiseWalls(group, LEN, MID);

  raiseFront(add, group);

  layFloor(add);

  const toy = pile();
  const CRAYONS = ["#ef4b45", "#ffc531", "#3f8fe6", "#4fb860", "#ff8a3c", "#b06be0"];
  const chair = (x: number, z: number, ry: number, ink: string): void => {
    toy.place(x, 0, z, ry);
    toy.box(ink, [0.34, 0.035, 0.33], [0, 0.32, 0]);
    for (const a of [-1, 1])
      for (const b of [-1, 1])
        toy.tube("#e8d2a8", 0.016, 0.32, [a * 0.14, 0.16, b * 0.13], [b * 0.07, 0, -a * 0.07]);
    for (const a of [-1, 1]) toy.tube("#e8d2a8", 0.014, 0.34, [a * 0.14, 0.48, 0.155]);
    toy.box(ink, [0.34, 0.13, 0.025], [0, 0.6, 0.158]);
    solids.push({ disc: [x, z, 0.16] });
  };
  setTables(toy, CRAYONS, solids, chair);
  fillShelves(toy, solids);
  buildPlayground(toy, solids);
  stackPresents(toy);
  frameWindows(toy, windows);
  layTrack(toy, solids);
  seatBear(toy, solids);
  pitchTent(toy, solids);
  scatterToys(rand, solids, toy, CRAYONS);
  toy.place(0, 0, 0);
  for (const side of [-1, 1])
    for (const i of indices(0, 92)) {
      const t = (i % 9) / 8;
      const y = 4.28 - Math.sin(t * Math.PI) * 0.22;
      const f = new THREE.BufferGeometry();
      f.setAttribute(
        "position",
        new THREE.Float32BufferAttribute(
          [0, 0, -0.14, 0, 0, 0.14, 0, -0.3, 0, 0, 0, 0.14, 0, 0, -0.14, 0, -0.3, 0],
          3,
        ),
      );
      f.computeVertexNormals();
      toy.add(f, pick(PRIMARY, i % 7), [side * (NX - 0.05), y, -1 - i * 0.375]);
    }
  group.add(toy.drawn({ pen: 0.034, wob: 0.05, line: 0.013, night: 0.4 }));
  add(
    new THREE.PlaneGeometry(3.95, 1.6),
    shaded(
      `vec4 t=texture2D(uMap,vUv); gl_FragColor=vec4(sheet(vec4(t.rgb*(.80+.35*wax(vW.zy,.4,.06,.9)),1.),vec3(0.)),1.);`,
      { ...W, uMap: { value: chalk() } },
      {},
      SHEET,
    ),
    -NX + 0.065,
    2.45,
    -12.75,
    Math.PI / 2,
  );

  const cars = layTrain(group, solids);

  const m = fillBallPit(rand, group);

  hangPaperChains(m, group);
  const flakeMat = cutFlakes();
  const hung: { o: THREE.Object3D; s: number }[] = [];
  hangFlakes(rand, flakeMat, group, hung);
  const balloons = tieBalloons(group, solids);

  const art = pinDrawings(rand);
  group.add(art.mesh);
  const fir = makeFir(4.05, 3);
  fir.group.position.set(FIR[0], 0, FIR[1]);
  group.add(fir.group);
  fenceYard(solids, group);
  const placed: Solid[] = solids.map((q) =>
    "disc" in q
      ? { disc: [q.disc[0], q.disc[1] - SHIFT, q.disc[2]] }
      : { box: [q.box[0], q.box[1] - SHIFT, q.box[2], q.box[3] - SHIFT] },
  );
  placed.push(...valley.solids, ...gatherGuests(whole));

  const state = { L: 0, deep: 0, reach: 0 };
  return {
    group: whole,
    solids: placed,
    sky,
    state,
    art,
    fir,

    update(dt: number, p: THREE.Vector3, inside: boolean, time: number): void {
      if (inside) state.deep = Math.max(state.deep, -p.z);
      const d = state.deep;
      const R = 165 * ramp(56, 104, d) ** 1.7;
      state.reach = toward(
        state.reach,
        d + 4 + 30 * ramp(12, 58, d) + 60 * ramp(60, 80, d),
        1.2,
        dt,
      );
      W.uReach.value = state.reach;
      W.uDayR.value = toward(W.uDayR.value, R, 0.9, dt);
      state.L = ramp(18, 110, W.uDayR.value);
      W.uTint.value.set(1, 0.8 + 0.2 * state.L, 0.6 + 0.4 * state.L);
      const rise = ramp(0, 120, W.uDayR.value);
      const at = sky.u.uSunAt.value;
      at.set(0.05 + 0.5 * rise, 0.2 + 0.3 * rise, -1).normalize();
      sky.u.uSunK.value = rise;
      sky.u.uCurl.value = toward(sky.u.uCurl.value, ramp(14, 56, d), 0.6, dt);
      sky.mesh.position.set(p.x, 0, p.z);
      valley.update(dt, p, inside, d, time);
      for (const h of hung) h.o.rotation.y = Math.sin(time * h.s + h.s * 40) * 1.4;
      balloons.position.y = Math.sin(time * 0.8) * 0.03;
      cars.forEach((c, i) => {
        const a = time * 0.42 * ramp(0.15, 0.6, state.L) + (i ? -i * 0.178 - 0.01 : 0);
        c.position.set(FIR[0] + Math.cos(a) * 2.15, 0.02, FIR[1] + Math.sin(a) * 2.15);
        c.rotation.y = -a;
      });
    },
    warm(): void {
      state.deep = 118;
      state.L = 1;
      state.reach = 220;
      W.uDayR.value = 165;
      W.uReach.value = 220;
      sky.u.uCurl.value = 1;
      valley.warm();
    },
  };
}

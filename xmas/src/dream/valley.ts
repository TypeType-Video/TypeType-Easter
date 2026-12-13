import * as THREE from "three";
import { type Random, seeded } from "../core/random";
import { indices } from "../core/range";
import type { Cell } from "./brush";
import { cutouts, shades } from "./cutouts";
import { type Decal, decals } from "./decals";
import { ramp, toward } from "./glsl";
import { PAPER, type Solid } from "./solids";
import { layGround } from "./valley-ground";
import { pathAt } from "./valley-size";
import { hangMoon, hangStars } from "./valley-sky";
import { buildTown } from "./valley-town";
import { makeTrail } from "./valley-trail";
import { V } from "./vec";

export function makeValley(trailU: { uTrail: { value: THREE.Texture | null } }) {
  const group = new THREE.Group();
  const rand = seeded(402);
  const solids: Solid[] = [];
  const trail = makeTrail();
  trailU.uTrail.value = trail.tex;
  layGround(trailU, group);

  const town = buildTown(solids, rand);

  const hung: { o: THREE.Group; w: number }[] = [];
  const look = { pen: 0.07, wob: 0.04, line: 0.03, night: 1 };
  hangStars(rand, look, group, hung);
  hangMoon(look, group, hung);
  const built = town.drawn({ pen: 0.075, wob: 0.11, line: 0.03, night: 0.45 });
  group.add(built);

  const {
    beds,
    lit,
    art,
  }: {
    beds: Decal[];
    lit: Float32Array<ArrayBuffer>;
    art: {
      mesh: THREE.InstancedMesh<
        THREE.InstancedBufferGeometry,
        THREE.ShaderMaterial,
        THREE.Object3DEventMap
      >;
      u: {
        uMap: { value: THREE.Texture<unknown, THREE.TextureEventMap> };
        uDay: { value: number };
        uGlow: { value: number };
        uInk: { value: number };
      };
      list: Decal[];
      setLit(i: number, v: number): void;
      lit: (i: number) => number;
    };
  } = sowBeds(rand, group, solids);
  const was = V(0, 0, 0);
  const ahead = V(0, 0, -1);
  const live = { way: 0 };
  return {
    group,
    solids,
    trail,
    update(dt: number, p: THREE.Vector3, inside: boolean, deep: number, time: number): void {
      if (inside && p.z < 0) {
        const gone = Math.hypot(p.x - was.x, p.z - was.z);
        live.way += gone;
        if (gone > 0.001 && gone < 1) {
          const k = 1 - Math.exp(-5 * dt);
          ahead.x += ((p.x - was.x) / gone - ahead.x) * k;
          ahead.z += ((p.z - was.z) / gone - ahead.z) * k;
        }
        was.copy(p);
        trail.rub(p.x, p.z, 1.1 + ramp(8, 60, deep) * 0.9, 1);
        for (const [far, r] of [
          [1.6, 0.95],
          [2.9, 0.8],
          [4.2, 0.62],
          [5.6, 0.42],
        ] as const) {
          const w = Math.sin(live.way * 1.5 + far * 1.1) * 0.5 * (far / 5);
          trail.rub(p.x + ahead.x * far - ahead.z * w, p.z + ahead.z * far + ahead.x * w, r, 1);
        }
      }
      for (const i of indices(0, beds.length)) {
        const a = beds[i]?.at;
        if (!a) continue;
        const v = lit[i] ?? 0;
        if (
          inside &&
          v === 0 &&
          Math.hypot(a.x - p.x - ahead.x * 2.4, a.z - p.z - ahead.z * 2.4) <
            2.9 + ramp(10, 55, deep) * 5
        )
          lit[i] = 0.01;
        const now = lit[i] ?? 0;
        if (now > 0 && now < 1) {
          lit[i] = Math.min(1, now + dt * 0.9);
          art.setLit(i, lit[i] ?? 0);
        }
      }
      for (const h of hung) h.o.rotation.y = Math.sin(time * h.w + h.w * 40) * 0.6;
    },
    warm(): void {
      lit.fill(1);
      beds.forEach((_, i) => {
        art.setLit(i, 1);
      });
    },
    toward,
  };
}

function sowBeds(rand: Random, group: THREE.Group, solids: Solid[]) {
  const flowers: Cell[] = ["daisy", "tulip", "violet"];
  const beds: Decal[] = [];
  const up = V(0, 1, 0);
  for (const i of indices(0, 250)) {
    const z = -1.3 - i * 0.375;
    const near = i % 4 !== 3;
    const off = (i % 2 ? 1 : -1) * (near ? 0.45 + rand() * 1 : 1.7 + rand() * 3.4);
    const x = pathAt(z) + off;
    beds.push({
      cell:
        i % 17 === 9
          ? "heart"
          : i % 13 === 7
            ? "butterfly"
            : i % 23 === 5
              ? "star"
              : (flowers[i % 3] ?? "daisy"),
      at: V(x, 0.02, z),
      normal: up,
      up: V(Math.sin(i) * 0.5, 0, -1),
      size: 0.6 + rand() * 0.55,
    });
  }
  const art = decals(beds, { glow: 1.15, world: true });
  const lit = new Float32Array(beds.length);
  group.add(art.mesh);

  const kids: { at: THREE.Vector3; cell: number; size: number }[] = [];
  for (const i of indices(0, 30)) {
    const z = -35 - i * 1.95;
    const off = (i % 2 ? 1 : -1) * (2.7 + ((i * 7) % 5) * 0.6);
    kids.push({
      at: V(pathAt(z) + off, 0, z),
      cell: 11 + (i % 3),
      size: 1.5 + ((i * 5) % 4) * 0.12,
    });
  }
  for (const { at } of kids) solids.push({ disc: [at.x, at.z, PAPER] });
  group.add(cutouts(kids), shades(kids));
  return { beds, lit, art };
}

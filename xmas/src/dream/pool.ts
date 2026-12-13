import * as THREE from "three";
import { seeded } from "../core/random";
import { atlasTexture } from "./decals";
import { shaded, toward } from "./glsl";
import { slot } from "./pick";
import { COLS, plantColumns } from "./pool-columns";
import { raiseHall } from "./pool-hall";
import { stockSea } from "./pool-sea";
import { along, PLUG, POOL } from "./pool-size";
import { STONE, uvOf } from "./pool-stone";
import { drawWalls } from "./pool-walls";
import { layWater, shineBeams } from "./pool-water";
import { lineWell } from "./pool-well";
import type { Solid } from "./solids";
import { type Swimmer, swimmers } from "./swim";

export function makePool() {
  const group = new THREE.Group();
  const beamLight = { value: 1 };
  const u = {
    uW: { value: -0.02 },
    uDry: { value: 0 },
    uReal: { value: 0 },
    uFoot: { value: new THREE.Vector3() },
    uRipple: { value: 0 },
    uFade: { value: 1 },
    uRip: slot(),
    uRipAt: { value: new THREE.Vector3(0, 0, 1 / 18) },
    uGrab: slot(),
    uRes: { value: new THREE.Vector2(1, 1) },
    uVort: { value: new THREE.Vector4(PLUG.x, PLUG.z, 0, 2.4) },
    uSpin: { value: 0 },
    uSuck: { value: 0 },
  };
  const mat = shaded(`${uvOf} gl_FragColor=vec4(stone(vW,vN,tuv,.8),1.);`, u, {}, STONE);
  const face = (
    shape: THREE.Shape | [number, number],
    at: [number, number, number],
    turn: [number, number, number],
    m: THREE.Material = mat,
  ): THREE.Mesh => {
    const o = new THREE.Mesh(
      shape instanceof THREE.Shape
        ? new THREE.ShapeGeometry(shape, 28)
        : new THREE.PlaneGeometry(shape[0], shape[1]),
      m,
    );
    o.position.set(...at);
    o.rotation.set(...turn);
    group.add(o);
    return o;
  };
  const { h, X, L, zc } = raiseHall(face, u, mat, group);
  plantColumns(h, u, group);

  const rand = seeded(88);
  const { sea, D }: { sea: Swimmer[]; D: (d: number) => number } = stockSea(rand);
  const run = { uRun: { value: 0 }, uMap: { value: atlasTexture() } };
  group.add(swimmers(sea, { ...u, uRun: run.uRun }, POOL.y));

  shineBeams(u, beamLight, rand, group);

  lineWell(u, face);

  drawWalls(D, X, u, run, group);
  const { water, lamp } = layWater(X, L, u, zc);
  group.add(water);
  const solids: Solid[] = [
    ...COLS.map(([x, z]): Solid => ({ disc: [x, z, 0.9] })),
    { box: [-X - 1, POOL.z1 - 1, -X, POOL.z0] },
    { box: [X, POOL.z1 - 1, X + 1, POOL.z0] },
    { box: [-X, POOL.z0, X, POOL.z0 + 1] },
    { box: [-X, POOL.z1 - 1, X, POOL.z1] },
  ];
  const state = { far: 0, W: -0.02 };
  return {
    group,
    u,
    solids,
    state,
    water,
    run,
    light: lamp,
    update(dt: number, p: THREE.Vector3, inside: boolean): void {
      if (inside) state.far = Math.max(state.far, along(p.z));
      beamLight.value = toward(beamLight.value, u.uVort.value.z > 0 ? 0 : 1, 1.5, dt);
      u.uW.value = state.W;
      water.position.y = state.W;
    },

    level(x: number, z: number): number {
      const v = u.uVort.value;
      return Math.max(
        POOL.y,
        state.W - v.z / (1 + ((x - v.x) ** 2 + (z - v.y) ** 2) / (v.w * v.w)),
      );
    },
  };
}

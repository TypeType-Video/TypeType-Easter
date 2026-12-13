import * as THREE from "three";
import type { Random } from "../core/random";
import type { Stomach } from "../zones/stomach";
import type { Whirl } from "../zones/whirl";
import { createBubbles } from "./bubbles";
import { createDeep, type Deep } from "./deep";
import { createFizz, type Fizz } from "./fizz";
import { createFlecks } from "./flecks";
import { ACROSS, ALONG, around, createGrid, drag, flow, heightAt } from "./grid";
import { fill } from "./juice-map";
import { createShore } from "./shore";
import { createStrands } from "./strands";
import { juiceMaterial, veilMaterial } from "./surface";
import { undersideMaterial } from "./underside";

const STEP = 1 / 60;
const WADE = 0.27;
const BOW = 0.2;
const SUNK = 0.16;
const SKIMS = 0.22;

export type Juice = {
  readonly objects: readonly THREE.Object3D[];
  readonly deep: Deep;
  readonly fizz: Fizz;
  levelAt(x: number, z: number): number;
  splash(at: THREE.Vector3, strength: number): void;
  update(
    dt: number,
    time: number,
    eye: THREE.Object3D | null,
    hands: readonly THREE.Vector3[],
  ): void;
};

export function createJuice(
  stomach: Stomach,
  whirl: Whirl,
  skin: THREE.Texture,
  murk: THREE.Data3DTexture,
  random: Random,
  popped: (size: number) => void,
): Juice {
  const near = stomach.start - 0.3;
  const far = stomach.pylorusZ() - 0.05;
  const grid = createGrid(near, near - far);
  const pool = new THREE.Vector4(near, near - far, stomach.liquidY, 0);
  const shore = createShore(stomach, grid, pool);
  shore.follow(0);
  const data = new Float32Array(ACROSS * ALONG * 4);
  const map = new THREE.DataTexture(data, ACROSS, ALONG, THREE.RGBAFormat, THREE.FloatType);
  map.minFilter = map.magFilter = THREE.LinearFilter;
  const uniforms = {
    uJuice: { value: map },
    uShore: shore.map,
    uPool: { value: pool },
    uSkin: { value: skin },
  };
  const sheet = new THREE.PlaneGeometry(2.14, 1, 150, 230).translate(0, 0.5, 0);
  const surface = new THREE.Mesh(sheet, juiceMaterial(uniforms));
  const veil = new THREE.Mesh(sheet, veilMaterial(uniforms, SUNK));
  veil.renderOrder = 9;
  const deep = createDeep(uniforms, murk);
  const underside = new THREE.Mesh(sheet, undersideMaterial(deep.uniforms));
  for (const mesh of [surface, veil, underside]) mesh.frustumCulled = false;

  const push = (x: number, z: number, size: number, strength: number): void =>
    around(grid, x, z, size * 2.6, (k, ox, oz) => {
      grid.rise[k] =
        (grid.rise[k] ?? 0) + strength * Math.exp(-(ox * ox + oz * oz) / (size * size));
    });
  const bubbles = createBubbles(random, () => {
    const z = near - 0.7 - random() * (near - far - 2.4);
    const row = Math.min(ALONG - 1, Math.floor(((near - z) / (near - far)) * ALONG));
    const width = grid.width[row] ?? 1;
    return { x: (grid.left[row] ?? 0) + width * (0.12 + 0.76 * random()), z, room: width * 0.2 };
  });
  const strands = createStrands(random);
  const fizz = createFizz(random, deep.uniforms);
  deep.add(createFlecks(random, deep.uniforms));
  deep.add(fizz.mesh);
  const levelAt = (x: number, z: number): number => pool.z + heightAt(grid, x, z) + whirl.dip(x, z);
  const last = new THREE.Vector3();
  const live = { owed: 0, wading: false };

  const wade = (at: THREE.Vector3, goneX: number, goneZ: number): void => {
    const pace = Math.hypot(goneX, goneZ);
    if (pace < 1e-5 || pace > 0.4) return;
    around(grid, at.x, at.z, WADE * 3, (k, ox, oz) => {
      const ahead = (ox * goneX + oz * goneZ) / (WADE * WADE);
      const hold = Math.exp(-(ox * ox + oz * oz) / (WADE * WADE));
      grid.high[k] = (grid.high[k] ?? 0) + BOW * ahead * hold * 0.5;
    });
    drag(grid, at.x, at.z, goneX * 0.85, goneZ * 0.85, WADE * 1.15);
  };

  return {
    objects: [surface, veil, underside, bubbles.mesh, strands.mesh],
    deep,
    fizz,
    levelAt,
    splash(at, strength) {
      around(grid, at.x, at.z, 1.7, (k, ox, oz) => {
        const far = ox * ox + oz * oz;
        const pit = 0.27 * Math.exp(-far / 0.14);
        const rim = 0.19 * (far / 0.3) * Math.exp(-far / 0.3);
        grid.high[k] = (grid.high[k] ?? 0) + strength * (rim - pit);
        grid.rise[k] = (grid.rise[k] ?? 0) + strength * 1.6 * (rim - pit);
      });
    },
    update(dt, time, eye, hands) {
      const at = eye?.position ?? last;
      const wader = eye && Math.abs(at.y - levelAt(at.x, at.z)) < SKIMS ? at : null;
      pool.w = time;
      pool.z = stomach.liquidY - whirl.drained;
      shore.follow(dt);
      if (wader && live.wading) wade(wader, wader.x - last.x, wader.z - last.z);
      live.wading = wader !== null;
      if (wader) last.copy(wader);
      bubbles.update(dt, levelAt, push, popped);
      live.owed = Math.min(live.owed + dt, 3 * STEP);
      while (live.owed >= STEP) {
        live.owed -= STEP;
        flow(grid, STEP);
      }
      strands.update(dt, eye && !wader ? [] : hands, levelAt);
      fizz.update(dt, time, eye, levelAt);
      fill(data, grid, whirl);
      map.needsUpdate = true;
    },
  };
}

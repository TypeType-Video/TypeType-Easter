import * as THREE from "three";
import { indices } from "../core/range";
import type { Work } from "../core/slices";
import { createDebris } from "./collapse";
import { createFissure, type Fissure } from "./fissure";
import { longPlane } from "./long-plane";
import { lino, paint, panel } from "./race-art";
import { darkAt, dimLamps, neonIn } from "./race-blackout";
import { createDust, type Dust } from "./race-dust";
import { daylight, moonlight } from "./race-roof";
import { createSlab, type Slab } from "./slab";

export const HALF = 2.2;
const HIGH = 3;
export const FINISH = 1560;
const LOOSE = 56;
export const TILE = 0.55;
export const COLS = Math.round((HALF * 2) / TILE);
export const ROWS = Math.round(LOOSE / TILE);
const NEON_EVERY = 6;
export const DOOR_EVERY = 14;

export type Hall = {
  readonly group: THREE.Group;
  readonly tiles: Slab;
  readonly pit: Fissure;
  readonly dust: Dust;
  crumble(x: number, z: number, delay: number): void;
  tileAt(col: number, row: number, into: THREE.Vector3): THREE.Vector3;
  update(dt: number, time: number, z: number, night: number): void;
  reset(): void;
};

function plane(
  width: number,
  height: number,
  map: THREE.Texture,
  material?: Partial<THREE.MeshStandardMaterialParameters>,
): THREE.Mesh {
  const mesh = new THREE.Mesh(
    longPlane(width, height),
    new THREE.MeshStandardMaterial({ map, roughness: 0.8, ...material }),
  );
  mesh.receiveShadow = true;
  return mesh;
}

export function* createHall(): Work<Hall> {
  const group = new THREE.Group();
  const length = FINISH + 20;
  const floor = plane(HALF * 2, length, lino(HALF / 1.5, length / 3), {
    roughness: 0.32,
    envMapIntensity: 0.6,
  });
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0, 20 - length / 2);
  group.add(floor);
  const top = plane(
    HALF * 2,
    length + LOOSE + 8,
    panel((HALF * 2) / 0.6, (length + LOOSE + 8) / 0.6),
  );
  top.rotation.x = Math.PI / 2;
  top.position.set(0, HIGH, 20 - (length + LOOSE + 8) / 2);
  group.add(top);
  for (const side of [-1, 1]) {
    const run = length + LOOSE + 8;
    const low = plane(run, 1.3, paint("#b9d3b0", run / 3, 1.3 / 3), { roughness: 0.7 });
    low.rotation.y = -side * (Math.PI / 2);
    low.position.set(side * HALF, 0.65, 20 - run / 2);
    group.add(low);
    const high = plane(run, HIGH - 1.3, paint("#eeece4", run / 3, (HIGH - 1.3) / 3), {
      roughness: 0.85,
    });
    high.rotation.y = -side * (Math.PI / 2);
    high.position.set(side * HALF, 1.3 + (HIGH - 1.3) / 2, 20 - run / 2);
    group.add(high);
  }
  const end = new THREE.Mesh(
    new THREE.BoxGeometry(HALF * 2, HIGH, 0.2),
    new THREE.MeshStandardMaterial({ color: 0x8f969c, roughness: 0.6 }),
  );
  end.position.set(0, HIGH / 2, -FINISH - LOOSE - 0.1);
  group.add(end);
  const line = new THREE.Mesh(
    new THREE.PlaneGeometry(HALF * 2, 0.4),
    new THREE.MeshBasicMaterial({ color: 0xd8263a }),
  );
  line.rotation.x = -Math.PI / 2;
  line.position.set(0, 0.006, -FINISH);
  group.add(line);
  const neons = Math.floor((length + LOOSE) / NEON_EVERY);
  const neon = new THREE.InstancedMesh(
    new THREE.BoxGeometry(1.4, 0.05, 0.32),
    new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }),
    neons,
  );
  const m = new THREE.Matrix4();
  const lit = new THREE.Color(1.6, 1.6, 1.55);
  const dead = new THREE.Color(0.25, 0.26, 0.26);
  for (const k of indices(0, neons)) {
    neon.setMatrixAt(k, m.makeTranslation(0, HIGH - 0.03, 10 - k * NEON_EVERY));
    neon.setColorAt(k, lit);
  }
  group.add(neon);
  const tiles = createSlab(COLS, ROWS, TILE, -HALF, -FINISH, lino(1, 1));
  const pit = yield* createFissure(-FINISH, LOOSE);
  const dust = createDust();
  group.add(tiles.mesh, pit.group, dust.mesh);
  const sky = new THREE.HemisphereLight(0xfffaf0, 0x8f938a, 0.75);
  group.add(sky);
  const near = [0, 1, 2].map(() => new THREE.PointLight(0xfff3e0, 22, 14, 1.6));
  group.add(...near);
  const sun = new THREE.DirectionalLight(0xfffaf2, 0.9);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -3, right: 3, top: 14, bottom: -14, near: 0.5, far: 8 });
  sun.shadow.bias = -0.0008;
  group.add(sun, sun.target);
  const debris = createDebris([0xe8e6de, 0xeeece4, 0xb9d3b0, 0x8f969c]);
  group.add(debris.mesh);
  const tileAt = (col: number, row: number, into: THREE.Vector3): THREE.Vector3 =>
    into.set(-HALF + TILE * (col + 0.5), 0, -FINISH - TILE * (row + 0.5));
  const reset = (): void => {
    debris.reset();
    tiles.reset();
    dust.reset();
    pit.show(false);
  };
  reset();
  return {
    group,
    tiles,
    pit,
    dust,
    tileAt,
    reset,
    crumble(x, z, delay) {
      if (Math.random() < 0.7) debris.fall(x + (Math.random() - 0.5) * 0.4, HIGH - 0.1, z, delay);
      else
        debris.fall(Math.sign(x || 1) * (HALF - 0.1), 1.3 + Math.random() * (HIGH - 1.5), z, delay);
    },
    update(dt, time, z, night) {
      tiles.update(dt);
      debris.update(dt);
      dust.update(dt);
      const first = Math.floor((10 - z) / NEON_EVERY) + 1;
      near.forEach((light, k) => {
        light.position.set(0, HIGH - 0.15, 10 - (first + k * 2) * NEON_EVERY);
      });
      sun.position.set(0.4, HIGH + 4, z - 7);
      sun.target.position.set(0, 0, z - 9);
      daylight({ sky, sun });
      dimLamps(darkAt(z), sky, sun, near);
      moonlight({ sky, sun }, night, z);
      for (const k of indices(0, neons)) {
        const worn = k % 7 === 3 && Math.sin(time * (3 + (k % 5)) + k) > 0.82;
        const off = worn && Math.sin(time * 47 + k) > 0;
        const cut = neonIn(k, 10 - k * NEON_EVERY, z, time);
        neon.setColorAt(k, cut ?? (off ? dead : lit));
      }
      if (neon.instanceColor) neon.instanceColor.needsUpdate = true;
    },
  };
}

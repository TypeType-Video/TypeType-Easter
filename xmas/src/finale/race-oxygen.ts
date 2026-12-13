import * as THREE from "three";
import { range } from "../core/range";
import { fuse, lathe, rod } from "./chair-parts";
import { canvas } from "./race-art";
import { FINISH } from "./race-hall";
import type { RaceWorld } from "./race-world";

const FIRST = 70;
const EVERY = 62;
const LANES = [0.9, -0.7, 0, 1.2, -1.2, 0.4];
const REACH = 0.62;
const GIFT = 0.65;

export type Oxygen = {
  readonly group: THREE.Group;
  collect(w: RaceWorld): void;
  reset(): void;
};

function halo(): THREE.Texture {
  return canvas(128, 128, (g) => {
    const light = g.createRadialGradient(64, 64, 8, 64, 64, 64);
    light.addColorStop(0, "rgba(150,245,255,0.9)");
    light.addColorStop(0.55, "rgba(60,190,230,0.45)");
    light.addColorStop(0.62, "rgba(190,250,255,0.9)");
    light.addColorStop(0.7, "rgba(60,190,230,0.3)");
    light.addColorStop(1, "rgba(0,60,90,0)");
    g.fillStyle = light;
    g.fillRect(0, 0, 128, 128);
  });
}

export function createOxygen(): Oxygen {
  const spots = range(0, Math.floor((FINISH - FIRST - 60) / EVERY)).map((k) => ({
    x: LANES[k % LANES.length] ?? 0,
    z: -FIRST - k * EVERY - 9 * Math.sin(k * 2.7),
    taken: false,
  }));
  const body = lathe([
    [0.001, 0],
    [0.085, 0.004],
    [0.092, 0.02],
    [0.092, 0.42],
  ]);
  const top = fuse([
    lathe([
      [0.092, 0.42],
      [0.086, 0.47],
      [0.06, 0.515],
      [0.028, 0.535],
      [0.022, 0.56],
    ]),
    rod([0, 0, 0.55], [0, 0, 0.6], 0.018, 10),
    rod([-0.05, 0, 0.585], [0.05, 0, 0.585], 0.012, 8),
  ]);
  const skin = (color: number, glow: number): THREE.Material =>
    new THREE.MeshStandardMaterial({
      color,
      roughness: 0.3,
      metalness: 0.2,
      emissive: color,
      emissiveIntensity: glow,
    });
  const ring = new THREE.MeshBasicMaterial({
    map: halo(),
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
  });
  const floor = new THREE.PlaneGeometry(1.25, 1.25).rotateX(-Math.PI / 2).translate(0, 0.016, 0);
  const layers = [
    new THREE.InstancedMesh(body.rotateX(-Math.PI / 2), skin(0x1fa4c9, 0.35), spots.length),
    new THREE.InstancedMesh(top.rotateX(-Math.PI / 2), skin(0xf4f3ee, 0.15), spots.length),
    new THREE.InstancedMesh(floor, ring, spots.length),
  ];
  const group = new THREE.Group();
  group.add(...layers);
  const m = new THREE.Matrix4();
  const place = (i: number): void => {
    const s = spots[i];
    if (!s) return;
    for (const layer of layers) {
      if (s.taken) m.makeScale(0, 0, 0);
      else m.makeTranslation(s.x, 0, s.z);
      layer.setMatrixAt(i, m);
      layer.instanceMatrix.needsUpdate = true;
    }
  };
  for (const layer of layers) layer.frustumCulled = false;
  for (const i of range(0, spots.length)) place(i);
  return {
    group,
    collect({ racers, player, sfx, state }) {
      ring.opacity = 0.75 + 0.25 * Math.sin(state.time * 6);
      spots.forEach((s, i) => {
        if (s.taken) return;
        for (const r of racers) {
          if (r.out || Math.abs(r.x - s.x) > REACH || Math.abs(r.z - s.z) > REACH + 0.25) continue;
          s.taken = true;
          place(i);
          r.gauge = Math.min(1, r.gauge + GIFT);
          if (r !== player) return;
          sfx.box(0.9);
          state.tug = -0.6;
          return;
        }
      });
    },
    reset() {
      spots.forEach((s, i) => {
        s.taken = false;
        place(i);
      });
    },
  };
}

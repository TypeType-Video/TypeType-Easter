import * as THREE from "three";
import { indices } from "../core/range";

const COLS = 6;
const ROWS = 5;

type Sheet = {
  readonly mesh: THREE.Mesh;
  readonly rest: Float32Array;
  readonly phase: number;
  readonly width: number;
  readonly height: number;
  readonly beat: number;
};

export type RoofLaundry = {
  readonly group: THREE.Group;
  update(time: number, gust: number): void;
};

const LINES: readonly { from: number; to: number; z: number; colors: readonly number[] }[] = [
  { from: -7.4, to: -1.6, z: -2.75, colors: [0xbed4e7, 0xe9f1fa, 0x91bdc9, 0xbed4e7] },
  { from: 0.8, to: 4.4, z: -2.9, colors: [0xe9f1fa, 0x5fb39a, 0xbed4e7] },
];

function sheetAt(x: number, z: number, width: number, height: number, color: number): Sheet {
  const geometry = new THREE.PlaneGeometry(width, height, COLS, ROWS);
  geometry.translate(0, -height / 2, 0);
  const mesh = new THREE.Mesh(
    geometry,
    new THREE.MeshStandardMaterial({ color, side: THREE.DoubleSide, roughness: 0.9 }),
  );
  mesh.position.set(x, 2.05, z);
  const position = geometry.getAttribute("position");
  const rest = Float32Array.from(position.array);
  return { mesh, rest, phase: x * 1.7 + z, width, height, beat: 0 };
}

export function createRoofLaundry(): RoofLaundry {
  const group = new THREE.Group();
  const rope = new THREE.MeshStandardMaterial({ color: 0xbed4e7, roughness: 1 });
  const post = new THREE.MeshStandardMaterial({ color: 0x33427f, roughness: 1 });
  const sheets: Sheet[] = [];
  for (const line of LINES) {
    const span = line.to - line.from;
    const cord = new THREE.Mesh(new THREE.BoxGeometry(span, 0.02, 0.02), rope);
    cord.position.set((line.from + line.to) / 2, 2.07, line.z);
    group.add(cord);
    for (const x of [line.from, line.to]) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.1, 0.06), post);
      p.position.set(x, 1.05, line.z);
      group.add(p);
    }
    const count = line.colors.length;
    for (const k of indices(0, count)) {
      const width = (span / count) * 0.82;
      const height = 0.55 + 0.2 * ((k * 7 + count) % 3);
      const sheet = sheetAt(
        line.from + (span / count) * (k + 0.5),
        line.z,
        width,
        height,
        line.colors[k] ?? 0xfdfdfb,
      );
      sheets.push({ ...sheet, beat: sheets.length % 2 });
      group.add(sheet.mesh);
    }
  }
  const clock = { beat: 0 };
  return {
    group,
    update(time, gust) {
      clock.beat = 1 - clock.beat;
      for (const s of sheets) {
        if (s.beat === clock.beat) continue;
        const position = s.mesh.geometry.getAttribute("position");
        const array = position.array;
        for (const i of indices(0, position.count)) {
          const x = s.rest[i * 3] ?? 0;
          const y = s.rest[i * 3 + 1] ?? 0;
          const hang = -y / s.height;
          const wave = Math.sin(time * 5.2 + s.phase + x * 4 + hang * 3);
          const flap = (0.12 + 0.25 * gust) * hang * hang;
          array[i * 3] = x + flap * 0.6 * (0.6 + 0.4 * wave);
          array[i * 3 + 2] = (s.rest[i * 3 + 2] ?? 0) + flap * wave;
          array[i * 3 + 1] = y + flap * 0.25 * Math.abs(wave);
        }
        position.needsUpdate = true;
        s.mesh.geometry.computeVertexNormals();
      }
    },
  };
}

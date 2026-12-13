import * as THREE from "three";
import { range } from "../core/range";
import type { Work } from "../core/slices";
import { createBaker } from "./fissure-bake";
import { cutSlab, cutWall, OUT, STOREY } from "./fissure-cut";
import { furnish, roomAt } from "./fissure-rooms";

const LEVELS = 9;
const ROOM = 6.2;

export type Fissure = {
  readonly group: THREE.Group;
  show(open: boolean): void;
  follow(at: THREE.Vector3, falling: boolean): void;
};

export function* createFissure(start: number, length: number): Work<Fissure> {
  const group = new THREE.Group();
  const bake = createBaker();
  const from = start + 2;
  const to = start - length - 6;
  const rooms = Math.ceil((from - to) / ROOM);
  const tint = new THREE.Color();
  const floors = new Map<number, THREE.Color>();
  const paint = (hex: number): THREE.Color => {
    const known = floors.get(hex) ?? new THREE.Color(hex);
    floors.set(hex, known);
    return known;
  };
  for (const level of range(0, LEVELS + 1))
    for (const side of [-1, 1] as const) {
      const shift = ((level * 2.3 + side) % ROOM) - ROOM;
      const index = (z: number): number => Math.floor((from + shift + ROOM - z) / ROOM);
      cutSlab(bake, level, side, from, to, (z) => paint(roomAt(level, side, index(z)).floor));
      yield;
      if (level === 0) continue;
      for (const k of range(0, rooms + 2)) {
        const z0 = from + shift + ROOM - k * ROOM;
        const z1 = z0 - ROOM;
        const room = roomAt(level, side, k);
        const [a, b] = [Math.min(from, z0), Math.max(to, z1)];
        if (a - b < 1) continue;
        yield;
        furnish(bake, room, level, side, a, b);
        cutWall(bake, level, side, b, tint.set(room.low).clone(), new THREE.Color(room.high));
      }
    }
  const dark = new THREE.Color(0x3a3834);
  const deep = -LEVELS * STOREY - 0.4;
  bake.quad([-OUT, deep, from], [OUT, deep, from], [OUT, 0, from], [-OUT, 0, from], dark, 1);
  bake.quad([OUT, deep, to], [-OUT, deep, to], [-OUT, 0, to], [OUT, 0, to], dark, 1);
  group.add(yield* bake.mesh());
  const lamps = [-1, 1].map((side) => {
    const light = new THREE.PointLight(0xffe2b4, 0, 9, 1.5);
    light.position.x = side * 2.6;
    group.add(light);
    return { light, side };
  });
  const glow = new THREE.Color();
  return {
    group,
    show(open) {
      group.visible = open;
      for (const { light } of lamps) light.intensity = 0;
    },
    follow(at, falling) {
      if (!falling) return;
      const storey = Math.max(1, Math.ceil(-at.y / STOREY));
      const within = -at.y / STOREY - Math.floor(-at.y / STOREY);
      for (const { light, side } of lamps) {
        const room = roomAt(storey, side, Math.floor(-at.z / ROOM));
        light.color.lerp(glow.set(room.lamp), 0.25);
        light.position.set(side * 2.5, at.y + 1.9, at.z - 1.6);
        light.intensity = at.y < 0 ? 5 + 16 * Math.sin(Math.PI * within) ** 2 : 0;
      }
    },
  };
}

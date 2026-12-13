import * as THREE from "three";
import { range } from "../core/range";
import type { FightPhysics, Loose } from "./fight-physics";
import { canvas } from "./race-art";
import { createChair } from "./race-chair";
import { chance } from "./slab-shape";
import { chairTurn, IMPACT } from "./sprawl";

const CHUNKS = 11;
const HUB = 0.45;

export type Wreck = { readonly group: THREE.Group; smash(): void; clear(): void };

function dent(seed: number): THREE.Mesh {
  const map = canvas(160, 96, (g) => {
    g.translate(80, 48);
    g.scale(1, 0.6);
    for (const k of range(0, 15)) {
      const tip = { x: 0, y: 0, way: (k / 15) * Math.PI * 2 + chance(k, seed, 71) * 0.3 };
      for (const step of range(0, 9 + Math.floor(9 * chance(k, seed, 72)))) {
        tip.way += (chance(k, step, seed) - 0.5) * 0.9;
        g.strokeStyle = step < 5 ? "#0b0d30" : "#1a2450";
        g.lineWidth = Math.max(1, 5 - step * 0.45);
        g.beginPath();
        g.moveTo(tip.x, tip.y);
        tip.x += Math.cos(tip.way) * 5;
        tip.y += Math.sin(tip.way) * 5;
        g.lineTo(tip.x, tip.y);
        g.stroke();
      }
    }
  });
  map.magFilter = THREE.NearestFilter;
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(3.1, 1.9).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false }),
  );
  mesh.position.set(IMPACT.bodies[seed] ?? 0, 0.008, 0);
  mesh.visible = false;
  return mesh;
}

function chunk(i: number, material: THREE.Material): THREE.Mesh {
  const size = 0.1 + 0.17 * chance(i, 61);
  const shape = new THREE.DodecahedronGeometry(1, 0);
  const at = shape.getAttribute("position");
  const corner = new THREE.Vector3();
  for (const k of range(0, at.count)) {
    corner.fromBufferAttribute(at, k);
    const key = Math.round(corner.x * 31 + corner.y * 57 + corner.z * 83);
    corner.multiplyScalar(0.75 + 0.45 * chance(key, i, 62));
    at.setXYZ(k, corner.x, corner.y, corner.z);
  }
  shape.scale(size * 1.3, size * 0.6, size);
  shape.computeVertexNormals();
  return new THREE.Mesh(shape, material);
}

export function createWreck(physics: FightPhysics): Wreck {
  const group = new THREE.Group();
  const colors = [0x1f6f78, 0xa8161f];
  const chairs: Loose[] = colors.map((color) => {
    const { root } = createChair(null, color);
    for (const part of root.children) part.position.y -= HUB;
    const holder = new THREE.Group();
    holder.add(root);
    group.add(holder);
    return physics.loose(holder, [0.3, 0.42, 0.42], 11);
  });
  const concrete = new THREE.MeshStandardMaterial({ color: 0x9aa3b4, roughness: 1 });
  const chunks = range(0, CHUNKS).map((i) => {
    const mesh = chunk(i, concrete);
    group.add(mesh);
    return physics.loose(mesh, [0.12, 0.07, 0.1], 3);
  });
  const dents = [0, 1].map(dent);
  group.add(...dents);
  const at = new THREE.Vector3();
  const v = new THREE.Vector3();
  const spin = new THREE.Vector3();
  const q = new THREE.Quaternion();
  const turn = new THREE.Euler();
  return {
    group,
    clear() {
      for (const d of dents) d.visible = false;
    },
    smash() {
      for (const d of dents) d.visible = true;
      chairs.forEach((chair, i) => {
        const end = IMPACT.chairs[i] ?? { x: 0, z: 0 };
        const way = i === 0 ? -1 : 1;
        q.setFromEuler(chairTurn(i, 0, turn));
        v.set(way * 1.2, 4.6 - i, -1.4);
        chair.throw(at.set(end.x, HUB + 0.1, end.z), q, v, spin.set(3 * way, 4, -6 * way));
      });
      chunks.forEach((piece, i) => {
        at.set((chance(i, 63) - 0.5) * 7, 0.6 + 3.2 * chance(i, 64), -2.1 + 1.7 * chance(i, 65));
        q.setFromEuler(turn.set(i, i * 2, i * 3));
        v.set((chance(i, 66) - 0.5) * 3, -9, (chance(i, 67) - 0.9) * 2);
        piece.throw(at, q, v, spin.set(7, i - 5, 5));
      });
    },
  };
}

import * as THREE from "three";
import { mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";
import { type Random, seeded } from "../core/random";
import { indices } from "../core/range";
import { depthOf, type Floating } from "./chyme-drift";
import { soaked } from "./chyme-skin";
import type { Stomach } from "./stomach";

const CHUNKS = 64;
const NOODLES = 34;
const LEAVES = 30;

type Chunk = Floating & {
  readonly spin: number;
  readonly bob: number;
  readonly tilt: number;
};
type Bit = Chunk & {
  readonly mesh: THREE.InstancedMesh;
  readonly i: number;
  readonly sink: number;
};
export type FloatingPieces = {
  readonly chunks: THREE.InstancedMesh;
  readonly items: readonly Chunk[];
  readonly kinds: readonly { readonly mesh: THREE.InstancedMesh }[];
  readonly bits: readonly Bit[];
};

export function floatingPieces(
  scene: THREE.Scene,
  stomach: Stomach,
  random: Random,
  near: number,
  far: number,
  level: { readonly value: number },
): FloatingPieces {
  const lump = mergeVertices(
    new THREE.IcosahedronGeometry(1, 4).deleteAttribute("normal").deleteAttribute("uv"),
  );
  const position = lump.getAttribute("position");
  const v = new THREE.Vector3();
  for (const i of indices(0, position.count)) {
    v.fromBufferAttribute(position, i);
    const n = Math.sin(v.x * 3.7 + 1.3) * Math.sin(v.y * 4.1) * Math.sin(v.z * 3.3 + 0.7);
    v.multiplyScalar(1 + 0.28 * n + 0.08 * Math.sin(v.x * 11 + v.z * 9));
    v.y *= 0.55;
    position.setXYZ(i, v.x, v.y, v.z);
  }
  lump.computeVertexNormals();
  const chunkMaterial = new THREE.MeshPhysicalMaterial({
    roughness: 0.6,
    clearcoat: 1,
    clearcoatRoughness: 0.12,
    sheen: 0.5,
    sheenRoughness: 0.5,
    sheenColor: new THREE.Color(0x4a3c26),
  });
  chunkMaterial.dithering = true;
  const chunks = new THREE.InstancedMesh(lump, soaked(chunkMaterial, level), CHUNKS);
  chunks.frustumCulled = false;
  const palette = [0x5e4c32, 0x4a3e28, 0x6a5a3a, 0x48452e, 0x5a3e30, 0x736248];
  const items = Array.from({ length: CHUNKS }, (_, i) => {
    const z = near - random() * (near - far - 0.6);
    const half = Math.max(0.2, stomach.halfWidthAt(z, stomach.liquidY) - 0.3);
    chunks.setColorAt(
      i,
      new THREE.Color(palette[Math.floor(random() * palette.length)] ?? 0x8a7a58),
    );
    return {
      x: stomach.centerX(z) + (random() * 2 - 1) * half,
      y: stomach.liquidY,
      z,
      deep: depthOf(random),
      size: 0.02 + random() ** 3 * 0.12,
      spin: random() * Math.PI * 2,
      bob: random() * Math.PI * 2,
      tilt: (random() - 0.5) * 0.6,
    };
  });
  scene.add(chunks);

  const own = seeded(Math.floor(Math.abs(near * 104729)));
  const noodle = new THREE.TorusGeometry(1, 0.22, 6, 14, 2.2);
  const leaf = new THREE.PlaneGeometry(2, 1.4, 6, 4);
  const crumple = leaf.getAttribute("position");
  for (const i of indices(0, crumple.count))
    crumple.setZ(i, 0.25 * Math.sin(crumple.getX(i) * 2.3) * Math.cos(crumple.getY(i) * 3.1));
  leaf.computeVertexNormals();
  const bitMaterial = soaked(
    new THREE.MeshPhysicalMaterial({
      roughness: 0.5,
      clearcoat: 1,
      clearcoatRoughness: 0.15,
      side: THREE.DoubleSide,
    }),
    level,
  );
  const kinds = [
    {
      mesh: new THREE.InstancedMesh(noodle, bitMaterial, NOODLES),
      tones: [0xc8a860, 0xb89450, 0xd4b878],
      size: 0.035,
      sink: 0.1,
    },
    {
      mesh: new THREE.InstancedMesh(leaf, bitMaterial, LEAVES),
      tones: [0x4a5a20, 0x3c4a18, 0x5e6a2a],
      size: 0.045,
      sink: 0.02,
    },
  ];
  const bits = kinds.flatMap((kind) => {
    kind.mesh.frustumCulled = false;
    scene.add(kind.mesh);
    return Array.from({ length: kind.mesh.count }, (_, i) => {
      kind.mesh.setColorAt(
        i,
        new THREE.Color(kind.tones[Math.floor(own() * kind.tones.length)] ?? 0xc8a860),
      );
      const z = near - own() * (near - far - 0.6);
      const half = Math.max(0.2, stomach.halfWidthAt(z, stomach.liquidY) - 0.3);
      return {
        mesh: kind.mesh,
        i,
        x: stomach.centerX(z) + (own() * 2 - 1) * half,
        y: stomach.liquidY,
        z,
        deep: depthOf(own),
        size: kind.size * (0.7 + own() * 0.6),
        spin: own() * Math.PI * 2,
        bob: own() * Math.PI * 2,
        tilt: -Math.PI / 2 + (own() - 0.5) * 0.8,
        sink: kind.sink,
      };
    });
  });
  return { chunks, items, kinds, bits };
}

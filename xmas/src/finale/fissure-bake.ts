import * as THREE from "three";
import { sendOnce } from "../core/forget";
import { range } from "../core/range";
import type { Work } from "../core/slices";
import { FRAGMENT, VERTEX } from "./fissure-glsl";

type Lamp = {
  readonly at: THREE.Vector3;
  readonly color: THREE.Color;
  readonly power: number;
};

type V = readonly [number, number, number];

export type Baker = {
  quad(a: V, b: V, c: V, d: V, color: THREE.Color, rough?: number): void;
  solid(g: THREE.BufferGeometry, color: THREE.Color, at?: THREE.Matrix4, glow?: number): void;
  object(o: THREE.Object3D, at: THREE.Matrix4): void;
  lamp(lamp: Lamp): void;
  mesh(): Work<THREE.Mesh>;
};

const REACH = 7.5;
const ROWS = 2000;
const NIGHT = new THREE.Color(0x141a30);

const p = new THREE.Vector3();
const n = new THREE.Vector3();
const way = new THREE.Vector3();
const ab = new THREE.Vector3();

export function createBaker(): Baker {
  const spots: number[] = [];
  const normals: number[] = [];
  const paint: number[] = [];
  const kinds: number[] = [];
  const faces: number[] = [];
  const lamps: Lamp[] = [];
  const point = (at: V, normal: THREE.Vector3, color: THREE.Color, rough: number, glow: number) => {
    spots.push(...at);
    normals.push(normal.x, normal.y, normal.z);
    paint.push(color.r, color.g, color.b);
    kinds.push(rough, glow);
  };
  const bake = function* (): Work<Float32Array> {
    const out = new Float32Array(paint.length);
    const bins = new Map<string, Lamp[]>();
    const key = (y: number, z: number): string =>
      `${Math.floor(y / REACH)},${Math.floor(z / REACH)}`;
    for (const lamp of lamps)
      for (const dy of [-1, 0, 1])
        for (const dz of [-1, 0, 1]) {
          const k = key(lamp.at.y + dy * REACH, lamp.at.z + dz * REACH);
          bins.set(k, [...(bins.get(k) ?? []), lamp]);
        }
    for (const i of range(0, paint.length / 3)) {
      if (i % ROWS === 0) yield;
      const glow = kinds[i * 2 + 1] ?? 0;
      p.fromArray(spots, i * 3);
      n.fromArray(normals, i * 3);
      const light = [0.055, 0.062, 0.09];
      for (const lamp of bins.get(key(p.y, p.z)) ?? []) {
        way.subVectors(lamp.at, p);
        const d = way.length();
        if (d > REACH) continue;
        const facing = Math.max(0, (0.25 + n.dot(way.divideScalar(Math.max(0.01, d)))) / 1.25);
        const k = (lamp.power * facing * (1 - d / REACH) ** 2) / (0.35 + 0.22 * d * d);
        light[0] = (light[0] ?? 0) + k * lamp.color.r;
        light[1] = (light[1] ?? 0) + k * lamp.color.g;
        light[2] = (light[2] ?? 0) + k * lamp.color.b;
      }
      for (const c of [0, 1, 2])
        out[i * 3 + c] = (paint[i * 3 + c] ?? 0) * (glow > 0 ? 1 : (light[c] ?? 0));
    }
    return out;
  };
  const baker: Baker = {
    quad(a, b, c, d, color, rough = 0) {
      const long = Math.max(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), 0.01);
      const tall = Math.max(Math.hypot(d[0] - a[0], d[1] - a[1], d[2] - a[2]), 0.01);
      const across = Math.ceil(long / 1.1);
      const up = Math.ceil(tall / 1.1);
      const at = (u: number, v: number): V => {
        const mix = (i: 0 | 1 | 2): number =>
          (a[i] * (1 - u) + b[i] * u) * (1 - v) + (d[i] * (1 - u) + c[i] * u) * v;
        return [mix(0), mix(1), mix(2)];
      };
      ab.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
      const normal = ab
        .cross(way.set(d[0] - a[0], d[1] - a[1], d[2] - a[2]))
        .normalize()
        .clone();
      const first = kinds.length / 2;
      for (const i of range(0, across + 1))
        for (const j of range(0, up + 1)) point(at(i / across, j / up), normal, color, rough, 0);
      const id = (i: number, j: number): number => first + i * (up + 1) + j;
      for (const i of range(0, across))
        for (const j of range(0, up)) {
          faces.push(id(i, j), id(i + 1, j), id(i + 1, j + 1));
          faces.push(id(i, j), id(i + 1, j + 1), id(i, j + 1));
        }
    },
    solid(g, color, at, glow = 0) {
      const flat = g.index ? g.clone() : g;
      const first = kinds.length / 2;
      if (at) flat.applyMatrix4(at);
      const pos = flat.getAttribute("position");
      const nor = flat.getAttribute("normal");
      const { index } = flat;
      for (const k of range(0, index ? index.count : pos.count))
        faces.push(first + (index ? index.getX(k) : k));
      for (const i of range(0, pos.count))
        point(
          [pos.getX(i), pos.getY(i), pos.getZ(i)],
          n.fromBufferAttribute(nor, i),
          color,
          0.08,
          glow,
        );
    },
    object(o, at) {
      o.updateMatrixWorld(true);
      o.traverse((node) => {
        if (!(node instanceof THREE.Mesh)) return;
        const skin = Array.isArray(node.material) ? node.material[0] : node.material;
        const color = new THREE.Color(0xb08a5c);
        if (skin instanceof THREE.MeshStandardMaterial && !skin.map) color.copy(skin.color);
        baker.solid(node.geometry.clone(), color, node.matrixWorld.clone().premultiply(at));
      });
    },
    lamp(lamp) {
      lamps.push(lamp);
    },
    *mesh() {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(spots, 3));
      g.setAttribute("color", new THREE.BufferAttribute(yield* bake(), 3));
      g.setAttribute("aKind", new THREE.Float32BufferAttribute(kinds, 2));
      g.setIndex(new THREE.Uint32BufferAttribute(faces, 1));
      sendOnce(g);
      const material = new THREE.ShaderMaterial({
        uniforms: { night: { value: NIGHT } },
        vertexShader: VERTEX,
        fragmentShader: FRAGMENT,
        vertexColors: true,
        side: THREE.DoubleSide,
      });
      const mesh = new THREE.InstancedMesh(g, material, 1);
      mesh.setMatrixAt(0, new THREE.Matrix4());
      mesh.frustumCulled = false;
      return mesh;
    },
  };
  return baker;
}

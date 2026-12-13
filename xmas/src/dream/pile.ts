import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { sendOnce } from "../core/forget";
import { indices } from "../core/range";
import { outward } from "./outward";
import { lineMaterial, waxMaterial } from "./world";

type Where = [number, number, number];

export type Pile = {
  readonly base: THREE.Matrix4;
  shine(on: boolean): Pile;
  add(geo: THREE.BufferGeometry, ink: string, at: Where, turn?: Where, scale?: Where): Pile;
  box(ink: string, size: Where, at: Where, turn?: Where, round?: number): Pile;
  tube(
    ink: string,
    r: number,
    h: number,
    at: Where,
    turn?: Where,
    top?: number,
    sides?: number,
  ): Pile;
  ball(ink: string, r: number, at: Where, scale?: Where): Pile;
  place(x: number, y: number, z: number, ry?: number, s?: number): Pile;
  drawn(look?: { pen?: number; wob?: number; line?: number; night?: number }): THREE.Group;
  paired(fill: THREE.Material, edge: THREE.Material): THREE.Group;
  mesh(mat: THREE.Material): THREE.Mesh;
};
export function pile(): Pile {
  const parts: THREE.BufferGeometry[] = [];
  const m = new THREE.Matrix4();
  const e = new THREE.Euler();
  const q = new THREE.Quaternion();
  const c = new THREE.Color();
  const base = new THREE.Matrix4();
  const tag = { n: 0, shine: false };
  const self: Pile = {
    base,

    shine(on: boolean) {
      tag.shine = on;
      return self;
    },
    add(
      geo: THREE.BufferGeometry,
      ink: string,
      at: Where,
      turn: Where = [0, 0, 0],
      scale: Where = [1, 1, 1],
    ) {
      const g = geo.index ? geo.toNonIndexed() : geo.clone();
      for (const n of Object.keys(g.attributes))
        if (!["position", "normal"].includes(n)) g.deleteAttribute(n);
      g.applyMatrix4(
        m.compose(
          new THREE.Vector3(...at),
          q.setFromEuler(e.set(...turn)),
          new THREE.Vector3(...scale),
        ),
      );
      g.applyMatrix4(base);
      c.set(ink);
      const n = g.getAttribute("position").count;
      const col = new Float32Array(n * 3);
      for (const i of indices(0, n)) col.set([c.r, c.g, c.b], i * 3);
      g.setAttribute("color", new THREE.BufferAttribute(col, 3));
      tag.n += 1;
      const k = ((tag.n * 0.618) % 0.98) + 0.01;
      g.setAttribute(
        "aKey",
        new THREE.BufferAttribute(new Float32Array(n).fill(tag.shine ? -k : k), 1),
      );
      parts.push(g);
      return self;
    },
    box(ink: string, size: Where, at: Where, turn?: Where, round = 0.03) {
      return self.add(
        new RoundedBoxGeometry(
          size[0],
          size[1],
          size[2],
          2,
          Math.min(round, size[0] / 2.1, size[1] / 2.1, size[2] / 2.1),
        ),
        ink,
        at,
        turn,
      );
    },
    tube(ink: string, r: number, h: number, at: Where, turn?: Where, top = r, sides = 20) {
      return self.add(new THREE.CylinderGeometry(top, r, h, sides), ink, at, turn);
    },
    ball(ink: string, r: number, at: Where, scale?: Where) {
      return self.add(new THREE.SphereGeometry(r, 20, 14), ink, at, undefined, scale);
    },
    place(x: number, y: number, z: number, ry = 0, s = 1) {
      base.compose(
        new THREE.Vector3(x, y, z),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)),
        new THREE.Vector3(s, s, s),
      );
      return self;
    },

    drawn(look: { pen?: number; wob?: number; line?: number; night?: number } = {}): THREE.Group {
      for (const g of parts) outward(g);
      const fill = self.mesh(waxMaterial(look));
      const line = new THREE.Mesh(fill.geometry, lineMaterial(look));
      const o = new THREE.Group();
      fill.receiveShadow = false;
      sendOnce(fill.geometry);
      o.add(fill, line);
      return o;
    },

    paired(fill: THREE.Material, edge: THREE.Material): THREE.Group {
      for (const g of parts) outward(g);
      const body = self.mesh(fill);
      const o = new THREE.Group();
      const line = new THREE.Mesh(body.geometry, edge);
      body.castShadow = false;
      body.receiveShadow = false;
      sendOnce(body.geometry);
      o.add(body, line);
      for (const c of o.children) c.frustumCulled = false;
      return o;
    },
    mesh(mat: THREE.Material): THREE.Mesh {
      const g = mergeGeometries(parts) ?? new THREE.BufferGeometry();
      const o = new THREE.Mesh(g, mat);
      o.castShadow = true;
      o.receiveShadow = true;
      g.computeBoundingSphere();
      g.computeBoundingBox();
      return o;
    },
  };
  return self;
}

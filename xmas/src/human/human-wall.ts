import RAPIER from "@dimforge/rapier3d-compat";
import * as THREE from "three";
import type { Surface } from "../surface";
import type { Imprint } from "./human-imprint";
import { groups, WALL } from "./human-parts";
import { faceNormals, normalNear, still, type WallGrid, wallTriangles } from "./human-wall-mesh";
import { AHEAD, BEHIND, type Dents, layRings } from "./human-wall-rings";

const MUCUS = 0.15;

export type Wall = {
  surface: Surface | null;
  soft: number;
  update(at: THREE.Vector3, moving: boolean): void;
  clearance(p: THREE.Vector3, normal: THREE.Vector3): number;
  cast(
    from: THREE.Vector3,
    dir: THREE.Vector3,
    reach: number,
    point: THREE.Vector3,
    normal: THREE.Vector3,
  ): boolean;
  readonly collider: () => RAPIER.Collider | null;
};

export function createWall(world: RAPIER.World, imprint: Imprint): Wall {
  const state: { collider: RAPIER.Collider | null; builtAt: number; builtFor: Surface | null } = {
    collider: null,
    builtAt: Number.NaN,
    builtFor: null,
  };
  const grid: WallGrid = {
    normals: new Float32Array(0),
    positions: new Float32Array(0),
    rows: 0,
    width: 0,
    first: 0,
    last: 0,
  };
  const dents: Dents = { dent: new Float32Array(0), from: Number.NaN };
  const q = new THREE.Vector3();
  const ray = new RAPIER.Ray({ x: 0, y: 0, z: 0 }, { x: 0, y: -1, z: 0 });

  function reshape(
    vertices: Float32Array<ArrayBuffer>,
    triangles: Uint32Array<ArrayBuffer>,
    friction: number,
    surface: Surface,
  ): void {
    if (state.collider && surface === state.builtFor && vertices.length === grid.positions.length) {
      state.collider.setShape(
        new RAPIER.TriMesh(vertices, triangles, RAPIER.TriMeshFlags.FIX_INTERNAL_EDGES),
      );
      state.collider.setFriction(friction);
      return;
    }
    if (state.collider) world.removeCollider(state.collider, false);
    state.collider = null;
    const desc = RAPIER.ColliderDesc.trimesh(
      vertices,
      triangles,
      RAPIER.TriMeshFlags.FIX_INTERNAL_EDGES,
    );
    if (!desc) return;
    state.collider = world.createCollider(
      desc.setFriction(friction).setRestitution(0).setCollisionGroups(groups(WALL, 0xffff)),
    );
  }

  function build(surface: Surface, z: number): void {
    const laid = layRings(surface, z, wall.soft, imprint, dents);
    const { vertices } = laid;
    if (
      state.collider &&
      surface === state.builtFor &&
      laid.first === grid.first &&
      vertices.length === grid.positions.length &&
      still(vertices, grid.positions)
    ) {
      state.builtAt = z;
      return;
    }
    const triangles = wallTriangles(surface, laid.rings, laid.cols);
    reshape(vertices, triangles, wall.soft > 0 ? MUCUS : 0.9, surface);
    if (!state.collider) return;
    state.builtAt = z;
    state.builtFor = surface;
    grid.positions = vertices;
    grid.normals = faceNormals(vertices, triangles);
    grid.rows = laid.rings;
    grid.width = laid.cols;
    grid.first = laid.first;
    grid.last = laid.last;
  }

  function drop(): void {
    if (state.collider) world.removeCollider(state.collider, false);
    state.collider = null;
    state.builtFor = null;
  }

  const wall: Wall = {
    surface: null,
    soft: 0,
    update(at, moving) {
      const s = wall.surface;
      if (!s) {
        drop();
        return;
      }
      if (s.ringOf(at.z - AHEAD) <= s.first || s.ringOf(at.z + BEHIND) >= s.last) {
        drop();
        return;
      }
      if (moving || s !== state.builtFor || !(Math.abs(at.z - state.builtAt) < 0.3)) build(s, at.z);
    },
    clearance(at, normal) {
      const s = wall.surface;
      if (!state.collider || !s) return Number.POSITIVE_INFINITY;
      const along = s.ringOf(at.z);
      if (along < grid.first || along > grid.last) return Number.POSITIVE_INFINITY;
      const hit = state.collider.projectPoint(at, false);
      if (!hit) return Number.POSITIVE_INFINITY;
      const row = Math.round(
        ((s.ringOf(hit.point.z) - grid.first) / Math.max(1e-6, grid.last - grid.first)) *
          (grid.rows - 1),
      );
      normalNear(grid, row, hit.point, normal);
      q.set(at.x - hit.point.x, at.y - hit.point.y, at.z - hit.point.z);
      const across = q.dot(normal);
      return across < 0 ? across : q.length();
    },
    cast(from, dir, reach, point, normal) {
      ray.origin = { x: from.x, y: from.y, z: from.z };
      ray.dir = { x: dir.x, y: dir.y, z: dir.z };
      const other = world.castRayAndGetNormal(
        ray,
        reach,
        false,
        undefined,
        groups(0xffff, WALL),
        state.collider ?? undefined,
      );
      const own = state.collider?.castRayAndGetNormal(ray, reach, false) ?? null;
      const hit = own && (!other || own.timeOfImpact < other.timeOfImpact) ? own : other;
      if (!hit) return false;
      point.copy(from).addScaledVector(dir, hit.timeOfImpact);
      normal.set(hit.normal.x, hit.normal.y, hit.normal.z);
      if (normal.dot(dir) > 0) normal.negate();
      return true;
    },
    collider: () => state.collider,
  };
  return wall;
}

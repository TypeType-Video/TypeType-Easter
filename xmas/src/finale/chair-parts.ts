import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { indices } from "../core/range";

type Spot = readonly [number, number, number];

const UP = new THREE.Vector3(0, 1, 0);

export function tube(points: readonly Spot[], radius: number, bends = 5): THREE.BufferGeometry {
  const path = new THREE.CurvePath<THREE.Vector3>();
  const at = points.map((p) => new THREE.Vector3(...p));
  const first = at[0] ?? new THREE.Vector3();
  const state = { from: first };
  at.slice(1).forEach((corner, i) => {
    const next = at[i + 2];
    if (!next) {
      path.add(new THREE.LineCurve3(state.from, corner));
      return;
    }
    const round = Math.min(0.05, corner.distanceTo(state.from) * 0.45, corner.distanceTo(next) / 2);
    const enter = corner.clone().lerp(state.from, round / corner.distanceTo(state.from));
    const leave = corner.clone().lerp(next, round / corner.distanceTo(next));
    path.add(new THREE.LineCurve3(state.from, enter));
    path.add(new THREE.QuadraticBezierCurve3(enter, corner, leave));
    state.from = leave;
  });
  const spots = path.curves.flatMap((c, i) => {
    const steps = c instanceof THREE.LineCurve3 ? 1 : bends;
    return c.getPoints(steps).slice(i === 0 ? 0 : 1);
  });
  const line = new THREE.CatmullRomCurve3(spots, false, "centripetal");
  return new THREE.TubeGeometry(line, spots.length * 3, radius, 8);
}

export function rod(a: Spot, b: Spot, radius: number, sides = 6): THREE.BufferGeometry {
  const from = new THREE.Vector3(...a);
  const to = new THREE.Vector3(...b);
  const way = to.clone().sub(from);
  const g = new THREE.CylinderGeometry(radius, radius, way.length(), sides);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, way.normalize()));
  return g.translate(...from.add(to).multiplyScalar(0.5).toArray());
}

export function pad(w: number, h: number, d: number, at: Spot, tilt = 0): THREE.BufferGeometry {
  const g = new RoundedBoxGeometry(w, h, d, 3, Math.min(w, h, d) * 0.45);
  return g.rotateX(tilt).translate(...at);
}

export function sling(
  w: number,
  l: number,
  thick: number,
  sag: number,
  crown = 0,
): THREE.BufferGeometry {
  const g = new THREE.BoxGeometry(w, thick, l, 14, 1, 10);
  const at = g.getAttribute("position");
  for (const i of indices(0, at.count)) {
    const u = (2 * at.getX(i)) / w;
    const v = (2 * at.getZ(i)) / l;
    const seam = Math.abs(Math.abs(v) - 0.88) < 0.06 ? 0.003 : 0;
    at.setY(i, at.getY(i) - sag * (1 - u * u) + crown * (1 - v * v) - seam);
  }
  g.computeVertexNormals();
  return g;
}

export function lathe(profile: readonly (readonly [number, number])[], sides = 20) {
  return new THREE.LatheGeometry(
    profile.map(([r, y]) => new THREE.Vector2(r, y)),
    sides,
  ).rotateX(Math.PI / 2);
}

export function fuse(parts: readonly THREE.BufferGeometry[]): THREE.BufferGeometry {
  const plain = parts.map((g) => {
    const flat = g.index ? g.toNonIndexed() : g;
    for (const name of Object.keys(flat.attributes))
      if (!["position", "normal", "uv"].includes(name)) flat.deleteAttribute(name);
    return flat;
  });
  return mergeGeometries(plain, false);
}

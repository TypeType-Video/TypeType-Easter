import * as THREE from "three";

export type Surface = {
  readonly sides: number;
  readonly step: number;
  readonly first: number;
  readonly last: number;
  ringOf(z: number): number;
  at(u: number, v: number, position: THREE.Vector3, normal?: THREE.Vector3): void;
  readonly open?: boolean;
  readonly rigid?: boolean;
};
export type Body = {
  u: number;
  v: number;
  heading: number;
  phase: number;
  readonly position: THREE.Vector3;
  readonly normal: THREE.Vector3;
  readonly forward: THREE.Vector3;
  readonly right: THREE.Vector3;
};

export function surfaceOf(
  geometry: THREE.BufferGeometry,
  sides: number,
  back: number,
  step: number,
  near: number,
  far: number,
): Surface {
  const position = geometry.getAttribute("position");
  const normal = geometry.getAttribute("normal");
  const rings = position.count / (sides + 1);
  const ringOf = (z: number): number => (back - z) / step;
  const live = { px: 0, py: 0, pz: 0, nx: 0, ny: 0, nz: 0, normals: false };
  const add = (k: number, w: number): void => {
    live.px += position.getX(k) * w;
    live.py += position.getY(k) * w;
    live.pz += position.getZ(k) * w;
    if (!live.normals) return;
    live.nx += normal.getX(k) * w;
    live.ny += normal.getY(k) * w;
    live.nz += normal.getZ(k) * w;
  };
  return {
    sides,
    step,
    first: ringOf(near),
    last: Math.min(ringOf(far), rings - 2),
    ringOf,
    at(u, v, p, n) {
      const vv = Math.min(rings - 1.0001, Math.max(0, v));
      const r = Math.floor(vv);
      const fv = vv - r;
      const uu = ((u % sides) + sides) % sides;
      const i = Math.floor(uu);
      const fu = uu - i;
      const a = r * (sides + 1) + i;
      const b = a + sides + 1;
      live.px = live.py = live.pz = live.nx = live.ny = live.nz = 0;
      live.normals = n !== undefined;
      add(a, (1 - fu) * (1 - fv));
      add(a + 1, fu * (1 - fv));
      add(b, (1 - fu) * fv);
      add(b + 1, fu * fv);
      p.set(live.px, live.py, live.pz);
      n?.set(live.nx, live.ny, live.nz).normalize();
    },
  };
}

export function body(u: number, v: number, heading: number): Body {
  return {
    u,
    v,
    heading,
    phase: 0,
    position: new THREE.Vector3(),
    normal: new THREE.Vector3(),
    forward: new THREE.Vector3(),
    right: new THREE.Vector3(),
  };
}

const across = new THREE.Vector3();
const along = new THREE.Vector3();
const spare = new THREE.Vector3();

export function move(surface: Surface, b: Body, metres: number): void {
  surface.at(b.u, b.v, b.position, b.normal);
  surface.at(b.u + 0.5, b.v, across, spare);
  surface.at(b.u, b.v + 0.5, along, spare);
  across.sub(b.position);
  along.sub(b.position);
  const lu = Math.max(1e-4, across.length() * 2);
  const lv = Math.max(1e-4, along.length() * 2);
  const c = Math.cos(b.heading);
  const s = Math.sin(b.heading);
  b.u += (c * metres) / lu;
  b.v += (s * metres) / lv;
  if (b.v < surface.first || b.v > surface.last) {
    b.v = Math.min(surface.last, Math.max(surface.first, b.v));
    b.heading = -b.heading;
  }
  surface.at(b.u, b.v, b.position, b.normal);
  b.forward.copy(across.normalize()).multiplyScalar(c).addScaledVector(along.normalize(), s);
  b.forward.addScaledVector(b.normal, -b.forward.dot(b.normal)).normalize();
  b.right.crossVectors(b.normal, b.forward);
  b.phase += metres;
}

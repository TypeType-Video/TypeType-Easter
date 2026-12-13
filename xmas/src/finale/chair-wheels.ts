import * as THREE from "three";
import { range } from "../core/range";
import { fuse, rod } from "./chair-parts";

export const BIG = 0.3;
export const SMALL = 0.068;
const SPOKES = 24;

export type WheelSkins = {
  readonly metal: THREE.Material;
  readonly rubber: THREE.Material;
  readonly paint: THREE.Material;
};

function ring(radius: number, width: number, sides: number, squash = 1): THREE.BufferGeometry {
  return new THREE.TorusGeometry(radius, width, sides, 44).scale(1, 1, squash);
}

function mesh(parts: readonly THREE.BufferGeometry[], material: THREE.Material): THREE.Mesh {
  const made = new THREE.Mesh(fuse(parts), material);
  made.castShadow = true;
  return made;
}

const made: { big: Record<"rubber" | "metal" | "paint", THREE.BufferGeometry> | null } = {
  big: null,
};

function bigParts(): Record<"rubber" | "metal" | "paint", THREE.BufferGeometry> {
  const spokes = range(0, SPOKES).map((k) => {
    const out = k % 2 ? 0.026 : -0.026;
    const from = (k / SPOKES) * Math.PI * 2 + (k % 4 < 2 ? 0.42 : -0.42);
    const to = (k / SPOKES) * Math.PI * 2;
    const hub = 0.026;
    const rim = BIG - 0.034;
    return rod(
      [Math.cos(from) * hub, Math.sin(from) * hub, out],
      [Math.cos(to) * rim, Math.sin(to) * rim, 0],
      0.0016,
      4,
    );
  });
  const posts = range(0, 6).map((k) => {
    const a = (k / 6) * Math.PI * 2 + 0.2;
    return rod(
      [Math.cos(a) * 0.268, Math.sin(a) * 0.268, 0],
      [Math.cos(a) * 0.256, Math.sin(a) * 0.256, 0.034],
      0.0035,
    );
  });
  const hub = [
    rod([0, 0, -0.036], [0, 0, 0.036], 0.016, 14),
    rod([0, 0, -0.029], [0, 0, -0.023], 0.032, 18),
    rod([0, 0, 0.023], [0, 0, 0.029], 0.032, 18),
    rod([0, 0, 0.034], [0, 0, 0.046], 0.011, 10),
  ];
  return {
    rubber: fuse([ring(BIG - 0.014, 0.0155, 12), ring(BIG - 0.004, 0.0065, 6, 2)]),
    metal: fuse([...spokes, ...posts, ...hub, ring(0.256, 0.0085, 10).translate(0, 0, 0.036)]),
    paint: ring(BIG - 0.032, 0.0085, 8, 1.5),
  };
}

export function bigWheel(skins: WheelSkins, side: number): THREE.Group {
  made.big ??= bigParts();
  const spin = new THREE.Group();
  for (const part of ["rubber", "metal", "paint"] as const) {
    const m = new THREE.Mesh(made.big[part], skins[part]);
    m.castShadow = true;
    m.rotation.y = (side * Math.PI) / 2;
    spin.add(m);
  }
  return spin;
}

export function casterWheel(skins: WheelSkins): THREE.Group {
  const spin = new THREE.Group();
  const turned = (parts: THREE.BufferGeometry[]): THREE.BufferGeometry[] =>
    parts.map((g) => g.rotateY(Math.PI / 2));
  spin.add(
    mesh(turned([new THREE.TorusGeometry(SMALL - 0.014, 0.0145, 10, 24)]), skins.rubber),
    mesh(
      turned([
        rod([0, 0, -0.011], [0, 0, 0.011], SMALL - 0.024, 20),
        rod([0, 0, -0.02], [0, 0, 0.02], 0.012, 10),
      ]),
      skins.metal,
    ),
  );
  return spin;
}

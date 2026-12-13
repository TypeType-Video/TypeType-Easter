import * as THREE from "three";
import { mergeParts } from "./core/merge";
import type { Random } from "./core/random";
import { floorY, type Path } from "./path";

function placed(
  geometry: THREE.BufferGeometry,
  x: number,
  y: number,
  z: number,
  rx: number,
  rz: number,
): THREE.BufferGeometry {
  geometry.applyMatrix4(
    new THREE.Matrix4().compose(
      new THREE.Vector3(x, y, z),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, 0, rz)),
      new THREE.Vector3(1, 1, 1),
    ),
  );
  return geometry;
}

export function timbers(material: THREE.Material, random: Random, path: Path): THREE.Mesh {
  const parts: THREE.BufferGeometry[] = [];
  for (const beam of path.beams) {
    const { z, thick } = beam;
    const cx = path.centerX(z);
    const half = path.halfWidth(z);
    const floor = floorY(z);
    const top = path.ceilingY(z);
    const height = top - floor - 0.04;
    for (const side of [-1, 1]) {
      const post = new THREE.CylinderGeometry(
        thick * 0.5,
        thick * 0.55,
        height,
        9,
        1,
      ).toNonIndexed();
      parts.push(
        placed(
          post,
          cx + side * (half - 0.11),
          floor + height / 2 - 0.02,
          z,
          (random() - 0.5) * 0.12,
          side * (0.02 + random() * 0.04) + beam.lean,
        ),
      );
    }
    const cap = new THREE.BoxGeometry(2 * half + 0.1, thick * 0.9, thick).toNonIndexed();
    parts.push(placed(cap, cx, top - beam.drop + thick * 0.45, z, beam.pitch, beam.tilt));
  }
  return new THREE.Mesh(mergeParts(parts, "timber"), material);
}

export function headlamp(camera: THREE.Camera): THREE.SpotLight {
  const lamp = new THREE.SpotLight(0xdbe4f5, 0, 12, 0.72, 0.95, 2);
  lamp.position.set(0.05, 0.08, 0.35);
  lamp.target.position.set(0.02, -0.3, -1);
  camera.add(lamp, lamp.target);
  return lamp;
}

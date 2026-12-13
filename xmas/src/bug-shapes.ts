import * as THREE from "three";
import { mergeParts } from "./core/merge";
import { indices } from "./core/range";
import { RAT_PIVOT, ratBody, ratCentre } from "./rat-shape";

function blob(
  sx: number,
  sy: number,
  sz: number,
  x: number,
  y: number,
  z: number,
  pitch = 0,
  detail = 12,
): THREE.BufferGeometry {
  const geometry = new THREE.SphereGeometry(1, detail, Math.round(detail * 0.66));
  geometry.scale(sx, sy, sz);
  geometry.rotateX(pitch);
  geometry.translate(x, y, z);
  return geometry;
}

function tinted(geometry: THREE.BufferGeometry, hex: number): THREE.BufferGeometry {
  if (geometry.getAttribute("color")) return geometry;
  const color = new THREE.Color(hex);
  const count = geometry.getAttribute("position").count;
  const colors = new Float32Array(count * 3);
  for (const i of indices(0, count)) colors.set([color.r, color.g, color.b], i * 3);
  geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  return geometry;
}

export const shapes = {
  roach: (): THREE.BufferGeometry =>
    mergeParts(
      [
        blob(0.011, 0.005, 0.019, 0, 0.006, -0.006),
        blob(0.0095, 0.0042, 0.0075, 0, 0.007, 0.012),
        blob(0.0045, 0.0035, 0.0042, 0, 0.005, 0.021),
        blob(0.0058, 0.0018, 0.018, -0.0042, 0.0105, -0.004),
        blob(0.0058, 0.0018, 0.018, 0.0042, 0.0105, -0.004),
      ],
      "roach",
    ),
  plate: (): THREE.BufferGeometry => blob(0.0105, 0.0026, 0.0085, 0, 0.0035, -0.002, 0.08, 12),
  rat: (): THREE.BufferGeometry =>
    mergeParts(
      [
        ratBody(),
        tinted(blob(0.0075, 0.009, 0.0025, 0.014, 0.043, 0.083 - RAT_PIVOT, -0.5, 8), 0x2a201c),
        tinted(blob(0.0075, 0.009, 0.0025, -0.014, 0.043, 0.083 - RAT_PIVOT, -0.5, 8), 0x2a201c),
        tinted(
          blob(0.0042, 0.0036, 0.004, 0, ratCentre(0.138) - 0.001, 0.137 - RAT_PIVOT, 0, 8),
          0x6e5052,
        ),
        tinted(
          blob(
            0.0015,
            0.0042,
            0.0011,
            0.0013,
            ratCentre(0.13) - 0.0075,
            0.131 - RAT_PIVOT,
            0.35,
            6,
          ),
          0xb8913a,
        ),
        tinted(
          blob(
            0.0015,
            0.0042,
            0.0011,
            -0.0013,
            ratCentre(0.13) - 0.0075,
            0.131 - RAT_PIVOT,
            0.35,
            6,
          ),
          0xb8913a,
        ),
      ],
      "rat",
    ),
  tail: (): THREE.BufferGeometry => {
    const geometry = new THREE.CylinderGeometry(0.9, 1, 1, 8, 8);
    const position = geometry.getAttribute("position");
    for (const i of indices(0, position.count)) {
      const ring = 1 + 0.12 * Math.abs(Math.sin((position.getY(i) + 0.5) * Math.PI * 4));
      position.setXYZ(i, position.getX(i) * ring, position.getY(i), position.getZ(i) * ring);
    }
    geometry.computeVertexNormals();
    geometry.rotateZ(-Math.PI / 2);
    geometry.translate(0.5, 0, 0);
    return geometry;
  },
  eye: (): THREE.BufferGeometry => blob(1, 1, 1, 0, 0, 0, 0, 8),
  limb: (): THREE.BufferGeometry => {
    const geometry = new THREE.CylinderGeometry(0.55, 1, 1, 5, 1);
    geometry.rotateZ(-Math.PI / 2);
    geometry.translate(0.5, 0, 0);
    return geometry;
  },
};

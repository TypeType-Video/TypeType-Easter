import * as THREE from "three";
import { indices } from "./core/range";

const RAT_PROFILE = [
  [0, -0.105],
  [0.02, -0.1],
  [0.036, -0.085],
  [0.043, -0.06],
  [0.042, -0.03],
  [0.037, 0],
  [0.031, 0.03],
  [0.025, 0.055],
  [0.022, 0.075],
  [0.019, 0.095],
  [0.013, 0.115],
  [0.007, 0.13],
  [0.002, 0.138],
  [0, 0.14],
] as const;

export function ratCentre(z: number): number {
  return 0.038 - Math.max(0, z - 0.03) * 0.25 + 0.004 * Math.exp(-(((z + 0.05) / 0.035) ** 2));
}

export const RAT_PIVOT = -0.02;

export function ratBody(): THREE.BufferGeometry {
  const outline = new THREE.SplineCurve(
    RAT_PROFILE.map(([r, z]) => new THREE.Vector2(r, z)),
  ).getPoints(150);
  const geometry = new THREE.LatheGeometry(outline, 110);
  geometry.rotateX(Math.PI / 2);
  geometry.computeVertexNormals();
  const position = geometry.getAttribute("position");
  const normal = geometry.getAttribute("normal");
  const colors = new Float32Array(position.count * 3);
  const back = new THREE.Color(0x2a2520);
  const belly = new THREE.Color(0x544a3e);
  const grease = new THREE.Color(0x15110d);
  const mange = new THREE.Color(0x7a5a52);
  const scab = new THREE.Color(0x4a2219);
  const tone = new THREE.Color();
  const clamp01 = (x: number): number => Math.min(1, Math.max(0, x));
  for (const i of indices(0, position.count)) {
    const grain = Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1;
    const z = position.getZ(i);
    const angle = Math.atan2(position.getX(i), position.getY(i));
    const furred = clamp01((0.118 - z) / 0.03) * clamp01((z + 0.1) / 0.012);
    const clump = Math.max(
      0,
      Math.sin(angle * 11 + z * 210 + Math.sin(z * 90) * 2) * Math.sin(angle * 7 - z * 160 + 1.3),
    );
    const spike = clump ** 3 * (0.35 + grain * 0.9);
    const patchy =
      Math.sin(angle * 2.3 + z * 41) * Math.sin(angle * 1.7 - z * 63 + 2) +
      0.5 * Math.sin(angle * 5.1 + z * 97 + 1) * Math.sin(z * 151 - angle * 3.3) +
      0.3 * Math.sin(z * 230 + angle * 7) +
      0.15 * (grain - 0.5);
    const bald = clamp01((patchy - 0.72) / 0.22) * clamp01((0.07 - z) / 0.03);
    const scabbed =
      bald * clamp01((Math.sin(angle * 9 + z * 300) * Math.sin(z * 410 - angle * 5) - 0.35) / 0.2);
    const bristle =
      furred * (1 - bald) * (0.0012 * grain + 0.0032 * spike) - bald * 0.0014 + scabbed * 0.0007;
    position.setXYZ(
      i,
      position.getX(i) + normal.getX(i) * bristle,
      (position.getY(i) + normal.getY(i) * bristle) * (0.85 + 0.08 * clamp01(-z / 0.05)) +
        ratCentre(z),
      z + normal.getZ(i) * bristle,
    );
    tone
      .copy(back)
      .lerp(belly, clamp01(-normal.getY(i) * 1.4 - 0.2))
      .lerp(grease, 0.55 * (1 - spike))
      .multiplyScalar(0.8 + grain * 0.35);
    tone.lerp(mange, bald * furred).lerp(scab, scabbed * furred);
    colors.set([tone.r, tone.g, tone.b], i * 3);
  }
  geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  geometry.translate(0, 0, -RAT_PIVOT);
  return geometry;
}

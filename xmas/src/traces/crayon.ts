import * as THREE from "three";
import { seeded } from "../core/random";
import { times } from "../core/range";
import { type Cell, drawing } from "../dream/brush";

const SIZE = 512;
const WORN = 1500;

function worn(cell: Cell, clarity: number): HTMLCanvasElement {
  const canvas = drawing(cell, SIZE);
  const g = canvas.getContext("2d");
  if (!g) return canvas;
  const rand = seeded(977);
  g.globalCompositeOperation = "destination-out";
  times(Math.round((1 - clarity) * WORN), () => {
    g.globalAlpha = 0.3 + rand() * 0.6;
    g.beginPath();
    g.ellipse(
      rand() * SIZE,
      rand() * SIZE,
      3 + rand() * 16,
      1 + rand() * 4,
      rand() * 3,
      0,
      Math.PI * 2,
    );
    g.fill();
  });
  return canvas;
}

export function crayon(cell: Cell, clarity: number): THREE.MeshStandardMaterial {
  const map = new THREE.CanvasTexture(worn(cell, clarity));
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  return new THREE.MeshStandardMaterial({
    map,
    roughness: 0.65,
    transparent: true,
    opacity: 0.4 + 0.6 * clarity,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -4,
  });
}

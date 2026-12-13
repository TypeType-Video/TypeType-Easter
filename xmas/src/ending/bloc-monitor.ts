import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { indices } from "../core/range";
import { STEEL } from "./bloc-furniture";

export type Monitor = {
  readonly group: THREE.Group;
  readonly screen: CanvasRenderingContext2D | null;
  readonly texture: THREE.CanvasTexture;
  readonly shown: { frame: number };
};

export function monitor(): Monitor {
  const group = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.5, 10), STEEL);
  pole.position.y = 0.75;
  group.add(pole);
  const box = new THREE.Mesh(
    new RoundedBoxGeometry(0.46, 0.34, 0.12, 3, 0.02),
    new THREE.MeshStandardMaterial({ color: 0x2a2e31, roughness: 0.6 }),
  );
  box.position.y = 1.6;
  group.add(box);
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 160;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const face = new THREE.Mesh(
    new THREE.PlaneGeometry(0.4, 0.27),
    new THREE.MeshBasicMaterial({ map: texture, toneMapped: false }),
  );
  face.position.set(0, 1.6, 0.061);
  group.add(face);
  return { group, screen: canvas.getContext("2d"), texture, shown: { frame: -1 } };
}

export function drawPulse(screen: Monitor, time: number, rate: number): void {
  const g = screen.screen;
  const frame = Math.floor(time * 30);
  if (!g || frame === screen.shown.frame) return;
  screen.shown.frame = frame;
  g.fillStyle = "#020a06";
  g.fillRect(0, 0, 256, 160);
  g.strokeStyle = "#4dff8a";
  g.lineWidth = 2;
  g.beginPath();
  const beat = 60 / rate;
  for (const step of indices(0, 128)) {
    const x = step * 2;
    const t = time - (256 - x) / 128;
    const k = ((t % beat) + beat) % beat;
    const y =
      70 -
      34 * Math.exp(-(((k - 0.12) / 0.012) ** 2)) +
      10 * Math.exp(-(((k - 0.15) / 0.015) ** 2)) -
      6 * Math.exp(-(((k - 0.36) / 0.05) ** 2));
    if (x === 0) g.moveTo(x, y);
    else g.lineTo(x, y);
  }
  g.stroke();
  g.fillStyle = "#4dff8a";
  g.font = "bold 28px monospace";
  g.fillText(String(Math.round(rate)), 196, 140);
  screen.texture.needsUpdate = true;
}

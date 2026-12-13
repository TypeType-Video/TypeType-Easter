import * as THREE from "three";
import { indices } from "../core/range";

export function eyeTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const g = canvas.getContext("2d");
  if (g) {
    g.fillStyle = "#f4efe2";
    g.fillRect(0, 0, 128, 128);
    g.strokeStyle = "#c2303a";
    for (const k of indices(0, 14)) {
      g.lineWidth = 1 + (k % 3) * 0.6;
      g.beginPath();
      const state = { x: 64 + Math.cos(k) * 64 };
      const live = { y: 64 + Math.sin(k * 1.7) * 64 };
      g.moveTo(state.x, live.y);
      for (const s of indices(0, 5)) {
        state.x += (64 - state.x) * 0.18 + Math.sin(k * 3 + s) * 6;
        live.y += (64 - live.y) * 0.18 + Math.cos(k * 5 + s) * 6;
        g.lineTo(state.x, live.y);
      }
      g.stroke();
    }
    const iris = g.createRadialGradient(64, 64, 6, 64, 64, 22);
    iris.addColorStop(0, "#9fb8a8");
    iris.addColorStop(1, "#4a6658");
    g.fillStyle = iris;
    g.beginPath();
    g.arc(64, 64, 22, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#050505";
    g.beginPath();
    g.arc(64, 64, 9, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#ffffff";
    g.fillRect(56, 54, 5, 5);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

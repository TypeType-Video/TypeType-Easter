import type * as THREE from "three";
import { indices } from "../core/range";
import { type Atlas, canvas, rnd } from "./race-art";

export function atlas(
  cols: number,
  rows: number,
  w: number,
  h: number,
  draw: (g: CanvasRenderingContext2D, i: number, w: number, h: number) => void,
): Atlas {
  const texture = canvas(cols * w, rows * h, (g) => {
    for (const i of indices(0, cols * rows)) {
      g.save();
      g.translate((i % cols) * w, Math.floor(i / cols) * h);
      draw(g, i, w, h);
      g.restore();
    }
  });
  return { texture, cols, rows };
}

export function cell(geometry: THREE.BufferGeometry, a: Atlas, i: number): THREE.BufferGeometry {
  const uv = geometry.getAttribute("uv");
  const c = i % a.cols;
  const r = Math.floor(i / a.cols);
  for (const k of indices(0, uv.count))
    uv.setXY(k, (c + uv.getX(k)) / a.cols, 1 - (r + 1 - uv.getY(k)) / a.rows);
  uv.needsUpdate = true;
  return geometry;
}

export const PLATES = atlas(8, 8, 128, 64, (g, i, w, h) => {
  g.fillStyle = "#f4f4f0";
  g.fillRect(0, 0, w, h);
  g.fillStyle = "#1d3f73";
  g.fillRect(0, 0, 14, h);
  g.fillStyle = "#1d3f73";
  g.font = "bold 36px sans-serif";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(String(101 + i * 3), 70, h / 2 + 2);
});

const SIGN_TEXTS = [
  "Bloc opératoire  →",
  "←  Radiologie",
  "Urgences  →",
  "←  Cardiologie",
  "Consultations  →",
  "←  Pédiatrie",
  "Laboratoire  →",
  "←  Accueil",
];

export const SIGNS = atlas(2, 4, 512, 112, (g, i, w, h) => {
  g.fillStyle = "#1d3f73";
  g.fillRect(0, 0, w, h);
  g.strokeStyle = "#e8eef6";
  g.lineWidth = 4;
  g.strokeRect(8, 8, w - 16, h - 16);
  g.fillStyle = "#ffffff";
  g.font = "bold 44px sans-serif";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(SIGN_TEXTS[i] ?? "", w / 2, h / 2 + 2);
});

export const MISC = atlas(2, 2, 256, 256, (g, i, w, h) => {
  if (i === 0) {
    g.fillStyle = "#1f9a4a";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#ffffff";
    g.font = "bold 56px sans-serif";
    g.textAlign = "center";
    g.fillText("SORTIE", w / 2, 190);
    g.lineWidth = 12;
    g.strokeStyle = "#ffffff";
    g.beginPath();
    g.arc(110, 50, 13, 0, Math.PI * 2);
    g.moveTo(105, 66);
    g.lineTo(92, 110);
    g.lineTo(70, 130);
    g.moveTo(92, 110);
    g.lineTo(122, 130);
    g.moveTo(98, 80);
    g.lineTo(130, 92);
    g.moveTo(160, 60);
    g.lineTo(200, 90);
    g.lineTo(160, 120);
    g.stroke();
  } else if (i === 1) {
    g.fillStyle = "#ffffff";
    g.beginPath();
    g.arc(w / 2, h / 2, 120, 0, Math.PI * 2);
    g.fill();
    g.lineWidth = 10;
    g.strokeStyle = "#333";
    g.stroke();
    for (const k of indices(0, 12)) {
      const a = (k * Math.PI) / 6;
      g.fillStyle = "#222";
      g.fillRect(w / 2 + Math.cos(a) * 96 - 4, h / 2 + Math.sin(a) * 96 - 4, 8, 8);
    }
    g.lineWidth = 8;
    g.beginPath();
    g.moveTo(w / 2, h / 2);
    g.lineTo(w / 2 + 40, h / 2 - 50);
    g.moveTo(w / 2, h / 2);
    g.lineTo(w / 2 - 10, h / 2 + 80);
    g.stroke();
  } else if (i === 2) {
    const sky = g.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, "#8fc0ec");
    sky.addColorStop(0.7, "#d8ecf8");
    sky.addColorStop(1, "#e8f2f0");
    g.fillStyle = sky;
    g.fillRect(0, 0, w, h);
    for (const k of indices(0, 9)) {
      g.fillStyle = `rgb(${150 + k * 6},${160 + k * 5},${170 + k * 4})`;
      const bw = 20 + rnd() * 40;
      const bh = 40 + rnd() * 90;
      const bx = rnd() * w;
      g.fillRect(bx, h - bh - 40, bw, bh + 40);
    }
    g.fillStyle = "#5f8f4a";
    for (const _ of indices(0, 14)) {
      g.beginPath();
      g.arc(rnd() * w, h - 30 + rnd() * 20, 14 + rnd() * 18, 0, Math.PI * 2);
      g.fill();
    }
  } else {
    g.fillStyle = "#c8202c";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#ffffff";
    g.font = "bold 40px sans-serif";
    g.textAlign = "center";
    g.fillText("EXTINCTEUR", w / 2, 150);
  }
});

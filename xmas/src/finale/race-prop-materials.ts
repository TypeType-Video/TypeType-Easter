import * as THREE from "three";
import { indices } from "../core/range";
import { t } from "../i18n";
import { fitText } from "./fit-text";

function std(color: number, roughness = 0.6, metalness = 0): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness });
}

export const STEEL = std(0xc9d0d6, 0.3, 0.8);

export const DARK = std(0x2b2e33, 0.7);

export const SHEET = std(0x9cc8e8, 0.9);

export const WHITE = std(0xf2f2ee, 0.85);

export const MATTRESS = std(0x2f6f8f, 0.5);

export const GREEN_CLOTH = std(0x3f7f6a, 0.9);

export const FABRIC = std(0x2f5fa8, 0.9);

export const YELLOW = std(0xf2c218, 0.45);

export const GREY_PLASTIC = std(0x7d848a, 0.5);

export const SOIL = std(0x3a2a1c, 1);

export const LEAF = std(0x3f8f3a, 0.7);

export const POT = std(0xb85a32, 0.8);

export const SHELL = std(0x2f7fb8, 0.4);

export const BOTTLE = std(0x2f8f4a, 0.35, 0.3);

export const BAG = new THREE.MeshStandardMaterial({
  color: 0xdff2ff,
  roughness: 0.15,
  transparent: true,
  opacity: 0.75,
});

function canvasMaterial(
  width: number,
  height: number,
  draw: (g: CanvasRenderingContext2D) => void,
  roughness = 0.8,
): THREE.MeshStandardMaterial {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const g = canvas.getContext("2d");
  if (g) draw(g);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return new THREE.MeshStandardMaterial({ map, roughness });
}

export const CARDBOARD = canvasMaterial(128, 128, (g) => {
  g.fillStyle = "#b08452";
  g.fillRect(0, 0, 128, 128);
  for (const _ of indices(0, 220)) {
    g.fillStyle = `rgba(80,50,20,${Math.random() * 0.08})`;
    g.fillRect(Math.random() * 128, Math.random() * 128, 2 + Math.random() * 8, 1);
  }
  g.fillStyle = "#c9a878";
  g.fillRect(54, 0, 20, 128);
  g.fillStyle = "#3b2a1a";
  fitText(g, t.fragile, 8, 110, { weight: "bold", px: 13, max: 112 });
});

export const WET = canvasMaterial(128, 192, (g) => {
  g.fillStyle = "#f2c218";
  g.fillRect(0, 0, 128, 192);
  g.strokeStyle = "#111";
  g.lineWidth = 6;
  g.beginPath();
  g.moveTo(64, 18);
  g.lineTo(116, 108);
  g.lineTo(12, 108);
  g.closePath();
  g.stroke();
  g.lineWidth = 5;
  g.beginPath();
  g.arc(70, 48, 6, 0, Math.PI * 2);
  g.moveTo(66, 56);
  g.lineTo(56, 80);
  g.lineTo(40, 92);
  g.moveTo(56, 80);
  g.lineTo(74, 94);
  g.moveTo(62, 64);
  g.lineTo(84, 60);
  g.stroke();
  g.fillStyle = "#111";
  g.textAlign = "center";
  fitText(g, t.slippery[0], 64, 140, { weight: "bold", px: 22, max: 116 });
  fitText(g, t.slippery[1], 64, 166, { weight: "bold", px: 17, max: 116 });
});

export const DASRI = canvasMaterial(128, 128, (g) => {
  g.fillStyle = "#f2c218";
  g.fillRect(0, 0, 128, 128);
  g.fillStyle = "#111";
  g.textAlign = "center";
  fitText(g, t.medicalWaste[0], 64, 54, { weight: "bold", px: 26, max: 116 });
  fitText(g, t.medicalWaste[1], 64, 78, { weight: "bold", px: 12, max: 116 });
});

export const FOLDERS = [
  std(0xd0457a, 0.7),
  std(0x3d8fd0, 0.7),
  std(0xe8c23a, 0.7),
  std(0x55a85a, 0.7),
];

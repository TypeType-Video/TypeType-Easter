import * as THREE from "three";
import { BODY_LAYER } from "./player-layer";

const TILE = 2;
const SIZE = 2400;

type Draw = (context: CanvasRenderingContext2D, size: number) => void;

function canvasTexture(
  renderer: THREE.WebGLRenderer,
  size: number,
  draw: Draw,
  color: boolean,
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("2d canvas unavailable");
  draw(context, size);
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
  if (color) texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function tiles(
  renderer: THREE.WebGLRenderer,
  repeatX = SIZE / TILE,
  repeatY = repeatX,
): THREE.MeshStandardMaterial {
  const seam =
    (fill: string, line: string): Draw =>
    (context, size) => {
      context.fillStyle = fill;
      context.fillRect(0, 0, size, size);
      context.strokeStyle = line;
      context.lineWidth = size / 55;
      context.strokeRect(0, 0, size, size);
    };
  const map = canvasTexture(renderer, 1024, seam("#f7f7f5", "#7b7a75"), true);
  const rough = canvasTexture(renderer, 1024, seam("#2a2a2a", "#b0b0b0"), false);
  for (const texture of [map, rough]) texture.repeat.set(repeatX, repeatY);
  return new THREE.MeshStandardMaterial({
    map,
    roughnessMap: rough,
    roughness: 1,
    metalness: 0,
    emissive: 0xffffff,
    emissiveMap: map,
    emissiveIntensity: 0.8,
  });
}

export function atmosphere(scene: THREE.Scene): void {
  const white = new THREE.Color(1.7, 1.7, 1.68);
  scene.background = white;
  scene.fog = new THREE.FogExp2(white, 0.0062);
  const sky = new THREE.HemisphereLight(0xffffff, 0xe8e6e1, 0.9);
  sky.layers.enable(BODY_LAYER);
  scene.add(sky);
}

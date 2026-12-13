import * as THREE from "three";
import { indices } from "../core/range";

const STREET = -42;
export const BACK = -3.4;
export const FRONT = 9;
const BACK_TO_FRONT = FRONT - BACK;

function noise(i: number): number {
  const s = Math.sin(i * 78.233 + 12.9898) * 43758.5453;
  return s - Math.floor(s);
}

function canvasTexture(
  width: number,
  height: number,
  paint: (g: CanvasRenderingContext2D) => void,
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const g = canvas.getContext("2d");
  if (g) paint(g);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.NearestFilter;
  texture.generateMipmaps = false;
  return texture;
}

function facade(): THREE.CanvasTexture {
  const texture = canvasTexture(64, 128, (g) => {
    g.fillStyle = "#121c43";
    g.fillRect(0, 0, 64, 128);
    for (const row of indices(0, 16))
      for (const col of indices(0, 8)) {
        const lit = noise(row * 8 + col) > 0.62;
        g.fillStyle = lit ? "#f8bb6e" : "#0b0d30";
        g.fillRect(col * 8 + 2, row * 8 + 2, 4, 5);
      }
  });
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

function streets(): THREE.CanvasTexture {
  return canvasTexture(256, 256, (g) => {
    g.fillStyle = "#09144a";
    g.fillRect(0, 0, 256, 256);
    g.fillStyle = "#2f1737";
    for (const k of indices(0, 8)) {
      g.fillRect(k * 32 + 13, 0, 6, 256);
      g.fillRect(0, k * 32 + 13, 256, 6);
    }
    g.fillStyle = "#f8bb6e";
    for (const k of indices(0, 8))
      for (const j of indices(0, 16)) {
        g.fillRect(k * 32 + 12, j * 16 + 4, 1, 1);
        g.fillRect(j * 16 + 4, k * 32 + 19, 1, 1);
      }
    g.fillStyle = "#d8343c";
    for (const k of indices(0, 40))
      g.fillRect(Math.floor(noise(k) * 8) * 32 + 15, Math.floor(noise(k + 9) * 256), 1, 2);
  });
}

export function createRoofCity(): THREE.Group {
  const group = new THREE.Group();
  const windows = facade();
  const walls = new THREE.MeshStandardMaterial({
    map: windows,
    roughness: 0.8,
    emissive: 0xffffff,
    emissiveMap: windows,
    emissiveIntensity: 0.35,
  });
  windows.repeat.set(4, 5);
  const body = new THREE.Mesh(new THREE.BoxGeometry(32, -STREET, BACK_TO_FRONT), walls);
  body.position.set(0, STREET / 2 - 0.14, BACK + BACK_TO_FRONT / 2);
  group.add(body);
  const towers = 26;
  const blocks = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), walls, towers);
  const m = new THREE.Matrix4();
  for (const k of indices(0, towers)) {
    const angle = (k / towers) * Math.PI * 2 + noise(k) * 0.4;
    const far = 30 + noise(k + 3) * 50;
    const high = 8 + noise(k + 7) * 30;
    const wide = 8 + noise(k + 11) * 10;
    m.makeScale(wide, high, wide).setPosition(
      Math.cos(angle) * far,
      STREET + high / 2,
      Math.sin(angle) * far,
    );
    blocks.setMatrixAt(k, m);
  }
  group.add(blocks);
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(400, 400),
    new THREE.MeshBasicMaterial({ map: streets(), toneMapped: false }),
  );
  const map = ground.material.map;
  if (map) {
    map.wrapS = THREE.RepeatWrapping;
    map.wrapT = THREE.RepeatWrapping;
    map.repeat.set(6, 6);
  }
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = STREET;
  group.add(ground);
  return group;
}

import * as THREE from "three";
import { indices } from "../core/range";
import { BACK, FRONT } from "./roof-city";

const PER_METRE = 32;
const SPAN = 4;

export type Hole = { x0: number; x1: number; z0: number; z1: number };

function noise(i: number): number {
  const s = Math.sin(i * 51.31 + 4.7) * 43758.5453;
  return s - Math.floor(s);
}

function concrete(): THREE.CanvasTexture {
  const size = SPAN * PER_METRE;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const g = canvas.getContext("2d");
  if (g) {
    g.fillStyle = "#44577f";
    g.fillRect(0, 0, size, size);
    for (const k of indices(0, 700)) {
      g.fillStyle = noise(k) > 0.55 ? "#36334f" : "#556a94";
      g.fillRect(Math.floor(noise(k + 1) * size), Math.floor(noise(k + 2) * size), 1, 1);
    }
    g.fillStyle = "#33427f";
    for (const k of indices(0, 4)) {
      g.fillRect(k * PER_METRE, 0, 1, size);
      g.fillRect(0, k * PER_METRE, size, 1);
    }
    g.fillStyle = "#273169";
    g.beginPath();
    g.ellipse(size * 0.3, size * 0.7, 14, 6, 0.3, 0, Math.PI * 2);
    g.fill();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.NearestFilter;
  texture.generateMipmaps = false;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

function slabMaterial(): THREE.MeshStandardMaterial {
  const material = new THREE.MeshStandardMaterial({ map: concrete(), roughness: 0.9 });
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace(
      "#include <uv_vertex>",
      `#include <uv_vertex>\nvMapUv = (modelMatrix * vec4(position, 1.0)).xz / ${SPAN.toFixed(1)};`,
    );
  };
  material.customProgramCacheKey = () => "roof-slab";
  return material;
}

function slab(group: THREE.Group, material: THREE.Material, box: Hole): void {
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(box.x1 - box.x0, 0.14, box.z1 - box.z0),
    material,
  );
  mesh.position.set((box.x0 + box.x1) / 2, -0.07, (box.z0 + box.z1) / 2);
  group.add(mesh);
}

function skylight(
  group: THREE.Group,
  frame: THREE.Material,
  glass: THREE.Material,
  x: number,
  z: number,
): void {
  const base = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.3, 1.1), frame);
  base.position.set(x, 0.15, z);
  const pane = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.04, 0.9), glass);
  pane.position.set(x, 0.31, z);
  group.add(base, pane);
}

export function createRoofTop(hole: Hole): THREE.Group {
  const group = new THREE.Group();
  const material = slabMaterial();
  slab(group, material, { x0: -16, x1: 16, z0: hole.z1, z1: FRONT });
  slab(group, material, { x0: -16, x1: 16, z0: BACK, z1: hole.z0 });
  slab(group, material, { x0: -16, x1: hole.x0, z0: hole.z0, z1: hole.z1 });
  slab(group, material, { x0: hole.x1, x1: 16, z0: hole.z0, z1: hole.z1 });
  const frame = new THREE.MeshStandardMaterial({ color: 0x6a7fa1, roughness: 0.6, metalness: 0.4 });
  const glass = new THREE.MeshStandardMaterial({
    color: 0x2a2a36,
    emissive: 0xf8bb6e,
    emissiveIntensity: 0.8,
  });
  for (const [x = 0, z = 0] of [
    [-4.5, 5.2],
    [-1.2, 6.6],
    [3.4, 5.6],
    [7.5, 6.9],
  ])
    skylight(group, frame, glass, x, z);
  const vent = new THREE.CylinderGeometry(0.18, 0.18, 0.5, 10);
  for (const k of indices(0, 6)) {
    const pipe = new THREE.Mesh(vent, frame);
    pipe.position.set(-12 + k * 4.6 + noise(k) * 1.5, 0.25, 4 + noise(k + 3) * 4.5);
    group.add(pipe);
  }
  return group;
}

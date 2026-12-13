import * as THREE from "three";
import { indices, range } from "../core/range";

const WINDOWS = 0.035;

export type RoofSky = {
  readonly group: THREE.Group;
  update(time: number): void;
};

function canvasOf(width: number, height: number): CanvasRenderingContext2D {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const g = canvas.getContext("2d");
  if (!g) throw new Error("no 2d canvas");
  g.imageSmoothingEnabled = false;
  return g;
}

function pixelTexture(g: CanvasRenderingContext2D): THREE.CanvasTexture {
  const texture = new THREE.CanvasTexture(g.canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.NearestFilter;
  texture.magFilter = THREE.NearestFilter;
  texture.generateMipmaps = false;
  return texture;
}

function noise(i: number): number {
  const s = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

function paintSky(g: CanvasRenderingContext2D): void {
  const { width, height } = g.canvas;
  const bands = ["#010327", "#040d3b", "#09144a", "#131e56", "#273169", "#2f1737", "#53253d"];
  bands.forEach((color, i) => {
    g.fillStyle = color;
    g.fillRect(0, Math.floor((i / bands.length) * height), width, Math.ceil(height / bands.length));
  });
  for (const i of indices(0, 140)) {
    g.fillStyle = noise(i * 3) > 0.85 ? "#fdf3a9" : "#bed4e7";
    g.fillRect(Math.floor(noise(i) * width), Math.floor(noise(i + 500) * height * 0.6), 1, 1);
  }
  g.fillStyle = "#e9f1fa";
  g.beginPath();
  g.arc(width * 0.72, height * 0.2, 14, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = "#bed4e7";
  g.fillRect(Math.floor(width * 0.72) - 6, Math.floor(height * 0.2) - 4, 5, 4);
  g.fillRect(Math.floor(width * 0.72) + 3, Math.floor(height * 0.2) + 5, 4, 3);
}

type Lit = { x: number; y: number; on: boolean };

function paintCity(g: CanvasRenderingContext2D, seed: number, body: string, lit: Lit[]): void {
  const { width, height } = g.canvas;
  g.clearRect(0, 0, width, height);
  const state = { x: 0, i: seed };
  while (state.x < width) {
    const w = 10 + Math.floor(noise(state.i) * 22);
    const h = Math.floor(height * (0.25 + noise(state.i + 9) * 0.7));
    g.fillStyle = body;
    g.fillRect(state.x, height - h, w, h);
    if (noise(state.i + 4) > 0.7) g.fillRect(state.x + Math.floor(w / 2), height - h - 6, 1, 6);
    for (const y of range(height - h + 3, height - 2, 4))
      for (const x of range(state.x + 2, state.x + w - 2, 3))
        lit.push({ x, y, on: noise(x * 7 + y * 13 + seed) > 0.55 });
    state.x += w + 1 + Math.floor(noise(state.i + 2) * 3);
    state.i += 17;
  }
}

function drawWindow(g: CanvasRenderingContext2D, w: Lit, warm: string): void {
  g.fillStyle = w.on ? warm : "#0b0d30";
  g.fillRect(w.x, w.y, 2, 2);
}

function drawWindows(g: CanvasRenderingContext2D, lit: readonly Lit[], warm: string): void {
  for (const w of lit) drawWindow(g, w, warm);
}

export function createRoofSky(): RoofSky {
  const group = new THREE.Group();
  const sky = canvasOf(512, 160);
  paintSky(sky);
  const back = new THREE.Mesh(
    new THREE.PlaneGeometry(260, 80),
    new THREE.MeshBasicMaterial({ map: pixelTexture(sky), depthWrite: false, fog: false }),
  );
  back.position.set(0, 22, -90);
  group.add(back);
  const layers = [
    { z: -60, width: 150, height: 22, y: 0, body: "#121c43", warm: "#c39a5b", seed: 3 },
    { z: -34, width: 90, height: 16, y: -1, body: "#0b0d30", warm: "#f8bb6e", seed: 11 },
  ].map((spec) => {
    const g = canvasOf(512, 96);
    const lit: Lit[] = [];
    paintCity(g, spec.seed, spec.body, lit);
    drawWindows(g, lit, spec.warm);
    const texture = pixelTexture(g);
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(spec.width, spec.height),
      new THREE.MeshBasicMaterial({ map: texture, transparent: true, alphaTest: 0.5, fog: false }),
    );
    mesh.position.set(0, spec.y + spec.height / 2, spec.z);
    group.add(mesh);
    return { g, lit, texture, warm: spec.warm };
  });
  const clock = { next: 0, turn: 0 };
  return {
    group,
    update(time) {
      if (time < clock.next) return;
      clock.next = time + 0.3;
      clock.turn = (clock.turn + 1) % layers.length;
      const layer = layers[clock.turn];
      if (!layer) return;
      for (const w of layer.lit) {
        if (Math.random() >= WINDOWS) continue;
        w.on = !w.on;
        drawWindow(layer.g, w, layer.warm);
      }
      layer.texture.needsUpdate = true;
    },
  };
}

import * as THREE from "three";

export const W = 384;
export const H = 216;
export const SCALE = 3;

export type Flat = {
  readonly scene: THREE.Scene;
  readonly camera: THREE.OrthographicCamera;
  readonly g: CanvasRenderingContext2D;
  blit(dx: number, dy: number): CanvasRenderingContext2D;
  spill(row: number, high: number): void;
  show(): void;
};

function context(width: number, height: number): CanvasRenderingContext2D {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const g = canvas.getContext("2d");
  if (!g) throw new Error("no 2d canvas");
  g.imageSmoothingEnabled = false;
  return g;
}

export function createFlat(): Flat {
  const g = context(W, H);
  const hi = context(W * SCALE, H * SCALE);
  const texture = new THREE.CanvasTexture(hi.canvas);
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.LinearFilter;
  texture.colorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  const quad = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.MeshBasicMaterial({ map: texture, toneMapped: false }),
  );
  const edge = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), quad.material);
  edge.visible = false;
  edge.frustumCulled = false;
  scene.add(quad, edge);
  const strip = { row: 0, high: 0, lift: 0, zoom: 1 };
  const uv = edge.geometry.getAttribute("uv");
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 2);
  camera.position.z = 1;
  return {
    scene,
    camera,
    g,
    blit(dx, dy) {
      const x = Math.round(dx);
      const y = Math.round(dy);
      const m = Math.max(Math.abs(x), Math.abs(y));
      Object.assign(strip, { lift: y - m, zoom: H / (H - 2 * m) });
      hi.drawImage(g.canvas, m - x, m - y, W - 2 * m, H - 2 * m, 0, 0, W * SCALE, H * SCALE);
      return hi;
    },
    spill: (row, high) => void Object.assign(strip, { row, high }),
    show() {
      const screen = innerWidth / innerHeight;
      const want = W / H;
      quad.scale.set(screen > want ? want / screen : 1, screen > want ? 1 : screen / want, 1);
      const { x, y } = quad.scale;
      edge.visible = strip.high > 0 && x < 1;
      if (edge.visible) {
        const row = (strip.row + strip.lift) * strip.zoom;
        const high = strip.high * strip.zoom;
        for (const i of [0, 1, 2, 3]) uv.setXY(i, 1 - 0.5 / W, 1 - (i < 2 ? row : row + high) / H);
        uv.needsUpdate = true;
        edge.scale.set((1 - x) / 2, (high / H) * y, 1);
        edge.position.set((1 + x) / 2, (1 - (2 * row + high) / H) * y, 0);
      }
      texture.needsUpdate = true;
    },
  };
}

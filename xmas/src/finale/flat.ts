import * as THREE from "three";

export const W = 384;
export const H = 216;
export const SCALE = 3;

export type Flat = {
  readonly scene: THREE.Scene;
  readonly camera: THREE.OrthographicCamera;
  readonly g: CanvasRenderingContext2D;
  blit(dx: number, dy: number): CanvasRenderingContext2D;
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
  scene.add(quad);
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
      hi.drawImage(g.canvas, m - x, m - y, W - 2 * m, H - 2 * m, 0, 0, W * SCALE, H * SCALE);
      return hi;
    },
    show() {
      const screen = innerWidth / innerHeight;
      const want = W / H;
      quad.scale.set(screen > want ? want / screen : 1, screen > want ? 1 : screen / want, 1);
      texture.needsUpdate = true;
    },
  };
}

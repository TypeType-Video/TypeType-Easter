import * as THREE from "three";
import { drawReady } from "../core/prepare";
import { sheetOf } from "../core/sheet";
import { hudCanvas } from "./hud-canvas";
import { inkFragment, LENS_FRAGMENT, LENS_VERTEX, paletteColors } from "./pixel-lens-shader";

const LOW = 216;
const INK = 1;
const DITHER = 0.03;

export type Shot = {
  readonly scene: THREE.Scene;
  readonly camera: THREE.Camera;
  readonly raw?: boolean;
};

export type PixelLens = {
  readonly hud: CanvasRenderingContext2D;
  readonly sheet: THREE.Texture;
  readonly low: THREE.Vector2;
  readonly grid: THREE.Vector2;
  readonly shift: THREE.Vector2;
  amount: number;
  fit(): boolean;
  view(shown: Shot): Shot;
  hudChanged(): void;
  prepare(): Promise<void>;
  dispose(): void;
};

export function createPixelLens(renderer: THREE.WebGLRenderer): PixelLens {
  const low = new THREE.Vector2(1, 1);
  const drawn = new THREE.Vector2();
  const room = new THREE.Vector2();
  const wide = new THREE.Vector2(3, 3);
  const shift = new THREE.Vector2();
  const state = { amount: 1 };
  const hudLow = new THREE.Vector2(1, 1);
  const hudSize = new THREE.Vector2(1, 1);
  const target = new THREE.WebGLRenderTarget(1, 1, {
    minFilter: THREE.NearestFilter,
    magFilter: THREE.NearestFilter,
    type: THREE.HalfFloatType,
    depthTexture: new THREE.DepthTexture(1, 1),
  });
  const inked = new THREE.WebGLRenderTarget(1, 1, {
    minFilter: THREE.NearestFilter,
    magFilter: THREE.NearestFilter,
    type: THREE.HalfFloatType,
    depthBuffer: false,
  });
  const hud = hudCanvas();
  const hudTexture = new THREE.CanvasTexture(hud.canvas);
  hudTexture.colorSpace = THREE.SRGBColorSpace;
  hudTexture.minFilter = THREE.NearestFilter;
  hudTexture.magFilter = THREE.NearestFilter;
  hudTexture.generateMipmaps = false;
  const palette = paletteColors();
  const amount = { value: 1 };
  const uniforms = {
    uImage: { value: target.texture },
    uDepth: { value: target.depthTexture },
    uWide: { value: wide },
    uAmount: amount,
    uNear: { value: 0.1 },
    uFar: { value: 100 },
    uInk: { value: INK },
    uDither: { value: DITHER },
    uPalette: { value: palette },
  };
  const ink = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: LENS_VERTEX,
    fragmentShader: inkFragment(palette.length),
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
  });
  const material = new THREE.ShaderMaterial({
    uniforms: {
      uInked: { value: inked.texture },
      uHud: { value: hudTexture },
      uLow: { value: low },
      uWide: { value: wide },
      uShift: { value: shift },
      uHudLow: { value: hudLow },
      uHudSize: { value: hudSize },
      uAmount: amount,
    },
    vertexShader: LENS_VERTEX,
    fragmentShader: LENS_FRAGMENT,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
  });
  const flat = sheetOf(material);
  const inkScene = sheetOf(ink);
  const lens = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const shot: Shot = { scene: flat, camera: lens, raw: true };
  const fit = (): boolean => {
    renderer.getDrawingBufferSize(drawn);
    const k = Math.max(1, Math.round(drawn.y / LOW));
    const grain = 1 + (k - 1) * Math.min(1, Math.max(0, state.amount));
    low.set(drawn.x / grain, drawn.y / grain);
    hudLow.set(drawn.x / k, drawn.y / k);
    const grown = room.x !== drawn.x || room.y !== drawn.y;
    if (grown) {
      room.copy(drawn);
      wide.set(drawn.x + 2, drawn.y + 2);
      target.setSize(wide.x, wide.y);
      inked.setSize(wide.x, wide.y);
    }
    const w = Math.ceil(hudLow.x);
    const h = Math.ceil(hudLow.y);
    if (hudSize.x === w && hudSize.y === h) return grown;
    hudSize.set(w, h);
    hud.canvas.width = w;
    hud.canvas.height = h;
    hud.imageSmoothingEnabled = false;
    hudTexture.dispose();
    hudTexture.needsUpdate = true;
    return true;
  };
  return {
    hud,
    sheet: hudTexture,
    low: hudSize,
    grid: low,
    shift,
    get amount() {
      return state.amount;
    },
    set amount(value) {
      state.amount = value;
    },
    fit,
    view(shown) {
      fit();
      amount.value = state.amount;
      const camera = shown.camera;
      const perspective = camera instanceof THREE.PerspectiveCamera ? camera : null;
      const w = Math.ceil(low.x) + 2;
      const h = Math.ceil(low.y) + 2;
      if (perspective) {
        uniforms.uNear.value = perspective.near;
        uniforms.uFar.value = perspective.far;
        perspective.setViewOffset(low.x, low.y, -1, -1, w, h);
      }
      target.viewport.set(0, 0, w, h);
      renderer.setRenderTarget(target);
      renderer.render(shown.scene, camera);
      perspective?.clearViewOffset();
      inked.viewport.set(0, 0, w, h);
      renderer.setRenderTarget(inked);
      renderer.render(inkScene, lens);
      renderer.setRenderTarget(null);
      return shot;
    },
    hudChanged() {
      hudTexture.needsUpdate = true;
    },
    async prepare() {
      fit();
      await drawReady(renderer, inkScene, [{ camera: lens, target: inked }]);
      await drawReady(renderer, flat, [{ camera: lens, target: null }]);
    },
    dispose() {
      target.dispose();
      inked.dispose();
      ink.dispose();
      target.depthTexture?.dispose();
      hudTexture.dispose();
      material.dispose();
    },
  };
}

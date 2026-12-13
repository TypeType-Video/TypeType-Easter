import * as THREE from "three";
import { drawReady, prepare } from "../core/prepare";
import type { PixelLens, Shot } from "../finale/pixel-lens";
import { LENS_VERTEX, paletteColors } from "../finale/pixel-lens-shader";
import { inkShader, SHOW_FRAGMENT } from "./drag-glsl";

export const LAYERS = { world: 0, body: 1, arms: 2 } as const;
const FEW = [
  0x0b0d30, 0x131e56, 0x33427f, 0x3f74cc, 0x7793ba, 0xbed4e7, 0xfdfdfb, 0x36334f, 0xa71d3b,
  0xef6e45, 0xf8bb6e, 0xdba996,
];

export type DragLook = {
  readonly chest: THREE.Vector3;
  readonly drop: THREE.Vector2;
  readonly bubble: THREE.Vector4;
  readonly pill: THREE.Vector3;
  time: number;
  crumble: number;
  ring: number;
  beat: number;
};

export type DragLens = {
  readonly look: DragLook;
  view(scene: THREE.Scene, camera: THREE.PerspectiveCamera, talk: THREE.Texture): Shot;
  prepare(scene: THREE.Scene, camera: THREE.PerspectiveCamera): Promise<void>;
  dispose(): void;
};

function target(deep: boolean): THREE.WebGLRenderTarget {
  return new THREE.WebGLRenderTarget(1, 1, {
    minFilter: THREE.NearestFilter,
    magFilter: THREE.NearestFilter,
    type: THREE.HalfFloatType,
    depthBuffer: deep,
    ...(deep ? { depthTexture: new THREE.DepthTexture(1, 1, THREE.FloatType) } : {}),
  });
}

function screenPass(fragmentShader: string, uniforms: Record<string, THREE.IUniform>): THREE.Scene {
  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: LENS_VERTEX,
    fragmentShader,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
  quad.frustumCulled = false;
  const scene = new THREE.Scene();
  scene.add(quad);
  return scene;
}

export function createDragLens(renderer: THREE.WebGLRenderer, lens: PixelLens): DragLens {
  const layers = [target(true), target(true), target(true)] as const;
  const inked = target(false);
  const wide = new THREE.Vector2(1, 1);
  const unproject = new THREE.Matrix4();
  const eye = new THREE.Vector3();
  const look: DragLook = {
    chest: new THREE.Vector3(),
    drop: new THREE.Vector2(),
    bubble: new THREE.Vector4(0, 0, 1, 1),
    pill: new THREE.Vector3(),
    time: 0,
    crumble: 9,
    ring: 0,
    beat: 0,
  };
  const full = paletteColors();
  const moving = {
    uTime: { value: 0 },
    uCrumble: { value: 9 },
    uRing: { value: 0 },
    uBeat: { value: 0 },
  };
  const talkOf = { value: new THREE.Texture() };
  const ink = screenPass(inkShader(full.length, FEW.length), {
    ...moving,
    uWorld: { value: layers[0].texture },
    uWorldZ: { value: layers[0].depthTexture },
    uBody: { value: layers[1].texture },
    uBodyZ: { value: layers[1].depthTexture },
    uArms: { value: layers[2].texture },
    uArmsZ: { value: layers[2].depthTexture },
    uUnproject: { value: unproject },
    uEye: { value: eye },
    uLow: { value: lens.grid },
    uChest: { value: look.chest },
    uFull: { value: full },
    uFew: { value: paletteColors(FEW) },
  });
  const show = screenPass(SHOW_FRAGMENT, {
    uInked: { value: inked.texture },
    uHud: { value: lens.sheet },
    uTalk: talkOf,
    uLow: { value: lens.grid },
    uWide: { value: wide },
    uShift: { value: lens.shift },
    uHudLow: { value: lens.grid },
    uHudSize: { value: lens.low },
    uDrop: { value: look.drop },
    uBubble: { value: look.bubble },
    uPill: { value: look.pill },
  });
  const flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const shot: Shot = { scene: show, camera: flat, raw: true };
  const clear = new THREE.Color();
  return {
    look,
    async prepare(scene, camera) {
      await prepare(
        renderer,
        scene,
        layers.map((target, layer) => ({ camera, target, layer })),
      );
      await drawReady(renderer, ink, [{ camera: flat, target: inked }]);
      await drawReady(renderer, show, [{ camera: flat, target: null }]);
    },
    view(scene, camera, talk) {
      lens.amount = 1;
      lens.fit();
      talkOf.value = talk;
      const { grid } = lens;
      const w = Math.ceil(grid.x) + 2;
      const h = Math.ceil(grid.y) + 2;
      if (wide.x !== w || wide.y !== h) {
        wide.set(w, h);
        for (const t of [...layers, inked]) t.setSize(w, h);
      }
      camera.updateMatrixWorld(true);
      unproject.multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse);
      eye.setFromMatrixPosition(camera.matrixWorld);
      moving.uTime.value = look.time;
      moving.uCrumble.value = look.crumble;
      moving.uRing.value = look.ring;
      moving.uBeat.value = look.beat;
      camera.setViewOffset(grid.x, grid.y, -1, -1, w, h);
      const alpha = renderer.getClearAlpha();
      renderer.getClearColor(clear);
      const { background } = scene;
      layers.forEach((t, layer) => {
        camera.layers.set(layer);
        scene.background = layer === 0 ? background : null;
        renderer.setClearColor(0x000000, 0);
        renderer.setRenderTarget(t);
        renderer.clear();
        renderer.render(scene, camera);
      });
      scene.background = background;
      camera.layers.set(LAYERS.world);
      camera.clearViewOffset();
      renderer.setRenderTarget(inked);
      renderer.render(ink, flat);
      renderer.setRenderTarget(null);
      renderer.setClearColor(clear, alpha);
      return shot;
    },
    dispose() {
      for (const t of [...layers, inked]) {
        t.depthTexture?.dispose();
        t.dispose();
      }
    },
  };
}

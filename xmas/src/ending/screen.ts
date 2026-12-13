import * as THREE from "three";
import { drawReady } from "../core/prepare";
import { SCREEN_FRAGMENT } from "./screen-shader";

const LOOK_KEYS = [
  "blur",
  "glare",
  "double",
  "saturation",
  "hue",
  "kaleido",
  "segments",
  "flash",
  "vignette",
  "bands",
  "zoom",
  "mist",
  "red",
  "swirl",
  "rush",
  "shafts",
  "sunX",
  "sunY",
  "tear",
  "tearX",
  "tearY",
] as const;

export type ScreenLook = Record<(typeof LOOK_KEYS)[number], number>;

export function calmLook(): ScreenLook {
  return {
    blur: 0,
    glare: 0,
    double: 0,
    saturation: 1,
    hue: 0,
    kaleido: 0,
    segments: 6,
    flash: 0,
    vignette: 0.25,
    bands: 0,
    zoom: 1,
    mist: 0,
    red: 0,
    swirl: 0,
    rush: 0,
    shafts: 0,
    sunX: 0.5,
    sunY: 0.5,
    tear: 0,
    tearX: 0.5,
    tearY: 0.5,
  };
}

export type Screen = {
  readonly look: ScreenLook;
  render(scene: THREE.Scene, camera: THREE.Camera, time: number, raw?: boolean): void;
  prepare(): Promise<void>;
  dispose(): void;
};

function uniformName(key: string): string {
  return `u${key[0]?.toUpperCase()}${key.slice(1)}`;
}

export function createScreen(renderer: THREE.WebGLRenderer): Screen {
  const target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
  const plain = new THREE.WebGLRenderTarget(1, 1, {
    type: THREE.HalfFloatType,
    depthBuffer: false,
  });
  const look = calmLook();
  const sizeUniform = { value: new THREE.Vector2() };
  const timeUniform = { value: 0 };
  const fed = LOOK_KEYS.map((key) => ({
    key,
    uniform: { value: look[key] },
    scaled: key === "blur" || key === "double",
  }));
  const image = { value: target.texture };
  const uniforms: Record<string, THREE.IUniform> = {
    uImage: image,
    uSize: sizeUniform,
    uTime: timeUniform,
    ...Object.fromEntries(fed.map(({ key, uniform }) => [uniformName(key), uniform])),
  };
  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader:
      "varying vec2 vUv;\nvoid main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
    fragmentShader: SCREEN_FRAGMENT,
    depthTest: false,
    depthWrite: false,
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
  quad.frustumCulled = false;
  const flat = new THREE.Scene();
  flat.add(quad);
  const lens = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const size = new THREE.Vector2();
  return {
    look,
    render(scene, camera, time, raw = false) {
      if (material.toneMapped === raw) {
        material.toneMapped = !raw;
        material.needsUpdate = true;
      }
      renderer.getDrawingBufferSize(size);
      const into = raw ? plain : target;
      if (into.width !== size.x || into.height !== size.y) into.setSize(size.x, size.y);
      image.value = into.texture;
      sizeUniform.value.copy(size);
      timeUniform.value = time;
      const scale = size.y / 1080;
      for (const { key, uniform, scaled } of fed)
        uniform.value = scaled ? look[key] * scale : look[key];
      renderer.setRenderTarget(into);
      renderer.render(scene, camera);
      renderer.setRenderTarget(null);
      renderer.render(flat, lens);
    },
    async prepare() {
      for (const raw of [true, false]) {
        material.toneMapped = !raw;
        material.needsUpdate = true;
        await drawReady(renderer, flat, [{ camera: lens, target: null }]);
      }
    },
    dispose() {
      target.dispose();
      plain.dispose();
      material.dispose();
    },
  };
}

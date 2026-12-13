import * as THREE from "three";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { drawReady, prepare } from "../core/prepare";
import { LENS_FRAGMENT } from "./lens-glsl";

export type Lens = ReturnType<typeof createLens>;

export function createLens(renderer: THREE.WebGLRenderer) {
  const target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
  const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.36, 0.5, 1.25);
  const look = {
    uSun: { value: new THREE.Vector2(0.5, 0.5) },
    uShafts: { value: 0 },
    uRush: { value: 0 },
    uHurt: { value: 0 },
    uTime: { value: 0 },
    uWhite: { value: 0 },
    uTone: { value: new THREE.Vector3(1, 1, 1) },
    uFrom: { value: 0 },
  };
  const before: { texture: THREE.FramebufferTexture | null } = { texture: null };
  const asleep: { value: THREE.Texture | null } = { value: null };
  const material = new THREE.ShaderMaterial({
    uniforms: { uImage: { value: target.texture }, uAsleep: asleep, ...look },
    vertexShader:
      "varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
    fragmentShader: LENS_FRAGMENT,
    depthTest: false,
    depthWrite: false,
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
  quad.frustumCulled = false;
  const flat = new THREE.Scene();
  flat.add(quad);
  const front = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const size = new THREE.Vector2();
  const forget = (): void => {
    before.texture?.dispose();
    before.texture = null;
    asleep.value = null;
    look.uFrom.value = 0;
  };
  const live: { forced: THREE.Vector2 | null } = { forced: null };
  const fit = (): void => {
    if (live.forced) size.copy(live.forced);
    else renderer.getDrawingBufferSize(size);
    if (target.width === size.x && target.height === size.y) return;
    target.setSize(size.x, size.y);
    bloom.setSize(size.x, size.y);
  };
  return {
    look,
    target,
    forget,
    fit(forced: THREE.Vector2 | null = null): void {
      live.forced = forced;
      fit();
    },
    async prepare(): Promise<void> {
      const steps = new THREE.Scene();
      const sheet = new THREE.PlaneGeometry(2, 2);
      for (const material of [
        bloom.materialHighPassFilter,
        ...bloom.separableBlurMaterials,
        bloom.compositeMaterial,
        bloom.blendMaterial,
      ])
        steps.add(new THREE.Mesh(sheet, material));
      await prepare(renderer, steps, [{ camera: front, target }]);
      sheet.dispose();
      await drawReady(renderer, flat, [{ camera: front, target: null }]);
    },
    remember(): void {
      forget();
      renderer.getDrawingBufferSize(size);
      before.texture = new THREE.FramebufferTexture(size.x, size.y);
      before.texture.minFilter = THREE.LinearFilter;
      before.texture.magFilter = THREE.LinearFilter;
      renderer.copyFramebufferToTexture(before.texture);
      asleep.value = before.texture;
    },
    render(scene: THREE.Scene, camera: THREE.Camera): void {
      fit();
      renderer.setRenderTarget(target);
      renderer.render(scene, camera);
      bloom.render(renderer, target, target, 0, false);
      renderer.setRenderTarget(null);
      renderer.render(flat, front);
    },
    dispose(): void {
      forget();
      target.dispose();
      bloom.dispose();
      quad.geometry.dispose();
      material.dispose();
    },
  };
}

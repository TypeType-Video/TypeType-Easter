import * as THREE from "three";
import { drawReady } from "../core/prepare";
import { DEEP_FRAGMENT, DEEP_VERTEX } from "./deep-glsl";

const AIM = new THREE.Vector3(0, -0.32, -0.98).normalize();

export type Deep = {
  readonly target: THREE.WebGLRenderTarget;
  readonly uniforms: Readonly<Record<string, THREE.IUniform>>;
  add(mesh: THREE.Object3D): void;
  compile(renderer: THREE.WebGLRenderer): Promise<void>;
  fit(renderer: THREE.WebGLRenderer): void;
  draw(renderer: THREE.WebGLRenderer, eye: THREE.PerspectiveCamera, lamp: number): void;
};

export function createDeep(
  juice: Readonly<Record<string, THREE.IUniform>>,
  murk: THREE.Data3DTexture,
): Deep {
  const depth = new THREE.DepthTexture(1, 1, THREE.FloatType);
  const target = new THREE.WebGLRenderTarget(1, 1, {
    type: THREE.HalfFloatType,
    samples: 4,
    depthTexture: depth,
  });
  const size = new THREE.Vector2();
  const back = new THREE.Matrix4();
  const at = new THREE.Vector3();
  const aim = new THREE.Vector3();
  const lamp = { value: 0 };
  const range = new THREE.Vector2();
  const uniforms = {
    ...juice,
    uScene: { value: target.texture },
    uDepth: { value: depth },
    uField: { value: murk },
    uBack: { value: back },
    uEye: { value: at },
    uAim: { value: aim },
    uLamp: lamp,
    uScreen: { value: size },
    uRange: { value: range },
  };
  const sheet = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({
      uniforms,
      vertexShader: DEEP_VERTEX,
      fragmentShader: DEEP_FRAGMENT,
      depthTest: false,
      depthWrite: false,
    }),
  );
  sheet.frustumCulled = false;
  const whole = new THREE.Scene();
  whole.add(sheet);
  const over = new THREE.Scene();
  const flat = new THREE.Camera();
  return {
    target,
    uniforms,
    add(mesh) {
      over.add(mesh);
    },
    compile: async (renderer) => {
      await drawReady(renderer, whole, [{ camera: flat, target: null }]);
      await drawReady(renderer, over, [{ camera: flat, target: null }]);
    },
    fit(renderer) {
      renderer.getDrawingBufferSize(size);
      if (target.width !== size.x || target.height !== size.y) target.setSize(size.x, size.y);
    },
    draw(renderer, eye, intensity) {
      eye.getWorldPosition(at);
      aim.copy(AIM).transformDirection(eye.matrixWorld);
      back.multiplyMatrices(eye.matrixWorld, eye.projectionMatrixInverse);
      range.set(eye.near, eye.far);
      lamp.value = intensity;
      renderer.render(whole, flat);
      renderer.autoClear = false;
      renderer.render(over, eye);
      renderer.autoClear = true;
    },
  };
}

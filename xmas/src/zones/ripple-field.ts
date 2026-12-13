import * as THREE from "three";
import { drawReady } from "../core/prepare";

const PASS_VERTEX =
  "varying vec2 vUv;\nvoid main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }";

export type RippleField = {
  readonly field: { value: THREE.Texture };
  readonly texel: { value: THREE.Vector2 };
  prime(renderer: THREE.WebGLRenderer): Promise<void>;
  step(renderer: THREE.WebGLRenderer): void;
};

function fieldTarget(cols: number, rows: number): THREE.WebGLRenderTarget {
  return new THREE.WebGLRenderTarget(cols, rows, {
    type: THREE.HalfFloatType,
    format: THREE.RGBAFormat,
    depthBuffer: false,
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
  });
}

export function createRippleField(
  cols: number,
  rows: number,
  fragmentShader: string,
  uniforms: Readonly<Record<string, THREE.IUniform>>,
): RippleField {
  const targets = { shown: fieldTarget(cols, rows), next: fieldTarget(cols, rows) };
  const read = { value: targets.shown.texture };
  const field = { value: targets.shown.texture };
  const texel = { value: new THREE.Vector2(1 / cols, 1 / rows) };
  const sim = new THREE.ShaderMaterial({
    uniforms: { uField: read, uTexel: texel, ...uniforms },
    vertexShader: PASS_VERTEX,
    fragmentShader,
    depthTest: false,
    depthWrite: false,
  });
  const stage = new THREE.Scene();
  stage.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), sim));
  const lens = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  return {
    field,
    texel,
    prime: (renderer) => drawReady(renderer, stage, [{ camera: lens, target: targets.next }]),
    step(renderer) {
      renderer.setRenderTarget(targets.next);
      renderer.render(stage, lens);
      const done = targets.next;
      targets.next = targets.shown;
      targets.shown = done;
      read.value = done.texture;
      field.value = done.texture;
    },
  };
}

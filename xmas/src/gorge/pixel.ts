import * as THREE from "three";
import { createPaint, type Paint } from "../duel/paint";

export const PX = 0.085;
export const NEAR = 0.0425;
export type Screen = { paint: Paint; texture: THREE.CanvasTexture; w: number; h: number };
export function screen(w: number, h: number): Screen {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d", { willReadFrequently: false });
  if (!g) throw new Error("no 2d canvas");
  g.imageSmoothingEnabled = false;
  const texture = new THREE.CanvasTexture(c);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.anisotropy = 4;
  return { paint: createPaint(g), texture, w, h };
}

const SHADE = {
  vertexShader:
    "varying vec2 vUv; varying vec3 vP; void main() { vUv = uv; vec4 p = modelMatrix * vec4(position, 1.0); vP = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }",
  fragmentShader: `uniform sampler2D uMap; uniform vec2 uSize; uniform vec3 uTint, uLampAt, uLamp, uAir; varying vec2 vUv; varying vec3 vP;
  void main() { vec4 s = texture2D(uMap, vUv); if (s.a < 0.5) discard; vec2 cell = vUv * uSize, f = abs(fract(cell) - 0.5) * 2.0, w = fwidth(cell); float big = 1.0 - smoothstep(0.06, 0.2, max(w.x, w.y)); float gap = 1.0 - 0.3 * big * smoothstep(0.8, 1.0, max(f.x, f.y));
    float d = distance(vP, uLampAt); vec3 light = uAir + uLamp / (1.0 + d * d / 30.0); light = floor(light * 7.0 + 0.5) / 7.0; gl_FragColor = vec4(s.rgb / max(s.a, 0.5) * uTint * gap * max(light, vec3(0.02)), 1.0); }`,
};
export const air = {
  uLampAt: { value: new THREE.Vector3() },
  uLamp: { value: new THREE.Vector3(1, 1, 1) },
  uAir: { value: new THREE.Vector3(0.6, 0.6, 0.6) },
};
const own = {
  uLampAt: { value: new THREE.Vector3() },
  uLamp: { value: new THREE.Vector3() },
  uAir: { value: new THREE.Vector3(1, 1, 1) },
};
export function ink(
  s: Screen,
  glows = false,
  tint = new THREE.Vector3(1, 1, 1),
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    ...SHADE,
    side: THREE.DoubleSide,
    uniforms: {
      uMap: { value: s.texture },
      uSize: { value: new THREE.Vector2(s.w, s.h) },
      uTint: { value: tint },
      ...(glows ? own : air),
    },
  });
}
export type Card = { mesh: THREE.Mesh; tint: THREE.Vector3 };
export function card(s: Screen, glows = false): Card {
  const tint = new THREE.Vector3(1, 1, 1);
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(s.w * PX, s.h * PX), ink(s, glows, tint));
  mesh.frustumCulled = false;
  return { mesh, tint };
}

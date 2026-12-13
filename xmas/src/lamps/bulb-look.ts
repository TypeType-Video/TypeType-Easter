import * as THREE from "three";
import { sunkenStandard } from "../sky-light";
import { halo } from "../traces/bulb";
import type { BulbShape } from "./bulb-shape";

export type BulbLook = {
  readonly lit: { value: number };
  readonly glass: THREE.Material;
  readonly hot: THREE.MeshBasicMaterial;
  readonly glow: THREE.SpriteMaterial;
};

const WARM = 0xffa860;
const VERTEX = `
varying vec3 vNormal2;
varying vec3 vEye;
void main() {
  vec4 at = modelViewMatrix * vec4(position, 1.0);
  vNormal2 = normalMatrix * normal;
  vEye = -at.xyz;
  gl_Position = projectionMatrix * at;
}`;
const FRAGMENT = `
uniform float lit;
varying vec3 vNormal2;
varying vec3 vEye;
void main() {
  vec3 n = normalize(vNormal2);
  vec3 e = normalize(vEye);
  float facing = abs(dot(n, e));
  vec3 color = mix(vec3(1.0, 0.36, 0.07), vec3(1.0, 0.78, 0.42), smoothstep(0.2, 0.95, facing));
  color *= mix(0.9, 2.6, pow(facing, 2.5)) * lit;
  color += vec3(0.8) * smoothstep(0.95, 0.975, dot(n, normalize(e + vec3(-0.5, 0.75, 0.0))));
  gl_FragColor = vec4(color, mix(0.95, 0.6, smoothstep(0.1, 0.8, facing)));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export function bulbLook(): BulbLook {
  const lit = { value: 1 };
  return {
    lit,
    glass: new THREE.ShaderMaterial({
      uniforms: { lit },
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
      transparent: true,
      depthWrite: false,
    }),
    hot: new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 3.2, 1.3) }),
    glow: new THREE.SpriteMaterial({
      map: halo(),
      color: WARM,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  };
}

const brass = sunkenStandard(0x6b5532, 0.45, 0.7);
export const cloth = sunkenStandard(0x6e4b30, 0.95);
cloth.emissive.set(0x160b05);

export function bulbMesh(shape: BulbShape, look: BulbLook): THREE.Group {
  const group = new THREE.Group();
  const glass = new THREE.Mesh(shape.pear, look.glass);
  const glow = new THREE.Sprite(look.glow);
  glow.scale.setScalar(0.95);
  glass.renderOrder = 2;
  glow.renderOrder = 3;
  group.add(
    glass,
    glow,
    new THREE.Mesh(shape.cap, brass),
    new THREE.Mesh(shape.filament, look.hot),
  );
  for (const post of shape.posts) group.add(new THREE.Mesh(post, brass));
  return group;
}

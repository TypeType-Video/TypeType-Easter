import * as THREE from "three";
import { indices } from "../core/range";

const RADIUS = 5;
const HIGH = 9;
const LOW = 5;
const BEAM = 22;
const CELL = 0.65;
const RING = 1.55;
const DIM = 0.75;
const BLAZE = 1.6;

export type CortexLamp = {
  readonly group: THREE.Group;
  readonly light: THREE.SpotLight;
  update(time: number, on: number, near: number): void;
};

const BEAM_VERTEX = `
varying vec3 vLocal;
varying vec3 vNormal;
varying vec3 vView;
void main() {
  vLocal = position;
  vec4 view = modelViewMatrix * vec4(position, 1.0);
  vView = -view.xyz;
  vNormal = normalMatrix * normal;
  gl_Position = projectionMatrix * view;
}`;

const BEAM_FRAGMENT = `
uniform float uGain;
uniform float uTime;
uniform vec3 uColor;
varying vec3 vLocal;
varying vec3 vNormal;
varying vec3 vView;
void main() {
  float along = clamp(-vLocal.y / ${BEAM.toFixed(1)}, 0.0, 1.0);
  float facing = abs(dot(normalize(vNormal), normalize(vView)));
  float turn = atan(vLocal.z, vLocal.x);
  float streaks = 0.65 + 0.35 * sin(turn * 11.0 + uTime * 0.15) * sin(turn * 5.0 - uTime * 0.09 + along * 3.0);
  float a = pow(facing, 2.2) * pow(1.0 - along, 1.6) * smoothstep(0.0, 0.08, along) * streaks;
  gl_FragColor = vec4(uColor * a * uGain, 1.0);
}`;

export function createCortexLamp(x: number, ground: number, z: number): CortexLamp {
  const group = new THREE.Group();
  const head = new THREE.Group();
  const housing = new THREE.Mesh(
    new THREE.CylinderGeometry(RADIUS, RADIUS * 0.86, RADIUS * 0.28, 48),
    new THREE.MeshStandardMaterial({ color: 0x2a2c2e, metalness: 0.6, roughness: 0.35 }),
  );
  head.add(housing);
  const glow = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    map: lensTexture(),
    toneMapped: false,
    fog: false,
  });
  const cell = new THREE.CircleGeometry(CELL, 24);
  for (const ring of indices(0, 3)) {
    const count = ring === 0 ? 1 : ring * 7;
    for (const i of indices(0, count)) {
      const a = (i / count) * Math.PI * 2;
      const c = new THREE.Mesh(cell, glow);
      c.rotation.x = Math.PI / 2;
      c.position.set(Math.cos(a) * ring * RING, -RADIUS * 0.141, Math.sin(a) * ring * RING);
      head.add(c);
    }
  }
  head.rotation.x = -0.45;
  const beamGain = { value: 0 };
  const beamTime = { value: 0 };
  const beam = new THREE.Mesh(
    new THREE.CylinderGeometry(RADIUS * 0.8, RADIUS * 2.6, BEAM, 48, 1, true).translate(
      0,
      -BEAM / 2,
      0,
    ),
    new THREE.ShaderMaterial({
      uniforms: {
        uGain: beamGain,
        uTime: beamTime,
        uColor: { value: new THREE.Color(0xfff2e0) },
      },
      vertexShader: BEAM_VERTEX,
      fragmentShader: BEAM_FRAGMENT,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    }),
  );
  beam.frustumCulled = false;
  group.add(head, beam);
  const light = new THREE.SpotLight(0xfff0dc, 0, 70, 0.42, 0.85, 1.2);
  light.target.position.set(x, ground, z);
  group.add(light.target);
  return {
    group,
    light,
    update(time, on, near) {
      const k = near * near;
      const y = ground + HIGH + (LOW - HIGH) * k;
      head.position.set(x, y, z);
      beam.position.set(x, y - RADIUS * 0.15, z);
      light.position.set(x, y - RADIUS * 0.2, z);
      glow.color.setScalar(on * (DIM + (BLAZE - DIM) * k));
      beamGain.value = on * (0.08 + 0.55 * k);
      beamTime.value = time;
      light.intensity = on * (40 + 900 * k);
    },
  };
}

function lensTexture(): THREE.Texture {
  const size = 64;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const g = canvas.getContext("2d");
  if (g) {
    const lens = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    lens.addColorStop(0, "rgb(255,255,255)");
    lens.addColorStop(0.35, "rgb(255,252,244)");
    lens.addColorStop(0.62, "rgb(214,206,192)");
    lens.addColorStop(0.8, "rgb(238,232,220)");
    lens.addColorStop(0.9, "rgb(90,86,82)");
    lens.addColorStop(1, "rgb(40,38,36)");
    g.fillStyle = lens;
    g.fillRect(0, 0, size, size);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

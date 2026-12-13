import * as THREE from "three";

const MOST = 2048;
const LIFT = 0.004;
const NEAR = 10;
const FAR = 16;
const LASTS = 40;

export type PrintKind = "sole" | "palm" | "knee";

export type Prints = {
  press(kind: PrintKind, at: THREE.Vector3, up: THREE.Vector3, along: THREE.Vector3): void;
  update(dt: number): void;
};

const SIZES: Record<PrintKind, { half: number; side: number }> = {
  sole: { half: 0.145, side: 0.055 },
  palm: { half: 0.1, side: 0.055 },
  knee: { half: 0.065, side: 0.055 },
};
const KINDS: readonly PrintKind[] = ["sole", "palm", "knee"];

const VERTEX = `
attribute float aKind;
attribute float aBorn;
uniform float uNow;
varying vec2 vAt;
varying float vKind;
varying float vFar;
varying float vAge;
void main() {
  vAt = position.xz * 2.0;
  vKind = aKind;
  vAge = uNow - aBorn;
  vec4 view = modelViewMatrix * instanceMatrix * vec4(position, 1.0);
  vFar = -view.z;
  gl_Position = projectionMatrix * view;
}`;

const FRAGMENT = `
uniform vec2 uFade;
uniform float uLasts;
varying vec2 vAt;
varying float vKind;
varying float vFar;
varying float vAge;
void main() {
  float u = vAt.y;
  float width = 1.0;
  float bear = 1.0;
  float tread = 1.0;
  if (vKind < 0.5) {
    width = u < -0.35 ? 0.78 : (u < 0.1 ? 0.62 + 0.3 * (u + 0.35) : 1.0 - 0.25 * smoothstep(0.6, 1.0, u));
    bear = 0.55 + 0.45 * max(exp(-(u + 0.6) * (u + 0.6) / 0.08), exp(-(u - 0.45) * (u - 0.45) / 0.1));
    tread = 0.78 + 0.22 * step(0.0, sin(u * 40.0)) * step(abs(u + 0.2), 0.75);
  } else if (vKind < 1.5) {
    width = 0.8 + 0.2 * u;
    bear = 0.7 + 0.3 * max(exp(-(u + 0.5) * (u + 0.5) / 0.1), exp(-(u - 0.5) * (u - 0.5) / 0.1));
  }
  float d = length(vec2(vAt.x / width, u));
  float edge = fwidth(d) + 0.02;
  float inside = 1.0 - smoothstep(0.9 - edge, 0.9 + edge, d);
  float rim = smoothstep(0.86, 0.95, d) * (1.0 - smoothstep(0.95, 1.0, d));
  float press = inside * bear * tread;
  float fade = (1.0 - smoothstep(uFade.x, uFade.y, vFar)) * (1.0 - smoothstep(uLasts, 2.0 * uLasts, vAge));
  vec3 tone = vec3(0.5 * (1.0 - 0.42 * press) * (1.0 + 0.35 * rim));
  gl_FragColor = vec4(mix(vec3(0.5), tone, fade), 1.0);
}`;

export function createPrints(scene: THREE.Scene): Prints {
  const plane = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const kinds = new Float32Array(MOST);
  const kindOf = new THREE.InstancedBufferAttribute(kinds, 1);
  plane.setAttribute("aKind", kindOf);
  const births = new Float32Array(MOST);
  const bornAt = new THREE.InstancedBufferAttribute(births, 1);
  plane.setAttribute("aBorn", bornAt);
  const now = { value: 0 };
  const material = new THREE.ShaderMaterial({
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    uniforms: {
      uFade: { value: new THREE.Vector2(NEAR, FAR) },
      uNow: now,
      uLasts: { value: LASTS },
    },
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
    blending: THREE.CustomBlending,
    blendSrc: THREE.DstColorFactor,
    blendDst: THREE.SrcColorFactor,
  });
  const mesh = new THREE.InstancedMesh(plane, material, MOST);
  mesh.count = 0;
  mesh.frustumCulled = false;
  scene.add(mesh);
  const matrix = new THREE.Matrix4();
  const x = new THREE.Vector3();
  const y = new THREE.Vector3();
  const z = new THREE.Vector3();
  const state = { next: 0 };

  return {
    press(kind, at, up, along) {
      const size = SIZES[kind];
      y.copy(up).normalize();
      z.copy(along).addScaledVector(y, -along.dot(y));
      if (z.lengthSq() < 1e-8) z.set(0, 0, 1).addScaledVector(y, -y.z);
      z.normalize();
      x.crossVectors(y, z);
      matrix.makeBasis(x.multiplyScalar(size.side * 2), y, z.multiplyScalar(size.half * 2));
      matrix.setPosition(at.x + y.x * LIFT, at.y + y.y * LIFT, at.z + y.z * LIFT);
      mesh.setMatrixAt(state.next, matrix);
      kinds[state.next] = KINDS.indexOf(kind);
      mesh.instanceMatrix.addUpdateRange(state.next * 16, 16);
      mesh.instanceMatrix.needsUpdate = true;
      kindOf.addUpdateRange(state.next, 1);
      kindOf.needsUpdate = true;
      births[state.next] = now.value;
      bornAt.addUpdateRange(state.next, 1);
      bornAt.needsUpdate = true;
      state.next = (state.next + 1) % MOST;
      mesh.count = Math.max(mesh.count, state.next === 0 ? MOST : state.next);
    },
    update(dt) {
      now.value += dt;
    },
  };
}

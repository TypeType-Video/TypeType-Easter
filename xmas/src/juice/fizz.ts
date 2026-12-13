import * as THREE from "three";
import type { Random } from "../core/random";
import { indices } from "../core/range";
import { OVER } from "./deep-glsl";

const COUNT = 260;
const BREATH = 4.6;
const PUFFS = 13;

type Level = (x: number, z: number) => number;

export type Fizz = {
  readonly mesh: THREE.InstancedMesh;
  readonly breath: number;
  burst(at: THREE.Vector3, many: number, spread: number, size: number): void;
  update(dt: number, time: number, eye: THREE.Object3D | null, level: Level): void;
};

const VERTEX = `
varying vec3 vOut, vFrom;
varying float vFar;
uniform vec3 uEye;
uniform vec4 uPool;
void main() {
  float own = instanceMatrix[3].x * 31.0 + instanceMatrix[3].z * 17.0, size = length(instanceMatrix[0].xyz);
  float flat1 = 1.0 - min(0.32, size * 18.0);
  vec3 round = position * vec3(1.0, flat1, 1.0) * (1.0 + 0.07 * sin(uPool.w * 11.0 + own + position.y * 2.5) * min(1.0, size * 120.0));
  vec4 world = instanceMatrix * vec4(round, 1.0);
  vOut = normalize(position / vec3(1.0, flat1, 1.0));
  vFrom = world.xyz - uEye;
  vec4 at = viewMatrix * world;
  vFar = -at.z;
  gl_Position = projectionMatrix * at;
}`;

const FRAGMENT = `
${OVER}
varying vec3 vOut, vFrom;
varying float vFar;
void main() {
  float far = length(vFrom);
  vec3 to = -vFrom / max(far, 1e-3), up = normalize(vOut);
  float facing = max(0.0, dot(up, to)), rim = pow(1.0 - facing, 2.6);
  float glint = pow(max(0.0, dot(up, normalize(to + vec3(0.0, 0.16, 0.0)))), 260.0) + 0.35 * pow(max(0.0, dot(up, normalize(-to * 0.35 - vec3(0.0, 0.9, 0.0)))), 30.0);
  float lamp = lampAt(vFrom, far);
  vec3 lit = (vec3(0.62, 0.46, 0.15) * (0.05 + 0.75 * rim) * 0.34 + vec3(0.95, 0.85, 0.55) * glint * 0.8) * lamp * exp(-THICK * 1.1 * far);
  float alpha = clamp(0.05 + 0.62 * rim + glint, 0.0, 0.95) * uncovered(vFar) * smoothstep(0.03, 0.09, vFar);
  gl_FragColor = vec4(lit, alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export function createFizz(
  random: Random,
  uniforms: Readonly<Record<string, THREE.IUniform>>,
): Fizz {
  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    transparent: true,
    depthTest: false,
    depthWrite: false,
  });
  const mesh = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 18, 12), material, COUNT);
  mesh.frustumCulled = false;
  mesh.renderOrder = 2;
  const all = Array.from({ length: COUNT }, () => ({
    at: new THREE.Vector3(0, -999, 0),
    rush: new THREE.Vector3(),
    size: 0,
    sway: random() * 6.3,
    live: false,
  }));
  const matrix = new THREE.Matrix4();
  const still = new THREE.Quaternion();
  const scale = new THREE.Vector3();
  const mouth = new THREE.Vector3();
  const live = { next: 0, clock: 1.4, puffs: 0, breath: 0 };
  const burst: Fizz["burst"] = (at, many, spread, size) => {
    for (const _ of indices(0, many)) {
      const bubble = all[live.next];
      live.next = (live.next + 1) % COUNT;
      if (!bubble) return;
      bubble.rush.set(random() - 0.5, random() - 0.5, random() - 0.5);
      bubble.at.copy(at).addScaledVector(bubble.rush, 2 * spread);
      bubble.rush.multiplyScalar(6 * spread);
      bubble.size = size * (0.12 + 0.88 * random() ** 2.4);
      bubble.live = true;
    }
  };
  return {
    mesh,
    get breath() {
      return live.breath;
    },
    burst,
    update(dt, time, eye, level) {
      const under = eye && eye.position.y < level(eye.position.x, eye.position.z) ? eye : null;
      live.breath = 0;
      if (under) {
        live.clock -= dt;
        if (live.clock < 0) {
          live.clock = BREATH * (0.8 + 0.4 * random());
          live.puffs = PUFFS;
          live.breath = 1;
        }
        mouth.set(0.02 * Math.sin(time * 9), -0.13, -0.15).applyQuaternion(under.quaternion);
        mouth.add(under.position);
        if (live.puffs > 0 && random() < 22 * dt) {
          live.puffs -= 1;
          burst(mouth, 1 + Math.floor(2 * random()), 0.018, 0.013);
        }
        if (random() < 5 * dt) {
          mouth.set((random() - 0.5) * 1.6, -0.7, -0.4 - 1.2 * random());
          burst(mouth.add(under.position), 1, 0.05, 0.006);
        }
      }
      all.forEach((bubble, i) => {
        if (bubble.live) {
          const calm = Math.exp(-3.5 * dt);
          bubble.rush.multiplyScalar(calm);
          bubble.at.addScaledVector(bubble.rush, dt);
          bubble.at.y += dt * (0.05 + 24 * bubble.size);
          bubble.at.x += dt * 0.07 * Math.sin(time * 5 + bubble.sway);
          bubble.at.z += dt * 0.05 * Math.cos(time * 4.3 + bubble.sway);
          bubble.live = bubble.at.y < level(bubble.at.x, bubble.at.z) - 0.6 * bubble.size;
        }
        scale.setScalar(bubble.live ? bubble.size : 0);
        mesh.setMatrixAt(i, matrix.compose(bubble.at, still, scale));
      });
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}

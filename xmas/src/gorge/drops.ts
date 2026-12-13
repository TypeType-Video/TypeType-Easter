import * as THREE from "three";
import { seeded } from "../core/random";
import { indices } from "../core/range";
import { fallen } from "./depth";
import { lampPower } from "./lights";
import type { Moment } from "./moment";

const DROPS = 420;

function streaks(): THREE.BufferGeometry {
  const random = seeded(29);
  const ends: number[] = [];
  for (const _ of indices(0, DROPS)) {
    const angle = random() * Math.PI * 2;
    const far = 0.9 + random() * 4;
    const z = random() * 60;
    for (const end of [0, 1]) ends.push(Math.cos(angle) * far, Math.sin(angle) * far, z, end);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("aEnd", new THREE.Float32BufferAttribute(ends, 4));
  geometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(new Float32Array(DROPS * 6), 3),
  );
  return geometry;
}

export function createDrops() {
  const u = {
    uFallen: { value: 0 },
    uLong: { value: 0.5 },
    uTint: { value: new THREE.Vector3() },
  };
  const material = new THREE.ShaderMaterial({
    uniforms: u,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: `attribute vec4 aEnd; uniform float uFallen, uLong; varying float vA;
      void main() { float z = mod(aEnd.z + uFallen * 1.25, 60.0) - 56.0; vA = smoothstep(-56.0, -20.0, z) * (1.0 - smoothstep(-1.5, 1.5, z)) * (1.0 - aEnd.w); gl_Position = projectionMatrix * viewMatrix * vec4(aEnd.xy, z - aEnd.w * uLong, 1.0); }`,
    fragmentShader:
      "uniform vec3 uTint; varying float vA; void main() { gl_FragColor = vec4(uTint * vA, 1.0); }",
  });
  const mesh = new THREE.LineSegments(streaks(), material);
  mesh.frustumCulled = false;
  return {
    mesh,
    draw(m: Moment): void {
      const lit = 0.1 + 0.16 * Math.min(2, lampPower(m) * 0.3);
      const level = lit * (1 - 0.9 * m.heart) * (1 - m.inside) + 0.3 * m.pulse;
      u.uFallen.value = fallen(m.t);
      u.uLong.value = m.after > 0 ? 6 : 0.55 + 0.9 * m.beat * (1 - m.heart);
      u.uTint.value.set(1, 0.6 + 0.3 * m.white, 0.45 + 0.4 * m.white).multiplyScalar(level);
    },
  };
}

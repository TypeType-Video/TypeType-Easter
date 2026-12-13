import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { seeded } from "../core/random";
import { indices } from "../core/range";
import type { Intestine } from "./intestine";

const STRANDS = 160;

export function createMucus(intestine: Intestine): THREE.Mesh {
  const random = seeded(Math.floor(Math.abs(intestine.centerX(intestine.start - 1) * 1e6)));
  const parts: THREE.BufferGeometry[] = [];
  const point = (z: number, a: number, inset: number): THREE.Vector3 => {
    const r = intestine.radiusAt(z, a) * inset;
    return new THREE.Vector3(
      intestine.centerX(z) + r * Math.sin(a),
      intestine.centerY(z) + r * Math.cos(a),
      z,
    );
  };
  for (const _ of indices(0, STRANDS)) {
    const z = intestine.end + 0.6 + random() * (intestine.start - intestine.end - 1.6);
    const side = random() < 0.5 ? -1 : 1;
    const from = side * (1.55 + random() * 0.8);
    const to = side * Math.min(2.85, Math.abs(from) + 0.25 + random() * 0.55);
    const a = point(z, from, 0.95);
    const b = point(z + (random() - 0.5) * 0.3, to, 0.95);
    const middle = a.clone().lerp(b, 0.5);
    const inward = new THREE.Vector3(intestine.centerX(z), intestine.centerY(z), z)
      .sub(middle)
      .setZ(0)
      .normalize();
    middle
      .addScaledVector(inward, 0.02 + random() * 0.05)
      .add(new THREE.Vector3(0, -0.02 - random() * 0.03, 0));
    const curve = new THREE.QuadraticBezierCurve3(a, middle, b);
    parts.push(new THREE.TubeGeometry(curve, 14, 0.0015 + random() * 0.003, 5, false));
    for (const _ of indices(0, 1 + Math.floor(random() * 3))) {
      const t = 0.35 + random() * 0.3;
      const bead = new THREE.SphereGeometry(0.004 + random() * 0.006, 7, 5);
      const at = curve.getPoint(t);
      bead.translate(at.x, at.y, at.z);
      const uv = bead.getAttribute("uv");
      for (const i of indices(0, uv.count)) uv.setXY(i, t, 0);
      parts.push(bead);
    }
  }
  const geometry = mergeGeometries(parts);
  for (const part of parts) part.dispose();
  const time = { value: 0 };
  const material = new THREE.MeshPhysicalMaterial({
    color: 0xd8c098,
    roughness: 0.05,
    clearcoat: 1,
    clearcoatRoughness: 0.03,
    transparent: true,
    opacity: 0.32,
    depthWrite: false,
  });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = time;
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nuniform float uTime;")
      .replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nfloat slack = sin(3.14159 * uv.x);\ntransformed += slack * vec3(0.006 * sin(uTime * 1.3 + position.z * 4.0), 0.008 * sin(uTime * 0.9 + position.z * 3.0), 0.0);",
      );
  };
  material.customProgramCacheKey = () => "mucus";
  const mesh = new THREE.Mesh(geometry, material);
  mesh.onBeforeRender = () => {
    time.value = performance.now() / 1000;
  };
  return mesh;
}

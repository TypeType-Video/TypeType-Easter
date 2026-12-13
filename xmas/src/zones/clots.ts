import * as THREE from "three";
import { mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";
import { seeded } from "../core/random";
import { indices } from "../core/range";
import type { Heart } from "./heart";

const CLOTS = 26;

export function createClots(heart: Heart): THREE.InstancedMesh {
  const random = seeded(Math.floor(Math.abs(heart.start * 7919)));
  const lump = mergeVertices(
    new THREE.IcosahedronGeometry(1, 3).deleteAttribute("normal").deleteAttribute("uv"),
  );
  const position = lump.getAttribute("position");
  const v = new THREE.Vector3();
  for (const i of indices(0, position.count)) {
    v.fromBufferAttribute(position, i);
    v.multiplyScalar(
      1 +
        0.3 * Math.sin(v.x * 4.3 + 0.4) * Math.sin(v.y * 3.1) * Math.sin(v.z * 5.2 + 1.1) +
        0.1 * Math.sin(v.x * 13 + v.z * 11),
    );
    v.y *= 0.45;
    position.setXYZ(i, v.x, v.y, v.z);
  }
  lump.computeVertexNormals();
  const material = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.35,
    clearcoat: 1,
    clearcoatRoughness: 0.08,
    sheen: 0.4,
    sheenRoughness: 0.4,
    sheenColor: new THREE.Color(0x5a0a10),
  });
  const mesh = new THREE.InstancedMesh(lump, material, CLOTS);
  mesh.frustumCulled = false;
  const tones = [0x1c0204, 0x2a0306, 0x3a050a, 0x160103];
  const clots = Array.from({ length: CLOTS }, (_, i) => {
    mesh.setColorAt(i, new THREE.Color(tones[Math.floor(random() * tones.length)] ?? 0x1c0204));
    return {
      z: heart.start - 0.3 - random() * (heart.start - heart.end - 0.6),
      a: Math.PI + (random() - 0.5) * 1.3,
      size: 0.03 + random() ** 2 * 0.09,
      spin: random() * Math.PI * 2,
    };
  });
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const at = new THREE.Vector3();
  const s = new THREE.Vector3();
  const up = new THREE.Vector3();
  const turn = new THREE.Quaternion();
  const y = new THREE.Vector3(0, 1, 0);
  mesh.onBeforeRender = () => {
    clots.forEach((c, i) => {
      const r = heart.radius(c.z) - c.size * 0.2;
      at.set(heart.centerX(c.z) + r * Math.sin(c.a), heart.centerY(c.z) + r * Math.cos(c.a), c.z);
      up.set(-Math.sin(c.a), -Math.cos(c.a), 0);
      q.setFromUnitVectors(y, up).multiply(turn.setFromAxisAngle(y, c.spin));
      mesh.setMatrixAt(i, m.compose(at, q, s.set(c.size, c.size, c.size * 1.3)));
    });
    mesh.instanceMatrix.needsUpdate = true;
  };
  return mesh;
}

import * as THREE from "three";
import type { Random } from "../core/random";
import { indices } from "../core/range";

const COUNT = 18;
const RINGS = 22;
const SNAP = 0.5;
const LASTS = 2.4;

type Strand = {
  readonly from: THREE.Vector3;
  readonly root: THREE.Vector3;
  readonly own: THREE.Vector3;
  hand: number;
  age: number;
  cut: number;
  thick: number;
};

export type Strands = {
  readonly mesh: THREE.InstancedMesh;
  update(
    dt: number,
    hands: readonly THREE.Vector3[],
    level: (x: number, z: number) => number,
  ): void;
};

export function createStrands(random: Random): Strands {
  const shape = new THREE.CylinderGeometry(1, 1, 1, 7, RINGS, true).translate(0, 0.5, 0);
  const top = new THREE.InstancedBufferAttribute(new Float32Array(COUNT * 4), 4);
  const foot = new THREE.InstancedBufferAttribute(new Float32Array(COUNT * 4), 4);
  shape.setAttribute("aTop", top);
  shape.setAttribute("aFoot", foot);
  const material = new THREE.MeshPhysicalMaterial({
    color: 0xb9a35a,
    roughness: 0.06,
    transparent: true,
    opacity: 0.8,
    emissive: 0x1c1504,
  });
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        "#include <common>\nattribute vec4 aTop;\nattribute vec4 aFoot;",
      )
      .replace(
        "#include <beginnormal_vertex>",
        "vec3 objectNormal = vec3(position.x, 0.0, position.z);",
      )
      .replace(
        "#include <begin_vertex>",
        `float t = position.y, cut = aFoot.w;
        float from = mix(1.0, 0.0, cut), along = t * from;
        vec3 line = mix(aTop.xyz, aFoot.xyz, along);
        line.y -= 0.1 * sin(3.14159 * along) * length(aTop.xz - aFoot.xz);
        float waist = mix(1.0, 0.24, sin(3.14159 * min(1.0, along * 1.02)));
        float bead = 1.9 * exp(-pow((t - 0.93) / 0.05, 2.0)) * step(0.001, cut) + 0.8 * exp(-pow((t - 0.5) / 0.05, 2.0));
        vec3 transformed = line + vec3(position.x, 0.0, position.z) * aTop.w * (waist + bead);`,
      );
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <normal_fragment_maps>",
      "normal = normalize(normal + 1.4 * normalize(vViewPosition));",
    );
  };
  material.customProgramCacheKey = () => "gastric-strand";
  const mesh = new THREE.InstancedMesh(shape, material, COUNT);
  for (const i of indices(0, COUNT)) mesh.setMatrixAt(i, new THREE.Matrix4());
  mesh.frustumCulled = false;
  mesh.renderOrder = 3;
  const all: Strand[] = Array.from({ length: COUNT }, () => ({
    from: new THREE.Vector3(),
    root: new THREE.Vector3(),
    own: new THREE.Vector3(),
    hand: -1,
    age: 99,
    cut: 1,
    thick: 0,
  }));
  const wet = [false, false];
  const pull = (hand: number, at: THREE.Vector3, surface: number): void => {
    const free = all.filter((strand) => strand.age > LASTS).slice(0, 5);
    for (const strand of free) {
      strand.own.set((random() - 0.5) * 0.06, -0.015 * random(), (random() - 0.5) * 0.07);
      strand.root.copy(at).add(strand.own).setY(surface);
      strand.hand = hand;
      strand.age = 0;
      strand.cut = 0;
      strand.thick = 0.002 + 0.0035 * random() ** 2;
    }
  };
  return {
    mesh,
    update(dt, hands, level) {
      hands.forEach((at, i) => {
        const surface = level(at.x, at.z);
        const under = at.y < surface + (wet[i] ? 0.035 : 0);
        if (wet[i] && !under) pull(i, at, surface);
        wet[i] = under;
      });
      all.forEach((strand, i) => {
        const at = hands[strand.hand];
        strand.age += dt;
        if (!at || strand.age > LASTS) {
          top.setXYZW(i, 0, -999, 0, 0);
          foot.setXYZW(i, 0, -999, 0, 0);
          return;
        }
        strand.from.copy(at).add(strand.own);
        strand.root.setY(level(strand.root.x, strand.root.z));
        const long = strand.from.distanceTo(strand.root);
        if (long > SNAP || strand.age > LASTS * 0.55) strand.cut += dt * 1.1;
        const thin = Math.sqrt(0.12 / Math.max(0.12, long)) * (1 - strand.age / LASTS) ** 0.3;
        top.setXYZW(i, strand.from.x, strand.from.y, strand.from.z, strand.thick * thin);
        foot.setXYZW(i, strand.root.x, strand.root.y, strand.root.z, Math.min(0.96, strand.cut));
      });
      top.needsUpdate = true;
      foot.needsUpdate = true;
    },
  };
}

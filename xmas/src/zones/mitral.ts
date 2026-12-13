import * as THREE from "three";
import { indices } from "../core/range";
import { bulbLight, hungBulb, LIGHTS } from "../traces/bulb";
import { createCords } from "./cords";
import { shadeAmbient, wrapLighting } from "./flesh";
import type { Heart } from "./heart";
import { HEART_DAY } from "./heart-shader";
import { ANNULUS, GLSL } from "./mitral-glsl";

const U = 72;
const V = 28;
const CHORDS = 7;
const CHORD_RADIUS = 0.022;

export type Mitral = {
  readonly group: THREE.Group;
  readonly light: THREE.Light;
  update(time: number, open: number): void;
  inside(z: number): boolean;
};

export function createMitral(heart: Heart): Mitral {
  const valve = new THREE.Vector3(
    heart.centerX(heart.valveZ),
    heart.centerY(heart.valveZ),
    heart.valveZ,
  );
  const leaf: number[] = [];
  const index: number[] = [];
  for (const side of [1, -1]) {
    const first = leaf.length / 3;
    for (const j of indices(0, V + 1))
      for (const i of indices(0, U + 1)) leaf.push(i / U, j / V, side);
    for (const j of indices(0, V)) {
      for (const i of indices(0, U)) {
        const a = first + j * (U + 1) + i;
        const b = a + U + 1;
        index.push(a, b, a + 1, a + 1, b, b + 1);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(new Float32Array(leaf.length), 3),
  );
  geometry.setAttribute("aLeaf", new THREE.Float32BufferAttribute(leaf, 3));
  geometry.setIndex(index);
  const uniforms = { uOpen: { value: 0 }, uValve: { value: valve }, uTime: { value: 0 } };
  const material = new THREE.MeshStandardMaterial({
    color: 0xa87a6a,
    roughness: 0.5,
    side: THREE.DoubleSide,
  });
  material.customProgramCacheKey = () => "mitral";
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    wrapLighting(shader);
    shadeAmbient(shader, HEART_DAY.toFixed(2));
    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        `#include <common>\n${GLSL}\nvarying float vEdge;\nvarying float vAcross;`,
      )
      .replace(
        "#include <beginnormal_vertex>",
        `vec3 here = leafAt(aLeaf.x, aLeaf.y, aLeaf.z);
        vec3 du = leafAt(aLeaf.x + 0.01, aLeaf.y, aLeaf.z) - here;
        vec3 dv = leafAt(aLeaf.x, aLeaf.y + 0.01, aLeaf.z) - here;
        vec3 objectNormal = normalize(cross(dv, du));
        vEdge = aLeaf.y;
        vAcross = aLeaf.x * (aLeaf.z > 0.0 ? 1.0 : 0.7);`,
      )
      .replace("#include <begin_vertex>", "vec3 transformed = here;");
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        "#include <common>\nvarying float vEdge;\nvarying float vAcross;",
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
        float fibre = 0.94 + 0.06 * sin(vAcross * 70.0 + sin(vEdge * 5.0 + vAcross * 13.0) * 3.0) * sin(vEdge * 23.0 + vAcross * 9.0);
        float rough = smoothstep(0.78, 0.95, vEdge);
        diffuseColor.rgb *= mix(vec3(0.62, 0.28, 0.28), vec3(0.92, 0.78, 0.68), smoothstep(0.05, 0.6, vEdge)) * fibre * mix(1.0, 0.8, rough);`,
      );
  };
  const leaflets = new THREE.Mesh(geometry, material);
  leaflets.frustumCulled = false;

  const edge = (u: number, side: number, open: number, out: THREE.Vector3): THREE.Vector3 => {
    const phi = side > 0 ? (u - 0.5) * Math.PI : Math.PI + (u - 0.5) * Math.PI;
    const length = side > 0 ? 1.15 : 0.8;
    const vv = side > 0 ? 1 : 0.82 + 0.18 * Math.abs(Math.sin(u * 3 * Math.PI));
    const k = open * open * (3 - 2 * open);
    const line = -0.32 * ANNULUS * Math.cos(Math.sin(phi) * (Math.PI / 2));
    const bulge = 0.16 * Math.sin(Math.PI * Math.min(1, vv * 1.1)) * Math.cos(phi * 0.5 * side);
    const shut = new THREE.Vector3(
      Math.sin(phi) * ANNULUS * (1 - 0.06 * vv),
      Math.cos(phi) * ANNULUS + (line - Math.cos(phi) * ANNULUS) * vv,
      bulge + (vv > 0.82 ? 0.05 : 0),
    );
    const wide = new THREE.Vector3(
      Math.sin(phi) * ANNULUS * (1 - 0.2 * vv),
      Math.cos(phi) * ANNULUS * (1 - 0.2 * vv),
      -length * vv,
    );
    return out.copy(shut).lerp(wide, k).add(valve);
  };
  const papillary = [1, -1].map(
    (s) => new THREE.Vector3(valve.x + s * 0.62, valve.y - 0.25, valve.z - 1.9),
  );
  const muscleShape = new THREE.ConeGeometry(0.28, 1.3, 18, 4);
  muscleShape.translate(0, -0.65, 0);
  const muscleMaterial = new THREE.MeshStandardMaterial({ color: 0x5a1616, roughness: 0.45 });
  const group = new THREE.Group();
  for (const tip of papillary) {
    const muscle = new THREE.Mesh(muscleShape, muscleMaterial);
    muscle.position.copy(tip);
    muscle.lookAt(tip.x + (tip.x - valve.x) * 1.4, tip.y - 0.6, tip.z - 0.9);
    muscle.rotateX(-Math.PI / 2);
    group.add(muscle);
  }
  const cords = createCords(CHORDS * 2 * 2);
  group.add(leaflets, cords.mesh);
  const bulb = hungBulb(LIGHTS.blue, 0.9, null);
  const light = bulbLight(LIGHTS.blue, 0);
  bulb.position.set(valve.x + 0.36, valve.y + 0.18, valve.z + 0.75);
  light.position.add(bulb.position);
  group.add(bulb);
  group.visible = false;

  const from = new THREE.Vector3();
  const to = new THREE.Vector3();
  const state = { open: 0 };
  return {
    group,
    light,
    update(time, opening) {
      state.open = opening;
      uniforms.uOpen.value = opening;
      uniforms.uTime.value = time;
      const live = { k: 0 };
      for (const side of [1, -1]) {
        for (const i of indices(0, CHORDS)) {
          const u = (i + 0.5) / CHORDS;
          edge(u, side, opening, from);
          const tip = papillary[u < 0.5 === side > 0 ? 1 : 0] ?? valve;
          to.copy(from).lerp(tip, 0.3);
          const thick = CHORD_RADIUS * (0.7 + (0.6 * ((i * 7 + (side > 0 ? 3 : 0)) % 5)) / 4);
          cords.tie(live.k++, to, tip, thick);
          cords.tie(live.k++, from, to, thick * 0.55);
        }
      }
      cords.mesh.instanceMatrix.needsUpdate = true;
    },
    inside(z) {
      return state.open < 0.5 && z < valve.z + 0.15 && z > valve.z - 0.9;
    },
  };
}

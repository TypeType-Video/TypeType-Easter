import * as THREE from "three";
import { clamp01, mix, settle, smoothstep } from "../core/ease";
import { indices } from "../core/range";
import { wrapLighting } from "./flesh";
import { SKIN_COLOR, SKIN_HEAD, SKIN_NORMAL, SKIN_SHAPE } from "./skin-glsl";

const SPOKES = 160;
const RINGS = 72;
const ARM = 0.3;
const CLOSE = 0.19;
const GLARE = 0.36;
const TEARS_AT = 0.34;
const TEARING = 1.5;
const HEALS = 2.5;
const PALM = 0.035;

export type Skin = {
  readonly mesh: THREE.Mesh;
  readonly touch: number;
  readonly centre: THREE.Vector3;
  readonly torn: number;
  readonly stretch: number;
  readonly arm: number;
  gap(z: number): number;
  update(dt: number, eye: THREE.Vector3, hands: readonly THREE.Vector3[], beat: number): void;
};

function disc(): THREE.BufferGeometry {
  const polar: number[] = [];
  const index: number[] = [];
  for (const j of indices(0, RINGS + 1))
    for (const i of indices(0, SPOKES + 1)) polar.push((i / SPOKES) * Math.PI * 2, j / RINGS, 0);
  for (const j of indices(0, RINGS))
    for (const i of indices(0, SPOKES)) {
      const a = j * (SPOKES + 1) + i;
      const b = a + SPOKES + 1;
      index.push(a, b, a + 1, a + 1, b, b + 1);
    }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(polar, 3));
  geometry.setIndex(index);
  return geometry;
}

export function createSkin(centre: THREE.Vector3, radius: number): Skin {
  const uniforms = {
    uSkinAt: { value: centre },
    uSkinR: { value: radius },
    uFace: { value: new THREE.Vector3(0, 0, 0) },
    uHands: { value: [new THREE.Vector3(), new THREE.Vector3()] },
    uTorn: { value: 0 },
    uSkinTime: { value: 0 },
    uBeat: { value: 0 },
  };
  const material = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.38,
    clearcoat: 0.5,
    clearcoatRoughness: 0.34,
    transparent: true,
    side: THREE.DoubleSide,
  });
  material.customProgramCacheKey = () => "skin";
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    wrapLighting(shader);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>\n${SKIN_HEAD}`)
      .replace("#include <beginnormal_vertex>", SKIN_SHAPE)
      .replace("#include <begin_vertex>", "vec3 transformed = here;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\n${SKIN_HEAD}\nuniform float uBeat;`)
      .replace("#include <color_fragment>", SKIN_COLOR)
      .replace("#include <normal_fragment_begin>", SKIN_NORMAL)
      .replace(
        "#include <emissivemap_fragment>",
        "#include <emissivemap_fragment>\ntotalEmissiveRadiance += behind;",
      );
  };
  const mesh = new THREE.Mesh(disc(), material);
  mesh.frustumCulled = false;
  mesh.renderOrder = 2;
  const state = { torn: 0, time: 0, stretch: 0 };
  return {
    mesh,
    touch: centre.z + ARM,
    centre,
    get torn() {
      return state.torn;
    },
    get stretch() {
      return state.stretch;
    },
    get arm() {
      return mix(ARM, CLOSE, state.stretch);
    },
    gap: (z) =>
      GLARE * Math.max(mix(ARM, CLOSE, state.stretch), z - centre.z) +
      smoothstep(0.6, 1, state.torn),
    update(dt, eye, hands, beat) {
      state.time += dt;
      const leant = centre.z + ARM - eye.z;
      state.stretch = clamp01(leant / TEARS_AT);
      const deep = Math.max(0, centre.z - eye.z + mix(ARM, CLOSE, state.stretch));
      const rips = leant > TEARS_AT || state.torn > 0.25;
      state.torn = clamp01(state.torn + (rips ? dt / TEARING : -dt / HEALS));
      uniforms.uTorn.value = settle(state.torn);
      uniforms.uFace.value.set(eye.x - centre.x, eye.y - centre.y, deep);
      uniforms.uHands.value.forEach((at, i) => {
        const hand = hands[i];
        if (hand)
          at.set(hand.x - centre.x, hand.y - centre.y, Math.max(0, centre.z - hand.z + PALM));
        else at.set(0, 0, 0);
      });
      uniforms.uSkinTime.value = state.time;
      uniforms.uBeat.value = beat;
    },
  };
}

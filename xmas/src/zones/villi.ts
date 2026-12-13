import * as THREE from "three";
import type { Random } from "../core/random";
import { indices } from "../core/range";
import { IMPRINT_HEAD } from "../human/human-imprint";
import type { Intestine } from "./intestine";
import { INTESTINE_GLSL, INTESTINE_RADIUS } from "./intestine-shader";
import { FINGER, fingers } from "./villi-shape";

const WINDOW = 1.8;
const GROW = 3;
const SMOOTH = 0.2;
const AHEAD = 0.45;
const DETAIL = 0.35;
const RESORT = 0.05;
const ALONG = 0.009;
const AROUND = 200;
const PALM_MIDDLE = 0.08;

export type Villi = {
  readonly mesh: THREE.Mesh;
  update(eyeZ: number): void;
  pull(at: THREE.Vector3, strength: number): void;
  press(hands: readonly { readonly at: THREE.Vector3; readonly fingers: THREE.Vector3 }[]): void;
};

export function createVilli(
  random: Random,
  intestine: Intestine,
  tone: THREE.Color,
  imprint: Record<string, THREE.IUniform>,
): Villi {
  const geometry = fingers(6, 8);
  const rows = Math.round(WINDOW / ALONG);
  const data = new Float32Array(rows * AROUND * 4);
  const shade = new Float32Array(rows * AROUND);
  for (const r of indices(0, rows)) {
    for (const i of indices(0, AROUND)) {
      const k = (r * AROUND + i) * 4;
      data[k] = (r + random()) * ALONG;
      data[k + 1] = ((i + random()) / AROUND) * Math.PI * 2;
      data[k + 2] = 0.009 + random() ** 1.3 * 0.017;
      data[k + 3] = random();
      shade[r * AROUND + i] = 0.7 + random() * 0.45;
    }
  }
  const distant = fingers(3, 5);
  const sorted = [geometry, distant].map((shape) => {
    const at = new THREE.InstancedBufferAttribute(new Float32Array(rows * AROUND * 4), 4).setUsage(
      THREE.DynamicDrawUsage,
    );
    const tone = new THREE.InstancedBufferAttribute(new Float32Array(rows * AROUND), 1).setUsage(
      THREE.DynamicDrawUsage,
    );
    shape.setAttribute("iVillus", at);
    shape.setAttribute("iShade", tone);
    return { shape, at, tone };
  });

  const eye = { value: intestine.start };
  const pullAt = { value: new THREE.Vector4(0, 0, 0, 0) };
  const palms = { value: [new THREE.Vector4(0, 0, 0, 0), new THREE.Vector4(0, 0, 0, 0)] };
  const material = new THREE.MeshStandardMaterial({ color: tone, roughness: 0.3, metalness: 0 });
  material.customProgramCacheKey = () => "villi";
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, intestine.uniforms, imprint, {
      uEyeZ: eye,
      uPull: pullAt,
      uPalms: palms,
    });
    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        `#include <common>\n${INTESTINE_GLSL}\n${IMPRINT_HEAD}\nuniform float uEyeZ;\nuniform vec4 uPull;\nuniform vec4 uPalms[2];\nattribute vec4 iVillus;\nattribute float iShade;\nvarying float vTip;\nvarying float vShade;`,
      )
      .replace(
        "#include <beginnormal_vertex>",
        `#include <beginnormal_vertex>
        float zz = uEyeZ + (fract((iVillus.x - uEyeZ) / ${WINDOW.toFixed(2)} + 0.5) - 0.5) * ${WINDOW.toFixed(2)};
        float a = iVillus.y;
        vec2 dir = vec2(sin(a), cos(a));
        vec3 inward = vec3(-dir, 0.0);
        vec3 tang = vec3(cos(a), -sin(a), 0.0);
        vec3 along = vec3(0.0, 0.0, -1.0);
        float edge = 1.0 - smoothstep(${(WINDOW * 0.3).toFixed(2)}, ${(WINDOW * 0.5).toFixed(2)}, abs(zz - uEyeZ));
        float open = iopen(zz);
        float grown = smoothstep(${SMOOTH.toFixed(1)}, ${GROW.toFixed(1)}, uIStart - zz) * smoothstep(uIEnd + 0.01, uIEnd + 0.14, zz);
        float h = max(iVillus.z, 0.0) * edge * mix(0.85, 1.0, open) * grown;
        float t = position.y / ${FINGER.toFixed(3)};
        float lean = iVillus.w * 6.2832;
        float sway = 0.28 * sin(lean) + 0.24 * sin(uTime * 1.6 + lean * 0.35 + zz * 4.0 + a);
        float drift = 0.28 * cos(lean) + 0.3 * cos(uTime * 1.43 + lean * 0.35 + zz * 3.0);
        vec3 bend = (tang * sway + along * drift) * t * t;
        vec3 root = vec3(icenter(zz) + dir * ((${INTESTINE_RADIUS.toFixed(3)} - iplica(zz, a)) * open + ibreath(zz, a)), zz);
        root = imprintPush(root, vec3(dir, 0.0));
        vec3 laid = vec3(0.0);
        for (int i = 0; i < 2; i++) {
          vec3 under = root - uPalms[i].xyz;
          float pressed = uPalms[i].w * (1.0 - smoothstep(0.08, 0.13, length(under)));
          laid += (normalize(under - inward * dot(under, inward) + 1e-5) * 0.95 - inward * 0.95) * pressed;
        }
        bend += laid * t;
        vec3 axis = normalize(inward + laid);
        vec3 side = normalize(tang - axis * dot(tang, axis));
        vec3 depth = cross(side, axis);
        objectNormal = normalize(side * objectNormal.x + axis * objectNormal.y + depth * objectNormal.z);
        vTip = t;
        vShade = iShade;`,
      )
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
        vec3 toPull = uPull.xyz - root;
        bend += normalize(toPull + 1e-5) * uPull.w * t * t * exp(-dot(toPull, toPull) / 0.0025);
        transformed = root + (inward * t + bend) * h + (side * position.x + depth * position.z) * (0.3 + 0.7 * edge) * smoothstep(0.0, 0.25, grown);
        if (iVillus.z < 0.0 || grown <= 0.0) transformed = vec3(0.0);`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\nvarying float vTip;\nvarying float vShade;`)
      .replace(
        "#include <color_fragment>",
        "#include <color_fragment>\ndiffuseColor.rgb *= mix(vec3(0.22, 0.12, 0.12), vec3(1.05, 1.0, 0.95), smoothstep(0.0, 0.95, vTip)) * vShade;",
      );
  };
  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false;
  const coarse = new THREE.Mesh(distant, material);
  coarse.frustumCulled = false;
  mesh.add(coarse);
  const windowAt = (z: number): number =>
    eye.value + (((((z - eye.value) / WINDOW + 0.5) % 1) + 1) % 1) * WINDOW - WINDOW / 2;
  const state = { sortedAt: Number.NaN };
  const sort = (eyeZ: number): void => {
    state.sortedAt = eyeZ;
    const counts = [0, 0];
    for (const k of indices(0, rows * AROUND)) {
      const which = Math.abs(windowAt(data[k * 4] ?? 0) - eyeZ) < DETAIL ? 0 : 1;
      const into = sorted[which];
      const n = counts[which] ?? 0;
      if (!into) continue;
      const to = into.at.array;
      for (const c of indices(0, 4)) to[n * 4 + c] = data[k * 4 + c] ?? 0;
      into.tone.array[n] = shade[k] ?? 1;
      counts[which] = n + 1;
    }
    sorted.forEach(({ shape, at, tone }, i) => {
      const n = counts[i] ?? 0;
      shape.instanceCount = n;
      at.clearUpdateRanges();
      at.addUpdateRange(0, n * 4);
      at.needsUpdate = true;
      tone.clearUpdateRanges();
      tone.addUpdateRange(0, n);
      tone.needsUpdate = true;
    });
  };
  return {
    mesh,
    update(eyeZ) {
      eye.value = eyeZ - AHEAD;
      if (eye.value - WINDOW / 2 > intestine.start - SMOOTH) return;
      if (!(Math.abs(eyeZ - state.sortedAt) < RESORT)) sort(eyeZ);
    },
    pull(at, strength) {
      pullAt.value.set(at.x, at.y, at.z, strength);
    },
    press(hands) {
      for (const [i, palm] of palms.value.entries()) {
        const hand = hands[i];
        if (hand)
          palm.set(
            hand.at.x + hand.fingers.x * PALM_MIDDLE,
            hand.at.y + hand.fingers.y * PALM_MIDDLE,
            hand.at.z + hand.fingers.z * PALM_MIDDLE,
            1,
          );
        else palm.w = 0;
      }
    },
  };
}

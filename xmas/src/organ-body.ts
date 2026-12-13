import * as THREE from "three";
import { startPhysics } from "./core/physics";
import type { Crawl } from "./crawl";
import { createCrawl } from "./crawl";
import { createHuman, type Human } from "./human/human";
import type { FloorShape } from "./human/human-floor";
import {
  createImprint,
  IMPRINT_BODY,
  IMPRINT_HEAD,
  type Imprint,
  imprintUniforms,
} from "./human/human-imprint";
import { loadHuman } from "./human/human-model";
import { BLOOD, createMud } from "./human/human-mud";
import type { Swimming } from "./human/human-swim";
import { BODY_LAYER } from "./player-layer";
import type { Surface } from "./surface";
import type { FleshShader } from "./zones/flesh";

const EYE = 1.62;
const AGAINST_THE_EYE = 0.14;
const ELBOW = 0.3;

type Arms = readonly [Crawl, Crawl, Crawl, Crawl, Crawl, Crawl, Crawl, Crawl, Crawl];

export type Liquid = {
  readonly level: number;
  readonly absorb: THREE.Vector3;
  readonly murk?: THREE.Color;
  readonly swimming?: Swimming | null;
  readonly plunging?: boolean;
};
export const GASTRIC = new THREE.Vector3(5, 6, 15);
export const MURK = new THREE.Color(0x8a7430);
const CLEAR = new THREE.Color(0x000000);

const GIVE = 0.24;

export type SoftWalls = {
  readonly imprint: Imprint;
  readonly uniforms: Record<string, THREE.IUniform>;
  wrap(shader: FleshShader): FleshShader;
  mark(surface: Surface): Surface;
  give(surface: Surface | null): number;
};

export function softWalls(): SoftWalls {
  const imprint = createImprint();
  const uniforms = imprintUniforms(imprint, GIVE);
  const marked = new Set<Surface>();
  return {
    imprint,
    uniforms,
    wrap: (shader) => ({
      ...shader,
      uniforms: { ...shader.uniforms, ...uniforms },
      vertexHead: shader.vertexHead + IMPRINT_HEAD,
      vertexBody: shader.vertexBody + IMPRINT_BODY,
    }),
    mark(surface) {
      marked.add(surface);
      return surface;
    },
    give: (surface) => (surface && marked.has(surface) ? GIVE : 0),
  };
}

export type OrganBody = {
  readonly crawls: Arms;
  readonly human: Human;
  update(
    dt: number,
    eye: THREE.Camera,
    leading: Crawl | null,
    yaw: number,
    ground?: number | FloorShape,
    water?: Liquid,
  ): void;
};

export async function createOrganBody(
  scene: THREE.Scene,
  soft: SoftWalls,
  surfaces: readonly Surface[],
): Promise<OrganBody> {
  const [model] = await Promise.all([loadHuman(), startPhysics()]);
  const water = { value: -1e6 };
  const absorb = { value: GASTRIC.clone() };
  const murk = { value: new THREE.Color() };
  const blood = createMud(model, BLOOD);
  const human = createHuman(
    model,
    {
      name: "organs",
      compile: (shader) => {
        blood.compile(shader);
        shader.uniforms.uWater = water;
        shader.uniforms.uAbsorb = absorb;
        shader.uniforms.uMurk = murk;
        shader.vertexShader = shader.vertexShader
          .replace(
            "#include <common>",
            "#include <common>\nvarying float vHeight;\nvarying float vOutward;",
          )
          .replace(
            "#include <project_vertex>",
            "#include <project_vertex>\nvHeight = (modelMatrix * vec4(transformed, 1.0)).y;\nvOutward = abs(position.x);",
          );
        shader.fragmentShader = shader.fragmentShader
          .replace(
            "#include <common>",
            "#include <common>\nuniform float uWater;\nuniform vec3 uAbsorb;\nuniform vec3 uMurk;\nvarying float vHeight;\nvarying float vOutward;",
          )
          .replace(
            "#include <opaque_fragment>",
            `if (vOutward < ${ELBOW.toFixed(2)} && length(vViewPosition) < ${AGAINST_THE_EYE.toFixed(2)}) discard;
            vec3 sunk = exp(min(0.0, vHeight - uWater) * uAbsorb);
            float lampOn = dot(outgoingLight, vec3(1.0)) / max(0.2, dot(diffuseColor.rgb, vec3(1.0)));
            outgoingLight = outgoingLight * sunk + uMurk * lampOn * (1.0 - sunk.g);
            #include <opaque_fragment>`,
          );
      },
    },
    soft.imprint,
  );
  human.root.traverse((node) => {
    node.layers.set(BODY_LAYER);
    node.frustumCulled = false;
    node.castShadow = true;
  });
  scene.traverse((node) => {
    if (node instanceof THREE.Mesh) node.receiveShadow = true;
  });
  scene.add(human.root);
  const crawls: Arms = [
    createCrawl(),
    createCrawl(),
    createCrawl(),
    createCrawl(),
    createCrawl(),
    createCrawl(),
    createCrawl(),
    createCrawl(),
    createCrawl(),
  ];
  const wallOf = new Map(crawls.map((crawl, i) => [crawl, surfaces[i] ?? null]));
  return {
    crawls,
    human,
    update(dt, eye, leading, yaw, under, level) {
      human.root.position.set(0, 0, 0);
      water.value = level?.level ?? -1e6;
      if (level) absorb.value.copy(level.absorb);
      murk.value.copy(level?.murk ?? CLEAR);
      const at = eye.position;
      const lying = leading?.active === true;
      const held = lying || level?.swimming;
      const wall = held && leading && !level?.plunging ? (wallOf.get(leading) ?? null) : null;
      human.update(dt, {
        eye: at,
        ground: typeof under === "function" ? under(at.x, at.z) : (under ?? at.y - EYE),
        floor: typeof under === "function" ? under : undefined,
        heading: yaw + Math.PI,
        yaw: eye.rotation.y + Math.PI,
        pitch: eye.rotation.x,
        surface: wall,
        soft: soft.give(wall),
        squeezing: !wall?.rigid,
        lying,
        swimming: level?.swimming,
        falling: level?.plunging,
      });
      blood.update(dt, true, human.ragdoll);
      eye.position.copy(human.eye);
    },
  };
}

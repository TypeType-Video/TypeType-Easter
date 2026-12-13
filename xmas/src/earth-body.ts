import * as THREE from "three";
import { startPhysics } from "./core/physics";
import { breathe } from "./core/slices";
import { createHuman, type Human } from "./human/human";
import { loadHuman } from "./human/human-model";
import { createMud } from "./human/human-mud";
import { follow, solidify } from "./human/human-solids";
import type { Gap } from "./human/human-stance";
import { BODY_LAYER } from "./player-layer";
import { createSteps } from "./print-steps";
import { createPrints } from "./prints";
import { injectSky } from "./sky-light";
import type { Surface } from "./surface";

export type EarthBody = {
  readonly human: Human;
  readonly reach: readonly THREE.Vector3[];
  solid(meshes: readonly THREE.Mesh[], moving: readonly THREE.Object3D[]): Promise<void>;
  bare(meshes: readonly THREE.Mesh[]): void;
  update(
    dt: number,
    eye: THREE.Camera,
    ground: number,
    heading: number,
    burrow: Surface | null,
    lowered: boolean,
    steady: boolean,
    gap: Gap | null,
  ): void;
  render(renderer: THREE.WebGLRenderer, scene: THREE.Scene, over: boolean): void;
};

const BODY_SHARE = 0.45;

const LYING = 0.9;
const HANDOVER = 1;

export async function createEarthBody(
  scene: THREE.Scene,
  eye: THREE.Camera,
  floor: (z: number) => number,
): Promise<EarthBody> {
  const [model] = await Promise.all([loadHuman(), startPhysics()]);
  const mud = createMud(model);
  const human = createHuman(model, {
    name: "earth",
    compile: (shader) => {
      injectSky(shader);
      mud.compile(shader);
    },
  });
  human.root.traverse((node) => {
    node.frustumCulled = false;
    node.layers.set(BODY_LAYER);
  });
  const state = { held: 1 };
  const headlamp = eye.children.find((child) => child instanceof THREE.SpotLight);
  const bodyLamp = new THREE.SpotLight(0xdbe4f5, 0, 12, 0.72, 0.95, 1);
  bodyLamp.layers.set(BODY_LAYER);
  if (headlamp) {
    bodyLamp.position.copy(headlamp.position);
    bodyLamp.target.position.copy(headlamp.target.position);
  }
  eye.add(bodyLamp, bodyLamp.target);
  scene.add(human.root);
  const shape = (_x: number, z: number): number => floor(z);
  const prints = createPrints(scene);
  const clean: THREE.Box3[] = [];
  const steps = createSteps(human, prints, (at) => !clean.some((box) => box.containsPoint(at)));
  const followers: (() => void)[] = [];
  const wanted = new THREE.Vector3();
  return {
    human,
    reach: human.palms.map((palm) => palm.at),
    async solid(meshes, moving) {
      for (const mesh of meshes) {
        await breathe();
        solidify(human.ragdoll.world, [mesh]);
      }
      for (const object of moving) followers.push(follow(human.ragdoll.world, object));
    },
    bare(meshes) {
      for (const mesh of meshes)
        clean.push(
          new THREE.Box3().setFromObject(mesh).expandByVector(new THREE.Vector3(0.02, 0.1, 0.02)),
        );
    },
    update(dt, eye, ground, heading, burrow, lowered, steady, gap) {
      wanted.copy(eye.position);
      for (const move of followers) move();
      const lying = burrow !== null && eye.position.y - ground < LYING;
      human.update(dt, {
        eye: eye.position,
        ground,
        floor: lowered ? undefined : shape,
        heading: Math.PI - heading,
        yaw: eye.rotation.y + Math.PI,
        pitch: eye.rotation.x,
        surface: burrow,
        soft: 0,
        squeezing: false,
        lying,
        falling: lowered,
        gap,
      });
      state.held = steady ? 0 : Math.min(1, state.held + dt / HANDOVER);
      const k = state.held * state.held * (3 - 2 * state.held);
      eye.position.lerpVectors(wanted, human.eye, k);
      steps.update();
      prints.update(dt);
      mud.update(dt, burrow !== null, human.ragdoll);
    },
    render(renderer, scene, over) {
      bodyLamp.intensity = (headlamp?.intensity ?? 0) * BODY_SHARE;
      if (headlamp instanceof THREE.SpotLight) bodyLamp.angle = headlamp.angle;
      const clears = renderer.autoClear;
      const background = scene.background;
      eye.layers.set(0);
      if (over) {
        renderer.autoClear = false;
        scene.background = null;
        renderer.clearDepth();
      }
      renderer.render(scene, eye);
      renderer.autoClear = false;
      scene.background = null;
      eye.layers.set(BODY_LAYER);
      renderer.render(scene, eye);
      renderer.autoClear = clears;
      scene.background = background;
      eye.layers.set(0);
    },
  };
}

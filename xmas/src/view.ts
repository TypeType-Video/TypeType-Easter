import * as THREE from "three";
import { prepare } from "./core/prepare";
import { inTurn } from "./core/slices";
import type { Deep } from "./juice/deep";
import { BODY_LAYER } from "./player-layer";
import { BODY_FOV } from "./sill";

const NEAR = 0.02;
const FAR = 60;
const LAMP_AT = new THREE.Vector3(0.02, 0.07, -0.02);
const LAMP_AIM = new THREE.Vector3(0.02, -0.25, -1);
const LAMP_REACH = 9;
const SHADOW_MAP = 1024;
const ARMS_SHARE = 0.45;
const WIDENS = 5;
const NARROWS = 16;

export type Act = { readonly wet: boolean; away(): readonly THREE.Object3D[] };

export type View = {
  readonly eye: THREE.PerspectiveCamera;
  light(intensity: number, dt: number, arms?: number): void;
  fog(density: number, dt: number): void;
  widen(by: number): void;
  dive(deep: Deep, sunk: boolean): void;
  compile(acts: readonly Act[]): Promise<void>;
  render(): void;
  glimpse(from: THREE.PerspectiveCamera): void;
};

export function createView(renderer: THREE.WebGLRenderer, scene: THREE.Scene): View {
  const aspect = window.innerWidth / window.innerHeight;
  const eye = new THREE.PerspectiveCamera(BODY_FOV, aspect, NEAR, FAR);
  eye.rotation.order = "YXZ";
  const world = new THREE.PerspectiveCamera(BODY_FOV, aspect, NEAR, FAR);
  scene.add(eye, world);
  const spot = (): THREE.SpotLight => new THREE.SpotLight(0xdbe4f5, 3.2, LAMP_REACH, 1.05, 1, 2);
  const lamp = spot();
  lamp.position.copy(LAMP_AT);
  lamp.target.position.copy(LAMP_AIM);
  world.add(lamp, lamp.target);
  renderer.shadowMap.enabled = true;
  lamp.castShadow = true;
  lamp.shadow.camera.layers.set(BODY_LAYER);
  lamp.shadow.mapSize.set(SHADOW_MAP, SHADOW_MAP);
  lamp.shadow.bias = -0.0005;
  const armsLamp = spot();
  armsLamp.position.copy(LAMP_AT);
  armsLamp.target.position.copy(LAMP_AIM);
  armsLamp.layers.set(BODY_LAYER);
  armsLamp.decay = 1;
  eye.add(armsLamp, armsLamp.target);
  const fog = scene.fog instanceof THREE.FogExp2 ? scene.fog : null;
  const state = { intensity: 3.2, armsGain: 1, density: fog?.density ?? 0 };
  const bath: { deep: Deep | null; sunk: boolean } = { deep: null, sunk: false };
  addEventListener("resize", () => {
    for (const camera of [eye, world]) {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
    }
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  return {
    eye,
    light(target, dt, arms = 1) {
      state.armsGain += (arms - state.armsGain) * (1 - Math.exp(-5 * dt));
      const pace = target < state.intensity ? NARROWS : WIDENS;
      state.intensity += (target - state.intensity) * (1 - Math.exp(-pace * dt));
    },
    fog(target, dt) {
      state.density += (target - state.density) * (1 - Math.exp(-2 * dt));
    },
    widen(by) {
      if (Math.abs(eye.fov - BODY_FOV - by) < 0.02) return;
      for (const camera of [eye, world]) {
        camera.fov = BODY_FOV + by;
        camera.updateProjectionMatrix();
      }
    },
    dive(deep, sunk) {
      Object.assign(bath, { deep, sunk });
    },
    async compile(acts) {
      const { deep } = bath;
      deep?.fit(renderer);
      await inTurn(acts, async ({ wet, away }) => {
        const targets = wet && deep ? [null, deep.target] : [null];
        const shots = targets.flatMap((target) => [
          { camera: world, target },
          { camera: eye, target, layer: BODY_LAYER },
        ]);
        await prepare(renderer, scene, shots, { away: away() });
      });
      await deep?.compile(renderer);
    },
    glimpse(from) {
      world.position.copy(eye.position);
      world.quaternion.copy(eye.quaternion);
      world.fov = from.fov;
      world.updateProjectionMatrix();
      lamp.intensity = state.intensity;
      if (fog) fog.density = state.density;
      renderer.render(scene, world);
      world.fov = eye.fov;
      world.updateProjectionMatrix();
    },
    render() {
      eye.updateMatrixWorld();
      world.position.copy(eye.position);
      world.quaternion.copy(eye.quaternion);
      lamp.intensity = state.intensity;
      armsLamp.intensity = state.intensity * state.armsGain * ARMS_SHARE;
      if (fog) fog.density = state.density;
      const deep = bath.sunk ? bath.deep : null;
      if (deep) {
        deep.fit(renderer);
        renderer.setRenderTarget(deep.target);
      }
      renderer.render(scene, world);
      renderer.autoClear = false;
      const background = scene.background;
      scene.background = null;
      eye.layers.set(BODY_LAYER);
      renderer.render(scene, eye);
      eye.layers.set(0);
      scene.background = background;
      renderer.autoClear = true;
      if (deep) {
        renderer.setRenderTarget(null);
        deep.draw(renderer, eye, state.intensity);
      }
    },
  };
}

import * as THREE from "three";
import { type Drawn, drawn, glassy, shown, under } from "./drawn";

const BEHIND = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType });

export type Shot = {
  readonly camera: THREE.Camera;
  readonly target: THREE.WebGLRenderTarget | null;
  readonly layer?: number;
};

export function aim(renderer: THREE.WebGLRenderer, shot: Shot, work: () => void): void {
  const mask = shot.camera.layers.mask;
  if (shot.layer !== undefined) shot.camera.layers.set(shot.layer);
  renderer.setRenderTarget(shot.target);
  if (!shot.target) {
    renderer.setScissor(0, 0, 1, 1);
    renderer.setScissorTest(true);
  }
  work();
  renderer.setScissorTest(false);
  renderer.setRenderTarget(null);
  shot.camera.layers.mask = mask;
}

export type Stage = {
  readonly parts: readonly Drawn[];
  readonly lights: readonly THREE.Object3D[];
  readonly asleep: boolean;
  show(on: ReadonlySet<Drawn>, awake: boolean, work: () => void): void;
};

export type Cast = { readonly joining?: THREE.Object3D; readonly away?: readonly THREE.Object3D[] };

export function stageOf(scene: THREE.Scene, { joining, away = [] }: Cast): Stage {
  const nodes: THREE.Object3D[] = [];
  if (joining) joining.visible = true;
  scene.traverse((node) => nodes.push(node));
  const lights = nodes.filter((node) => node instanceof THREE.Light);
  const asleep = new Set<THREE.Object3D>(lights.filter((light) => !shown(light)));
  if (joining) joining.visible = false;
  return {
    parts: nodes.filter(drawn).filter((node) => !under(node, away)),
    lights,
    asleep: lights.some((light) => asleep.has(light) && !under(light, away)),
    show(on, awake, work) {
      const kept = nodes.map((node) => {
        const was = [node, node.visible, node.frustumCulled, node.layers.mask] as const;
        node.visible = (awake && !under(node, away)) || !asleep.has(node);
        node.frustumCulled = false;
        if (drawn(node) && !on.has(node)) node.layers.mask = 0;
        return was;
      });
      work();
      for (const [node, visible, culled, mask] of kept) {
        node.visible = visible;
        node.frustumCulled = culled;
        node.layers.mask = mask;
      }
    },
  };
}

export type Each = (
  on: ReadonlySet<Drawn>,
  views: readonly Shot[],
  work: (shot: Shot) => void,
) => void;

export function eachShot(renderer: THREE.WebGLRenderer, stage: Stage): Each {
  const turns = stage.asleep ? [true, false] : [false];
  return (on, views, work) => {
    for (const awake of turns)
      stage.show(on, awake, () => {
        for (const shot of views) aim(renderer, shot, () => work(shot));
      });
  };
}

export function throughGlass(stage: Stage, shots: readonly Shot[]): Shot[] {
  if (!stage.parts.some(glassy)) return [];
  return shots.filter(({ target }) => !target).map((shot) => ({ ...shot, target: BEHIND }));
}

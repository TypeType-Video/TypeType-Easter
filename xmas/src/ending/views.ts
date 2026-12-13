import * as THREE from "three";
import { prepare } from "../core/prepare";
import { parkScenes } from "../core/residency";
import { inTurn, rushed } from "../core/slices";

type Seen = { readonly scene: THREE.Scene; readonly camera: THREE.Camera };

export type Views = {
  early(view: Seen): void;
  done(all: readonly Seen[]): Promise<void>;
};

export function createViews(renderer: THREE.WebGLRenderer): Views {
  const pixel = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
  const begun = new Map<THREE.Scene, Promise<void>>();
  const stage = async ({ scene, camera }: Seen): Promise<void> => {
    await prepare(renderer, scene, [{ camera, target: pixel }]);
    parkScenes([scene]);
  };
  return {
    early(view) {
      if (rushed()) begun.set(view.scene, stage(view));
    },
    async done(all) {
      await inTurn(all, (view) => begun.get(view.scene) ?? stage(view));
      pixel.dispose();
    },
  };
}

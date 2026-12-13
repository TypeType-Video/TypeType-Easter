import type * as THREE from "three";
import { createRelease } from "../core/release";

type Spent = { readonly scene: THREE.Scene; free(): void };

export type Releaser = { upTo(count: number): void };

export function createReleaser(trials: readonly Spent[], always: readonly THREE.Scene[]): Releaser {
  const release = createRelease();
  const state = { released: 0 };
  return {
    upTo(count) {
      if (release.busy) {
        release.step();
        return;
      }
      const done = trials[state.released];
      if (!done || state.released >= count) return;
      state.released += 1;
      const keep = [...trials.slice(state.released).map((trial) => trial.scene), ...always];
      release.drop([done.scene], keep, () => done.free());
    },
  };
}

import * as THREE from "three";
import { forgetGeometry, forgetTexture } from "./forget";
import { materialTextures } from "./material-textures";

type Resources = {
  readonly geometries: Set<THREE.BufferGeometry>;
  readonly materials: Set<THREE.Material>;
  readonly textures: Set<THREE.Texture>;
  readonly skeletons: Set<THREE.Skeleton>;
};

type Disposable = { dispose(): void };

export type Release = {
  readonly busy: boolean;
  drop(done: readonly THREE.Object3D[], keep: readonly THREE.Object3D[], free?: () => void): void;
  step(): void;
};

const SPARE = 1.5;

function resources(): Resources {
  return { geometries: new Set(), materials: new Set(), textures: new Set(), skeletons: new Set() };
}

function addMaterial(material: THREE.Material, into: Resources): void {
  into.materials.add(material);
  for (const texture of materialTextures(material)) into.textures.add(texture);
}

function gather(root: THREE.Object3D, into: Resources): void {
  if (root instanceof THREE.Scene) {
    if (root.background instanceof THREE.Texture) into.textures.add(root.background);
    if (root.environment) into.textures.add(root.environment);
  }
  root.traverse((node) => {
    if (node instanceof THREE.SkinnedMesh) into.skeletons.add(node.skeleton);
    if (node instanceof THREE.Sprite) addMaterial(node.material, into);
    if (!(node instanceof THREE.Mesh || node instanceof THREE.Line || node instanceof THREE.Points))
      return;
    into.geometries.add(node.geometry);
    const materials: readonly THREE.Material[] = Array.isArray(node.material)
      ? node.material
      : [node.material];
    for (const material of materials) addMaterial(material, into);
  });
}

function unshared<T>(spent: ReadonlySet<T>, kept: ReadonlySet<T>): T[] {
  return [...spent].filter((item) => !kept.has(item));
}

export function createRelease(): Release {
  const queue: Disposable[] = [];
  const state = { head: 0 };
  return {
    get busy() {
      return state.head < queue.length;
    },
    drop(done, keep, free) {
      const kept = resources();
      for (const root of keep) gather(root, kept);
      const spent = resources();
      for (const root of done) gather(root, spent);
      queue.push(
        ...unshared(spent.geometries, kept.geometries).map((geometry) => ({
          dispose: () => forgetGeometry(geometry),
        })),
        ...unshared(spent.materials, kept.materials),
        ...unshared(spent.textures, kept.textures).map((texture) => ({
          dispose: () => forgetTexture(texture),
        })),
        ...unshared(spent.skeletons, kept.skeletons),
      );
      for (const root of done)
        root.traverse((node) => {
          if (node instanceof THREE.InstancedMesh || node instanceof THREE.Light) queue.push(node);
        });
      queue.push({
        dispose: () => {
          for (const root of done) root.clear();
          free?.();
        },
      });
    },
    step() {
      if (state.head >= queue.length) return;
      const until = performance.now() + SPARE;
      while (state.head < queue.length && performance.now() < until) {
        queue[state.head]?.dispose();
        state.head += 1;
      }
      if (state.head < queue.length) return;
      queue.length = 0;
      state.head = 0;
    },
  };
}

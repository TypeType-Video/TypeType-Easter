import * as THREE from "three";
import { materialTextures } from "./material-textures";
import { emptyTexture, fillTexture, isStreamed, needsFill, settleTexture } from "./streamed";
import { createStrips } from "./upload-strips";

const BUDGET = 3;
const BYTES = 1 << 20;

export type Residency = {
  want(near: readonly THREE.Object3D[], far: readonly THREE.Object3D[]): void;
  step(): void;
};

function texturesOf(roots: readonly THREE.Object3D[]): Set<THREE.Texture> {
  const found = new Set<THREE.Texture>();
  for (const root of roots) {
    if (root instanceof THREE.Scene)
      for (const texture of [root.background, root.environment])
        if (texture instanceof THREE.Texture && !texture.isRenderTargetTexture) found.add(texture);
    root.traverse((node) => {
      if (!(node instanceof THREE.Mesh || node instanceof THREE.Sprite)) return;
      for (const material of [node.material].flat())
        for (const texture of materialTextures(material))
          if (!texture.isRenderTargetTexture && (texture.image || isStreamed(texture)))
            found.add(texture);
    });
  }
  return found;
}

function dropShadows(roots: readonly THREE.Object3D[]): void {
  for (const root of roots)
    root.traverse((node) => {
      const shadow =
        node instanceof THREE.DirectionalLight ||
        node instanceof THREE.SpotLight ||
        node instanceof THREE.PointLight
          ? node.shadow
          : null;
      if (!shadow?.map || node.userData.keepShadow === true) return;
      shadow.map.dispose();
      shadow.map = null;
    });
}

export function parkScenes(roots: readonly THREE.Object3D[]): void {
  for (const texture of texturesOf(roots)) texture.dispose();
  dropShadows(roots);
}

function bytesOf(texture: THREE.Texture): number {
  const image: unknown = texture.image;
  if (typeof image !== "object" || image === null) return 0;
  const width = "width" in image && typeof image.width === "number" ? image.width : 0;
  const height = "height" in image && typeof image.height === "number" ? image.height : 0;
  return width * height * 4;
}

function same(a: readonly THREE.Object3D[], b: readonly THREE.Object3D[]): boolean {
  return a.length === b.length && a.every((root, index) => root === b[index]);
}

export function createResidency(renderer: THREE.WebGLRenderer): Residency {
  const state: {
    near: readonly THREE.Object3D[];
    kept: ReadonlySet<THREE.Texture>;
    shown: ReadonlySet<THREE.Texture>;
    queue: THREE.Texture[];
    fills: THREE.Texture[];
    filling: boolean;
    calm: number;
  } = {
    near: [],
    kept: new Set(),
    shown: new Set(),
    queue: [],
    fills: [],
    filling: false,
    calm: 0,
  };
  const strips = createStrips(renderer);
  const arrive = (texture: THREE.Texture, filled: boolean): void => {
    if (!filled) return;
    if (state.kept.has(texture)) state.queue.push(texture);
    else emptyTexture(texture);
  };
  const pump = (): void => {
    if (state.filling) return;
    const texture = state.fills.find((t) => state.kept.has(t) && needsFill(t));
    state.fills = state.fills.filter((t) => t !== texture && state.kept.has(t) && needsFill(t));
    if (!texture) return;
    state.filling = true;
    void fillTexture(texture).then((filled) => {
      state.filling = false;
      arrive(texture, filled);
      pump();
    });
  };
  return {
    want(near, far) {
      if (same(near, state.near)) return;
      state.near = near;
      state.calm = performance.now() + 1200;
      while (strips.busy()) strips.next();
      state.kept = texturesOf(near);
      state.shown = texturesOf(near.slice(0, 1));
      dropShadows(far.filter((root) => !near.includes(root)));
      for (const texture of texturesOf(far)) {
        if (state.kept.has(texture)) continue;
        texture.dispose();
        emptyTexture(texture);
      }
      state.queue = [...state.kept].filter((texture) => texture.image);
      state.fills = [...state.kept].filter(needsFill);
      pump();
    },
    step() {
      const since = performance.now();
      if (since < state.calm) return;
      const sent = { bytes: 0 };
      while (performance.now() - since < BUDGET && sent.bytes < BYTES) {
        if (strips.busy()) {
          sent.bytes += strips.next();
          continue;
        }
        const texture = state.queue.pop();
        if (!texture) return;
        if (state.shown.has(texture)) {
          sent.bytes += bytesOf(texture);
          renderer.initTexture(texture);
          settleTexture(texture);
        } else strips.start(texture);
      }
    },
  };
}

import * as THREE from "three";
import type { GLTF } from "three/addons/loaders/GLTFLoader.js";

type GltfJson = {
  readonly textures?: readonly { readonly source?: number }[];
  readonly images?: readonly { readonly uri?: string }[];
};

type Origin = { readonly url: string; loading: boolean; resident: boolean };

const origins = new WeakMap<THREE.Texture, Origin>();

export function adoptGltfTextures(gltf: GLTF, url: string): void {
  const base = new URL(THREE.LoaderUtils.extractUrlBase(url), location.href);
  const json: GltfJson = gltf.parser.json;
  for (const [owner, at] of gltf.parser.associations) {
    if (!(owner instanceof THREE.Texture) || at.textures === undefined) continue;
    const source = json.textures?.[at.textures]?.source;
    const uri = source === undefined ? undefined : json.images?.[source]?.uri;
    if (uri === undefined || uri.startsWith("data:")) continue;
    origins.set(owner, { url: new URL(uri, base).href, loading: false, resident: false });
  }
}

export function isStreamed(texture: THREE.Texture): boolean {
  return origins.has(texture);
}

export function needsFill(texture: THREE.Texture): boolean {
  const origin = origins.get(texture);
  return origin !== undefined && !origin.resident && !origin.loading && !texture.image;
}

export async function fillTexture(texture: THREE.Texture): Promise<boolean> {
  const origin = origins.get(texture);
  if (!origin || !needsFill(texture)) return false;
  origin.loading = true;
  try {
    const response = await fetch(origin.url);
    if (!response.ok) throw new Error(`${origin.url} answered ${response.status}`);
    texture.image = await createImageBitmap(await response.blob(), {
      imageOrientation: texture.flipY ? "flipY" : "from-image",
      premultiplyAlpha: texture.premultiplyAlpha ? "premultiply" : "none",
      colorSpaceConversion: texture.colorSpace === THREE.SRGBColorSpace ? "default" : "none",
    });
    texture.needsUpdate = true;
    return true;
  } catch (error) {
    console.warn("A texture could not be streamed in:", error);
    return false;
  } finally {
    origin.loading = false;
  }
}

function forget(texture: THREE.Texture): void {
  const image: unknown = texture.image;
  if (image instanceof ImageBitmap) image.close();
  texture.image = null;
}

export function settleTexture(texture: THREE.Texture): void {
  const origin = origins.get(texture);
  if (!origin || !texture.image) return;
  origin.resident = true;
  forget(texture);
}

export function emptyTexture(texture: THREE.Texture): void {
  const origin = origins.get(texture);
  if (!origin) return;
  origin.resident = false;
  forget(texture);
}

import * as THREE from "three";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { type GLTF, GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { indices } from "./range";
import { adoptGltfTextures } from "./streamed";

const PACKED = ["position", "normal", "uv", "skinWeight"] as const;

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const loaded = new Map<string, Promise<GLTF>>();

function unpack(geometry: THREE.BufferGeometry): void {
  for (const name of PACKED) {
    const packed = geometry.getAttribute(name);
    if (!packed || (packed.array instanceof Float32Array && !("data" in packed))) continue;
    const values = new Float32Array(packed.count * packed.itemSize);
    for (const i of indices(0, packed.count))
      for (const k of indices(0, packed.itemSize))
        values[i * packed.itemSize + k] = packed.getComponent(i, k);
    geometry.setAttribute(name, new THREE.BufferAttribute(values, packed.itemSize));
  }
}

async function load(url: string): Promise<GLTF> {
  const gltf = await loader.loadAsync(url);
  gltf.scene.traverse((node) => {
    if (node instanceof THREE.Mesh) unpack(node.geometry);
  });
  adoptGltfTextures(gltf, url);
  return gltf;
}

export function loadGltf(url: string): Promise<GLTF> {
  const known = loaded.get(url);
  if (known) return known;
  const gltf = load(url);
  loaded.set(url, gltf);
  gltf.catch(() => loaded.delete(url));
  return gltf;
}

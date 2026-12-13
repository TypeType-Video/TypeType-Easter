import * as THREE from "three";

export function lightEveryLayer(scene: THREE.Scene): () => void {
  const kept = new Map<THREE.Light, number>();
  scene.traverse((node) => {
    if (node instanceof THREE.Light) kept.set(node, node.layers.mask);
  });
  for (const light of kept.keys()) light.layers.enableAll();
  return () => {
    for (const [light, mask] of kept) light.layers.mask = mask;
  };
}

export function onLayer(root: THREE.Object3D, layer: number): void {
  root.traverse((node) => {
    if (!(node instanceof THREE.Light)) node.layers.set(layer);
  });
}

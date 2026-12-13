import * as THREE from "three";

export function pick<T>(list: readonly T[], index: number): T {
  const found = list[index];
  if (found === undefined) throw new Error(`nothing at ${index}`);
  return found;
}

export function shaderOf(mesh: THREE.Mesh): THREE.ShaderMaterial {
  if (mesh.material instanceof THREE.ShaderMaterial) return mesh.material;
  throw new Error("expected a shader material");
}

export function slot(): { value: THREE.Texture | null } {
  return { value: null };
}

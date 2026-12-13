import * as THREE from "three";

export function hideTextures(material: THREE.Material, textures: readonly THREE.Texture[]): void {
  material.userData.textures = textures;
}

export function materialTextures(material: THREE.Material): THREE.Texture[] {
  const found = Object.values(material).filter((value) => value instanceof THREE.Texture);
  if (material instanceof THREE.ShaderMaterial)
    for (const uniform of Object.values(material.uniforms))
      if (uniform.value instanceof THREE.Texture) found.push(uniform.value);
  const hidden: unknown = material.userData.textures;
  if (Array.isArray(hidden))
    for (const value of hidden) if (value instanceof THREE.Texture) found.push(value);
  return found;
}

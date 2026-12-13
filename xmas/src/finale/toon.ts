import * as THREE from "three";

const STEPS = [40, 120, 200, 255];

function steps(): THREE.DataTexture {
  const data = new Uint8Array(STEPS.length * 4);
  STEPS.forEach((v, i) => {
    data.set([v, v, v, 255], i * 4);
  });
  const texture = new THREE.DataTexture(data, STEPS.length, 1, THREE.RGBAFormat);
  texture.minFilter = THREE.NearestFilter;
  texture.magFilter = THREE.NearestFilter;
  texture.generateMipmaps = false;
  texture.needsUpdate = true;
  return texture;
}

const shared = { gradient: steps() };

export function toonGradient(): THREE.DataTexture {
  return shared.gradient;
}

function toonOf(m: THREE.Material, made: Map<THREE.Material, THREE.Material>): THREE.Material {
  const known = made.get(m);
  if (known) return known;
  if (!(m instanceof THREE.MeshStandardMaterial) || m.userData.keep === true) return m;
  const toon = new THREE.MeshToonMaterial({
    name: m.name,
    color: m.color,
    map: m.map,
    alphaMap: m.alphaMap,
    emissive: m.emissive,
    emissiveMap: m.emissiveMap,
    emissiveIntensity: m.emissiveIntensity,
    transparent: m.transparent,
    opacity: m.opacity,
    alphaTest: m.alphaTest,
    side: m.side,
    vertexColors: m.vertexColors,
    forceSinglePass: m.forceSinglePass,
    depthWrite: m.depthWrite,
    gradientMap: shared.gradient,
  });
  toon.userData = m.userData;
  made.set(m, toon);
  return toon;
}

export function toonify(root: THREE.Object3D): void {
  const made = new Map<THREE.Material, THREE.Material>();
  root.traverse((node) => {
    if (!(node instanceof THREE.Mesh)) return;
    node.material = Array.isArray(node.material)
      ? node.material.map((m) => toonOf(m, made))
      : toonOf(node.material, made);
  });
}

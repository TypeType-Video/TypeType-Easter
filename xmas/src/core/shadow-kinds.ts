import * as THREE from "three";
import { type Drawn, kindOf } from "./drawn";

const SIDES = {
  [THREE.FrontSide]: THREE.BackSide,
  [THREE.BackSide]: THREE.FrontSide,
  [THREE.DoubleSide]: THREE.DoubleSide,
} as const;

class OnlyLights extends THREE.Scene {
  constructor(private readonly lit: THREE.Scene) {
    super();
  }
  override traverseVisible(visit: (node: THREE.Object3D) => void): void {
    this.lit.traverseVisible((node) => {
      if (node instanceof THREE.Light) visit(node);
    });
  }
}

function textureOf(material: THREE.Material, name: "map" | "alphaMap"): THREE.Texture | null {
  const texture: unknown = Reflect.get(material, name);
  return texture instanceof THREE.Texture ? texture : null;
}

function cast(depth: THREE.Material, material: THREE.Material): THREE.Material {
  return Object.assign(depth, {
    side: material.shadowSide ?? SIDES[material.side],
    alphaTest: material.alphaToCoverage ? 0.5 : material.alphaTest,
    map: textureOf(material, "map"),
    alphaMap: textureOf(material, "alphaMap"),
    clipShadows: material.clipShadows,
    clippingPlanes: material.clippingPlanes,
    clipIntersection: material.clipIntersection,
  });
}

function casterOf(part: THREE.Mesh, far: boolean): THREE.Mesh[] {
  const [material] = [part.material].flat();
  if (!material) return [];
  const own = far ? part.customDistanceMaterial : part.customDepthMaterial;
  const plain = far ? new THREE.MeshDistanceMaterial() : new THREE.MeshDepthMaterial();
  const caster = part.clone(false);
  caster.material = cast(own ?? plain, material);
  return [caster];
}

export function castersOf(parts: readonly Drawn[], lights: readonly THREE.Object3D[]): THREE.Group {
  const casting = lights.filter((light) => light.castShadow);
  const ways = [...new Set(casting.map((light) => light instanceof THREE.PointLight))];
  const kinds = new Map<string, THREE.Mesh>();
  for (const part of parts)
    if (part instanceof THREE.Mesh && part.castShadow) kinds.set(kindOf(part), part);
  const group = new THREE.Group();
  for (const part of kinds.values())
    for (const far of ways) for (const caster of casterOf(part, far)) group.add(caster);
  return group;
}

const SHADOW = new THREE.WebGLRenderTarget(1, 1);

export function compileCasters(
  renderer: THREE.WebGLRenderer,
  casters: THREE.Group,
  scene: THREE.Scene,
  camera: THREE.Camera,
): void {
  if (!renderer.shadowMap.enabled || casters.children.length === 0) return;
  const target = renderer.getRenderTarget();
  renderer.setRenderTarget(SHADOW);
  renderer.compile(casters, camera, new OnlyLights(scene));
  renderer.setRenderTarget(target);
}

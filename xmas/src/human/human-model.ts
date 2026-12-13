import * as THREE from "three";
import { clone } from "three/addons/utils/SkeletonUtils.js";
import { asset } from "../core/asset";
import { loadGltf } from "../core/gltf-cache";
import { shareSkeletons } from "../core/share-skeletons";
import { fitShoes } from "./human-fit";
import { FINGERS, FOLLOWS } from "./human-follows";
import { carry, measure, neutralize } from "./human-measure";
import type { Segment, SegmentName } from "./human-segments";

export type Piece = {
  readonly segment: Segment;
  readonly centre: THREE.Vector3;
  readonly a: THREE.Vector3;
  readonly b: THREE.Vector3;
  readonly radius: number;
  readonly joint: THREE.Vector3;
};

export type HumanModel = {
  readonly scene: THREE.Object3D;
  readonly meshes: readonly THREE.SkinnedMesh[];
  readonly bones: ReadonlyMap<string, THREE.Bone>;
  readonly pieces: ReadonlyMap<SegmentName, Piece>;
  readonly neutral: ReadonlyMap<string, THREE.Quaternion>;
  readonly rootOffset: THREE.Vector3;
};

const fitted = new Map<string, Promise<THREE.Object3D>>();

function skinned(root: THREE.Object3D): THREE.SkinnedMesh[] {
  return root
    .getObjectsByProperty("isSkinnedMesh", true)
    .filter((o): o is THREE.SkinnedMesh => o instanceof THREE.SkinnedMesh);
}

async function fit(url: string): Promise<THREE.Object3D> {
  const scene = clone((await loadGltf(url)).scene);
  const meshes = skinned(scene);
  for (const mesh of meshes) mesh.geometry = mesh.geometry.clone();
  fitShoes(meshes);
  return scene;
}

function fittedScene(url: string): Promise<THREE.Object3D> {
  const known = fitted.get(url);
  if (known) return known;
  const made = fit(url);
  fitted.set(url, made);
  return made;
}

export async function loadHuman(url = asset("human/human.glb")): Promise<HumanModel> {
  const scene = clone(await fittedScene(url));
  scene.traverse((node) => {
    if (node instanceof THREE.Mesh)
      node.material = Array.isArray(node.material)
        ? node.material.map((m) => m.clone())
        : node.material.clone();
  });
  const meshes = skinned(scene);
  shareSkeletons(meshes);
  const first = meshes[0];
  if (!first) throw new Error("human mesh missing");
  const bones = new Map(first.skeleton.bones.map((b) => [b.name, b]));
  const bone = (name: string): THREE.Bone => {
    const found = bones.get(name);
    if (!found) throw new Error(`human bone ${name} missing`);
    return found;
  };
  scene.updateMatrixWorld(true);
  const pieces = measure(meshes, bone);
  neutralize(bone);
  scene.updateMatrixWorld(true);
  const moved = new Map<SegmentName, Piece>();
  for (const [name, piece] of pieces) moved.set(name, carry(piece, bone));
  const neutral = new Map<string, THREE.Quaternion>();
  for (const f of [...FOLLOWS, ...FINGERS])
    neutral.set(f.bone, bone(f.bone).getWorldQuaternion(new THREE.Quaternion()));
  const pelvis = moved.get("pelvis");
  if (!pelvis) throw new Error("pelvis missing");
  const rootOffset = bone("root").getWorldPosition(new THREE.Vector3()).sub(pelvis.centre);
  return { scene, meshes, bones, pieces: moved, neutral, rootOffset };
}

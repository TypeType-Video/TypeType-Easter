import RAPIER from "@dimforge/rapier3d-compat";
import * as THREE from "three";
import { indices } from "../core/range";
import { groups, HARD, WALL } from "./human-parts";

export function solidify(world: RAPIER.World, meshes: readonly THREE.Mesh[]): void {
  const point = new THREE.Vector3();
  for (const mesh of meshes) {
    mesh.updateWorldMatrix(true, false);
    const position = mesh.geometry.getAttribute("position");
    const vertices = new Float32Array(position.count * 3);
    for (const i of indices(0, position.count)) {
      point.fromBufferAttribute(position, i).applyMatrix4(mesh.matrixWorld);
      vertices.set([point.x, point.y, point.z], i * 3);
    }
    const index = mesh.geometry.getIndex();
    const triangles = index
      ? Uint32Array.from(index.array)
      : Uint32Array.from({ length: position.count }, (_, i) => i);
    const desc = RAPIER.ColliderDesc.trimesh(
      vertices,
      triangles,
      RAPIER.TriMeshFlags.FIX_INTERNAL_EDGES,
    );
    if (!desc) continue;
    world.createCollider(
      desc
        .setFriction(0.9)
        .setRestitution(0)
        .setCollisionGroups(groups(WALL | HARD, 0xffff)),
    );
  }
}

export function follow(world: RAPIER.World, object: THREE.Object3D): () => void {
  object.updateWorldMatrix(true, true);
  const into = object.matrixWorld.clone().invert();
  const box = new THREE.Box3();
  const part = new THREE.Box3();
  object.traverse((node) => {
    if (!(node instanceof THREE.Mesh)) return;
    node.geometry.computeBoundingBox();
    const bounds = node.geometry.boundingBox;
    if (bounds) box.union(part.copy(bounds).applyMatrix4(into.clone().multiply(node.matrixWorld)));
  });
  const size = box.getSize(new THREE.Vector3()).multiplyScalar(0.5);
  const middle = box.getCenter(new THREE.Vector3());
  const body = world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased());
  world.createCollider(
    RAPIER.ColliderDesc.cuboid(size.x, size.y, size.z)
      .setTranslation(middle.x, middle.y, middle.z)
      .setFriction(0.9)
      .setCollisionGroups(groups(WALL | HARD, 0xffff)),
    body,
  );
  const at = new THREE.Vector3();
  const turn = new THREE.Quaternion();
  const scale = new THREE.Vector3();
  return () => {
    object.updateWorldMatrix(true, false);
    object.matrixWorld.decompose(at, turn, scale);
    body.setNextKinematicTranslation(at);
    body.setNextKinematicRotation(turn);
  };
}

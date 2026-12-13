import type * as THREE from "three";

export function shareSkeletons(meshes: readonly THREE.SkinnedMesh[]): void {
  const kept: THREE.Skeleton[] = [];
  for (const mesh of meshes) {
    const own = mesh.skeleton;
    const same = kept.find(
      (s) =>
        s.bones.length === own.bones.length &&
        s.bones.every((b, i) => b === own.bones[i]) &&
        s.boneInverses.every((m, i) => m.equals(own.boneInverses[i] ?? m)),
    );
    if (same) mesh.skeleton = same;
    else kept.push(own);
  }
}

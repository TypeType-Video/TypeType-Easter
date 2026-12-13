import * as THREE from "three";
import { indices } from "../core/range";

const COVERED = 0.17;
const SOLE = 0.012;
const FOOT = /^(foot|toe|lowerleg)/;

const v = new THREE.Vector3();
const sum = new THREE.Vector3();
const part = new THREE.Vector3();

function skinsOf(root: THREE.Object3D): THREE.SkinnedMesh[] {
  const found: THREE.SkinnedMesh[] = [];
  root.traverse((n) => {
    if (n instanceof THREE.SkinnedMesh) found.push(n);
  });
  return found;
}

function named(mesh: THREE.Mesh, pattern: RegExp): boolean {
  const list = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
  return list.some((m) => pattern.test(m.name));
}

function footLength(skin: THREE.SkinnedMesh, side: string): number {
  const at = (name: RegExp): THREE.Vector3 | null => {
    const i = skin.skeleton.bones.findIndex((b) => name.test(b.name) && b.name.endsWith(side));
    const inverse = skin.skeleton.boneInverses[i];
    return inverse ? new THREE.Vector3().setFromMatrixPosition(inverse.clone().invert()) : null;
  };
  const heel = at(/^foot/);
  const toe = at(/^toe1-1/);
  return heel && toe ? heel.distanceTo(toe) : 1;
}

export function hideFeet(root: THREE.Object3D, below = COVERED): void {
  for (const mesh of skinsOf(root)) {
    if (!named(mesh, /body/i)) continue;
    const g = mesh.geometry;
    const at = g.getAttribute("position");
    const joints = g.getAttribute("skinIndex");
    const old = g.index;
    if (!old) continue;
    const inside = (i: number): boolean =>
      at.getY(i) < below && FOOT.test(mesh.skeleton.bones[joints.getX(i)]?.name ?? "");
    const kept: number[] = [];
    for (const t of indices(0, old.count / 3)) {
      const a = old.getX(t * 3);
      const b = old.getX(t * 3 + 1);
      const c = old.getX(t * 3 + 2);
      if (!(inside(a) && inside(b) && inside(c))) kept.push(a, b, c);
    }
    const cut = new THREE.BufferGeometry();
    for (const [name, attribute] of Object.entries(g.attributes)) cut.setAttribute(name, attribute);
    Object.assign(cut.morphAttributes, g.morphAttributes);
    cut.morphTargetsRelative = g.morphTargetsRelative;
    cut.setIndex(kept);
    mesh.geometry = cut;
  }
}

export function wearShoes(root: THREE.Object3D, donor: THREE.Object3D, color: number): void {
  const shoe = skinsOf(donor).find((m) => named(m, /shoes/));
  const clogs = skinsOf(root).find((m) => named(m, /clogs/));
  if (!shoe || !clogs) return;
  const to = clogs.skeleton;
  const map = shoe.skeleton.bones.map((b) => to.bones.findIndex((o) => o.name === b.name));
  const moves = shoe.skeleton.bones.map((b, i) => {
    const target = to.boneInverses[map[i] ?? -1];
    const source = shoe.skeleton.boneInverses[i];
    if (!target || !source) return null;
    const side = b.name.slice(-1);
    const size = footLength(clogs, side) / footLength(shoe, side);
    return target
      .clone()
      .invert()
      .multiply(new THREE.Matrix4().makeScale(size, size, size))
      .multiply(source);
  });
  const g = shoe.geometry.clone();
  const at = g.getAttribute("position");
  const joints = g.getAttribute("skinIndex");
  const weights = g.getAttribute("skinWeight");
  const tint = new Float32Array(at.count * 3);
  const upper = new THREE.Color(color);
  const sole = new THREE.Color(0x2c2926);
  const slots = [0, 1, 2, 3];
  const list: [number, number, number, number] = [0, 0, 0, 0];
  for (const i of indices(0, at.count)) {
    v.fromBufferAttribute(at, i);
    const paint = v.y < SOLE ? sole : upper;
    paint.toArray(tint, i * 3);
    sum.set(0, 0, 0);
    for (const k of slots) {
      const joint = joints.getComponent(i, k);
      const move = moves[joint];
      if (move) sum.addScaledVector(part.copy(v).applyMatrix4(move), weights.getComponent(i, k));
      list[k] = Math.max(0, map[joint] ?? 0);
    }
    at.setXYZ(i, sum.x, sum.y, sum.z);
    joints.setXYZW(i, ...list);
  }
  g.setAttribute("color", new THREE.BufferAttribute(tint, 3));
  g.computeVertexNormals();
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42 });
  material.name = "shoe-leather";
  clogs.geometry = g;
  clogs.material = material;
}

import * as THREE from "three";
import { clone as cloneSkinned } from "three/addons/utils/SkeletonUtils.js";
import { asset } from "../core/asset";
import { depth } from "../core/depth";
import { loadGltf } from "../core/gltf-cache";
import { materialOf } from "../core/material-of";
import { shareSkeletons } from "../core/share-skeletons";
import { breathe } from "../core/slices";
import { hem } from "./staff-hems";
import { hideFeet, wearShoes } from "./staff-shoes";
import { dressSkin } from "./staff-skin";

export type Who = "surgeon" | "anesthetist" | "nurse" | "intern";

export type Person = {
  readonly root: THREE.Object3D;
  bone(name: string): THREE.Bone;
  aim(name: string, to: THREE.Vector3, amount?: number): void;
  rest(): void;
  clone(): Person;
};

export type Pose = Partial<Record<string, [number, number, number]>>;

const HUMAN = asset("human/human.glb");
const SHOES = {
  surgeon: 0x1d2733,
  anesthetist: 0x5b2440,
  nurse: 0x1f4b57,
  intern: 0x7a3b1e,
} as const;

const HEMMED = /^(top|trousers|cap)-cloth/;
const dir = new THREE.Vector3();
const turned = new THREE.Quaternion();
const IDENTITY = new THREE.Quaternion();
const order: string[] = [];
const sorting: { person: Person | null } = { person: null };

function byDepth(x: string, y: string): number {
  const person = sorting.person;
  return person ? depth(person.bone(x)) - depth(person.bone(y)) : 0;
}

export function blendPose(person: Person, a: Pose, b: Pose, k: number): void {
  person.rest();
  order.length = 0;
  for (const n in a) order.push(n);
  for (const n in b) if (!Object.hasOwn(a, n)) order.push(n);
  sorting.person = person;
  order.sort(byDepth);
  sorting.person = null;
  person.root.getWorldQuaternion(turned);
  for (const n of order) {
    const from = a[n] ?? b[n];
    const to = b[n] ?? a[n];
    if (!from || !to) continue;
    dir
      .set(
        from[0] + (to[0] - from[0]) * k,
        from[1] + (to[1] - from[1]) * k,
        from[2] + (to[2] - from[2]) * k,
      )
      .normalize()
      .applyQuaternion(turned);
    person.aim(n, dir);
  }
}

export function loadPerson(who: Who): Promise<Person> {
  return loadRigged(asset(`ending/staff-${who}.glb`), who, SHOES[who]).catch((error: unknown) => {
    console.warn(`The ${who} wears the plain body, its model did not load`, error);
    return loadRigged(HUMAN, who);
  });
}

const pristine = new Map<string, Promise<Person>>();

export function loadRigged(url: string, who: string, shoes?: number): Promise<Person> {
  const known = pristine.get(url);
  if (known) return known.then((person) => person.clone());
  const first = prepare(url, who, shoes);
  pristine.set(url, first);
  first.catch(() => pristine.delete(url));
  return first.then((person) => person.clone());
}

async function prepare(url: string, who: string, shoes?: number): Promise<Person> {
  const { scene } = await loadGltf(url);
  await breathe();
  const root = cloneSkinned(scene);
  const bones = new Map<string, THREE.Bone>();
  root.traverse((node) => {
    if (node instanceof THREE.Bone) bones.set(node.name, node);
    if (node instanceof THREE.Mesh) dressSkin(node);
    if (node instanceof THREE.SkinnedMesh && HEMMED.test(materialOf(node).name))
      node.geometry = hem(node.geometry);
  });
  await breathe();
  if (shoes !== undefined) wearShoes(root, (await loadGltf(HUMAN)).scene, shoes);
  hideFeet(root);
  return rig(root, who, new Map([...bones].map(([name, b]) => [name, b.quaternion.clone()])));
}

function rig(
  root: THREE.Object3D,
  who: string,
  rest: ReadonlyMap<string, THREE.Quaternion>,
): Person {
  const bones = new Map<string, THREE.Bone>();
  root.traverse((node) => {
    if (node instanceof THREE.Bone) bones.set(node.name, node);
  });
  const named = new Map<string, THREE.Bone>();
  const bone = (name: string): THREE.Bone => {
    const known = named.get(name);
    if (known) return known;
    const found = bones.get(THREE.PropertyBinding.sanitizeNodeName(name));
    if (!found) throw new Error(`${who}: bone ${name} missing`);
    named.set(name, found);
    return found;
  };
  const still = [...rest].flatMap(([name, q]) => {
    const b = bones.get(name);
    return b ? [{ b, q }] : [];
  });
  const tips = new Map<THREE.Bone, THREE.Bone | null>();
  const tipOf = (b: THREE.Bone): THREE.Bone | null => {
    const known = tips.get(b);
    if (known !== undefined) return known;
    const found = b.children.find((c): c is THREE.Bone => c instanceof THREE.Bone) ?? null;
    tips.set(b, found);
    return found;
  };
  const from = new THREE.Vector3();
  const tip = new THREE.Vector3();
  const now = new THREE.Vector3();
  const turn = new THREE.Quaternion();
  const world = new THREE.Quaternion();
  const parent = new THREE.Quaternion();
  return {
    root,
    bone,
    aim(name, to, amount = 1) {
      const b = bone(name);
      const child = tipOf(b);
      if (!child) return;
      b.getWorldPosition(from);
      child.getWorldPosition(tip);
      now.subVectors(tip, from).normalize();
      turn.setFromUnitVectors(now, tip.copy(to).normalize());
      turn.slerp(IDENTITY, 1 - amount);
      b.getWorldQuaternion(world);
      b.parent?.getWorldQuaternion(parent);
      b.quaternion.copy(parent.invert().multiply(turn).multiply(world));
    },
    rest() {
      for (const r of still) r.b.quaternion.copy(r.q);
    },
    clone() {
      const copy = cloneSkinned(root);
      const skins: THREE.SkinnedMesh[] = [];
      copy.traverse((node) => {
        if (node instanceof THREE.SkinnedMesh) skins.push(node);
        if (node instanceof THREE.Mesh)
          node.material = Array.isArray(node.material)
            ? node.material.map((m) => m.clone())
            : node.material.clone();
      });
      shareSkeletons(skins);
      const person = rig(copy, who, rest);
      person.rest();
      return person;
    },
  };
}

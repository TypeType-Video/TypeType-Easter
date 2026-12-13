import * as THREE from "three";
import { ammo } from "./ammo";
import { BONES, sheet } from "./art";
import { createBits } from "./bits";
import { type Bone, createBones } from "./bones";
import { claws, hub, jaw } from "./claws";
import { type Cut, createCuts } from "./cuts";
import type { Limb } from "./limb";
import { COLD, STEEL } from "./metal";
import { turnOf } from "./path";
import { NEAR, PX } from "./pixel";
import type { Thing } from "./thing";
import { tossed } from "./throws";

const FINE = NEAR * 1.2;

type Claw = { readonly set: readonly Cut[]; readonly size: number };

function claw(size: number, steel: readonly string[], px: number, gore: number): Claw {
  return { set: claws(size, steel, px, gore), size: size * px };
}

export type Workshop = ReturnType<typeof createWorkshop>;

export function createWorkshop(grips: readonly THREE.Vector4[]) {
  const group = new THREE.Group();
  const bones = createBones(sheet, 64);
  const cuts = createCuts(72);
  const bits = createBits(900);
  group.add(bones.mesh, cuts.group, bits.mesh);
  const eye = new THREE.Vector3();
  const along = new THREE.Vector3();
  const used = { grips: 0 };
  return {
    group,
    cuts,
    bits,
    claws: {
      climb: claw(15, STEEL, PX, 10),
      hand: claw(11, STEEL, PX, 3),
      nip: claw(6, COLD, PX, 0),
      pin: claw(21, STEEL, FINE, 12),
    },
    knobs: {
      shoulder: hub(9, STEEL, PX),
      elbow: hub(7, STEEL, PX),
      hand: hub(6, STEEL, PX),
      tiny: hub(4, COLD, PX),
      pin: hub(11, STEEL, FINE),
    },
    begin(view: THREE.Vector3): void {
      eye.copy(view);
      used.grips = 0;
      bones.begin();
      cuts.begin();
      bits.begin();
    },
    end(): void {
      for (const grip of grips.slice(used.grips)) grip.set(0, 0, 0, 0);
      bones.end();
      bits.end();
    },
    grip(angle: number, z: number, pull: number, hole: number): void {
      grips[used.grips]?.set(angle, z, pull, hole);
      used.grips += 1;
    },
    strand(from: THREE.Vector3, to: THREE.Vector3): void {
      bones.put(from, to, BONES.strand, eye);
    },
    limb({ from, bend, to }: Limb, upper: Bone, lower: Bone, joint: Cut | null): void {
      const flip = from.x < to.x ? 1 : -1;
      bones.put(from, bend, upper, eye, flip);
      bones.put(bend, to, lower, eye, flip);
      if (joint) cuts.put(joint, bend.x, bend.y, bend.z + 0.12, 0);
    },
    grab({ bend, to }: Limb, { set, size }: Claw, open: number): THREE.Vector3 {
      along.copy(to).sub(bend).normalize();
      const turns = (Math.atan2(along.y, along.x) / (Math.PI * 2) - 0.25) * 16;
      const tilted = Math.hypot(along.x, along.y) > 0.15;
      const angle = tilted ? Math.round(turns) * (Math.PI / 8) : 0;
      const x = -Math.sin(angle) * size;
      const y = Math.cos(angle) * size;
      cuts.put(jaw(set, open), to.x + x * 0.55, to.y + y * 0.55, to.z + 0.16, angle);
      return new THREE.Vector3(to.x + x * 1.35, to.y + y * 1.35, to.z + 0.22);
    },
    hold(o: Thing, x: number, y: number, z: number, t = 0): void {
      cuts.put(ammo(o, t), x, y, z, turnOf(o, tossed(o)));
    },
  };
}

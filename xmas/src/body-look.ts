import * as THREE from "three";
import type { Zone } from "./body-run";
import type { Act, View } from "./view";

export type ZoneMeshes = {
  tube: THREE.Object3D;
  intestine: THREE.Object3D;
  sinusoid: THREE.Object3D;
  capillary: THREE.Object3D;
  heart: THREE.Object3D;
  mitral: THREE.Object3D;
  vein: THREE.Object3D;
  artery: THREE.Object3D;
  villi: THREE.Object3D;
  skin: THREE.Object3D;
  cortex: THREE.Object3D;
};

export type Lamp = { reach: number; near: number; fog: number };

export type Look = {
  zone: Zone;
  gap: number;
  dark: number;
  white: number;
  sunk: number;
  beyond: boolean;
  blend: { from: Lamp; t: number } | null;
};

const DEPTHS = new THREE.Color(0x050102);
const BULB = 1.4;
const CALM = 2;
const DIMMEST = 0.006;
const HANDS_LIT = 2.4;
const BLANK = new THREE.Color(0xf4f2ee);

export function lampOf(zone: Zone): Lamp {
  if (zone === "stomach") return { reach: 9, near: 1.2, fog: 0.07 };
  if (zone === "liver") return { reach: 12, near: 0.38, fog: 0.11 };
  if (zone === "heart") return { reach: 8, near: 0.6, fog: 0.11 };
  if (zone === "cortex") return { reach: 5.5, near: 0.7, fog: 0.03 };
  return zone === "intestine"
    ? { reach: 2.6, near: 0.18, fog: 0.5 }
    : { reach: 3.2, near: 0.18, fog: 0.55 };
}

const ACTS: readonly {
  zone: Zone;
  crossing: boolean;
  beyond: boolean;
  wet: boolean;
}[] = [
  { zone: "esophagus", crossing: false, beyond: false, wet: false },
  { zone: "stomach", crossing: false, beyond: false, wet: true },
  { zone: "intestine", crossing: false, beyond: true, wet: true },
  { zone: "liver", crossing: false, beyond: true, wet: true },
  { zone: "heart", crossing: true, beyond: false, wet: false },
  { zone: "cortex", crossing: true, beyond: false, wet: false },
];

function showZone(meshes: ZoneMeshes, zone: Zone, crossing: boolean, beyond: boolean): void {
  const inGut = zone === "intestine" || (zone === "liver" && beyond);
  const inBlood = zone === "liver" || (zone === "intestine" && beyond);
  meshes.tube.visible = zone === "esophagus" || zone === "stomach";
  meshes.intestine.visible = zone === "stomach" || inGut;
  meshes.capillary.visible = inBlood;
  meshes.sinusoid.visible = inBlood || (zone === "heart" && crossing);
  meshes.vein.visible = zone === "liver" || zone === "heart";
  meshes.heart.visible = zone === "liver" || zone === "heart" || (zone === "cortex" && crossing);
  meshes.mitral.visible = zone === "liver" || zone === "heart";
  meshes.artery.visible = zone === "heart" || zone === "cortex";
  meshes.cortex.visible = zone === "cortex" || (zone === "heart" && beyond);
  meshes.villi.visible = inGut || zone === "stomach";
  meshes.skin.visible = inGut;
}

export function actsOf(meshes: ZoneMeshes): Act[] {
  return ACTS.map(({ zone, crossing, beyond, wet }) => ({
    wet,
    away() {
      showZone(meshes, zone, crossing, beyond);
      return Object.values(meshes).filter((mesh) => !mesh.visible);
    },
  }));
}

export function createBodyLook(
  scene: THREE.Scene,
  view: View,
  meshes: ZoneMeshes,
  bulb: THREE.Light,
): (look: Look, dt: number) => void {
  const tone = new THREE.Color();
  return ({ zone, gap, dark, white, sunk, beyond, blend }, dt) => {
    showZone(meshes, zone, blend !== null, beyond);
    const lit = zone === "liver" || zone === "heart" ? BULB : 0;
    bulb.intensity += (lit - bulb.intensity) * (1 - Math.exp(-CALM * dt));
    const to = lampOf(zone);
    const from = blend ? blend.from : to;
    const k = blend ? blend.t : 1;
    const reach = from.reach + (to.reach - from.reach) * k;
    const near = from.near + (to.near - from.near) * k;
    const fog = from.fog + (to.fog - from.fog) * k;
    const adapt = Math.min(1, Math.max(DIMMEST, (gap / near) ** 2));
    view.light(reach * adapt * (1 - dark), dt, Math.min(HANDS_LIT, adapt ** -0.5));
    view.fog(
      fog * (1 - sunk) +
        dark * (zone === "intestine" ? 60 : zone === "stomach" || zone === "esophagus" ? 0 : 3) +
        white * 14,
      sunk > 0 ? 1 : dt,
    );
    tone.copy(DEPTHS).lerp(BLANK, white);
    if (scene.background instanceof THREE.Color) scene.background.copy(tone);
    if (scene.fog instanceof THREE.FogExp2) scene.fog.color.copy(tone);
  };
}

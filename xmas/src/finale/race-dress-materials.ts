import * as THREE from "three";
import { MISC, PLATES, SIGNS } from "./race-atlas";
import { POSTERS } from "./race-posters";

const LEAVES = [0x7fa8c9, 0x9cc39a, 0xe3c27a, 0xd99a8a, 0xb8a3cf, 0xc9b08f];

function std(
  color: number,
  roughness = 0.6,
  metalness = 0,
  extra: Partial<THREE.MeshStandardMaterialParameters> = {},
): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
}

export const STEEL = std(0xc9d0d6, 0.3, 0.85);

export const FRAME = std(0x8e959b, 0.45, 0.6);

export const RAILWOOD = std(0xb98a5a, 0.5);

export const BASE = std(0x5d6b66, 0.6);

export const WHITE = std(0xf4f4f0, 0.5);

export const GLASS = std(0x41545e, 0.08, 0.4);

export const CORK = std(0xb88a58, 0.95);

export const RED = std(0xc8202c, 0.45);

export const GREY = std(0xb9bcbc, 0.6);

export const SLAT = std(0x7f8586, 0.6);

export const LEAF = LEAVES.map((c) => std(c, 0.55));

export const STRIPE_BLUE = std(0x2f6fb8, 0.4);

export const STRIPE_YELLOW = std(0xe8c23a, 0.4);

function lit(atlas: { texture: THREE.Texture }): THREE.MeshBasicMaterial {
  return new THREE.MeshBasicMaterial({ map: atlas.texture, toneMapped: false });
}

function printed(atlas: { texture: THREE.Texture }): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ map: atlas.texture, roughness: 0.7 });
}

export const PLATE = printed(PLATES);

export const SIGN = printed(SIGNS);

export const POSTER = printed(POSTERS);

export const PRINT = printed(MISC);

export const GLOW = lit(MISC);

export const ROOM_LIT = std(0xffe2a8, 0.2, 0, { emissive: 0xffd28a, emissiveIntensity: 1.1 });

export const SPILL = new THREE.MeshBasicMaterial({
  color: 0xffd9a0,
  transparent: true,
  opacity: 0.12,
  blending: THREE.AdditiveBlending,
  depthWrite: false,
});

export const DAY = new THREE.MeshBasicMaterial({
  color: 0xfff4d8,
  transparent: true,
  opacity: 0.16,
  blending: THREE.AdditiveBlending,
  depthWrite: false,
});

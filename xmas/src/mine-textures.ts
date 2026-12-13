import * as THREE from "three";
import { asset } from "./core/asset";
import { held } from "./core/rush";
import { breathe } from "./core/slices";
import { loadTexture } from "./core/texture-file";
import type { Layer } from "./layered";

export type MineTextures = Record<string, THREE.Texture>;

const MINE_TEXTURES = [
  "dark_rock_diff_1k",
  "dark_rock_nor_gl_1k",
  "dark_rock_rough_1k",
  "dark_rock_02_diff_1k",
  "dark_rock_02_nor_gl_1k",
  "dark_rock_02_rough_1k",
  "rough_wood_diff_1k",
  "rough_wood_nor_gl_1k",
  "rough_wood_rough_1k",
  "concrete_wall_008_diff_1k",
  "concrete_wall_008_nor_gl_1k",
  "concrete_wall_008_rough_1k",
  "cracked_concrete_wall_diff_1k",
  "cracked_concrete_wall_nor_gl_1k",
  "cracked_concrete_wall_rough_1k",
  "damaged_concrete_floor_diff_1k",
  "damaged_concrete_floor_nor_gl_1k",
  "damaged_concrete_floor_rough_1k",
  "excavated_soil_wall_diff_1k",
  "excavated_soil_wall_nor_gl_1k",
  "excavated_soil_wall_rough_1k",
  "roots_diff_1k",
  "roots_nor_gl_1k",
  "roots_rough_1k",
  "brown_mud_03_diff_1k",
  "brown_mud_03_nor_gl_1k",
  "brown_mud_03_rough_1k",
] as const;

function stand(name: string): THREE.Texture {
  const flat = name.includes("_nor_gl_") ? [128, 128, 255, 255] : [96, 88, 80, 255];
  const texture = new THREE.DataTexture(new Uint8Array(flat), 1, 1);
  texture.needsUpdate = true;
  return texture;
}

async function loadOne(name: string): Promise<THREE.Texture> {
  try {
    return await loadTexture(asset(`mine/${name}.avif`));
  } catch (error) {
    console.warn(`Mine texture ${name} is missing, using a plain stand-in:`, error);
    return stand(name);
  }
}

export async function loadMineTextures(renderer: THREE.WebGLRenderer): Promise<MineTextures> {
  const entries = await Promise.all(
    MINE_TEXTURES.map(async (name) => {
      const texture = await loadOne(name);
      texture.wrapS = THREE.RepeatWrapping;
      texture.wrapT = THREE.RepeatWrapping;
      texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
      if (name.includes("_diff_")) texture.colorSpace = THREE.SRGBColorSpace;
      await breathe();
      if (!held()) renderer.initTexture(texture);
      return [name, texture] as const;
    }),
  );
  return Object.fromEntries(entries);
}

export function need(textures: MineTextures, name: string): THREE.Texture {
  const texture = textures[name];
  if (!texture) throw new Error(`Mine texture ${name} was never requested.`);
  return texture;
}

export function textureSet(textures: MineTextures, base: string, size: number): Layer {
  return {
    map: need(textures, `${base}_diff_1k`),
    rough: need(textures, `${base}_rough_1k`),
    normal: need(textures, `${base}_nor_gl_1k`),
    size,
    glow: 0,
  };
}

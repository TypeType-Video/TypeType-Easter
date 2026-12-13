import * as THREE from "three";
import { type Burrow, createBurrow, EARTH_TILE, HATCH_Z, HOLE, WIDEST_TILE } from "./burrow";
import { burrowGeometry, burrowSurface } from "./burrow-geometry";
import { mergeParts } from "./core/merge";
import type { Random } from "./core/random";
import { breathe } from "./core/slices";
import { type Crawl, createCrawl } from "./crawl";
import { type Creatures, createCreatures } from "./creatures";
import { createDoor, type Door } from "./door";
import { fleshenEarth } from "./flesh-earth";
import { galleryFloor } from "./gallery-floor";
import { createGrowth, type Growth } from "./growth";
import { createHatch, type Hatch } from "./hatch";
import type { Lamps } from "./lamps/lamps";
import { byDepth, layered, paint } from "./layered";
import { hangLamps } from "./mine-lamps";
import { timbers } from "./mine-props";
import { type MineTextures, need, textureSet } from "./mine-textures";
import type { Path } from "./path";
import { type Obstacle, rubble } from "./rubble";
import { shaftGeometry } from "./shaft";
import { sunken } from "./sky-light";
import type { Surface } from "./surface";
import { traceMine } from "./traces/underground";
import { faceGeometry, stairGeometry, tunnelGeometry } from "./tunnel";

export type Mine = {
  obstacles: Obstacle[];
  hatch: Hatch;
  burrow: Burrow;
  creatures: Creatures;
  growth: Growth;
  crawl: Crawl;
  door: Door;
  lamps: Lamps;
  surface: Surface;
  solids: THREE.Mesh[];
};

export async function buildMine(
  scene: THREE.Object3D,
  textures: MineTextures,
  tiles: THREE.MeshStandardMaterial,
  random: Random,
  path: Path,
): Promise<Mine> {
  const hatchX = path.centerX(HATCH_Z);
  const tileMap = tiles.map;
  const tileRough = tiles.roughnessMap;
  if (!tileMap || !tileRough) throw new Error("tile textures missing");
  const tile = { map: tileMap, rough: tileRough, normal: null, size: 0.5, glow: 0.8 };

  const walls = layered([
    tile,
    textureSet(textures, "concrete_wall_008", 2),
    textureSet(textures, "cracked_concrete_wall", 2.2),
    textureSet(textures, "dark_rock", 2.6),
  ]);
  const floors = layered([
    tile,
    textureSet(textures, "damaged_concrete_floor", 1.6),
    textureSet(textures, "damaged_concrete_floor", 1.6),
    textureSet(textures, "dark_rock_02", 2.2),
  ]);
  const wallDepths = byDepth([2.4, 5.0, 9.4]);
  const floorDepths = byDepth([2.6, 5.4, 10.0]);
  const gallery = new THREE.Mesh(
    paint(galleryFloor(path, { x: hatchX, z: HATCH_Z, half: HOLE }), floorDepths),
    floors,
  );
  gallery.castShadow = true;
  const solids: THREE.Mesh[] = [
    new THREE.Mesh(paint(rockWalls(path), wallDepths), walls),
    new THREE.Mesh(paint(stairGeometry(path), floorDepths), floors),
    gallery,
  ];
  scene.add(...solids);
  await breathe();
  traceMine(scene, path);

  const wood = need(textures, "rough_wood_diff_1k");
  const timber = sunken(
    new THREE.MeshStandardMaterial({
      map: wood,
      normalMap: need(textures, "rough_wood_nor_gl_1k"),
      roughnessMap: need(textures, "rough_wood_rough_1k"),
      color: 0x8a7a66,
    }),
  );
  const coal = sunken(
    new THREE.MeshStandardMaterial({
      map: need(textures, "dark_rock_diff_1k"),
      normalMap: need(textures, "dark_rock_nor_gl_1k"),
      roughnessMap: need(textures, "dark_rock_rough_1k"),
    }),
  );
  await breathe();
  const stones = rubble(
    coal,
    random,
    path,
    (x, z) => Math.abs(z - HATCH_Z) > 0.75 || Math.abs(x - hatchX) > 0.62,
  );
  await breathe();
  const beams = timbers(timber, random, path);
  beams.castShadow = true;
  scene.add(beams, stones.mesh);
  solids.push(beams, stones.mesh);

  await breathe();
  const burrow = createBurrow(random, hatchX);
  const earth = layered([
    { ...textureSet(textures, "dark_rock", EARTH_TILE * 2), wet: 0.3 },
    { ...textureSet(textures, "excavated_soil_wall", EARTH_TILE), tint: 0x9c8672, wet: 0.4 },
    { ...textureSet(textures, "roots", EARTH_TILE), tint: 0x8a6e58, wet: 0.35 },
    { ...textureSet(textures, "brown_mud_03", WIDEST_TILE / 3), tint: 0xa08470, wet: 0.95 },
  ]);
  fleshenEarth(earth);
  const iron = sunken(
    new THREE.MeshStandardMaterial({ color: 0x2b2622, metalness: 0.7, roughness: 0.55 }),
  );
  const tube = burrowGeometry(burrow);
  const earthShape = mergeParts([tube, shaftGeometry(burrow, tube)], "burrow");
  const soil = new THREE.Mesh(paint(earthShape, burrow.weigh), earth);
  scene.add(soil);
  solids.push(soil);
  await breathe();
  const hatch = createHatch(scene, timber, iron, hatchX);
  const surface = burrowSurface(tube);
  await breathe();
  const creatures = createCreatures(scene, surface, random);
  await breathe();
  const growth = createGrowth(scene, surface, random, wood);
  growth.update(HATCH_Z);
  const crawl = createCrawl();
  await breathe();
  const door = createDoor(scene, burrow, surface, timber, iron, random);
  const lamps = hangLamps(scene, path, burrow, door, { timber, iron }, solids);
  for (const mesh of [...solids, hatch.board, ...hatch.frame]) mesh.receiveShadow = true;
  return {
    obstacles: stones.obstacles,
    hatch,
    burrow,
    creatures,
    growth,
    crawl,
    door,
    lamps,
    surface,
    solids,
  };
}

function rockWalls(path: Path): THREE.BufferGeometry {
  return mergeParts([tunnelGeometry(path), faceGeometry(path)], "rock wall");
}

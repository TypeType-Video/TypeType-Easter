import * as THREE from "three";
import { type BloodRoute, createBloodRoute } from "./blood-route";
import { actsOf, createBodyLook, type Look } from "./body-look";
import { materialAs } from "./core/material-of";
import { seeded } from "./core/random";
import { breathe, inSlices } from "./core/slices";
import { murkField } from "./juice/murk-field";
import { createOrganBody, type OrganBody, softWalls } from "./organ-body";
import { type Act, createView, type View } from "./view";
import { type Chyme, createChyme } from "./zones/chyme";
import { createEsophagus, type Esophagus, OUTLET_AT } from "./zones/esophagus";
import { DRY, fleshMaterial, wearMaps } from "./zones/flesh";
import { ESOPHAGUS_TONE, fleshMaps, INTESTINE_TONE } from "./zones/flesh-maps";
import { createGulp, type Gulp } from "./zones/gulp";
import { createIntestine, type Intestine } from "./zones/intestine";
import { createIntestinePlay, type IntestinePlay } from "./zones/intestine-play";
import { GASTRIC_TONE, mucosaMaps } from "./zones/mucosa";
import { createMucus } from "./zones/mucus";
import { createSkin, type Skin } from "./zones/skin";
import { createSkinPlay, type SkinPlay } from "./zones/skin-play";
import { createStomach, type Stomach } from "./zones/stomach";
import { createStomachPlay, type StomachPlay } from "./zones/stomach-play";
import { createVilli, type Villi } from "./zones/villi";
import { createWhirl, type Whirl } from "./zones/whirl";

const SKIN_RADIUS = 0.42;

export type BodyParts = BloodRoute & {
  readonly scene: THREE.Scene;
  readonly view: View;
  readonly tube: Esophagus;
  readonly stomach: Stomach;
  readonly chyme: Chyme;
  readonly gulp: Gulp;
  readonly whirl: Whirl;
  readonly swim: StomachPlay;
  readonly gutStart: number;
  readonly intestine: Intestine;
  readonly villi: Villi;
  readonly skin: Skin;
  readonly membrane: SkinPlay;
  readonly dress: (look: Look, dt: number) => void;
  readonly acts: readonly Act[];
  readonly gut: IntestinePlay;
  readonly organ: OrganBody;
};

export async function buildBody(
  renderer: THREE.WebGLRenderer,
  seed: number,
  built: (part: number) => void,
): Promise<BodyParts> {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x050102);
  scene.fog = new THREE.FogExp2(0x050102, 0.55);
  const view = createView(renderer, scene);
  const random = seeded(seed);
  const soft = softWalls();
  const tube = createEsophagus(random, (shader) => fleshMaterial(soft.wrap(shader), DRY), 0);
  wearMaps(
    materialAs(tube.mesh, THREE.MeshPhysicalMaterial),
    await inSlices(fleshMaps(random, ESOPHAGUS_TONE, renderer)),
  );
  scene.add(tube.mesh);
  await breathe();
  built(0.1);
  const gastric = await mucosaMaps(renderer, GASTRIC_TONE, random() * 50);
  const stomach = createStomach(
    random,
    (shader) =>
      Object.assign(fleshMaterial(shader, DRY), {
        normalScale: new THREE.Vector2(0.75, 0.75),
        clearcoatRoughness: 0.16,
      }),
    new THREE.Vector3(tube.centerX(OUTLET_AT), tube.centerY(OUTLET_AT), OUTLET_AT),
  );
  wearMaps(materialAs(stomach.mesh, THREE.MeshPhysicalMaterial), gastric);
  scene.add(stomach.mesh);
  const whirl = createWhirl(stomach);
  const murk = await inSlices(murkField(77));
  const chyme = createChyme(scene, stomach, whirl, random, gastric.map, murk);
  view.dive(chyme.deep, false);
  const gulp = createGulp();
  const swim = createStomachPlay(stomach, whirl);
  await breathe();
  built(0.1);
  const gutStart = stomach.pylorusZ() - 0.05;
  const intestine = createIntestine(
    random,
    (shader) =>
      Object.assign(fleshMaterial(soft.wrap(shader), DRY), {
        sheen: 0.6,
        sheenRoughness: 0.5,
        clearcoat: 0.6,
        clearcoatRoughness: 0.07,
      }),
    gutStart,
    new THREE.Vector2(stomach.centerX(gutStart), stomach.centerY(gutStart)),
  );
  wearMaps(
    materialAs(intestine.mesh, THREE.MeshPhysicalMaterial),
    await inSlices(fleshMaps(random, INTESTINE_TONE, renderer)),
  );
  scene.add(intestine.mesh);
  intestine.mesh.add(createMucus(intestine));
  await breathe();
  built(0.1);
  const villi = createVilli(random, intestine, new THREE.Color(0x9c4a40), soft.uniforms);
  scene.add(villi.mesh);
  const { end } = intestine;
  const skin = createSkin(
    new THREE.Vector3(intestine.centerX(end), intestine.centerY(end), end),
    SKIN_RADIUS,
  );
  scene.add(skin.mesh);
  await breathe();
  built(0.1);
  const route = await createBloodRoute(scene, random, renderer, soft.wrap, skin.centre);
  await breathe();
  built(0.1);
  const { capillary, sinusoid, heart, mitral, vein, artery, cortex } = route;
  const membrane = createSkinPlay(skin);
  const meshes = {
    tube: tube.mesh,
    intestine: intestine.mesh,
    sinusoid: sinusoid.mesh,
    capillary: capillary.mesh,
    heart: heart.mesh,
    mitral: mitral.group,
    vein: vein.mesh,
    artery: artery.mesh,
    villi: villi.mesh,
    skin: skin.mesh,
    cortex: cortex.group,
  };
  const dress = createBodyLook(scene, view, meshes, mitral.light);
  const gut = createIntestinePlay(intestine, 0.55 + random() * 0.15);
  const organ = await createOrganBody(scene, soft, [
    soft.mark(tube.surface),
    chyme.surface,
    soft.mark(intestine.surface),
    sinusoid.surface,
    soft.mark(heart.surface),
    vein.surface,
    artery.surface,
    capillary.surface,
    cortex.surface,
  ]);
  return {
    ...route,
    scene,
    view,
    tube,
    stomach,
    chyme,
    gulp,
    whirl,
    swim,
    gutStart,
    intestine,
    villi,
    skin,
    membrane,
    dress,
    acts: actsOf(meshes),
    gut,
    organ,
  };
}

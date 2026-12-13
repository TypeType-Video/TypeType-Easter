import * as THREE from "three";
import type { Look } from "./body-look";
import { type BodyRun, headingAlong } from "./body-run";
import { BODY_EXPOSURE, PRONE_EYE, STEP_IN } from "./sill";
import { DOORWAY, RADIUS } from "./zones/esophagus-shader";

const INSIDE = DOORWAY - STEP_IN;
const READY = DOORWAY - 0.05;

type Gaze = { readonly yaw: number; readonly pitch: number };

export type Doorway = {
  glimpse(eye: THREE.PerspectiveCamera, sill: THREE.Vector3, dt: number): void;
  enter(eye: THREE.PerspectiveCamera, sill: THREE.Vector3, gaze: Gaze): void;
};

export function createDoorway(run: BodyRun, renderer: THREE.WebGLRenderer): Doorway {
  const { parts, walker, look, live, input, arms } = run;
  const { tube, view, organ } = parts;
  const anchor = new THREE.Vector3(tube.centerX(INSIDE), tube.centerY(INSIDE) - RADIUS, DOORWAY);
  const shift = new THREE.Vector3();
  const ghost = new THREE.PerspectiveCamera();
  ghost.rotation.order = "YXZ";
  const heading = headingAlong(tube.centerX, INSIDE);
  const seen: Look = {
    zone: "esophagus",
    gap: PRONE_EYE,
    dark: 0,
    white: 0,
    sunk: 0,
    beyond: false,
    blend: null,
  };
  return {
    glimpse(eye, sill, dt) {
      shift.copy(anchor).sub(sill);
      view.eye.position.copy(eye.position).add(shift);
      view.eye.quaternion.copy(eye.quaternion);
      tube.update(0, view.eye.position.z);
      tube.mouth(1, true);
      parts.dress(seen, dt);
      parts.chyme.update(
        0,
        dt,
        0.02,
        parts.stomach.pylorusZ(),
        view.eye,
        false,
        parts.swim.speed,
        [],
      );
      const exposure = renderer.toneMappingExposure;
      renderer.toneMappingExposure = BODY_EXPOSURE;
      if (view.eye.position.z < READY) {
        ghost.position.copy(view.eye.position);
        ghost.quaternion.copy(view.eye.quaternion);
        const moving = input.forward || input.back;
        arms.crawl.update(dt, moving, true, 1, input.run);
        run.idle(arms.crawl, dt);
        organ.update(dt, ghost, arms.crawl, -heading);
      }
      organ.human.root.visible = false;
      view.glimpse(eye);
      organ.human.root.visible = true;
      renderer.toneMappingExposure = exposure;
    },
    enter(eye, sill, gaze) {
      shift.copy(anchor).sub(sill);
      live.zone = "esophagus";
      walker.z = eye.position.z + shift.z;
      walker.x = eye.position.x + shift.x;
      look.yaw = gaze.yaw - heading;
      look.pitch = gaze.pitch;
      view.eye.position.copy(eye.position).add(shift);
      view.eye.quaternion.copy(eye.quaternion);
      live.gaze.hold(view.eye);
    },
  };
}

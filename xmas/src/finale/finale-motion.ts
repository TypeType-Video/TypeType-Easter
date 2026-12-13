import * as THREE from "three";
import type { View } from "./finale-live";

export type Motion = {
  readonly eye: THREE.Vector3;
  readonly aim: THREE.Vector3;
  view(view: View): View;
};

export function createMotion(): Motion {
  const eye = new THREE.Vector3();
  const aim = new THREE.Vector3();
  return {
    eye,
    aim,
    view(view) {
      view.camera.getWorldPosition(eye);
      view.camera.getWorldDirection(aim);
      return view;
    },
  };
}

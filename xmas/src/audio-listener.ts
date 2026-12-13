import type * as THREE from "three";

type LegacyListener = {
  setPosition(x: number, y: number, z: number): void;
  setOrientation(x: number, y: number, z: number, ux: number, uy: number, uz: number): void;
};

function legacyListen(listener: LegacyListener, head: THREE.Vector3, facing: THREE.Vector3): void {
  listener.setPosition(head.x, head.y, head.z);
  listener.setOrientation(facing.x, facing.y, facing.z, 0, 1, 0);
}

export function placeListener(
  listener: AudioListener,
  head: THREE.Vector3,
  facing: THREE.Vector3,
): void {
  if (!("positionX" in listener)) {
    legacyListen(listener, head, facing);
    return;
  }
  listener.positionX.value = head.x;
  listener.positionY.value = head.y;
  listener.positionZ.value = head.z;
  listener.forwardX.value = facing.x;
  listener.forwardY.value = facing.y;
  listener.forwardZ.value = facing.z;
}

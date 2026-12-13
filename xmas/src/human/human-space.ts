import * as THREE from "three";
import { range } from "../core/range";
import type { Wall } from "./human-wall";

const LYING_WIDTH = 0.46;
const UP = new THREE.Vector3(0, 1, 0);
const DOWN = new THREE.Vector3(0, -1, 0);
const SIDE = new THREE.Vector3(1, 0, 0);

type Room = { height: number; width: number };

export type Space = {
  room(at: THREE.Vector3, yaw: THREE.Quaternion): Room;
  bed(at: THREE.Vector3, eyeY: number, yaw: THREE.Quaternion): number | null;
};

export function createSpace(wall: Wall): Space {
  const hit = new THREE.Vector3();
  const normal = new THREE.Vector3();
  const across = new THREE.Vector3();
  const from = new THREE.Vector3();
  const room: Room = { height: 0, width: 0 };
  return {
    room(at, yaw) {
      const floorY = wall.cast(at, DOWN, 2, hit, normal) ? hit.y : at.y - 2;
      const ceiling = wall.cast(at, UP, 2, hit, normal) ? hit.y : at.y + 2;
      across.copy(SIDE).applyQuaternion(yaw);
      const one = wall.cast(at, across, 2, hit, normal) ? hit.distanceTo(at) : 4;
      room.height = ceiling - floorY;
      room.width = wall.cast(at, across.negate(), 2, hit, normal)
        ? Math.min(4, one + hit.distanceTo(at))
        : 4;
      return room;
    },
    bed(at, eyeY, yaw) {
      from.copy(at).setY(eyeY);
      if (!wall.cast(from, DOWN, 1.5, hit, normal)) return null;
      const floorY = hit.y;
      const ceiling = wall.cast(from, UP, 1.5, hit, normal) ? hit.y : floorY + 2;
      across.copy(SIDE).applyQuaternion(yaw);
      for (const h of range(0, (ceiling - floorY) / 2, 0.02)) {
        from.setY(floorY + h + 0.01);
        const left = wall.cast(from, across, 1, hit, normal) ? hit.distanceTo(from) : 1;
        const right = wall.cast(from, across.negate(), 1, hit, normal) ? hit.distanceTo(from) : 1;
        across.negate();
        if (left + right >= LYING_WIDTH) return floorY + h;
      }
      return (floorY + ceiling) / 2 - 0.1;
    },
  };
}

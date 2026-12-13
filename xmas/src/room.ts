import * as THREE from "three";
import { indices } from "./core/range";
import { tiles } from "./hall";
import { BODY_LAYER } from "./player-layer";
import { createLeaf, doorway, rounded } from "./room-door";
import { DOOR_H, DOOR_W, HALF, ROOM_H, SILL, SWING, TILE, WALL } from "./room-size";

export type Room = {
  readonly solids: readonly THREE.Mesh[];
  readonly floor: THREE.Mesh;
  readonly leaf: THREE.Mesh;
  lever(t: number): void;
  door(t: number): void;
};

function worldTiles(mesh: THREE.Mesh): void {
  mesh.updateWorldMatrix(true, false);
  const geometry = mesh.geometry;
  const position = geometry.getAttribute("position");
  const normal = geometry.getAttribute("normal");
  const uv = geometry.getAttribute("uv");
  const turn = new THREE.Matrix3().getNormalMatrix(mesh.matrixWorld);
  const point = new THREE.Vector3();
  const facing = new THREE.Vector3();
  for (const i of indices(0, position.count)) {
    point.fromBufferAttribute(position, i).applyMatrix4(mesh.matrixWorld);
    facing.fromBufferAttribute(normal, i).applyMatrix3(turn);
    const x = Math.abs(facing.x);
    const y = Math.abs(facing.y);
    const z = Math.abs(facing.z);
    if (y >= x && y >= z) uv.setXY(i, point.x / TILE, point.z / TILE);
    else if (x >= z) uv.setXY(i, point.z / TILE, point.y / TILE);
    else uv.setXY(i, point.x / TILE, point.y / TILE);
  }
  uv.needsUpdate = true;
}

function wallGeometry(span: number, withDoor: boolean): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-span, 0);
  shape.lineTo(span, 0);
  shape.lineTo(span, ROOM_H);
  shape.lineTo(-span, ROOM_H);
  shape.closePath();
  if (withDoor) {
    const hole = new THREE.Path();
    hole.moveTo(-DOOR_W / 2, 0);
    hole.lineTo(-DOOR_W / 2, DOOR_H);
    hole.lineTo(DOOR_W / 2, DOOR_H);
    hole.lineTo(DOOR_W / 2, 0);
    hole.closePath();
    shape.holes.push(hole);
  }
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: WALL, bevelEnabled: false });
  geometry.translate(0, 0, -WALL);
  return geometry;
}

export function createRoom(scene: THREE.Scene, renderer: THREE.WebGLRenderer): Room {
  const wall = tiles(renderer, 1, 1);
  const casing = new THREE.MeshStandardMaterial({
    color: 0xf4f3ef,
    emissive: 0xffffff,
    emissiveIntensity: 0.32,
    roughness: 0.55,
  });
  const lining = new THREE.MeshStandardMaterial({
    color: 0xc9c8c2,
    emissive: 0xffffff,
    emissiveIntensity: 0.12,
    roughness: 0.8,
  });
  const slab = new THREE.MeshStandardMaterial({
    color: 0xecebe6,
    emissive: 0xffffff,
    emissiveIntensity: 0.2,
    roughness: 0.6,
  });
  const metal = new THREE.MeshStandardMaterial({
    color: 0xb4b8be,
    emissive: 0x5d6168,
    emissiveIntensity: 0.5,
    metalness: 0.6,
    roughness: 0.25,
  });
  const room = new THREE.Group();
  const tiled: THREE.Mesh[] = [];
  const face = (angle: number, span: number, withDoor: boolean): THREE.Group => {
    const group = new THREE.Group();
    group.rotation.y = angle;
    const mesh = new THREE.Mesh(wallGeometry(span, withDoor), wall);
    tiled.push(mesh);
    group.add(mesh);
    room.add(group);
    return group;
  };
  const front = face(0, HALF + WALL, true);
  face(Math.PI, HALF + WALL, false);
  face(Math.PI / 2, HALF, false);
  face(-Math.PI / 2, HALF, false);
  for (const group of room.children) group.translateZ(-HALF);

  const { hinge, board, handles } = createLeaf(casing, slab, metal);
  front.add(doorway(casing, lining), hinge);

  const roof = new THREE.Mesh(
    new THREE.BoxGeometry(2 * (HALF + WALL), WALL, 2 * (HALF + WALL)),
    wall,
  );
  roof.position.y = ROOM_H + WALL / 2;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(2 * HALF, 2 * HALF), wall);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = 0.004;
  const sill = rounded(DOOR_W, SILL, WALL + 0.03, 0.004, casing, 0, SILL / 2, -HALF - WALL / 2);
  room.add(roof, floor, sill);
  tiled.push(roof, floor);

  const lamp = new THREE.PointLight(0xfff6ea, 0.7, 5, 2);
  lamp.position.set(0, ROOM_H - 0.2, 0);
  lamp.layers.enable(BODY_LAYER);
  room.add(lamp);
  scene.add(room);
  for (const mesh of tiled) worldTiles(mesh);

  return {
    solids: [...tiled.filter((mesh) => mesh !== floor), sill],
    floor,
    leaf: board,
    lever(t) {
      for (const handle of handles) {
        const arm = handle.userData.arm;
        if (arm instanceof THREE.Group) arm.rotation.z = 0.55 * t;
      }
    },
    door(t) {
      hinge.rotation.y = SWING * t;
    },
  };
}

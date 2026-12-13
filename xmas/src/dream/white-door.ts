import * as THREE from "three";
import { shaded } from "./glsl";
import { pile } from "./pile";
import { DOOR, LINTEL } from "./white-size";

export function hangDoor(
  BLANK: string,
  u: {
    uInk: { value: number };
    uShape: { value: number };
    uGold: { value: number };
    uScreen: { value: THREE.Vector4 };
    uBright: { value: number };
  },
  light: string,
  group: THREE.Group,
) {
  const wood = shaded(
    `vec3 l=lightAt(vW,vN); gl_FragColor=vec4(mix(${BLANK},vC*l*(.9+.1*vN.z),uShape),1.);`,
    u,
    { vertexColors: true },
    `varying vec3 vC;${light}`,
  );
  wood.vertexShader = wood.vertexShader.replace(
    "void main(){",
    "varying vec3 vC; void main(){ vC=color;",
  );
  const frame = pile();
  const cream = "#f1f0ea";
  const k = 0.09;
  for (const z of [0.012, -0.452]) {
    for (const d of [-1, 1])
      frame.box(
        cream,
        [k, LINTEL + k, 0.036],
        [d * (DOOR + k / 2 - 0.004), (LINTEL + k) / 2, z],
        undefined,
        0.01,
      );
    frame.box(
      cream,
      [2 * DOOR + 2 * k - 0.01, k, 0.034],
      [0, LINTEL + k / 2 - 0.004, z],
      undefined,
      0.01,
    );
  }
  for (const d of [-1, 1])
    frame.box(
      "#e6e5df",
      [0.02, LINTEL, 0.44],
      [d * (DOOR + 0.006), LINTEL / 2, -0.22],
      undefined,
      0.002,
    );
  frame.box("#e6e5df", [2 * DOOR, 0.02, 0.44], [0, LINTEL + 0.006, -0.22], undefined, 0.002);
  frame.box("#d8d6cf", [2 * DOOR, 0.016, 0.46], [0, 0, -0.22], undefined, 0.002);
  const frameMesh = frame.mesh(wood);
  frameMesh.castShadow = false;
  group.add(frameMesh);
  const w = 2 * DOOR - 0.03;
  const leaf = pile();
  leaf.box("#f4f3ee", [w, LINTEL - 0.02, 0.042], [w / 2, LINTEL / 2, 0], undefined, 0.006);
  for (const s of [-1, 1]) {
    for (const [y, h] of [
      [0.55, 0.72],
      [1.48, 0.86],
    ] as const) {
      leaf.box("#e9e8e2", [w - 0.26, h, 0.012], [w / 2, y, s * 0.022], undefined, 0.005);
      leaf.box("#f4f3ee", [w - 0.34, h - 0.08, 0.016], [w / 2, y, s * 0.025], undefined, 0.006);
    }
    leaf
      .ball("#c9a24b", 0.031, [w - 0.075, 1.02, s * 0.066])
      .tube("#c9a24b", 0.012, 0.05, [w - 0.075, 1.02, s * 0.04], [Math.PI / 2, 0, 0]);
  }
  const door = new THREE.Group();
  const leafMesh = leaf.mesh(wood);
  leafMesh.castShadow = false;
  door.add(leafMesh);
  door.position.set(-DOOR + 0.015, 0.005, 0.0);
  group.add(door);
  return door;
}

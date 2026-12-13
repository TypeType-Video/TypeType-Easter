import * as THREE from "three";
import { range } from "../core/range";

const STEEL = new THREE.MeshStandardMaterial({ color: 0x827589, roughness: 0.5 });
const PALE = new THREE.MeshStandardMaterial({ color: 0xbed4e7, roughness: 0.4 });
const DARK = new THREE.MeshStandardMaterial({ color: 0x2f1737, roughness: 0.7 });
const RED = new THREE.MeshStandardMaterial({ color: 0xa71d3b, roughness: 0.6 });
const YELLOW = new THREE.MeshStandardMaterial({ color: 0xf8bb6e, roughness: 0.6 });

export const BONE = 1.18;
const FINGERS = 3;

export type Claw = { readonly root: THREE.Group; open(amount: number): void };

function tube(
  into: THREE.Object3D,
  material: THREE.Material,
  radii: readonly [number, number],
  from: number,
  to: number,
  x = 0,
): void {
  const shape = new THREE.CylinderGeometry(radii[1], radii[0], to - from, 10);
  const mesh = new THREE.Mesh(shape, material);
  mesh.position.set(x, (from + to) / 2, 0);
  into.add(mesh);
}

export function boneModel(thick: number): THREE.Group {
  const root = new THREE.Group();
  const r = thick;
  tube(root, STEEL, [r, r * 0.94], 0.06, BONE * 0.56);
  tube(root, PALE, [r * 0.52, r * 0.52], BONE * 0.56, BONE - 0.05);
  tube(root, DARK, [r * 1.16, r * 1.16], BONE * 0.52, BONE * 0.57);
  tube(root, DARK, [r * 1.14, r * 1.14], 0.1, 0.15);
  tube(root, YELLOW, [r * 1.04, r * 1.04], 0.2, 0.27);
  tube(root, DARK, [r * 1.05, r * 1.05], 0.27, 0.3);
  tube(root, YELLOW, [r * 1.04, r * 1.04], 0.3, 0.35);
  const hose = new THREE.CatmullRomCurve3(
    range(0, 6).map(
      (k) => new THREE.Vector3(r * (1.25 + 0.5 * Math.sin(k * 1.9)), (k / 5) * BONE, r * 0.4),
    ),
  );
  root.add(new THREE.Mesh(new THREE.TubeGeometry(hose, 18, r * 0.2, 6), RED));
  return root;
}

export function jointModel(size: number): THREE.Group {
  const root = new THREE.Group();
  root.add(new THREE.Mesh(new THREE.SphereGeometry(size, 14, 10), STEEL));
  for (const side of [-1, 1]) {
    const cap = new THREE.Mesh(
      new THREE.CylinderGeometry(size * 0.62, size * 0.62, 0.05, 12),
      DARK,
    );
    cap.rotation.x = Math.PI / 2;
    cap.position.z = side * size * 0.9;
    const bolt = new THREE.Mesh(
      new THREE.CylinderGeometry(size * 0.28, size * 0.28, 0.06, 8),
      PALE,
    );
    bolt.rotation.x = Math.PI / 2;
    bolt.position.z = side * (size * 0.9 + 0.03);
    root.add(cap, bolt);
  }
  return root;
}

function phalanx(long: number, wide: number, tip: number, material: THREE.Material): THREE.Mesh {
  const shape = new THREE.CylinderGeometry(tip, wide, long, 6).translate(0, long / 2, 0);
  shape.scale(1, 1, 0.75);
  return new THREE.Mesh(shape, material);
}

export function clawModel(): Claw {
  const root = new THREE.Group();
  root.add(new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 8), DARK));
  const palm = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.1, 0.12, 10), STEEL);
  palm.position.y = 0.1;
  root.add(palm);
  const fingers = range(0, FINGERS).map((k) => {
    const turn = new THREE.Group();
    turn.rotation.y = (k / FINGERS) * Math.PI * 2 + Math.PI / 2;
    turn.position.y = 0.14;
    const base = new THREE.Group();
    base.position.x = 0.1;
    const knuckle = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), DARK);
    const near = phalanx(0.21, 0.048, 0.04, STEEL);
    const far = new THREE.Group();
    far.position.y = 0.21;
    const hinge = new THREE.Mesh(new THREE.SphereGeometry(0.047, 8, 6), DARK);
    far.add(hinge, phalanx(0.23, 0.042, 0.008, PALE));
    base.add(knuckle, near, far);
    turn.add(base);
    root.add(turn);
    return { base, far };
  });
  return {
    root,
    open(amount) {
      for (const { base, far } of fingers) {
        base.rotation.z = -0.25 - 0.95 * amount;
        far.rotation.z = 1.35 - 0.75 * amount;
      }
    },
  };
}

import * as THREE from "three";

export function anaesthesiaMask(): THREE.Group {
  const mask = new THREE.Group();
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(0.065, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2),
    new THREE.MeshPhysicalMaterial({
      color: 0xf4fbff,
      transparent: true,
      opacity: 0.35,
      roughness: 0.05,
      clearcoat: 1,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  dome.scale.set(1, 0.9, 1.25);
  const cushion = new THREE.Mesh(
    new THREE.TorusGeometry(0.06, 0.014, 10, 32),
    new THREE.MeshStandardMaterial({ color: 0x1b1d20, roughness: 0.6 }),
  );
  cushion.rotation.x = Math.PI / 2;
  cushion.scale.set(1, 1.25, 1);
  const port = new THREE.Mesh(
    new THREE.CylinderGeometry(0.012, 0.014, 0.05, 16),
    new THREE.MeshStandardMaterial({ color: 0x3b7fd0, roughness: 0.4 }),
  );
  port.position.y = 0.075;
  const hose = new THREE.Mesh(
    new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0.1, 0),
        new THREE.Vector3(0, 0.25, -0.15),
        new THREE.Vector3(0.1, 0.35, -0.6),
      ]),
      24,
      0.011,
      8,
    ),
    new THREE.MeshStandardMaterial({ color: 0x5a6f80, roughness: 0.5 }),
  );
  mask.add(dome, cushion, port, hose);
  return mask;
}

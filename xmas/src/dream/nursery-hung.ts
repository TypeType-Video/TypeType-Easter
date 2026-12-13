import * as THREE from "three";
import type { Random } from "../core/random";
import { indices } from "../core/range";
import { shaded } from "./glsl";
import { flakes } from "./nursery-paint";
import { FIR, NH, NX, PRIMARY } from "./nursery-size";
import { pick } from "./pick";
import { pile } from "./pile";
import type { Solid } from "./solids";
import { V } from "./vec";
import { W, WORLD, waxMaterial } from "./world";

export function hangPaperChains(m: THREE.Matrix4, group: THREE.Group) {
  const links: [THREE.Vector3, THREE.Vector3, number][] = [];
  for (const i of indices(0, 8)) {
    const z = -2.5 - i * 4;
    links.push(
      [V(-NX, NH - 0.35, z), V(0, NH - 0.12, z - 2), 0.95],
      [V(0, NH - 0.12, z - 2), V(NX, NH - 0.35, z), 0.95],
    );
  }
  const chain = new THREE.InstancedMesh(
    new THREE.TorusGeometry(0.075, 0.014, 6, 16).scale(1, 1, 2.2),
    waxMaterial({ instanced: true, pen: 0.018, wob: 0.01, night: 1 }),
    links.length * 84,
  );
  const q = new THREE.Quaternion();
  const X = new THREE.Vector3(1, 0, 0);
  const live = { n: 0 };
  for (const [a, b, sag] of links) {
    const curve = new THREE.QuadraticBezierCurve3(
      a,
      a
        .clone()
        .lerp(b, 0.5)
        .add(V(0, -sag * 2, 0)),
      b,
    );
    for (const i of indices(0, 84)) {
      const t = (i + 0.5) / 84;
      const d = curve.getTangentAt(t);
      q.setFromUnitVectors(X, d).multiply(
        new THREE.Quaternion().setFromAxisAngle(X, i % 2 ? 0.25 : 1.82),
      );
      chain.setMatrixAt(live.n, m.compose(curve.getPointAt(t), q, V(1, 1, 1)));
      chain.setColorAt(live.n, new THREE.Color(PRIMARY[i % 6]));
      live.n += 1;
    }
  }
  group.add(chain);
}
export function hangFlakes(
  rand: Random,
  flakeMat: THREE.ShaderMaterial,
  group: THREE.Group,
  hung: { o: THREE.Object3D; s: number }[],
) {
  const threadMat = waxMaterial({ ink: "#d8d2c0", wob: 0, night: 0 });
  for (const i of indices(0, 34)) {
    const g = new THREE.PlaneGeometry(1, 1);
    const uv = g.getAttribute("uv");
    for (const k of indices(0, 4)) uv.setX(k, uv.getX(k) * 0.5 + (i % 2) * 0.5);
    const s = 0.42 + rand() * 0.42;
    const f = new THREE.Mesh(g, flakeMat);
    const drop = 1.1 + rand() * 1.1;
    const o = new THREE.Group();
    f.scale.setScalar(s);
    f.castShadow = true;
    o.position.set((rand() - 0.5) * 15, NH - drop, -1.6 - rand() * 23);
    if (Math.hypot(o.position.x - FIR[0], o.position.z - FIR[1]) < 2.2) o.position.x += 5;
    const line = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0025, 0.0025, drop - s * 0.46, 4),
      threadMat,
    );
    line.position.y = (drop + s * 0.46) / 2;
    o.add(f, line);
    group.add(o);
    hung.push({ o: f, s: 0.2 + rand() * 0.5 });
  }
}
export function cutFlakes() {
  const cut = flakes();
  const flakeMat = shaded(
    `vec4 t=texture2D(uMap,vUv); if(t.r<.5) discard; float day=dayAt(vW),s=drawnAt(vW,.5); vec3 c=mix(vec3(.985,.985,.97),vec3(.62,.82,.98),wax(vUv,.7,.035,.55)*.7)*uTint*uL; gl_FragColor=vec4(mix(rainbow(vW,.5)*s*.9,c,step(.5,day)),1.);`,
    { ...W, uMap: { value: cut } },
    { side: THREE.DoubleSide },
    `uniform sampler2D uMap;${WORLD}`,
  );
  return flakeMat;
}
export function tieBalloons(group: THREE.Group, solids: Solid[]) {
  const balloon = pile();
  for (const [x, z] of [
    [-7.6, -2.2],
    [7.4, -3.2],
    [7.8, -24],
    [-7.9, -22.4],
  ] as const) {
    solids.push({ disc: [x, z, 0.12] });
    for (const i of indices(0, 5)) {
      const a = i * 1.26;
      const h = 2 + (i % 3) * 0.32;
      const bx = x + Math.cos(a) * 0.32;
      const bz = z + Math.sin(a) * 0.32;
      balloon
        .ball(pick(PRIMARY, (i + Math.abs(Math.round(x))) % 7), 0.21, [bx, h, bz], [1, 1.22, 1])
        .add(
          new THREE.ConeGeometry(0.03, 0.05, 10),
          pick(PRIMARY, (i + Math.abs(Math.round(x))) % 7),
          [bx, h - 0.27, bz],
        );
      const g = new THREE.CylinderGeometry(0.002, 0.002, h - 0.3, 4);
      balloon.add(
        g,
        "#ffffff",
        [(bx + x) / 2, (h - 0.3) / 2, (bz + z) / 2],
        [Math.sin(a) * 0.16, 0, -Math.cos(a) * 0.16],
      );
    }
  }
  const balloons = balloon.drawn({ pen: 0.04, wob: 0.03, line: 0.013 });
  group.add(balloons);
  return balloons;
}

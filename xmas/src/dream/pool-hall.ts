import * as THREE from "three";
import { shaded } from "./glsl";
import { LAKE } from "./nursery-size";
import { PLUG, POOL } from "./pool-size";
import { f } from "./pool-stone";
import { tunnelGeo } from "./pool-well";

export function raiseHall(
  face: (
    shape: THREE.Shape | [number, number],
    at: [number, number, number],
    turn: [number, number, number],
    m?: THREE.Material,
  ) => THREE.Mesh,
  u: {
    uW: { value: number };
    uDry: { value: number };
    uReal: { value: number };
    uFoot: { value: THREE.Vector3 };
    uRipple: { value: number };
    uFade: { value: number };
    uRip: { value: THREE.Texture | null };
    uRipAt: { value: THREE.Vector3 };
    uGrab: { value: THREE.Texture | null };
    uRes: { value: THREE.Vector2 };
    uVort: { value: THREE.Vector4 };
    uSpin: { value: number };
    uSuck: { value: number };
  },
  mat: THREE.ShaderMaterial,
  group: THREE.Group,
) {
  const L = POOL.z0 - POOL.z1;
  const zc = (POOL.z0 + POOL.z1) / 2;
  const yc = (POOL.y + POOL.top) / 2;
  const h = POOL.top - POOL.y;
  const X = POOL.x;
  const bottom = new THREE.Shape(
    [
      [-X, -POOL.z0],
      [X, -POOL.z0],
      [X, -POOL.z1],
      [-X, -POOL.z1],
    ].map(([x, y]) => new THREE.Vector2(x, y)),
  );
  bottom.holes.push(
    new THREE.Path(
      new THREE.Path().absarc(PLUG.x, -PLUG.z, PLUG.r, 0, Math.PI * 2, true).getPoints(64),
    ),
  );
  face(bottom, [0, POOL.y, 0], [-Math.PI / 2, 0, 0]);
  const roof = new THREE.Shape(
    [
      [-X, POOL.z1],
      [X, POOL.z1],
      [X, POOL.z0],
      [-X, POOL.z0],
    ].map(([x, y]) => new THREE.Vector2(x, y)),
  );
  roof.holes.push(
    new THREE.Path(
      [
        [-LAKE.x, LAKE.z1],
        [LAKE.x, LAKE.z1],
        [LAKE.x, LAKE.z0],
        [-LAKE.x, LAKE.z0],
      ].map(([x, y]) => new THREE.Vector2(x, y)),
    ),
  );
  face(roof, [0, POOL.top, 0], [Math.PI / 2, 0, 0]);
  const glass = shaded(
    `float v=(vW.y-(${f(POOL.y)}))/15.; vec2 m=vW.zy; vec3 c=mix(vec3(.99,.985,.95),mix(vec3(.62,.86,.98),vec3(.36,.70,.96),v),wax(m,.2,.12,.74)); vec2 q=vec2(mod(vW.z-(${f(POOL.z0 - 8)})+5.,10.)-5.,vW.y-(${f(POOL.y + 10.6)})); float r=length(q),a=atan(q.y,q.x); float sun=smoothstep(.62,.56,r+.05*vn(vec2(a*4.,1.)))+smoothstep(.16,.09,abs(fract(a*1.91)-.5))*step(.78,r)*step(r,1.25); c=mix(c,vec3(1.,.80,.12),clamp(sun,0.,1.)*(.55+.45*wax(m,.6,.06,.9))); c=mix(c,vec3(.45,.80,.42),smoothstep(.03,-.03,vW.y-(${f(POOL.y + 4.2)})-.5*sin(vW.z*.9))*wax(m+4.,1.1,.09,.85)); gl_FragColor=vec4(c*1.06,1.);`,
    u,
  );
  for (const e of [-1, 1]) {
    const s = new THREE.Shape(
      [
        [-L / 2, 0],
        [L / 2, 0],
        [L / 2, h],
        [-L / 2, h],
      ].map(([x, y]) => new THREE.Vector2(x, y)),
    );
    for (const at = { z: POOL.z0 - 8 }; at.z > POOL.z1 + 3; at.z -= 10) {
      const hole = new THREE.Path();
      const cx = e > 0 ? at.z - zc : -(at.z - zc);
      hole.moveTo(cx - 1.5, 4);
      hole.absarc(cx, 11, 1.5, Math.PI, 0, true);
      hole.lineTo(cx + 1.5, 4);
      hole.absarc(cx, 4, 1.5, 0, Math.PI, true);
      s.holes.push(hole);
      const tunnel = new THREE.Mesh(tunnelGeo(1.5, 7, 0.7), mat);
      tunnel.position.set(e * X, POOL.y + 4, at.z);
      tunnel.rotation.y = e > 0 ? Math.PI / 2 : -Math.PI / 2;
      group.add(tunnel);
    }
    face(s, [e * X, POOL.y, zc], [0, e > 0 ? -Math.PI / 2 : Math.PI / 2, 0]);
    face([L, h], [e * (X + 0.7), yc, zc], [0, e > 0 ? -Math.PI / 2 : Math.PI / 2, 0], glass);
  }
  face([2 * X, h], [0, yc, POOL.z0], [0, Math.PI, 0]);
  face([2 * X, h], [0, yc, POOL.z1], [0, 0, 0]);
  return { h, X, L, zc };
}

import * as THREE from "three";
import { indices } from "../core/range";
import { straight } from "./bricks";
import { G, HEAD, TAIL } from "./glsl";
import { EDGE, SHIFT } from "./valley-size";
import { TX, TZ } from "./valley-trail";
import { after, groundMaterial, W, WORLD } from "./world";

function hills(): THREE.Group {
  const group = new THREE.Group();
  const z1 = -SHIFT - 62;
  const N = 130;
  [
    [17.4, 2.8, "#bfe3f6", 1],
    [24, 5.2, "#a9d8b8", 2],
    [36, 9.5, "#c9c2ee", 3],
    [52, 15, "#9fc7ef", 4],
  ].forEach(([far = 0, high = 0, ink, seed]) => {
    if (typeof far !== "number" || typeof high !== "number" || typeof seed !== "number") return;
    for (const side of [-1, 1]) {
      const pos: number[] = [];
      const uv: number[] = [];
      const idx: number[] = [];
      for (const i of indices(0, N + 1)) {
        const z = 16 + (z1 - 16) * (i / N);
        const top =
          high *
          (0.72 + 0.3 * Math.sin(z * 0.11 + seed * 3 + side) + 0.16 * Math.sin(z * 0.29 + seed));
        const x = side * (far + 1.6 * Math.sin(z * 0.06 + seed));
        pos.push(x, -0.6, z, x, top, z);
        uv.push(top + 0.6, z, 0, z);
        if (i) {
          const k = i * 2;
          idx.push(k - 2, k - 1, k, k, k - 1, k + 1);
        }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
      g.setIndex(idx);
      g.computeVertexNormals();
      const m = new THREE.Mesh(
        g,
        new THREE.ShaderMaterial({
          side: THREE.DoubleSide,
          uniforms: {
            ...G,
            ...W,
            uInk: { value: new THREE.Color(String(ink)) },
            uKey: { value: seed * 0.21 + (side + 1) * 0.05 },
          },
          vertexShader:
            "varying vec3 vW,vN; varying vec2 vUv; void main(){ vUv=uv; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vN=normal; gl_Position=projectionMatrix*viewMatrix*w; }",
          fragmentShader: `${HEAD}${WORLD} uniform vec3 uInk; uniform float uKey; void main(){ vec2 m=vec2(vW.z,vW.y); float cut=vUv.x+.16*(vn(vec2(vW.z*2.3,uKey*40.))-.5); vec3 c=wonder(uInk,m,uKey,vW,vec3(0.,.4,.9),.16+uKey*.2,.28); float day=dayAt(vW),s=drawnAt(vW,uKey); float w=.16+.10*uKey; float line=smoothstep(w*.5,.0,abs(cut-w)-.02)*step(.32,tooth(m)); c=mix(c,vec3(.985,.975,.95)*uTint*uL,smoothstep(w+.02,w-.02,cut)*day); c=mix(c,mix(rainbow(vW,uKey)*s*1.1,uInk*uInk*.45,day),line*mix(s,1.,day)); gl_FragColor=vec4(c,1.); ${TAIL}}`,
        }),
      );
      group.add(m);
    }
  });
  return group;
}
export function layGround(trailU: { uTrail: { value: THREE.Texture | null } }, group: THREE.Group) {
  const ground = new THREE.Mesh<THREE.BufferGeometry>(
    new THREE.PlaneGeometry(1, 1),
    after(
      groundMaterial(
        `float drift=vn(vW.xz*.22)*.6+vn(vW.xz*.7)*.4; ink=mix(vec3(.80,.90,.99),vec3(.62,.80,.97),smoothstep(.45,.75,drift)); ink=mix(ink,vec3(.80,.93,.74),smoothstep(.62,.74,vn(vW.xz*.31+9.))*.8); pen=.11;`,
        trailU,
        "uniform sampler2D uTrail;",
      ),
      `
   float g=texture2D(uTrail,vec2((vW.x+${(TX / 2).toFixed(1)})/${TX.toFixed(1)},-vW.z/${TZ.toFixed(1)})).r; float st=strokes(vW.xz,.6+1.2*vn(vW.xz*.45),.05)*.72+.28*strokes(vW.xz+7.,-.7,.04); float rub=smoothstep(0.,.12,g*1.08-st); vec3 hue=hsl(fract(vW.x*.10+vW.z*.055+.25*vn(vW.xz*.5)),.93,.60); c=mix(c,hue*mix(1.,.97*uL,day)*(.86+.2*tooth(vW.xz)),rub*mix(1.,.80*wax(vW.xz,.9,.06,.86),day));`,
    ),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(0, -0.004, 16 - (SHIFT + 78) / 2);
  ground.receiveShadow = true;

  const keep = new THREE.Shape(
    [
      [-65, -16],
      [65, -16],
      [65, SHIFT + 62],
      [-65, SHIFT + 62],
    ].map(([x, y]) => new THREE.Vector2(x, y)),
  );
  keep.holes.push(
    new THREE.Path(
      [
        [-9, SHIFT],
        [9, SHIFT],
        [9, SHIFT + 36],
        [-9, SHIFT + 36],
      ].map(([x, y]) => new THREE.Vector2(x, y)),
    ),
  );
  ground.geometry = new THREE.ShapeGeometry(keep);
  ground.position.set(0, -0.004, 0);
  group.add(ground, hills());
  for (const e of [-1, 1])
    for (const w of [
      straight(e * 2.9, -0.1, e * EDGE, -0.1, [0, -1], 2.1, 0.4, 0, 1),
      straight(e * EDGE, 0.1, e * EDGE, -SHIFT, [-e, 0], 2.1, 0.4, 0, 1),
      straight(e * EDGE, -SHIFT + 0.1, e * 8.8, -SHIFT + 0.1, [0, 1], 2.1, 0.4, 0, 1),
    ]) {
      w.castShadow = true;
      group.add(w);
    }
}

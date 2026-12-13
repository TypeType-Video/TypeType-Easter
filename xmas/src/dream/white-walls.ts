import * as THREE from "three";
import { indices } from "../core/range";
import { shaded } from "./glsl";
import { CEILING, scribbled } from "./white-paint";
import { D, DOOR, HIGH, LINTEL, W } from "./white-size";

export function raiseWalls(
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
  const BLANK = "vec3(.945,.942,.93)";
  const side = (seed: number): THREE.ShaderMaterial =>
    shaded(
      `
    vec4 t=texture2D(uMap,vUv); float row=floor(vUv.y*27.+vn(vec2(vUv.x*3.,1.))*1.4); float pen=smoothstep(0.,.05,uInk*1.75-h11(row+${seed}.)*.7-vUv.x); t*=pen;
    vec3 base=vec3(.965,.963,.955)*(.985+.015*vn(vUv*300.)); vec3 l=lightAt(vW,vN); float far=distance(vW,uScreen.xyz); float g=smoothstep(0.,1.2,uGold*7.-far); vec3 gold=vec3(1.,.56,.13)*(1.08+.28*sin(uTime*1.7+far*3.+vn(vUv*20.)*6.));
    vec3 ink=mix(t.rgb*l,gold*t.a,g); vec3 col=base*l*(1.-t.a*mix(1.,.55,g))+ink; col+=gold*textureLod(uMap,vUv,5.5).a*g*.16; gl_FragColor=vec4(mix(${BLANK},col,uShape),1.);`,
      { ...u, uMap: { value: scribbled(seed) } },
      {},
      `uniform sampler2D uMap;${light}`,
    );
  const holed = new THREE.Shape([
    new THREE.Vector2(-W, 0),
    new THREE.Vector2(-DOOR, 0),
    new THREE.Vector2(-DOOR, LINTEL),
    new THREE.Vector2(DOOR, LINTEL),
    new THREE.Vector2(DOOR, 0),
    new THREE.Vector2(W, 0),
    new THREE.Vector2(W, HIGH),
    new THREE.Vector2(-W, HIGH),
  ]);
  const front = new THREE.ShapeGeometry(holed);
  const uv = front.getAttribute("uv");
  for (const i of indices(0, uv.count)) uv.setXY(i, (uv.getX(i) + W) / (2 * W), uv.getY(i) / HIGH);
  const plane = (): THREE.PlaneGeometry => new THREE.PlaneGeometry(D, HIGH);
  const f = new THREE.Mesh(front, side(31));
  const b = new THREE.Mesh(plane(), side(47));
  const l = new THREE.Mesh(plane(), side(59));
  const r = new THREE.Mesh(plane(), side(73));
  b.position.set(0, HIGH / 2, D);
  b.rotation.y = Math.PI;
  l.position.set(-W, HIGH / 2, D / 2);
  l.rotation.y = Math.PI / 2;
  r.position.set(W, HIGH / 2, D / 2);
  r.rotation.y = -Math.PI / 2;
  group.add(f, b, l, r);
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(2 * W, D),
    shaded(
      `vec2 q=vW.xz/.65; vec2 e=abs(fract(q)-.5); vec2 w=fwidth(q)*.8; float line=max(smoothstep(.492-w.x,.492,e.x),smoothstep(.492-w.y,.492,e.y)); float v=fbm(vW.xz*1.3+vn(vW.xz*3.)*.7); vec3 c=mix(vec3(.93,.93,.925),vec3(.83,.835,.845),smoothstep(.52,.7,v)*.5); c=mix(c,vec3(.72),line*.5); gl_FragColor=vec4(mix(${BLANK},c*lightAt(vW,vN),uShape),1.);`,
      u,
      {},
      light,
    ),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.z = D / 2;
  const roof = new THREE.Mesh(
    new THREE.PlaneGeometry(2 * W, D),
    shaded(
      `vec3 l=lightAt(vW,vN); vec4 t=texture2D(uMap,vUv); t*=smoothstep(0.,.08,uInk*1.6-length(vUv-.5)-.12*vn(vUv*9.)); float far=distance(vW,uScreen.xyz); float g=smoothstep(0.,1.2,uGold*7.-far); vec3 gold=vec3(1.,.56,.13)*(1.08+.28*sin(uTime*1.7+far*3.+vn(vUv*20.)*6.)); vec3 c=vec3(.95)*l*(1.-t.a*mix(1.,.55,g))+mix(t.rgb*l,gold*t.a,g); c+=gold*textureLod(uMap,vUv,5.5).a*g*.16; gl_FragColor=vec4(mix(${BLANK},c,uShape),1.);`,
      { ...u, uMap: { value: scribbled(CEILING) } },
      {},
      `uniform sampler2D uMap;${light}`,
    ),
  );
  roof.rotation.x = Math.PI / 2;
  roof.position.set(0, HIGH, D / 2);
  group.add(floor, roof);
  return BLANK;
}

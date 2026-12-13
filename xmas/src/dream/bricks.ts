import * as THREE from "three";
import { G, HEAD, TAIL, VERT } from "./glsl";
import { W, WORLD } from "./world";

export type Post = { at: THREE.Vector3; up: THREE.Vector3; face: THREE.Vector3; h: number };
const mats = new Map<number, THREE.ShaderMaterial>();

function brickMaterial(snow = 0): THREE.ShaderMaterial {
  const known = mats.get(snow);
  if (known) return known;
  const m = new THREE.ShaderMaterial({
    uniforms: {
      ...G,
      ...W,
      uSnow: { value: snow },
    },
    side: THREE.DoubleSide,
    vertexShader: VERT.replace(
      "varying vec2 vUv;",
      "varying vec2 vUv; attribute float aTop; varying float vTop;",
    ).replace("vUv=uv;", "vUv=uv; vTop=aTop;"),
    fragmentShader: `${HEAD}${WORLD} varying float vTop; uniform float uSnow; void main(){ vec3 n=normalize(gl_FrontFacing?vN:-vN); vec2 m=vUv+.035*(vec2(vn(vUv*2.3),vn(vUv*2.3+7.))-.5); float row=floor(m.y/.235),x=m.x/.50+.5*mod(row,2.)+.12*(h11(row+3.)-.5); vec2 b=vec2(fract(x),fract(m.y/.235)); vec2 id=vec2(floor(x),row);
      float e=min(min(b.x,1.-b.x)*.50,min(b.y,1.-b.y)*.235)+.010*(vn(m*11.)-.5),px=fwidth(vUv.y)+fwidth(vUv.x)*.5; float brick=smoothstep(.016-px,.030+px,e),line=smoothstep(.016+px,.0,abs(e-.024))*step(.26,tooth(m)); float r=h21(id+3.);
      vec3 ink=mix(vec3(.93,.27,.20),vec3(.73,.13,.15),h21(id+11.)); ink=mix(ink,vec3(.98,.47,.27),step(.80,r)); ink=mix(ink,vec3(.985,.93,.87),step(.955,r));
      float day=dayAt(vW),s=drawnAt(vW,.4),key=.1+.8*h21(id+29.); vec3 c=wonder(ink,m,key,vW,n,.034,.22); float lit=clamp(dot(n,uSunDir)*.4+.66,0.,1.);
      c=mix(c,vec3(.955,.925,.87)*(.82+.2*lit)*uTint*uL,(1.-brick)*day); c=mix(c,vec3(.36,.05,.09)*uTint*(.3+.7*uL),line*day*.85); c+=rainbow(vW,.4)*s*line*(1.-day)*1.05;
      float top=vTop-vUv.y; float cap=smoothstep(.16,.13,top+.07*sin(vUv.x*2.1)+.05*(vn(vUv*3.)-.5))*uSnow; c=mix(c,mix(rainbow(vW,.7)*s*.5*step(.6,strokes(m,.2,.02)),mix(vec3(.80,.90,.99),vec3(.985,.99,1.),wax(m,.4,.06,.8))*uTint*uL,day),cap); float edge=smoothstep(.030+px,.008,top)*(1.-uSnow)*step(.3,tooth(m)); c=mix(c,vec3(.36,.05,.09)*uTint*uL,edge*day*.8);
      gl_FragColor=vec4(c,1.); ${TAIL}}`,
  });
  mats.set(snow, m);
  return m;
}

export function brickWall(posts: Post[], thick: number, snow = 0, from = 0): THREE.Mesh {
  const pos: number[] = [];
  const nor: number[] = [];
  const uv: number[] = [];
  const top: number[] = [];
  const idx: number[] = [];
  const p = new THREE.Vector3();
  const put = (
    q: Post,
    side: number,
    y: number,
    n: THREE.Vector3,
    u: number,
    v: number,
  ): number => {
    p.copy(q.at)
      .addScaledVector(q.up, y)
      .addScaledVector(q.face, side * thick * 0.5);
    pos.push(p.x, p.y, p.z);
    nor.push(n.x, n.y, n.z);
    uv.push(u, v);
    top.push(q.h);
    return pos.length / 3 - 1;
  };
  const quad = (a: number, b: number, c: number, d: number): void => {
    idx.push(a, b, c, b, d, c);
  };
  const live = { way: 0 };
  posts.forEach((q, i) => {
    const before = posts[i - 1];
    const was = live.way;
    if (before) live.way += before.at.distanceTo(q.at);
    if (!before) return;
    for (const side of [1, -1]) {
      const n0 = before.face.clone().multiplyScalar(side);
      const n1 = q.face.clone().multiplyScalar(side);
      quad(
        put(before, side, from, n0, was, from),
        put(q, side, from, n1, live.way, from),
        put(before, side, before.h, n0, was, before.h),
        put(q, side, q.h, n1, live.way, q.h),
      );
    }
    quad(
      put(before, 1, before.h, before.up, was, before.h),
      put(q, 1, q.h, q.up, live.way, q.h),
      put(before, -1, before.h, before.up, was, before.h - thick * 0.2),
      put(q, -1, q.h, q.up, live.way, q.h - thick * 0.2),
    );
    if (from)
      quad(
        put(before, 1, from, before.up, was, from),
        put(q, 1, from, q.up, live.way, from),
        put(before, -1, from, before.up, was, from + thick),
        put(q, -1, from, q.up, live.way, from + thick),
      );
  });
  for (const i of [0, posts.length - 1]) {
    const q = posts[i];
    const other = posts[i ? i - 1 : 1];
    if (!q || !other) continue;
    const n = q.at.clone().sub(other.at).normalize();
    quad(
      put(q, 1, from, n, 0, from),
      put(q, -1, from, n, thick, from),
      put(q, 1, q.h, n, 0, q.h),
      put(q, -1, q.h, n, thick, q.h),
    );
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute("aTop", new THREE.Float32BufferAttribute(top, 1));
  g.setIndex(idx);
  g.computeBoundingSphere();
  return new THREE.Mesh(g, brickMaterial(snow));
}

export function straight(
  x0: number,
  z0: number,
  x1: number,
  z1: number,
  face: [number, number],
  h: number,
  thick: number,
  y = 0,
  snow = 0,
  from = 0,
): THREE.Mesh {
  const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 4));
  const up = new THREE.Vector3(0, 1, 0);
  const f = new THREE.Vector3(face[0], 0, face[1]);
  return brickWall(
    Array.from(
      { length: n + 1 },
      (_, i): Post => ({
        at: new THREE.Vector3(x0 + ((x1 - x0) * i) / n, y, z0 + ((z1 - z0) * i) / n),
        up,
        face: f,
        h,
      }),
    ),
    thick,
    snow,
    from,
  );
}

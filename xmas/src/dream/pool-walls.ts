import * as THREE from "three";
import { CELLS, type Cell } from "./brush";
import { G, HEAD, TAIL } from "./glsl";
import { clear, POOL } from "./pool-size";
import { STONE } from "./pool-stone";

export function drawWalls(
  D: (d: number) => number,
  X: number,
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
  run: { uRun: { value: number }; uMap: { value: THREE.Texture<unknown, THREE.TextureEventMap> } },
  group: THREE.Group,
) {
  const A_: [Cell, number, number, number, number][] = [
    ["sun", 0, 15, 7, 0.2],
    ["house", -3.4, 24, 6.2, -0.15],
    ["family", 3.2, 31, 6.8, 0.12],
    ["cat", -3.4, 39, 5.6, 0.2],
    ["boat", 2.8, 46, 6, -0.2],
    ["rainbow", -1, 54, 7, 0.1],
    ["heart", 3.4, 61, 5, -0.1],
    ["daisy", -2.6, 68, 5.6, 0.1],
    ["snowman", 3, 75, 6, 0.15],
    ["tulip", -3, 82, 5.4, -0.1],
    ["star", 2, 89, 5, 0.2],
  ];
  const art: {
    cell: Cell;
    at: [number, number, number];
    size: number;
    turn: number;
    wall?: -1 | 1;
  }[] = A_.filter(([, x, d, size]) => clear(x, d, 2.2 + size * 0.62)).map(
    ([cell, x, d, size, turn]) => ({ cell, at: [x, POOL.y, D(d)], size, turn }),
  );
  const RIGHT_WALL: readonly Cell[] = [
    "rainbow",
    "fir",
    "gift",
    "butterfly",
    "violet",
    "house",
    "star",
    "fish",
  ];
  const LEFT_WALL: readonly Cell[] = [
    "tulip",
    "cat",
    "sun",
    "heart",
    "boat",
    "snowman",
    "daisy",
    "family",
  ];
  RIGHT_WALL.forEach((cell, i) => {
    for (const e of [-1, 1] as const)
      art.push({
        cell: e > 0 ? cell : (LEFT_WALL[i] ?? "sun"),
        at: [e * X, POOL.y + 4.4 + ((i * 3 + (e > 0 ? 1 : 0)) % 4) * 1.1, D(13 + i * 10)],
        size: 5.4,
        turn: 0,
        wall: e,
      });
  });
  art.forEach((d, i) => {
    const long = d.wall ? 1 : 1.5;
    const geo = new THREE.PlaneGeometry(d.size, d.size * long);
    const m = new THREE.ShaderMaterial({
      uniforms: {
        ...G,
        ...u,
        ...run,
        uCell: { value: CELLS.indexOf(d.cell) },
        uLong: { value: long },
        uSeed: { value: i * 7.7 },
      },
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3,
      premultipliedAlpha: true,
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
      vertexShader:
        "varying vec3 vW,vN; varying vec2 vUv; void main(){ vUv=uv; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vN=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*viewMatrix*w; }",
      fragmentShader: `uniform sampler2D uMap; uniform float uCell,uRun,uLong,uSeed; ${HEAD}${STONE}
       vec4 pick(vec2 p){ if(p.x<.01||p.y<.01||p.x>.99||p.y>.99) return vec4(0); vec2 c=vec2(mod(uCell,4.),floor(uCell/4.)); return textureGrad(uMap,vec2((c.x+p.x)/4.,1.-(c.y+1.-p.y)/4.),dFdx(vUv)*.25,dFdy(vUv)*.25); }
       void main(){ vec2 p=vec2(vUv.x,vUv.y*uLong-(uLong-1.)); float under=smoothstep(.05,-.1,vW.y-uW); vec2 sw=(vec2(vn(p*5.+uTime*.35),vn(p*5.-uTime*.3+30.))-.5)*.03*under; p+=sw;
        float streak=pow(vn(vec2(p.x*34.+uSeed,1.5))*.65+vn(vec2(p.x*90.+uSeed,4.))*.35,1.7); float len=uRun*(.12+1.15*streak); vec4 t=vec4(0); for(int k=0;k<14;k++){ float s=float(k)/13.; vec2 o=vec2((vn(vec2(p.y*6.+uSeed,s*3.))-.5)*.03*uRun*s*2.,s*len); vec4 q=pick(p+o)*(1.-s*.72); t=t+q*(1.-t.a)*mix(1.,.42,step(.01,s)*.6); }
        t*=mix(1.,.86,uRun); vec2 tuv=abs(vN.y)>.5?vW.xz:vW.zy; vec3 l=stone(vW,vN,tuv,.8)/vec3(.86,.945,.94); gl_FragColor=vec4(t.rgb*min(l*1.06,vec3(1.35)),t.a); ${TAIL}}`,
    });
    const o = new THREE.Mesh(geo, m);
    const shift = (d.size * (long - 1)) / 2;
    if (d.wall) {
      o.position.set(d.at[0] - d.wall * 0.012, d.at[1], d.at[2]);
      o.rotation.y = d.wall > 0 ? -Math.PI / 2 : Math.PI / 2;
    } else {
      o.position.set(d.at[0], d.at[1] + 0.008 + i * 0.0006, d.at[2] - shift);
      o.rotation.set(-Math.PI / 2, 0, d.turn * 0.5);
    }
    o.renderOrder = 1;
    group.add(o);
  });
}

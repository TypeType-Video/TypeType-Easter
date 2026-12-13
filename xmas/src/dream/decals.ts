import * as THREE from "three";
import { atlas, CELLS, type Cell } from "./brush";
import { type Bend, bentGeometry, POINTS } from "./decals-bent";
import { G, HEAD } from "./glsl";
import { W, WORLD } from "./world";

export type Decal = {
  cell: Cell;
  at: THREE.Vector3;
  normal?: THREE.Vector3;
  up?: THREE.Vector3;
  size: number;
  turn?: number;
  lit?: number;
  paper?: boolean;
  tint?: number;
};
const live: { sheet: THREE.Texture | null } = { sheet: null };
export function atlasTexture(): THREE.Texture {
  if (live.sheet) return live.sheet;
  live.sheet = new THREE.CanvasTexture(atlas(1024));
  live.sheet.colorSpace = THREE.SRGBColorSpace;
  live.sheet.anisotropy = 8;
  live.sheet.premultiplyAlpha = true;
  return live.sheet;
}

type Look = { glow?: number; world?: boolean; flat?: boolean };

function decalMaterial(opts: Look) {
  const u = {
    uMap: { value: atlasTexture() },
    uDay: { value: 0 },
    uGlow: { value: opts.glow ?? 1 },
    uInk: { value: 1 },
  };
  const held = opts.flat ? "" : "*instanceMatrix";
  const turned = opts.flat ? "" : "*mat3(instanceMatrix)";
  const mat = new THREE.ShaderMaterial({
    uniforms: { ...G, ...(opts.world ? W : {}), ...u },
    transparent: true,
    depthWrite: false,
    premultipliedAlpha: true,
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
    side: THREE.DoubleSide,
    vertexShader: `attribute vec4 aInfo; attribute float aLit; varying vec4 vI; varying float vL; varying vec3 vW,vN; varying vec2 vUv; void main(){ vI=aInfo; vL=aLit; vUv=uv; vec4 w=modelMatrix${held}*vec4(position,1.); vW=w.xyz; vN=normalize(mat3(modelMatrix)${turned}*normal); gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `uniform sampler2D uMap; uniform float uDay,uGlow,uInk; varying vec4 vI; varying float vL; ${HEAD}${opts.world ? WORLD : ""}
void main(){ float cell=floor(vI.x+.5); vec2 c=vec2(mod(cell,4.),floor(cell/4.)); float tick=floor(uTime*5.+vI.y*7.);
 vec2 wob=(vec2(vn(vUv*7.+tick*3.1),vn(vUv*7.+tick*5.7+40.))-.5)*.012; vec2 u=clamp(vUv+wob,.004,.996); vec2 at=vec2((c.x+u.x)/4.,1.-(c.y+1.-u.y)/4.);
 vec4 t=texture2D(uMap,at); float grow=smoothstep(0.,.25,vL*1.35-(vUv.y*.8+.22*(vn(vUv*9.+vI.y*30.)-.5)-.05)); float paper=vI.z; grow=mix(grow,1.,paper); t*=grow*uInk;
 vec3 day=${opts.world ? "uTint*uL*dayAt(vW)" : "vec3(uDay)"}+carried(vW,vN)*.9; float shine=vL*(1.-paper); vec3 ink=t.rgb*(day+shine*(1.15+.12*sin(uTime*2.+vI.y*20.))); float a=t.a*clamp(max(max(day.r,max(day.g,day.b))*1.4,shine*1.4),0.,1.);
 vec2 e=min(vUv,1.-vUv); vec3 halo=textureLod(uMap,vec2((c.x+mix(.5,vUv.x,.9))/4.,1.-(c.y+1.-mix(.5,vUv.y,.9))/4.),7.).rgb*smoothstep(0.,.3,min(e.x,e.y)); vec3 col=ink+halo*shine*grow*uGlow*(1.-clamp(day.r,0.,1.)*.85)*.75;
 if(paper>.5){ float edge=step(.03,min(e.x,e.y)); vec3 sheet=vec3(.985,.975,.94)*(.94+.06*vn(vUv*40.)); float bend=.93+.07*sin(vUv.y*3.+vI.y*9.); float tape=step(abs(vUv.x-.5),.1)*step(.955,vUv.y); col=mix(sheet*bend*(1.-t.a)*day+t.rgb*day*bend,vec3(.9,.82,.55)*day,tape*.8); a=1.; }
 gl_FragColor=vec4(col,a);
 float fd=distance(vW,cameraPosition)*uFogD; float ff=exp(-fd*fd); gl_FragColor.rgb=mix(uFogC*gl_FragColor.a,gl_FragColor.rgb,ff);
 #include <colorspace_fragment>
}`,
  });
  return { mat, u };
}

export function bentDecals(list: Decal[], bends: readonly Bend[], opts: Look = {}) {
  const geo = bentGeometry(list, bends);
  const lit = new THREE.BufferAttribute(new Float32Array(list.length * POINTS), 1);
  lit.setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute("aLit", lit);
  const { mat, u } = decalMaterial({ ...opts, flat: true });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = 2;
  return {
    mesh,
    u,
    setLit(i: number, v: number): void {
      lit.array.fill(v, i * POINTS, (i + 1) * POINTS);
      lit.needsUpdate = true;
    },
  };
}

export function decals(list: Decal[], opts: Look = {}) {
  const geo = new THREE.InstancedBufferGeometry();
  const plane = new THREE.PlaneGeometry(1, 1);
  geo.index = plane.index;
  for (const n of ["position", "uv", "normal"]) geo.setAttribute(n, plane.getAttribute(n));
  const info = new THREE.InstancedBufferAttribute(new Float32Array(list.length * 4), 4);
  const lit = new THREE.InstancedBufferAttribute(new Float32Array(list.length), 1);
  lit.setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute("aInfo", info);
  geo.setAttribute("aLit", lit);
  const { mat, u } = decalMaterial(opts);
  const mesh = new THREE.InstancedMesh(geo, mat, list.length);
  const m = new THREE.Matrix4();
  const x = new THREE.Vector3();
  const y = new THREE.Vector3();
  const z = new THREE.Vector3();
  const q = new THREE.Quaternion();
  list.forEach((d, i) => {
    z.copy(d.normal ?? new THREE.Vector3(0, 0, 1)).normalize();
    y.copy(
      d.up ?? (Math.abs(z.y) > 0.9 ? new THREE.Vector3(0, 0, -1) : new THREE.Vector3(0, 1, 0)),
    );
    x.crossVectors(y, z).normalize();
    y.crossVectors(z, x);
    q.setFromAxisAngle(z, d.turn ?? 0);
    x.applyQuaternion(q);
    y.applyQuaternion(q);
    m.makeBasis(x.multiplyScalar(d.size), y.multiplyScalar(d.size), z).setPosition(d.at);
    mesh.setMatrixAt(i, m);
    info.setXYZW(i, CELLS.indexOf(d.cell), (i * 0.618) % 1, d.paper ? 1 : 0, 0);
    lit.setX(i, d.lit ?? 0);
  });
  mesh.frustumCulled = false;
  mesh.renderOrder = 2;
  return {
    mesh,
    u,
    list,
    setLit(i: number, v: number): void {
      if (Math.abs(lit.getX(i) - v) > 0.001) {
        lit.setX(i, v);
        lit.needsUpdate = true;
      }
    },
    lit: (i: number): number => lit.getX(i),
  };
}

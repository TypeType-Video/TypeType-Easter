import * as THREE from "three";
import { N, R } from "./drain-pipe";
import type { Sea } from "./drain-state";
import { G, HEAD, shaded, VERT } from "./glsl";
import { pile } from "./pile";
import { PLUG, POOL } from "./pool-size";
import { LIGHT } from "./pool-stone";
import { waxMaterial } from "./world";

export function setPlug(sea: Sea, plug: THREE.Group) {
  const data = new Uint8Array(N * N);
  const tex = new THREE.DataTexture(data, N, N, THREE.RedFormat);
  tex.minFilter = tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  const u = { uRub: { value: tex }, uEat: { value: 0 }, uFlow: { value: 0 }, uShaft: { value: 0 } };
  const disc = new THREE.Mesh(
    new THREE.CircleGeometry(R, 72).rotateX(-Math.PI / 2),
    shaded(
      `vec2 m=vW.xz-vec2(0.,${PLUG.z.toFixed(2)}); float r=length(m)/${R.toFixed(2)},a=atan(m.y,m.x); float bare=texture2D(uRub,m/${(2 * R).toFixed(2)}+.5).r+uEat+.55*(fbm(m*2.6)-.5)+.25*(tooth(m*1.2)-.5); if(bare>.62) discard;
    vec3 red=vec3(.93,.21,.19); vec3 c=mix(vec3(.97,.95,.92),red,wax(m,.6,.075,.93)*.97); c=mix(c,vec3(.70,.08,.14),wax(m+3.,-.8,.12,.7)*.6); float g=step(.30,tooth(m)); float wob=.02*(vn(vec2(a*6.,r*4.))-.5); for(int i=0;i<3;i++){ float q=.94-.2*float(i); c=mix(c,vec3(.34,.03,.09),smoothstep(.022,.008,abs(r-q+wob))*g); } c=mix(c,vec3(1.,.55,.5),smoothstep(.10,.03,abs(r-.84))*smoothstep(.2,.9,sin(a*2.+.6))*.5*g); float rib=abs(fract(a*1.2732)-.5); c=mix(c,vec3(.34,.03,.09),smoothstep(.05,.02,rib*r)*step(.2,r)*step(r,.52)*g);
    c=mix(c,vec3(1.06,1.05,1.),smoothstep(.36,.60,bare)); c=wet(c,vW,vN)+carried(vW,vN)*c; gl_FragColor=vec4(c,1.);`,
      { ...sea.u, ...u, uDry: { value: 0 } },
      {},
      `uniform sampler2D uRub; uniform float uEat;${LIGHT}`,
    ),
  );
  disc.position.set(0, POOL.y + 0.13, PLUG.z);
  disc.frustumCulled = false;
  const rimP = pile();
  rimP.add(new THREE.TorusGeometry(R, 0.12, 12, 64).rotateX(Math.PI / 2), "#c9262a", [0, 0.06, 0]);
  const rim = rimP.drawn({ pen: 0.07, wob: 0.04, line: 0.03 });
  rim.position.set(0, POOL.y, PLUG.z);
  const ringP = pile();
  ringP
    .add(new THREE.TorusGeometry(0.42, 0.075, 12, 36), "#8f97ad", [0, 0.5, 0])
    .box("#8f97ad", [0.34, 0.12, 0.34], [0, 0.07, 0]);
  const ring = ringP.drawn({ pen: 0.05, wob: 0.03, line: 0.025 });
  ring.position.set(0, POOL.y + 0.13, PLUG.z);
  const LINKS = 46;
  const chain = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.13, 14, 10),
    waxMaterial({ pen: 0.035, ink: "#ffc531", instanced: true }),
    LINKS,
  );
  const M = new THREE.Matrix4();
  chain.frustumCulled = false;
  const buoyP = pile();
  buoyP.ball("#ef4b45", 0.62, [0, 0, 0]).tube("#fffaf0", 0.64, 0.2, [0, 0, 0]);
  const buoy = buoyP.drawn({ pen: 0.07, wob: 0.04, line: 0.035 });
  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(3.1, PLUG.r * 0.92, 13, 48, 1, true).translate(0, 6.5, 0),
    new THREE.ShaderMaterial({
      uniforms: { ...G, ...sea.u, ...u },
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      vertexShader: VERT,
      fragmentShader: `${HEAD} uniform float uShaft,uW; void main(){ float a=atan(vW.x,vW.z-(${PLUG.z.toFixed(2)})); float n=vn(vec2(a*5.+uTime*.12,1.))*.6+vn(vec2(a*13.-uTime*.2,vW.y*.2))*.4; float e=pow(1.-vUv.y,1.5)*smoothstep(0.,.03,vUv.y); gl_FragColor=vec4(vec3(.9,1.,.92)*e*pow(n,2.2)*.42*uShaft*step(vW.y,uW),1.);
 #include <colorspace_fragment>
 }`,
    }),
  );
  shaft.position.set(0, POOL.y, PLUG.z);
  shaft.renderOrder = 4;
  shaft.frustumCulled = false;
  plug.add(disc, rim, ring, chain, buoy, shaft);
  return { u, data, tex, LINKS, chain, M, buoy, ring, disc };
}

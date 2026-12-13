import * as THREE from "three";
import { bulbShape, cordOf } from "../lamps/bulb-shape";
import { G, HEAD, shaded } from "./glsl";
import { D, HIGH } from "./white-size";

const CORD = 0.78;
const REACH = 0.6;
export const BULB = `uniform vec3 uBulb,uHook; vec3 bulb(vec3 p,vec3 n){ vec3 d=uBulb-p; float l=length(d); d/=l; float near=1./(1.+l*l*.2); float cap=smoothstep(.90,.985,dot(-d,uHook)); return (.79+.40*(.45+.55*max(0.,dot(n,d)))*near*(1.-.75*cap))*mix(vec3(1.),vec3(1.05,1.,.87),near*.8); }`;

export function hangBulb(
  BLANK: string,
  u: {
    uShape: { value: number };
    uBright: { value: number };
    uScreen: { value: THREE.Vector4 };
    uBulb: { value: THREE.Vector3 };
    uHook: { value: THREE.Vector3 };
  },
  group: THREE.Group,
) {
  const own =
    "uniform float uShape,uBright; uniform vec4 uScreen; float seen(){ return min(1.,uBright*1.8+uScreen.w); }";
  const shown = (c: string): string => `gl_FragColor=vec4(mix(${BLANK},(${c})*seen(),uShape),1.);`;
  const hang = new THREE.Group();
  hang.position.set(0, HIGH, D / 2);
  const low = new THREE.Group();
  low.position.y = -CORD;
  hang.add(low);
  const dark = shaded(
    `vec2 m=vec2(atan(vN.x,vN.z)*.1,vW.y); vec3 c=mix(vec3(.06,.05,.08),vec3(.36,.33,.38),wax(m*3.,.3,.05,.5)*.7+.3*smoothstep(.2,.9,vN.x)); ${shown("c*(.55+.45*uBright)")}`,
    u,
    {},
    own,
  );
  const ink = new THREE.ShaderMaterial({
    uniforms: { ...G, ...u },
    side: THREE.BackSide,
    vertexShader: `uniform float uTime; void main(){ float tick=floor(uTime*4.); vec4 w=modelMatrix*vec4(position,1.); float k=sin(position.x*61.+tick*2.1)+sin(position.y*47.+tick*3.7)+sin(position.z*53.+tick); w.xyz+=normalize(mat3(modelMatrix)*normal)*(.0042+.0009*k); gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `${own} void main(){ ${shown("vec3(.10,.08,.12)")}\n#include <colorspace_fragment>\n}`,
  });
  const glass = shaded(
    `vec3 n=normalize(vN),e=normalize(cameraPosition-vW); float f=abs(dot(n,e)); float lit=smoothstep(.05,.7,uBright); vec2 m=vec2(atan(n.x,n.z)*.12,vUv.y*.22);
     vec3 c=mix(vec3(.62,.60,.58),mix(vec3(1.,.70,.16),vec3(1.,.95,.70),smoothstep(.25,.95,f)),lit); c=mix(c,vec3(1.,.80,.28)*(.5+.5*lit),wax(m*4.,.9,.05,.6)*.55); c=mix(c,vec3(1.),smoothstep(.955,.975,dot(n,normalize(e+vec3(-.5,.75,0.)))));
     float a=mix(.95,.50,smoothstep(.1,.8,f))*uShape; gl_FragColor=vec4(c*seen(),a*(.3+.7*seen()));`,
    u,
    { transparent: true, depthWrite: false },
    own,
  );
  const hot = shaded(
    `vec3 c=mix(vec3(.30,.10,.06),vec3(1.,.42,.03),smoothstep(.05,.6,uBright)); ${shown("c")}`,
    u,
    {},
    own,
  );
  const halo = new THREE.Mesh(
    new THREE.PlaneGeometry(1.1, 1.1),
    new THREE.ShaderMaterial({
      uniforms: { ...G, ...u },
      transparent: true,
      depthWrite: false,
      vertexShader:
        "varying vec2 vUv; void main(){ vUv=uv; vec4 v=modelViewMatrix*vec4(0.,0.,0.,1.); v.xy+=position.xy; gl_Position=projectionMatrix*v; }",
      fragmentShader: `${HEAD.replace("varying vec2 vUv;", "")} varying vec2 vUv; ${own} void main(){ vec2 q=vUv-.5; float r=length(q)*2.,a=atan(q.y,q.x),tick=floor(uTime*5.); float part=a*1.7507,id=mod(floor(part),11.),h=h11(id+1.)+.22*(h11(id+mod(tick,7.)*13.)-.5); float off=abs(fract(part)-.5-(h-.5)*.35)*r/1.7507; float ray=smoothstep(.014,.006,off)*step(.25+h*.04,r)*step(r,.36+h*.12)*step(.30,tooth(q)); float soft=exp(-r*r*9.)*smoothstep(1.,.6,r)*.55; gl_FragColor=vec4(mix(vec3(1.,.86,.46),vec3(1.,.66,.10),ray),max(soft,ray*.85)*smoothstep(.05,.8,uBright)*uShape);\n#include <colorspace_fragment>\n}`,
    }),
  );
  halo.renderOrder = 3;
  const { pear, cap, filament, posts } = bulbShape();
  const glow = new THREE.Mesh(pear, glass);
  glow.renderOrder = 4;
  low.add(halo, glow, new THREE.Mesh(cap, dark), new THREE.Mesh(filament, hot));
  for (const post of posts) low.add(new THREE.Mesh(post, dark));
  for (const g of [pear, cap]) low.add(new THREE.Mesh(g, ink));
  low.add(new THREE.Mesh(cordOf(CORD, 0.0065), dark));
  const rose = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.03, 24), dark);
  rose.position.set(0, HIGH - 0.015, D / 2);
  const ring = new THREE.Mesh(rose.geometry, ink);
  ring.position.copy(rose.position);
  group.add(hang, rose, ring);

  const at = new THREE.Vector2(0.05, 0.02);
  const speed = new THREE.Vector2();
  const last = new THREE.Vector2();
  const walk = new THREE.Vector2();
  return (dt: number, t: number, player: THREE.Vector3): void => {
    if (dt <= 0) return;
    walk.set(player.x - last.x, player.z - last.y).divideScalar(dt);
    last.set(player.x, player.z);
    const near = 1 - Math.hypot(player.x - at.x * CORD, player.z - D / 2 - at.y * CORD) / REACH;
    if (near > 0 && walk.length() < 8) speed.addScaledVector(walk, near * 1.6 * dt);
    speed.x += (Math.sin(t * 1.13) * 0.06 - at.x * 9 - speed.x * 0.22) * dt;
    speed.y += (Math.sin(t * 0.87 + 2) * 0.06 - at.y * 9 - speed.y * 0.22) * dt;
    at.addScaledVector(speed, dt).clampLength(0, 0.5);
    hang.rotation.set(-at.y, 0, at.x);
    u.uHook.value.set(0, 1, 0).applyEuler(hang.rotation);
    u.uBulb.value.copy(hang.position).addScaledVector(u.uHook.value, -CORD);
  };
}

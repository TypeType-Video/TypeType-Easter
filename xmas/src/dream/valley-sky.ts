import * as THREE from "three";
import type { Random } from "../core/random";
import { indices } from "../core/range";
import { G, HEAD } from "./glsl";
import { pile } from "./pile";
import { moonShape, starShape } from "./props";
import { pathAt } from "./valley-size";
import { V } from "./vec";
import { W, WORLD } from "./world";

export function hangMoon(
  look: { pen: number; wob: number; line: number; night: number },
  group: THREE.Group,
  hung: { o: THREE.Group; w: number }[],
) {
  {
    const p = pile();
    p.shine(true)
      .add(moonShape(2.3, 0.3), "#ffe27a", [0, 0, 0])
      .shine(false)
      .tube("#e9e4d4", 0.02, 18, [-0.4, 11, 0], undefined, undefined, 5);
    const o = p.drawn({ ...look, pen: 0.14, line: 0.05 });
    o.position.set(-9, 10.5, -41);
    group.add(o);
    hung.push({ o, w: 0.13 });
  }
}
export function hangStars(
  rand: Random,
  look: { pen: number; wob: number; line: number; night: number },
  group: THREE.Group,
  hung: { o: THREE.Group; w: number }[],
) {
  for (const i of indices(0, 17)) {
    const p = pile();
    const s = 0.45 + rand() * 0.55;
    p.shine(true)
      .add(starShape(s, s * 0.46, 0.12), "#ffd21f", [0, 0, 0])
      .shine(false)
      .tube("#e9e4d4", 0.012, 16, [0, 8 + s * 0.96, 0], undefined, undefined, 5);
    const o = p.drawn(look);
    const z = -9 - i * 5.1;
    o.position.set(pathAt(z) + (rand() - 0.5) * 11, 3.6 + rand() * 3.6, z);
    group.add(o);
    hung.push({ o, w: 0.2 + rand() * 0.4 });
  }
}
export function makeSky(): {
  mesh: THREE.Mesh;
  u: { uSunAt: { value: THREE.Vector3 }; uSunK: { value: number }; uCurl: { value: number } };
} {
  const u = {
    uSunAt: { value: V(0.05, 0.2, -1).normalize() },
    uSunK: { value: 0 },
    uCurl: { value: 0 },
  };
  const mesh = new THREE.Mesh(
    new THREE.SphereGeometry(180, 40, 24),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: { ...G, ...W, ...u },
      vertexShader:
        "varying vec3 vW,vN; varying vec2 vUv; void main(){ vUv=uv; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vN=vec3(0.,1.,0.); vec4 c=projectionMatrix*viewMatrix*w; gl_Position=c.xyww; }",
      fragmentShader: `${HEAD}${WORLD} uniform vec3 uSunAt; uniform float uSunK,uCurl; void main(){ vec3 d=normalize(vW-cameraPosition); float a=atan(d.x,-d.z),e=asin(clamp(d.y,-1.,1.)); vec2 m=vec2(a*9.*cos(e*.8),e*13.);
     vec3 day=mix(vec3(.88,.96,.99),vec3(.40,.72,.96),smoothstep(-.05,.8,e)*.6+.4*wax(m,.15,.5,.86)); day=mix(day,vec3(.24,.57,.93),wax(m+8.,-.3,.7,.5)*.45*smoothstep(.05,.6,e)); float cl=smoothstep(.50,.57,fbm(vec2(a*2.6+uTime*.004,e*6.))); day=mix(day,vec3(1.),cl*smoothstep(.08,.25,e)*(.75+.25*wax(m,.9,.35,.8)));
     float sd=acos(clamp(dot(d,uSunAt),-1.,1.)); vec3 right=normalize(cross(uSunAt,vec3(0.,1.,0.))),up=cross(right,uSunAt); vec2 q=vec2(dot(d,right),dot(d,up)); float sa=atan(q.y,q.x),size=mix(.05,.15,uSunK); float n=sd/size; float disc=smoothstep(1.,.93,n+.05*(vn(vec2(sa*4.+9.,1.))-.5)); float ray=smoothstep(1.22,1.3,n)*smoothstep(2.1,1.95,n+.5*vn(vec2(floor(sa*2.07),3.)))*smoothstep(.22,.14,abs(fract(sa*2.07)-.5)); float ink=max(disc,ray); vec3 gold=mix(vec3(1.,.90,.42),vec3(1.,.76,.08),wax(q/size*.9,.5,.12,.9));
     float curl=fbm(m*.24+vec2(0.,3.)); float bands=abs(fract(curl*11.+.02*uTime)-.5); float lines=smoothstep(.12,.05,bands)*smoothstep(.30,.42,tooth(m*.6)+.12); float there=smoothstep(0.,.35,uCurl*1.5-.25-e*.35-.5*vn(m*.2+4.)); vec3 night=vec3(.006,.005,.010)*(.6+.8*tooth(m))+hsl(fract(curl*2.4+a*.12),.92,.60)*lines*there*.85;
     vec3 far=vec3(cameraPosition.x,0.,cameraPosition.z)+vec3(d.x,max(d.y,0.)*1.6,d.z)*42.; float k=smoothstep(0.,1.,dayAt(far)); float off=smoothstep(0.,.10,k*1.1-strokes(m,.5+.8*vn(m*.2),.16)); vec3 c=mix(night,day*uTint*uL,off); c=mix(c,gold*mix(1.05,1.,k),ink); c+=vec3(1.,.70,.25)*exp(-sd/size*1.5)*mix(.42,.16,k); gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 }`,
    }),
  );
  mesh.frustumCulled = false;
  mesh.renderOrder = -5;
  return { mesh, u };
}

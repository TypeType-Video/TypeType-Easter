import * as THREE from "three";
import { inked, T } from "./feast-ink";
import { CAKE, GLASSES, WICKS } from "./feast-size";
import { G, NOISE } from "./glsl";
import { pick } from "./pick";

export function pourGlasses(group: THREE.Group) {
  const glassMat = inked(
    `vec3 v=normalize(cameraPosition-vW),n=normalize(vN); float f=1.-abs(dot(v,n)); float a=atan(vP.x,vP.z); vec2 m=vec2(a*4.,vP.y); float s=wax(m,1.45,.16,.5)*.20; float shine=smoothstep(.10,.04,abs(fract(a/6.28318+.12)-.5))*wax(m,1.5,.12,.9)*.75; float rim=smoothstep(.55,.95,f); vec3 c=mix(vec3(.78,.88,1.),vec3(1.),shine); float al=clamp(.10+s*.7+shine*.85+rim*.55,0.,.92); c=mix(c,vec3(.13,.09,.24),smoothstep(.80,.93,f)*.85); al=max(al,smoothstep(.80,.93,f)*.9*step(.28,tooth(m))); gl_FragColor=vec4(c,al*(1.-gone(vP,.5)));`,
    {},
    { transparent: true, depthWrite: false, side: THREE.DoubleSide },
  );
  const juice = GLASSES.map((g) =>
    inked(
      `vec3 v=normalize(cameraPosition-vW),n=normalize(vN); float f=abs(dot(v,n)); float a=atan(vP.x,vP.z); vec2 m=n.y>.9?vP.xz:vec2(a*4.,vP.y); vec3 k=uJuice; vec3 c=mix(k*.55,mix(k,vec3(1.,.90,.6),.22),f*.75+.25*vn(vec2(a*2.+uTime*.2,vP.y*.5-uTime*.25))); c=mix(c,k*k*.8,wax(m,.7,.26,.6)*.45); c=mix(c,vec3(1.,.97,.88),wax(m+5.,-.6,.2,.4)*.16); vec2 b=vec2(a*5.,vP.y*.9-uTime*.9); vec2 id=floor(b); float bub=smoothstep(.16,.09,abs(length(fract(b)-.5-.25*vec2(h21(id)-.5,0.))-.16))*step(.72,h21(id+3.)); c=mix(c,vec3(1.),bub*.8); gl_FragColor=vec4(mix(c,uPaper,gone(vP,.55)),1.);`,
      { uJuice: { value: new THREE.Color(g.ink) } },
      {},
      "uniform vec3 uJuice;",
    ),
  );
  const bowl = (y: number): number =>
    4.2 *
    Math.sqrt(Math.max(0, 1 - ((15.2 - y) / 5.4) ** 2)) *
    (y > 15.2 ? 1 - 0.012 * (y - 15.2) ** 2 : 1);
  GLASSES.forEach((g, i) => {
    const prof: THREE.Vector2[] = [
      [0, 0.5],
      [3.6, 0.25],
      [3.9, 0.1],
      [3.9, 0.32],
      [1.4, 0.75],
      [0.5, 1.6],
      [0.42, 5],
      [0.5, 8.6],
      [0.9, 9.6],
    ].map(([x, y]) => new THREE.Vector2(x, y));
    const wine: THREE.Vector2[] = [new THREE.Vector2(0, 10.1)];
    for (const at = { y: 10 }; at.y <= 21; at.y += 0.5)
      prof.push(new THREE.Vector2(Math.max(0.95, bowl(at.y)), at.y));
    for (const walk = { y: 10.2 }; walk.y <= 15.6; walk.y += 0.45)
      wine.push(new THREE.Vector2(Math.max(0.2, bowl(walk.y) - 0.22), walk.y));
    wine.push(new THREE.Vector2(0, 15.62));
    const h = new THREE.Group();
    const glass = new THREE.Mesh(new THREE.LatheGeometry(prof, 64), glassMat);
    const stain = pick(juice, i);
    const drink = new THREE.Mesh(new THREE.LatheGeometry(wine, 56), stain);
    stain.side = THREE.DoubleSide;
    glass.renderOrder = 5;
    h.add(drink, glass);
    h.position.set(g.x, 0, g.z);
    h.scale.setScalar(g.s);
    group.add(h);
  });
}
export function lightCandles() {
  const flames = [
    ...WICKS.slice(0, 5).map((w) => new THREE.Vector4(w[0], w[1] + 1.5, w[2], 3.6)),
    ...[-1, 1].flatMap((s) =>
      [0, 1, 2].map(
        (i) => new THREE.Vector4(s * (3.4 + i * 0.6), 27.4, CAKE.z - 3.5 + i * 3.4, 1.7),
      ),
    ),
  ];
  const card = new THREE.PlaneGeometry(1, 1);
  const instanced = (
    n: number,
    data: Record<string, [number[], number]>,
  ): THREE.InstancedBufferGeometry => {
    const g = new THREE.InstancedBufferGeometry();
    g.index = card.index;
    for (const k of ["position", "uv"]) g.setAttribute(k, card.getAttribute(k));
    for (const [k, [a, size]] of Object.entries(data))
      g.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(a), size));
    g.instanceCount = n;
    return g;
  };
  const fireGeo = instanced(flames.length, { aAt: [flames.flatMap((f) => f.toArray()), 4] });
  const board = (k: string, body: string): string =>
    `attribute vec4 aAt; varying vec2 vUv; varying float vK; uniform float uTime; void main(){ vUv=uv; vK=aAt.x*3.+aAt.z; vec4 c=modelMatrix*vec4(aAt.xyz,1.); vec3 up=normalize((modelMatrix*vec4(0.,1.,0.,0.)).xyz),to=normalize(cameraPosition-c.xyz),r=normalize(cross(up,to)); ${body} gl_Position=projectionMatrix*viewMatrix*c; }`.replace(
      "KIND",
      k,
    );
  const fire = new THREE.Mesh(
    fireGeo,
    new THREE.ShaderMaterial({
      uniforms: { ...G, ...T },
      transparent: true,
      depthWrite: false,
      vertexShader: board("f", "c.xyz+=r*position.x*aAt.w*1.1+up*position.y*aAt.w*1.5;"),
      fragmentShader: `varying vec2 vUv; varying float vK; uniform float uTime,uBlank; ${NOISE} void main(){ vec2 p=(vUv-vec2(.5,.12))*vec2(2.,1.15); float t=uTime*1.6+vK; p.x+=p.y*(.16*sin(t*1.9)+.10*sin(t*4.1)); float w=.42*sqrt(max(0.,p.y+.10))*(1.-smoothstep(.35,.98,p.y+.06*sin(t*5.)))*1.5; float d=abs(p.x)-w; if(p.y<-.10||d>.07) discard; vec2 m=vUv*3.; float tick=floor(uTime*8.); float core=smoothstep(.0,-.22,d+.08); vec3 c=mix(vec3(1.,.50,.10),vec3(1.,.86,.34),core); c=mix(c,vec3(1.,.98,.86),smoothstep(-.12,-.26,d)*smoothstep(.75,.1,p.y)); c*=.86+.22*wax(m+tick*.37,1.45,.10,.8); float edge=smoothstep(.07,.0,d+.05*(vn(m*4.+tick)-.5)); gl_FragColor=vec4(c,edge*(1.-smoothstep(.55,.8,uBlank)));\n#include <colorspace_fragment>\n}`,
    }),
  );
  fire.frustumCulled = false;
  fire.renderOrder = 4;
  return { instanced, flames, fire };
}

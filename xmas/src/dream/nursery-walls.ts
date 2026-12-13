import * as THREE from "three";
import { shaded } from "./glsl";
import { seaMural } from "./nursery-paint";
import { NH, NX, NZ1 } from "./nursery-size";
import { pile } from "./pile";
import { SHIFT } from "./valley-size";
import { W, WORLD } from "./world";

export const SHEET = `uniform sampler2D uMap;${WORLD} vec3 sheet(vec4 t,vec3 paper){ float day=dayAt(vW),s=drawnAt(vW,.4); vec3 c=(paper*(1.-t.a)+t.rgb)*uTint*uL; float off=smoothstep(0.,.12,day*1.1-strokes(vW.xy+vW.z,.8,.08)); return mix(vec3(.013,.011,.02)+t.rgb*s*.35,c,off)+carried(vW,vN)*.5*mix(vec3(.1),c,off); }`;
export function raiseWalls(group: THREE.Group, LEN: number, MID: number) {
  const wallPaint = `vec2 m=abs(vN.x)>.5?vW.zy:vW.xy; float s=m.x,y=vW.y; vec3 ink,c; if(gl_FrontFacing){ float wave=1.28+.09*sin(s*3.2)+.05*(vn(vec2(s*1.7,2.))-.5); vec3 low=step(.5,fract(s*.5))>.5?vec3(1.,.74,.16):vec3(1.,.85,.35); float cl=smoothstep(.50,.56,fbm(vec2(s*.32,y*.75)*1.3)+.04*sin(s))*smoothstep(1.7,2.2,y); ink=y<wave?low:mix(vec3(.36,.70,.95),vec3(.93,.97,1.),cl); c=wonder(ink,m,step(wave,y)*.31+.2,vW,vN,.085,.4); float line=smoothstep(.035,.012,abs(y-wave)+.02*(vn(m*9.)-.5))*step(.36,tooth(m)); float day=dayAt(vW); c=mix(c,mix(rainbow(vW,.1)*drawnAt(vW,.1),vec3(.80,.36,.12)*uTint*uL,step(.5,day)),line); float tear=smoothstep(.06,.04,${NH.toFixed(1)}-y+.07*(vn(vec2(s*3.,5.))-.5)); c=mix(c,vec3(.985,.975,.95)*uTint*uL,tear*day); vec2 g=abs(fract(vec2(s/3.+.1,y/2.5))-.5); float fold=smoothstep(.494,.499,max(g.x,g.y)); c*=1.-.10*fold*day; } else c=wonder(vec3(1.,.80,.30),m,.6,vW,-vN,.12,.4); gl_FragColor=vec4(c,1.);`;
  const wallMat = shaded(wallPaint, W, { side: THREE.DoubleSide }, WORLD);
  const add = (
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    x: number,
    y: number,
    z: number,
    ry = 0,
    rx = 0,
  ): THREE.Mesh => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, 0);
    group.add(m);
    return m;
  };
  add(new THREE.PlaneGeometry(LEN, NH), wallMat, -NX, NH / 2, MID, Math.PI / 2);
  const windows = [-6.5, -13.5, -20.5, -27.5];
  const side = new THREE.Shape([
    new THREE.Vector2(-LEN / 2, 0),
    new THREE.Vector2(LEN / 2, 0),
    new THREE.Vector2(LEN / 2, NH),
    new THREE.Vector2(-LEN / 2, NH),
  ]);
  for (const z of windows) {
    const c = -(z - MID) * -1;
    const hole = new THREE.Path();
    hole.moveTo(c - 1.5, 1.1);
    hole.lineTo(c - 1.5, 2.6);
    hole.absarc(c, 2.6, 1.5, Math.PI, 0, true);
    hole.lineTo(c + 1.5, 1.1);
    side.holes.push(hole);
  }
  const sideMesh = add(new THREE.ShapeGeometry(side, 24), wallMat, NX, 0, MID, -Math.PI / 2);
  sideMesh.castShadow = true;
  add(
    new THREE.PlaneGeometry(2 * NX, NH),
    shaded(
      `vec4 t=texture2D(uMap,vUv); if(vUv.y>.36&&t.a<.4&&vUv.y>.36+.02*vn(vUv*vec2(60.,3.))) discard; gl_FragColor=vec4(sheet(t,vec3(.80,.92,.98)),1.);`,
      { ...W, uMap: { value: seaMural() } },
      { side: THREE.DoubleSide },
      SHEET,
    ),
    0,
    NH / 2,
    NZ1,
  );
  return { add, windows };
}
export function raiseFront(
  add: (
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    x: number,
    y: number,
    z: number,
    ry?: number,
    rx?: number,
  ) => THREE.Mesh,
  group: THREE.Group,
) {
  const front = new THREE.Shape(
    [
      [-10.4, 0],
      [-1.9, 0],
      [-1.9, 3.1],
      [-1.2, 3.75],
      [0, 4],
      [1.2, 3.75],
      [1.9, 3.1],
      [1.9, 0],
      [10.4, 0],
      [10.4, 5.2],
      [11.6, 5.1],
      [0, 12.6],
      [-11.6, 5.1],
      [-10.4, 5.2],
    ].map(([x, y]) => new THREE.Vector2(x, y)),
  );
  add(
    new THREE.ShapeGeometry(front),
    shaded(
      `vec2 m=vW.xy; float y=vW.y,x=abs(vW.x),day=dayAt(vW),s=drawnAt(vW,.3); float eave=5.25+.06*sin(vW.x*2.); bool roof=y>eave; vec3 ink=roof?vec3(.94,.25,.20):vec3(1.,.80,.28); vec3 c=wonder(ink,m,roof?.7:.35,vW,vN,.13,.45); float wob=.05*(vn(m*5.)-.5),g=step(.34,tooth(m)); vec3 dark=mix(rainbow(vW,.2)*s,vec3(.36,.16,.12)*uTint*uL,step(.5,day));
   if(roof){ vec2 q=vec2(vW.x/.9+.5*floor(y/.62),y/.62); float sc=abs(length(vec2(fract(q.x)-.5,fract(q.y)-1.))-.62); c=mix(c,dark,smoothstep(.07,.03,sc+wob)*g*.8); }
   vec2 w=abs(vec2(x-5.6,y-2.5))-vec2(1.15,1.05); float d=max(w.x,w.y); vec2 wc=abs(vec2(x,y-7.9)); float r=length(wc)-1.15; d=min(d,r); vec2 k=y>6.?vec2(vW.x,y-7.9):vec2(x-5.6,y-2.5); if(d<0.){ vec3 lamp=vec3(1.,.80,.32)*(.80+.30*wax(m,.6,.08,.9)); c=mix(c,lamp,max(s,day)); c=mix(c,dark,smoothstep(.07,.03,min(abs(k.x),abs(k.y))+wob)*g); } c=mix(c,dark,smoothstep(.11,.05,abs(d)+wob)*g); float e=roof?10.:abs(y-eave); c=mix(c,dark,smoothstep(.11,.05,e+wob)*g); vec2 p=vec2(x,y); float door=abs(y<3.1?x-1.9:length(vec2(x,(y-3.1)*2.1))-1.9); c=mix(c,dark,smoothstep(.20,.12,door+wob)*g); gl_FragColor=vec4(c,1.);`,
      W,
      { side: THREE.DoubleSide },
      WORLD,
    ),
    0,
    0,
    0.02,
  );

  {
    const p = pile();
    p.box("#a8dcf7", [0.2, 3.1, 5.6], [-2.95, 1.55, SHIFT + 2.6]).box(
      "#a8dcf7",
      [0.2, 3.1, 5.6],
      [2.95, 1.55, SHIFT + 2.6],
    );
    const roof = new THREE.ExtrudeGeometry(
      new THREE.Shape(
        [
          [-3.7, 0],
          [3.7, 0],
          [0, 3.2],
        ].map(([x, y]) => new THREE.Vector2(x, y)),
      ),
      { depth: 6.2, bevelEnabled: false },
    );
    p.add(roof, "#b06be0", [0, 3.1, SHIFT - 0.5]);
    const gate = new THREE.ExtrudeGeometry(
      new THREE.Shape(
        [
          [-3.05, 0],
          [-0.62, 0],
          [-0.62, 2.24],
          [0.62, 2.24],
          [0.62, 0],
          [3.05, 0],
          [3.05, 3.1],
          [-3.05, 3.1],
        ].map(([x, y]) => new THREE.Vector2(x, y)),
      ),
      { depth: 0.1, bevelEnabled: false },
    );
    p.add(gate, "#a8dcf7", [0, 0, SHIFT - 0.42]);
    for (const x of [-1.8, 1.8])
      p.shine(true)
        .box("#ffd24a", [0.9, 0.9, 0.05], [x, 1.5, SHIFT - 0.45])
        .shine(false)
        .box("#fffaf0", [0.07, 0.95, 0.06], [x, 1.5, SHIFT - 0.49])
        .box("#fffaf0", [0.95, 0.07, 0.06], [x, 1.5, SHIFT - 0.49]);
    group.add(p.drawn({ pen: 0.09, wob: 0.05, line: 0.03, night: 0.5 }));
  }
}

import * as THREE from "three";
import { sendOnce } from "../core/forget";
import type { Work } from "../core/slices";
import { splitEdges } from "../core/split-edges";
import { makePath, type Path } from "./bend-path";
import { GLSL, NORMALS, PROJECT, WORLD } from "./bend-shader";

export type Bend = {
  readonly path: Path;
  adopt(scene: THREE.Scene): Work<void>;
  place(p: THREE.Vector3, into: THREE.Vector3): THREE.Vector3;
};

const LONG = 3;
const EDGE = 1.2;
const HALVINGS = 28;

export function createBend(
  turns: readonly { from: number; length: number; peak: number }[],
  end: number,
): Bend {
  const { path, table, from, count } = makePath(turns, end);
  const texture = new THREE.DataTexture(table, count, 1, THREE.RGBAFormat, THREE.FloatType);
  texture.needsUpdate = true;
  const uniforms = {
    bendPath: { value: texture },
    bendOn: { value: 0 },
    bendFrom: { value: from },
    bendLast: { value: count - 1 },
  };
  const patched = new WeakSet<THREE.Material>();
  const cut = new Map<THREE.BufferGeometry, THREE.BufferGeometry>();
  const depths = new Map<THREE.Material, THREE.MeshDepthMaterial>();
  const lit = (m: THREE.Material): boolean =>
    m instanceof THREE.MeshStandardMaterial ||
    m instanceof THREE.MeshLambertMaterial ||
    m instanceof THREE.MeshPhongMaterial ||
    m instanceof THREE.MeshToonMaterial;
  const patch = (m: THREE.Material): void => {
    if (patched.has(m)) return;
    patched.add(m);
    const normals = lit(m);
    const before = m.onBeforeCompile.bind(m);
    m.onBeforeCompile = (shader, renderer) => {
      before(shader, renderer);
      Object.assign(shader.uniforms, uniforms);
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", `#include <common>\n${GLSL}`)
        .replace("#include <project_vertex>", normals ? `${PROJECT}\n${NORMALS}` : PROJECT)
        .replace("#include <worldpos_vertex>", WORLD);
    };
    const key = m.customProgramCacheKey.bind(m);
    m.customProgramCacheKey = () => `${key()}|bent`;
    m.needsUpdate = true;
  };
  const depthFor = (m: THREE.Material): THREE.MeshDepthMaterial => {
    const live = { d: depths.get(m) };
    if (!live.d) {
      const map = "map" in m && m.map instanceof THREE.Texture && m.alphaTest > 0 ? m.map : null;
      live.d = new THREE.MeshDepthMaterial({
        depthPacking: THREE.RGBADepthPacking,
        map,
        alphaTest: m.alphaTest,
      });
      patch(live.d);
      depths.set(m, live.d);
    }
    return live.d;
  };
  const box = new THREE.Box3();
  const size = new THREE.Vector3();
  const along = new THREE.Vector2();
  const lights: (THREE.PointLight | THREE.SpotLight | THREE.DirectionalLight)[] = [];
  const kept: THREE.Matrix4[] = [];
  const keep = (i: number, m: THREE.Matrix4): void => {
    const slot = kept[i] ?? new THREE.Matrix4();
    kept[i] = slot.copy(m);
    bendMatrix(m);
  };
  const m4 = new THREE.Matrix4();
  const turn = new THREE.Matrix4();
  const at = new THREE.Vector3();
  const bendMatrix = (m: THREE.Matrix4): void => {
    at.setFromMatrixPosition(m);
    const s = -at.z;
    path.point(s, along);
    const heading = path.heading(s);
    turn.makeRotationY(heading);
    m4.copy(m).setPosition(0, 0, 0).premultiply(turn);
    const over = s - Math.max(from, Math.min(from + count - 1, s));
    m4.setPosition(
      along.x + at.x * Math.cos(heading) - Math.sin(heading) * over,
      at.y,
      along.y - at.x * Math.sin(heading) - Math.cos(heading) * over,
    );
    m.copy(m4);
  };
  const bend: Bend = {
    path,
    *adopt(scene) {
      lights.length = 0;
      const nodes: THREE.Object3D[] = [];
      scene.traverse((n) => nodes.push(n));
      for (const n of nodes) {
        if (
          n instanceof THREE.PointLight ||
          n instanceof THREE.SpotLight ||
          n instanceof THREE.DirectionalLight
        )
          lights.push(n);
        if (!(n instanceof THREE.Mesh)) continue;
        n.frustumCulled = false;
        const g = n.geometry;
        if (!(n instanceof THREE.InstancedMesh) && !(n instanceof THREE.SkinnedMesh)) {
          const known = cut.get(g);
          if (known) n.geometry = known;
          else {
            g.computeBoundingBox();
            (g.boundingBox ?? box.makeEmpty()).getSize(size);
            n.getWorldScale(at);
            const done: THREE.BufferGeometry =
              n.userData.straight !== true && Math.max(size.x * at.x, size.z * at.z) > LONG
                ? yield* splitEdges(g, EDGE, HALVINGS)
                : g;
            cut.set(g, done);
            cut.set(done, done);
            if (done !== g) sendOnce(done);
            n.geometry = done;
          }
        }
        for (const m of Array.isArray(n.material) ? n.material : [n.material]) patch(m);
        if (n.castShadow)
          n.customDepthMaterial = depthFor(
            Array.isArray(n.material) ? (n.material[0] ?? n.material) : n.material,
          );
      }
      scene.onBeforeRender = (_renderer, _scene, camera) => {
        uniforms.bendOn.value = 1;
        keep(0, camera.matrixWorld);
        camera.matrixWorldInverse.copy(camera.matrixWorld).invert();
        lights.forEach((l, i) => {
          keep(1 + i * 2, l.matrixWorld);
          if (!(l instanceof THREE.PointLight)) keep(2 + i * 2, l.target.matrixWorld);
        });
      };
      scene.onAfterRender = (_renderer, _scene, camera) => {
        uniforms.bendOn.value = 0;
        camera.matrixWorld.copy(kept[0] ?? camera.matrixWorld);
        camera.matrixWorldInverse.copy(camera.matrixWorld).invert();
        lights.forEach((l, i) => {
          l.matrixWorld.copy(kept[1 + i * 2] ?? l.matrixWorld);
          if (!(l instanceof THREE.PointLight))
            l.target.matrixWorld.copy(kept[2 + i * 2] ?? l.target.matrixWorld);
        });
      };
    },
    place(p, into) {
      m4.makeTranslation(p.x, p.y, p.z);
      bendMatrix(m4);
      return into.setFromMatrixPosition(m4);
    },
  };
  return bend;
}

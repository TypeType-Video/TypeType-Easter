import * as THREE from "three";
import type { FleshMaps } from "./flesh-maps";
import { triplanar } from "./triplanar";

const WRAP = `
	float wrapNL = saturate( ( dot( geometryNormal, directLight.direction ) + 0.5 ) / 1.5 );
	vec3 scattered = ( dotNL + ( wrapNL - dotNL ) * vec3( 0.75, 0.32, 0.26 ) ) * directLight.color;`;

export type FleshShader = {
  vertexHead: string;
  vertexBody: string;
  normalBody: string;
  fragmentHead: string;
  fragmentBody: string;
  uniforms: Record<string, THREE.IUniform>;
  triplanar?: number;
  ambient?: string;
};

export function wrapLighting(shader: { fragmentShader: string }): void {
  shader.fragmentShader = shader.fragmentShader.replace(
    "#include <lights_physical_pars_fragment>",
    THREE.ShaderChunk.lights_physical_pars_fragment
      .replace(
        "vec3 irradiance = dotNL * directLight.color;",
        `vec3 irradiance = dotNL * directLight.color;${WRAP}`,
      )
      .replace(
        "reflectedLight.directDiffuse += irradiance * diffuseBRDF",
        "reflectedLight.directDiffuse += scattered * diffuseBRDF",
      ),
  );
}

export function shadeAmbient(shader: { fragmentShader: string }, share: string): void {
  shader.fragmentShader = shader.fragmentShader.replace(
    "#include <lights_fragment_end>",
    `irradiance *= ${share};\n#include <lights_fragment_end>`,
  );
}

export const DRY: FleshBlood = { pool: 0, tone: [0, 0, 0] };
export type FleshBlood = { pool: number; tone: [number, number, number] };
const POOLED: FleshBlood = { pool: 0.35, tone: [0.16, 0.008, 0.012] };
export const THICK: FleshBlood = { pool: 0.85, tone: [0.045, 0.002, 0.004] };

const POOL_VERTEX = `
vPoolAt = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;
vPoolUp = normalize( mat3( modelMatrix ) * objectNormal ).y;`;

const POOL_HEAD = `
uniform float uPool;
uniform vec3 uPoolTone;
varying vec3 vPoolAt;
varying float vPoolUp;
float poolHash( vec2 p ) { return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5453 ); }
float poolNoise( vec2 p ) {
	vec2 i = floor( p );
	vec2 f = fract( p );
	f = f * f * ( 3.0 - 2.0 * f );
	return mix( mix( poolHash( i ), poolHash( i + vec2( 1, 0 ) ), f.x ), mix( poolHash( i + vec2( 0, 1 ) ), poolHash( i + vec2( 1, 1 ) ), f.x ), f.y );
}`;

const POOL_COLOR = `
float poolShape = 0.65 * poolNoise( vPoolAt.xz * 2.2 ) + 0.35 * poolNoise( vPoolAt.xz * 7.0 );
float poolFrom = mix( 0.72, 0.42, uPool );
float pooled = step( 0.001, uPool ) * smoothstep( 0.8, 0.95, vPoolUp ) * smoothstep( poolFrom, poolFrom + 0.06, poolShape );
diffuseColor.rgb = mix( diffuseColor.rgb, uPoolTone, 0.92 * pooled );`;

export function wearMaps(material: THREE.MeshPhysicalMaterial, maps: FleshMaps): void {
  material.map = maps.map;
  material.normalMap = maps.normal;
  material.roughnessMap = maps.rough;
}

export function fleshMaterial(
  deform: FleshShader | null,
  blood: FleshBlood = POOLED,
): THREE.MeshPhysicalMaterial {
  const material = new THREE.MeshPhysicalMaterial({
    normalScale: new THREE.Vector2(0.55, 0.55),
    roughness: 1,
    metalness: 0,
    clearcoat: 1,
    clearcoatRoughness: 0.13,
    ior: 1.33,
    specularIntensity: 0.5,
    sheen: 0.35,
    sheenRoughness: 0.5,
    sheenColor: new THREE.Color(0x8a3a34),
  });
  material.dithering = true;
  material.customProgramCacheKey = () =>
    deform
      ? deform.vertexHead +
        deform.normalBody +
        deform.fragmentBody +
        (deform.triplanar ?? "") +
        (deform.ambient ?? "")
      : "flesh";
  material.onBeforeCompile = (shader) => {
    if (!shader.fragmentShader.includes("#include <lights_physical_pars_fragment>"))
      console.warn("flesh: physical lights chunk missing");
    shapeFlesh(shader, deform);
    wetFlesh(shader, blood, deform?.triplanar !== undefined);
  };
  return material;
}

function wetFlesh(
  shader: THREE.WebGLProgramParametersWithUniforms,
  blood: FleshBlood,
  tri: boolean,
): void {
  shader.uniforms.uPool = { value: blood.pool };
  shader.uniforms.uPoolTone = { value: new THREE.Vector3(...blood.tone) };
  shader.vertexShader = shader.vertexShader
    .replace(
      "#include <common>",
      "#include <common>\nvarying vec3 vPoolAt;\nvarying float vPoolUp;",
    )
    .replace("#include <project_vertex>", `#include <project_vertex>${POOL_VERTEX}`);
  shader.fragmentShader = shader.fragmentShader
    .replace("#include <common>", `#include <common>${POOL_HEAD}`)
    .replace("#include <color_fragment>", `#include <color_fragment>${POOL_COLOR}`)
    .replace(
      "#include <normal_fragment_begin>",
      "#include <normal_fragment_begin>\nvec3 poolFlat = normal;",
    )
    .replace(
      "#include <clearcoat_normal_fragment_maps>",
      "#include <clearcoat_normal_fragment_maps>\nnormal = normalize( mix( normal, poolFlat, pooled ) );\n#ifdef USE_CLEARCOAT\nclearcoatNormal = normalize( mix( clearcoatNormal, poolFlat, pooled ) );\n#endif",
    )
    .replace(
      "#include <lights_physical_fragment>",
      `#include <lights_physical_fragment>
#ifdef USE_CLEARCOAT
	material.clearcoat = mix( material.clearcoat * ${tri ? "fleshWet" : "texelRoughness.r"}, 1.0, pooled );
	material.clearcoatRoughness = mix( material.clearcoatRoughness, 0.03, pooled );
#endif
material.roughness = mix( material.roughness, 0.12, pooled );`,
    );
}

function shapeFlesh(
  shader: THREE.WebGLProgramParametersWithUniforms,
  deform: FleshShader | null,
): void {
  wrapLighting(shader);
  shader.fragmentShader = shader.fragmentShader.replace(
    "#include <normal_fragment_maps>",
    "#include <normal_fragment_maps>\nvec3 towardEye = normalize( vViewPosition );\nnormal = normalize( normal + towardEye * max( 0.0, 0.12 - dot( normal, towardEye ) ) );\nnonPerturbedNormal = normal;",
  );
  if (!deform) return;
  if (deform.ambient) shadeAmbient(shader, deform.ambient);
  if (deform.triplanar) triplanar(shader, deform.triplanar);
  Object.assign(shader.uniforms, deform.uniforms);
  shader.vertexShader = shader.vertexShader
    .replace("#include <common>", `#include <common>\n${deform.vertexHead}`)
    .replace("#include <beginnormal_vertex>", `#include <beginnormal_vertex>\n${deform.normalBody}`)
    .replace("#include <begin_vertex>", `#include <begin_vertex>\n${deform.vertexBody}`);
  shader.fragmentShader = shader.fragmentShader
    .replace("#include <common>", `#include <common>\n${deform.fragmentHead}`)
    .replace(
      "#include <lights_physical_fragment>",
      `#include <lights_physical_fragment>\n${deform.fragmentBody}\nmaterial.diffuseContribution = material.diffuseColor;`,
    );
}

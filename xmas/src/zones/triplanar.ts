const BLEND = `
	vec3 triNormal = normalize( vTriNormal );
	vec3 triWeight = pow( abs( triNormal ), vec3( 4.0 ) );
	triWeight /= triWeight.x + triWeight.y + triWeight.z;
	vec2 triX = vTriAt.zy / TRI_TILE;
	vec2 triY = vTriAt.xz / TRI_TILE;
	vec2 triZ = vTriAt.xy / TRI_TILE;`;

function tri(map: string): string {
  return `( texture2D( ${map}, triX ) * triWeight.x + texture2D( ${map}, triY ) * triWeight.y + texture2D( ${map}, triZ ) * triWeight.z )`;
}

const NORMAL = `{
	vec3 nX = texture2D( normalMap, triX ).xyz * 2.0 - 1.0;
	vec3 nY = texture2D( normalMap, triY ).xyz * 2.0 - 1.0;
	vec3 nZ = texture2D( normalMap, triZ ).xyz * 2.0 - 1.0;
	nX.xy *= normalScale;
	nY.xy *= normalScale;
	nZ.xy *= normalScale;
	nX = vec3( nX.xy + triNormal.zy, abs( nX.z ) * triNormal.x );
	nY = vec3( nY.xy + triNormal.xz, abs( nY.z ) * triNormal.y );
	nZ = vec3( nZ.xy + triNormal.xy, abs( nZ.z ) * triNormal.z );
	vec3 worldN = normalize( nX.zyx * triWeight.x + nY.xzy * triWeight.y + nZ.xyz * triWeight.z );
	normal = normalize( ( viewMatrix * vec4( worldN, 0.0 ) ).xyz );
}`;

export function triplanar(
  shader: { vertexShader: string; fragmentShader: string },
  tile: number,
): void {
  shader.vertexShader = shader.vertexShader
    .replace(
      "#include <common>",
      "#include <common>\nvarying vec3 vTriAt;\nvarying vec3 vTriNormal;",
    )
    .replace(
      "#include <begin_vertex>",
      "#include <begin_vertex>\nvTriAt = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;\nvTriNormal = mat3( modelMatrix ) * objectNormal;",
    );
  shader.fragmentShader = shader.fragmentShader
    .replace(
      "#include <common>",
      `#include <common>\nvarying vec3 vTriAt;\nvarying vec3 vTriNormal;\n#define TRI_TILE ${tile.toFixed(2)}`,
    )
    .replace("#include <map_fragment>", `${BLEND}\ndiffuseColor *= ${tri("map")};`)
    .replace(
      "#include <roughnessmap_fragment>",
      `vec4 triRough = ${tri("roughnessMap")};\nfloat roughnessFactor = roughness * triRough.g;\nfloat fleshWet = triRough.r;`,
    )
    .replace("#include <normal_fragment_maps>", NORMAL);
}

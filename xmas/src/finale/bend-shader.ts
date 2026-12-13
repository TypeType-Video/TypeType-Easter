export const GLSL = `
#define BENT
uniform sampler2D bendPath;
uniform float bendOn;
uniform float bendFrom;
uniform float bendLast;
vec4 bendAt(float s) {
  float f = clamp(s - bendFrom, 0.0, bendLast - 0.001);
  int i = int(floor(f));
  return mix(texelFetch(bendPath, ivec2(i, 0), 0), texelFetch(bendPath, ivec2(i + 1, 0), 0), fract(f));
}
vec3 bendPoint(vec3 w, out float turn) {
  turn = 0.0;
  if (bendOn < 0.5) return w;
  float s = -w.z;
  vec4 p = bendAt(s);
  float over = s - clamp(s, bendFrom, bendFrom + bendLast);
  turn = p.z;
  vec2 ahead = vec2(-sin(turn), -cos(turn));
  vec2 right = vec2(cos(turn), -sin(turn));
  vec2 xz = p.xy + ahead * over + right * w.x;
  return vec3(xz.x, w.y, xz.y);
}
vec3 bendTurn(vec3 v, float turn) {
  float c = cos(turn);
  float s = sin(turn);
  return vec3(c * v.x + s * v.z, v.y, -s * v.x + c * v.z);
}
`;

export const PROJECT = `
vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_BATCHING
  mvPosition = batchingMatrix * mvPosition;
#endif
#ifdef USE_INSTANCING
  mvPosition = instanceMatrix * mvPosition;
#endif
float bendAngle;
vec3 bentWorld = bendPoint( ( modelMatrix * mvPosition ).xyz, bendAngle );
mvPosition = viewMatrix * vec4( bentWorld, 1.0 );
gl_Position = projectionMatrix * mvPosition;
`;

export const NORMALS = `
transformedNormal = mat3( viewMatrix ) * bendTurn( transpose( mat3( viewMatrix ) ) * transformedNormal, bendAngle );
#ifndef FLAT_SHADED
  vNormal = normalize( transformedNormal );
#endif
`;

export const WORLD = `
#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0
  vec4 worldPosition = vec4( bentWorld, 1.0 );
#endif
`;

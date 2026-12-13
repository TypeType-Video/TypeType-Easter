export const DRIPS = `
float drip1(float n) { return fract(sin(n * 91.345) * 47453.5453); }
float runnel(float along, float above) {
  float tall = 0.0;
  for (int k = 0; k < 2; k++) {
    float size = k == 0 ? 0.26 : 0.14, lane = floor(along / size + float(k) * 0.5), r = drip1(lane + float(k) * 37.0), q = drip1(lane + 11.0 + float(k) * 5.0);
    float run = 0.3 + 0.55 * r, head = run * (1.0 - fract(uTime * (0.035 + 0.05 * q) / run + r));
    float across = (fract(along / size + float(k) * 0.5) - 0.5) * size + 0.012 * sin(above * 21.0 + r * 40.0);
    float wide = size * (0.12 + 0.12 * q), drop = smoothstep(wide * 1.5, 0.0, length(vec2(across, (above - head) * 0.55)));
    float trail = smoothstep(wide * 0.75, 0.0, abs(across)) * smoothstep(head, head + 0.02, above) * smoothstep(run * 1.05, run * 0.4, above);
    tall = max(tall, max(drop, 0.55 * trail));
  }
  return tall;
}
float coat(float along, float above) {
  float ragged = 0.1 + 0.05 * sin(along * 7.0) + 0.04 * sin(along * 17.0 + 1.0);
  return max(runnel(along, above), 0.8 * smoothstep(ragged, ragged - 0.07, above));
}`;

export const dripping = `
      float lane = vTriAt.z + 0.45 * vTriAt.x;
      float above = max(0.0, vAbove);
      if (above < 0.9) {
        float film = coat(lane, above), grip = smoothstep(0.95, 0.5, abs(vTriNormal.y)) + smoothstep(0.12, 0.0, above);
        film *= clamp(grip, 0.0, 1.0);
        float lean = (coat(lane + 0.004, above) - coat(lane - 0.004, above)) / 0.008;
        float fall = (coat(lane, above + 0.004) - coat(lane, max(0.0, above - 0.004))) / 0.008;
        vec3 tipped = normalize(vTriNormal) - 0.011 * clamp(grip, 0.0, 1.0) * (lean * vec3(0.4, 0.0, 0.9) + fall * vec3(0.0, 1.0, 0.0));
        vec3 wetNormal = normalize((viewMatrix * vec4(normalize(tipped), 0.0)).xyz);
        normal = normalize(mix(normal, wetNormal, 0.85 * film));
        clearcoatNormal = normalize(mix(clearcoatNormal, wetNormal, film));
        material.diffuseColor = mix(material.diffuseColor, material.diffuseColor * vec3(0.8, 0.62, 0.2) + vec3(0.16, 0.1, 0.012), 0.8 * film);
        material.clearcoat = mix(material.clearcoat, 1.0, film);
        material.clearcoatRoughness = mix(material.clearcoatRoughness, 0.07, film);
      }`;

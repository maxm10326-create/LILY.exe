// GLSL for the WebGL stage. One lightweight "botanical" lighting model for every plant part:
// wrapped diffuse, hemisphere ambient, thin-surface translucency, soft specular, rim sheen and
// the subtle crystalline sparkle real lily petals have. Geometry is already in world space.

export const plantVert = /* glsl */ `
attribute vec3 aColor;
varying vec3 vN;
varying vec3 vW;
varying vec3 vC;
varying vec2 vUv;
void main() {
  vW = position;
  vN = normal;
  vC = aColor;
  vUv = uv;
  gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
}
`;

export const plantFrag = /* glsl */ `
uniform sampler2D uMap;
uniform vec3 uKeyDir;
uniform vec3 uKeyCol;
uniform vec3 uBackDir;
uniform vec3 uBackCol;
uniform vec3 uSky;
uniform vec3 uGround;
uniform vec3 uBudTint;
uniform vec3 uBackTint;
uniform float uTwoSided;
uniform float uTrans;
uniform float uSpec;
uniform float uGloss;
uniform float uSheen;
uniform float uSparkle;
uniform float uAOLen;
uniform float uAOMin;
uniform float uMature;
varying vec3 vN;
varying vec3 vW;
varying vec3 vC;
varying vec2 vUv;

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

void main() {
  // dissolve into the ground mist (dithered, so no transparency sorting is needed)
  float rise = smoothstep(-0.06, 0.32, vW.y);
  if (rise < 0.999 && hash12(gl_FragCoord.xy) > rise) discard;

  vec3 N = normalize(vN);
  vec3 V = normalize(cameraPosition - vW);
  float facing = dot(N, V);
  bool innerSide = facing >= 0.0;
  if (uTwoSided > 0.5 && !innerSide) N = -N;

  vec3 base = texture2D(uMap, vUv).rgb * vC;
  // unripe bud: greener, ripening towards the tips first
  float ripe = clamp(uMature * 1.25 - (1.0 - vUv.x) * 0.25, 0.0, 1.0);
  base *= mix(uBudTint, vec3(1.0), ripe);
  if (uTwoSided > 0.5 && !innerSide) {
    float rib = exp(-pow((vUv.y - 0.5) / 0.16, 2.0)) * (1.0 - vUv.x * 0.7);
    base *= mix(uBackTint, uBackTint * vec3(0.86, 0.95, 0.74), rib);
  }

  float ao = mix(uAOMin, 1.0, smoothstep(0.0, uAOLen, vUv.x));
  // neighbouring tepals overlap near the base: their edges sit in each other's shadow
  float edgeV = abs(vUv.y * 2.0 - 1.0);
  ao *= 1.0 - smoothstep(0.45, 1.0, edgeV) * (1.0 - smoothstep(0.0, 0.55, vUv.x)) * 0.35 * step(0.5, uTwoSided) * step(0.2, uSparkle);
  float hfall = mix(0.26, 1.0, smoothstep(-0.2, 1.95, vW.y));

  float ndl = dot(N, uKeyDir);
  float wrap = clamp((ndl + 0.42) / 1.42, 0.0, 1.0);
  vec3 amb = mix(uGround, uSky, N.y * 0.5 + 0.5);
  vec3 diffuse = uKeyCol * wrap * hfall;

  // light shining through the thin tissue
  vec3 trans = uKeyCol * max(-ndl, 0.0) * uTrans * 0.85 * hfall;
  float bs = pow(clamp(dot(V, -normalize(uBackDir + N * 0.35)), 0.0, 1.0), 3.0);
  trans += uBackCol * bs * uTrans * 1.15;

  vec3 col = base * (amb * ao + diffuse * mix(0.55, 1.0, ao)) + base * trans * mix(0.7, 1.0, ao);

  float fres = pow(1.0 - clamp(abs(facing), 0.0, 1.0), 3.0);
  col += uBackCol * fres * uSheen * hfall;

  vec3 H = normalize(uKeyDir + V);
  float nh = max(dot(N, H), 0.0);
  col += uKeyCol * pow(nh, uGloss) * uSpec * hfall * smoothstep(-0.05, 0.2, ndl);

  if (uSparkle > 0.0) {
    float h = hash12(floor(vUv * vec2(300.0, 80.0)));
    col += uKeyCol * step(0.986, h) * pow(nh, 18.0) * uSparkle * ripe;
  }

  // the stem rises out of dark ground mist
  col = mix(vec3(0.004, 0.012, 0.008), col, smoothstep(-0.02, 0.38, vW.y));

  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

// Full-screen background: deep black -> forest glow around the bloom, a warm light shaft,
// ground mist, vignette and dithering (prevents banding on 8-bit phone screens).
export const bgVert = /* glsl */ `
void main() {
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

export const bgFrag = /* glsl */ `
uniform vec2 uRes;
uniform vec2 uHead;
uniform float uTime;
uniform float uTrans;
uniform float uGlow;

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  float asp = uRes.x / uRes.y;
  vec3 black = vec3(0.0314, 0.0392, 0.0353);
  vec3 forest = vec3(0.0627, 0.1451, 0.1059);
  vec3 warm = vec3(0.847, 0.816, 0.71);

  vec2 p = (uv - uHead) * vec2(asp, 1.0);
  float r = length(p);
  vec3 col = black;
  col = mix(col, forest, (1.0 - smoothstep(0.0, 1.15, r)) * 0.92 * uTrans);
  col += warm * pow(max(1.0 - r / 0.6, 0.0), 2.4) * 0.075 * uGlow;

  // soft light shaft from the upper left towards the flower
  vec2 S = vec2(-0.15 * asp, 1.12);
  vec2 P = uv * vec2(asp, 1.0);
  vec2 Hh = uHead * vec2(asp, 1.0);
  vec2 dir = normalize(Hh - S);
  vec2 rel = P - S;
  float along = dot(rel, dir);
  float across = abs(rel.x * dir.y - rel.y * dir.x);
  float width = 0.07 + along * 0.16;
  float shaft = exp(-pow(across / width, 2.0)) * smoothstep(0.0, 0.35, along) * (1.0 - smoothstep(0.75, 1.5, along));
  shaft *= 0.82 + 0.18 * sin(uTime * 0.35 + along * 5.0);
  col += warm * shaft * 0.04 * uTrans;

  // ground mist
  col += forest * 0.55 * (1.0 - smoothstep(0.0, 0.32, uv.y)) * uTrans;

  // vignette
  vec2 q = (uv - 0.5) * vec2(asp, 1.0);
  col *= 1.0 - smoothstep(0.45, 1.25, length(q) * 1.1) * 0.62;

  col += (hash12(gl_FragCoord.xy + fract(uTime * 7.0) * 113.0) - 0.5) / 200.0;
  gl_FragColor = vec4(col, 1.0);
}
`;

// Ambient light motes: positions are computed entirely on the GPU from a per-particle seed.
export const ambientVert = /* glsl */ `
attribute vec4 aSeed;
uniform float uTime;
uniform float uWind;
uniform float uFade;
uniform float uSize;
uniform float uPixelRatio;
uniform float uFocus;
uniform vec3 uBoxMin;
uniform vec3 uBoxSize;
varying float vA;
varying vec3 vCol;
void main() {
  float s = aSeed.w;
  vec3 p;
  p.x = uBoxMin.x + mod(aSeed.x * uBoxSize.x + uWind * (0.6 + 0.8 * s) + sin(uTime * 0.3 + s * 20.0) * 0.12, uBoxSize.x);
  p.y = uBoxMin.y + mod(aSeed.y * uBoxSize.y + uTime * (0.025 + 0.04 * s), uBoxSize.y);
  p.z = uBoxMin.z + aSeed.z * uBoxSize.z + cos(uTime * 0.23 + s * 13.0) * 0.1;
  vec4 mv = viewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  float dist = max(-mv.z, 0.1);
  float blur = clamp(abs(dist - uFocus) * 0.55, 0.0, 1.6);
  gl_PointSize = min(uSize * (0.55 + s * 0.9) * (1.0 + blur * 2.0) * uPixelRatio * (4.0 / dist), 64.0);
  float yy = (p.y - uBoxMin.y) / uBoxSize.y;
  float xx = (p.x - uBoxMin.x) / uBoxSize.x;
  float edge = smoothstep(0.0, 0.1, yy) * smoothstep(1.0, 0.85, yy) * smoothstep(0.0, 0.06, xx) * smoothstep(1.0, 0.94, xx);
  float tw = 0.55 + 0.45 * sin(uTime * (0.8 + s * 1.7) + s * 40.0);
  vA = uFade * edge * tw * (0.62 / (1.0 + blur * 2.6));
  vCol = mix(vec3(0.88, 0.84, 0.72), vec3(0.66, 0.82, 0.64), step(0.72, fract(s * 7.31)));
}
`;

export const pointFrag = /* glsl */ `
varying float vA;
varying vec3 vCol;
void main() {
  vec2 d = gl_PointCoord - 0.5;
  float a = smoothstep(0.5, 0.0, length(d));
  gl_FragColor = vec4(vCol, a * a * vA);
}
`;

// Touch sparks: born at a world position, drift outwards with drag, rise slightly and fade.
export const burstVert = /* glsl */ `
attribute vec3 aOrigin;
attribute vec3 aVel;
attribute float aBirth;
attribute float aSeed;
uniform float uTime;
uniform float uPixelRatio;
varying float vA;
varying vec3 vCol;
void main() {
  float age = uTime - aBirth;
  float life = 1.4 + aSeed * 1.3;
  float k = 1.9;
  vec3 p = aOrigin + aVel * (1.0 - exp(-age * k)) / k + vec3(0.0, 0.03 * age, 0.0);
  vec4 mv = viewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  float t = clamp(age / life, 0.0, 1.0);
  float alive = step(0.0, age) * step(age, life);
  vA = alive * smoothstep(0.0, 0.05, age) * pow(1.0 - t, 1.5) * 0.95;
  gl_PointSize = alive * min((2.6 + aSeed * 4.2) * uPixelRatio * (4.0 / max(-mv.z, 0.1)) * (1.0 - t * 0.45), 48.0);
  vCol = mix(vec3(1.0, 0.97, 0.86), vec3(0.86, 0.95, 0.8), step(0.6, aSeed));
}
`;

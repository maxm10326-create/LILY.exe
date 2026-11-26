// GLSL for the WebGL stage (WebGL2 / GLSL ES 3.0 via three.js).
// Pipeline: shadow depth pass -> HDR scene (MSAA) -> bloom (dual filter) -> composite
// (tone mapping, grading, vignette, grain). All plant shaders output *linear* HDR colour.

// ------------------------------------------------------------------------------- shared
const lightPars = /* glsl */ `
uniform vec3 uKeyDir;
uniform vec3 uKeyCol;
uniform vec3 uBackDir;
uniform vec3 uBackCol;
uniform vec3 uSky;
uniform vec3 uGround;
uniform float uTime;
uniform sampler2D uShadowMap;
uniform mat4 uShadowMatrix;
uniform vec2 uShadowTexel;
uniform float uShadowOn;

const vec2 POISSON[12] = vec2[](
  vec2(-0.326, -0.406), vec2(-0.840, -0.074), vec2(-0.696, 0.457), vec2(-0.203, 0.621),
  vec2(0.962, -0.195), vec2(0.473, -0.480), vec2(0.519, 0.767), vec2(0.185, -0.893),
  vec2(0.507, 0.064), vec2(0.896, 0.412), vec2(-0.322, -0.933), vec2(-0.792, -0.598)
);

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

// soft shadow from the key light (12-tap Poisson PCF)
float shadowAt(vec3 wp, vec3 n) {
  if (uShadowOn < 0.5) return 1.0;
  vec4 sc = uShadowMatrix * vec4(wp + n * 0.004, 1.0);
  vec3 c = sc.xyz / sc.w;
  if (c.x <= 0.0 || c.x >= 1.0 || c.y <= 0.0 || c.y >= 1.0 || c.z >= 1.0) return 1.0;
  float rot = hash12(gl_FragCoord.xy) * 6.2831;
  mat2 R = mat2(cos(rot), -sin(rot), sin(rot), cos(rot));
  float sum = 0.0;
  for (int i = 0; i < 12; i++) {
    vec2 o = R * POISSON[i] * uShadowTexel * 4.5;
    float d = texture2D(uShadowMap, c.xy + o).r;
    sum += step(c.z - 0.003, d);
  }
  // thin, translucent tissue never goes fully dark: keep the shadows soft and airy
  return mix(0.5, 1.0, sum / 12.0);
}
`;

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

// stem, leaves, stamens, pistil
export const plantFrag = /* glsl */ `
${lightPars}
uniform sampler2D uMap;
uniform vec3 uBackTint;
uniform float uTwoSided;
uniform float uTrans;
uniform float uSpec;
uniform float uGloss;
uniform float uSheen;
uniform float uAOLen;
uniform float uAOMin;
varying vec3 vN;
varying vec3 vW;
varying vec3 vC;
varying vec2 vUv;

void main() {
  float rise = smoothstep(-0.06, 0.32, vW.y);
  if (rise < 0.999 && hash12(gl_FragCoord.xy) > rise) discard;

  vec3 N = normalize(vN);
  vec3 V = normalize(cameraPosition - vW);
  float facing = dot(N, V);
  bool innerSide = facing >= 0.0;
  if (uTwoSided > 0.5 && !innerSide) N = -N;

  vec3 base = texture2D(uMap, vUv).rgb * vC;
  if (uTwoSided > 0.5 && !innerSide) base *= uBackTint;

  float ao = mix(uAOMin, 1.0, smoothstep(0.0, uAOLen, vUv.x));
  float hfall = mix(0.24, 1.0, smoothstep(-0.2, 1.95, vW.y));
  float sh = shadowAt(vW, N);

  float ndl = dot(N, uKeyDir);
  float wrap = clamp((ndl + 0.4) / 1.4, 0.0, 1.0);
  vec3 amb = mix(uGround, uSky, N.y * 0.5 + 0.5);
  vec3 diffuse = uKeyCol * wrap * hfall * sh;

  vec3 trans = uKeyCol * max(-ndl, 0.0) * uTrans * 0.8 * hfall * sh;
  float bs = pow(clamp(dot(V, -normalize(uBackDir + N * 0.35)), 0.0, 1.0), 3.0);
  trans += uBackCol * bs * uTrans * 1.1;

  vec3 col = base * (amb * ao + diffuse * mix(0.55, 1.0, ao)) + base * trans;
  float fres = pow(1.0 - clamp(abs(facing), 0.0, 1.0), 3.0);
  col += uBackCol * fres * uSheen * hfall * base * 2.0;
  vec3 H = normalize(uKeyDir + V);
  col += uKeyCol * pow(max(dot(N, H), 0.0), uGloss) * uSpec * hfall * sh * smoothstep(-0.05, 0.2, ndl);

  col = mix(vec3(0.004, 0.01, 0.007), col, smoothstep(-0.02, 0.38, vW.y));
  gl_FragColor = vec4(col, 1.0);
}
`;

// ------------------------------------------------------------------------------- petals
export const petalVert = /* glsl */ `
attribute float aSeed;
varying vec3 vN;
varying vec3 vW;
varying vec2 vUv;
varying float vSeed;
void main() {
  vW = position;
  vN = normal;
  vUv = uv;
  vSeed = aSeed;
  gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
}
`;

export const petalFrag = /* glsl */ `
${lightPars}
uniform vec3 uPetal;
uniform vec3 uTip;
uniform vec3 uEdge;
uniform vec3 uCenter;
uniform vec3 uRib;
uniform vec3 uSpot;
uniform vec3 uBud;
uniform float uTipAmt;
uniform float uEdgeAmt;
uniform float uEdgeW;
uniform float uRibAmt;
uniform float uSpots;
uniform float uSpotSize;
uniform float uVeins;
uniform float uPapillae;
uniform float uGlitter;
uniform float uMature;
varying vec3 vN;
varying vec3 vW;
varying vec2 vUv;
varying float vSeed;

vec2 hash22(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.xx + p3.yz) * p3.zy);
}

// x: distance to the nearest feature point, y: random id of that cell
vec2 cellular(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  float md = 9.0;
  float id = 0.0;
  for (int y = -1; y <= 1; y++) {
    for (int x = -1; x <= 1; x++) {
      vec2 g = vec2(float(x), float(y));
      vec2 o = hash22(i + g);
      vec2 r = g + o - f;
      float d = dot(r, r);
      if (d < md) {
        md = d;
        id = hash12(i + g + 19.19);
      }
    }
  }
  return vec2(sqrt(md), id);
}

// bump mapping from a height field via screen-space derivatives
vec3 perturb(vec3 n, vec3 pos, float h, float scale) {
  vec3 sx = dFdx(pos);
  vec3 sy = dFdy(pos);
  vec3 r1 = cross(sy, n);
  vec3 r2 = cross(n, sx);
  float det = dot(sx, r1);
  float hx = dFdx(h) * scale;
  float hy = dFdy(h) * scale;
  vec3 grad = sign(det) * (hx * r1 + hy * r2);
  return normalize(abs(det) * n - grad);
}

void main() {
  float u = vUv.x;
  float v = vUv.y * 2.0 - 1.0;
  float av = abs(v);

  // ---- colour layers
  vec3 col = uPetal;
  col = mix(col, uTip, smoothstep(0.35, 1.0, u) * uTipAmt);
  float edgeM = smoothstep(1.0 - uEdgeW, 1.0 - uEdgeW * 0.3, av);
  edgeM = max(edgeM, smoothstep(0.84, 1.0, u));
  col = mix(col, uEdge, edgeM * uEdgeAmt);
  float ribW = 0.05 + 0.2 * u;
  float rib = exp(-(v * v) / (ribW * ribW)) * (1.0 - smoothstep(0.1, 0.8, u));
  col = mix(col, uRib, rib * uRibAmt);
  float throat = 1.0 - smoothstep(0.0, 0.3, u);
  col = mix(col, uCenter, throat * throat);

  // fine parallel veins (fade out when smaller than a pixel)
  // a few irregular veins, not a regular weave
  float vk = v * 15.0 + sin(u * 7.0 + vSeed * 6.0) * 0.45 + sin(v * 37.0 + vSeed * 3.0) * 0.18;
  float vfw = fwidth(vk);
  float vd = abs(fract(vk + 0.5) - 0.5);
  float vein = 1.0 - smoothstep(0.03, 0.03 + vfw * 1.2, vd);
  vein *= hash12(vec2(floor(vk + 0.5), vSeed * 9.0)) > 0.35 ? 1.0 : 0.0;
  vein *= (1.0 - smoothstep(0.2, 0.45, vfw)) * smoothstep(0.04, 0.2, u) * (1.0 - smoothstep(0.7, 0.95, u));
  col *= 1.0 - vein * uVeins * 0.11;

  // freckles (lily spots), mostly in the inner half
  vec2 cs = cellular(vec2(u * 10.0, v * 3.4) / max(uSpotSize, 0.3) + vSeed * 31.0);
  // freckles are dense and larger near the throat and thin out towards the tips
  float prob = uSpots * (1.0 - smoothstep(0.1, 0.42 + uSpots * 0.38, u));
  float rad = mix(0.1, 0.3, fract(cs.y * 13.7)) * mix(1.0, 0.55, smoothstep(0.1, 0.7, u));
  float dens = step(1.0 - prob, fract(cs.y * 7.31));
  float region = smoothstep(0.05, 0.14, u) * (1.0 - smoothstep(0.7, 0.98, av));
  float sfw = fwidth(cs.x);
  float spot = (1.0 - smoothstep(rad - sfw, rad + sfw, cs.x)) * dens * region * step(0.001, uSpots);
  col = mix(col, uSpot, spot * 0.94);

  // papillae: tiny raised bumps around the throat
  vec2 cp = cellular(vec2(u * 34.0, v * 9.0) + vSeed * 7.0);
  float pap = (1.0 - smoothstep(0.0, 0.34, cp.x)) * (1.0 - smoothstep(0.06, 0.42, u)) * (1.0 - smoothstep(0.5, 0.9, av)) * uPapillae;
  pap *= 1.0 - smoothstep(0.12, 0.4, fwidth(cp.x));
  col = mix(col, col * 0.82 + uRib * 0.12, pap * 0.6);

  // bud: greener, ripens from the tips
  float ripe = clamp(uMature * 1.25 - (1.0 - u) * 0.25, 0.0, 1.0);
  col = mix(uBud * (0.75 + 0.25 * u), col, ripe);

  // ---- normal (two-sided, bumped)
  vec3 N = normalize(vN);
  vec3 V = normalize(cameraPosition - vW);
  float facing = dot(N, V);
  bool innerSide = facing >= 0.0;
  if (!innerSide) N = -N;
  float h = spot * 0.55 + pap + vein * 0.3 * uVeins;
  N = perturb(N, vW, h, 0.0016);
  if (!innerSide) col *= vec3(0.93, 0.96, 0.9);

  // ---- light
  float ao = mix(0.34, 1.0, smoothstep(0.0, 0.32, u));
  ao *= 1.0 - smoothstep(0.45, 1.0, av) * (1.0 - smoothstep(0.0, 0.55, u)) * 0.35;
  float sh = shadowAt(vW, N);
  float ndl = dot(N, uKeyDir);
  float wrap = clamp((ndl + 0.2) / 1.2, 0.0, 1.0);
  wrap *= wrap * (3.0 - 2.0 * wrap) * 0.35 + wrap * 0.65; // a touch more modelling
  vec3 amb = mix(uGround, uSky, N.y * 0.5 + 0.5);
  vec3 diffuse = uKeyCol * wrap * sh;

  // light shining through the thin tissue takes on the petal's own colour
  vec3 tcol = col * mix(vec3(1.0), col, 0.55);
  float thin = 0.65 + 0.35 * smoothstep(0.55, 1.0, av) + 0.2 * smoothstep(0.7, 1.0, u);
  vec3 trans = uKeyCol * max(-ndl, 0.0) * 0.7 * sh * thin;
  float bs = pow(clamp(dot(V, -normalize(uBackDir + N * 0.3)), 0.0, 1.0), 2.5);
  trans += uBackCol * bs * 1.05 * thin;

  vec3 c = col * (amb * ao + diffuse * mix(0.45, 1.0, ao)) + tcol * trans * mix(0.55, 1.0, ao);

  // velvet rim and waxy highlight
  float fres = pow(1.0 - abs(facing), 3.0);
  c += uBackCol * fres * 0.22 * col;
  vec3 H = normalize(uKeyDir + V);
  float nh = max(dot(N, H), 0.0);
  c += uKeyCol * (pow(nh, 40.0) * 0.26 + pow(nh, 8.0) * 0.035) * sh * smoothstep(-0.05, 0.25, ndl);

  // pearl glitter: rare glints that twinkle as the flower moves
  vec2 gc = floor(vUv * vec2(420.0, 110.0));
  float g = hash12(gc + vSeed * 100.0);
  float tw = 0.55 + 0.45 * sin(uTime * 2.3 + g * 60.0);
  float glint = step(0.983, g) * pow(nh, 12.0) * uGlitter * ripe * tw;
  c += uKeyCol * glint * 3.0 * sh;

  gl_FragColor = vec4(c, 1.0);
}
`;

// ------------------------------------------------------------------------------- shadow depth
export const depthVert = /* glsl */ `
void main() {
  gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
}
`;
export const depthFrag = /* glsl */ `
void main() {
  gl_FragColor = vec4(1.0);
}
`;

// ------------------------------------------------------------------------------- background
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
uniform float uBokehAmt;
uniform vec3 uTop;
uniform vec3 uMid;
uniform vec3 uGlowC;
uniform vec3 uHaze;
uniform vec3 uBokehC;
uniform vec3 uKey;

float h1(float n) { return fract(sin(n * 127.1) * 43758.5453); }

void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  float asp = uRes.x / uRes.y;
  vec3 col = mix(uMid, uTop, smoothstep(0.05, 0.95, uv.y));
  col = mix(uTop * 0.6, col, uTrans);

  // glow behind the bloom
  vec2 p = (uv - uHead) * vec2(asp, 1.0);
  float r = length(p);
  col += uGlowC * pow(max(1.0 - r / 0.8, 0.0), 2.0) * 0.5 * uTrans * (0.45 + 0.55 * uGlow);
  col += uKey * pow(max(1.0 - r / 0.35, 0.0), 2.5) * 0.04 * uGlow;

  // out-of-focus garden lights (bokeh)
  for (int i = 0; i < 16; i++) {
    float fi = float(i);
    vec2 c = vec2(h1(fi * 1.7) * 1.3 - 0.15, h1(fi * 3.1 + 2.0) * 1.1 - 0.02);
    c += vec2(sin(uTime * 0.05 + fi), cos(uTime * 0.043 + fi * 1.3)) * 0.025;
    float rad = mix(0.025, 0.1, h1(fi * 5.3));
    vec2 d = (uv - c) * vec2(asp, 1.0);
    float dist = length(d);
    float disc = 1.0 - smoothstep(rad * 0.86, rad, dist);
    float rim = smoothstep(rad * 0.6, rad * 0.95, dist) * disc;
    float a = (disc * 0.55 + rim * 0.45) * mix(0.2, 1.0, h1(fi * 7.7));
    col += uBokehC * a * 0.03 * uBokehAmt * uTrans;
  }

  // soft light shaft from the upper left towards the flower
  vec2 S = vec2(-0.15 * asp, 1.12);
  vec2 P = uv * vec2(asp, 1.0);
  vec2 dir = normalize(uHead * vec2(asp, 1.0) - S);
  vec2 rel = P - S;
  float along = dot(rel, dir);
  float across = abs(rel.x * dir.y - rel.y * dir.x);
  float shaft = exp(-pow(across / (0.07 + along * 0.16), 2.0)) * smoothstep(0.0, 0.35, along) * (1.0 - smoothstep(0.75, 1.5, along));
  col += uKey * shaft * 0.018 * uTrans * (0.85 + 0.15 * sin(uTime * 0.35 + along * 5.0));

  // ground haze
  col += uHaze * (1.0 - smoothstep(0.0, 0.34, uv.y)) * 0.55 * uTrans;
  gl_FragColor = vec4(col, 1.0);
}
`;

// ------------------------------------------------------------------------------- particles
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
uniform vec3 uColor;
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
  vA = uFade * edge * tw * (0.7 / (1.0 + blur * 2.6));
  vCol = uColor * mix(1.0, 0.75, step(0.72, fract(s * 7.31)));
}
`;

export const pointFrag = /* glsl */ `
varying float vA;
varying vec3 vCol;
void main() {
  vec2 d = gl_PointCoord - 0.5;
  float a = smoothstep(0.5, 0.0, length(d));
  gl_FragColor = vec4(vCol * 1.4, a * a * vA);
}
`;

export const burstVert = /* glsl */ `
attribute vec3 aOrigin;
attribute vec3 aVel;
attribute float aBirth;
attribute float aSeed;
uniform float uTime;
uniform float uPixelRatio;
uniform vec3 uColor;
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
  vA = alive * smoothstep(0.0, 0.05, age) * pow(1.0 - t, 1.5);
  gl_PointSize = alive * min((2.6 + aSeed * 4.2) * uPixelRatio * (4.0 / max(-mv.z, 0.1)) * (1.0 - t * 0.45), 48.0);
  vCol = uColor * 2.2;
}
`;

// ------------------------------------------------------------------------------- post
export const fsVert = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = position.xy * 0.5 + 0.5;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

// dual-filter (Kawase) downsample; the first pass also extracts the bright parts
export const downFrag = /* glsl */ `
uniform sampler2D tSrc;
uniform vec2 uTexel;
uniform float uPrefilter;
uniform float uThreshold;
uniform float uKnee;
varying vec2 vUv;
void main() {
  vec2 o = uTexel;
  vec3 s = texture2D(tSrc, vUv).rgb * 4.0;
  s += texture2D(tSrc, vUv + vec2(-o.x, -o.y)).rgb;
  s += texture2D(tSrc, vUv + vec2(o.x, -o.y)).rgb;
  s += texture2D(tSrc, vUv + vec2(-o.x, o.y)).rgb;
  s += texture2D(tSrc, vUv + vec2(o.x, o.y)).rgb;
  s *= 0.125;
  if (uPrefilter > 0.5) {
    float br = max(s.r, max(s.g, s.b));
    float soft = clamp(br - uThreshold + uKnee, 0.0, 2.0 * uKnee);
    soft = soft * soft / (4.0 * uKnee + 1e-5);
    s *= max(soft, br - uThreshold) / max(br, 1e-5);
  }
  gl_FragColor = vec4(s, 1.0);
}
`;

export const upFrag = /* glsl */ `
uniform sampler2D tLow;
uniform sampler2D tHigh;
uniform vec2 uTexel;
uniform float uScatter;
varying vec2 vUv;
void main() {
  vec2 o = uTexel;
  vec3 s = texture2D(tLow, vUv + vec2(-o.x * 2.0, 0.0)).rgb;
  s += texture2D(tLow, vUv + vec2(o.x * 2.0, 0.0)).rgb;
  s += texture2D(tLow, vUv + vec2(0.0, -o.y * 2.0)).rgb;
  s += texture2D(tLow, vUv + vec2(0.0, o.y * 2.0)).rgb;
  s += texture2D(tLow, vUv + vec2(-o.x, -o.y)).rgb * 2.0;
  s += texture2D(tLow, vUv + vec2(o.x, -o.y)).rgb * 2.0;
  s += texture2D(tLow, vUv + vec2(-o.x, o.y)).rgb * 2.0;
  s += texture2D(tLow, vUv + vec2(o.x, o.y)).rgb * 2.0;
  s /= 12.0;
  gl_FragColor = vec4(texture2D(tHigh, vUv).rgb + s * uScatter, 1.0);
}
`;

export const compositeFrag = /* glsl */ `
uniform sampler2D tScene;
uniform sampler2D tBloom;
uniform float uBloom;
uniform float uExposure;
uniform float uVignette;
uniform float uGrain;
uniform float uTime;
uniform float uCA;
uniform vec2 uRes;
uniform vec3 uGrade;
uniform vec3 uShadowTint;
varying vec2 vUv;

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

// Khronos PBR Neutral: keeps whites white and colours true
vec3 neutralTM(vec3 color) {
  const float startCompression = 0.76;
  const float desaturation = 0.15;
  float x = min(color.r, min(color.g, color.b));
  float offset = x < 0.08 ? x - 6.25 * x * x : 0.04;
  color -= offset;
  float peak = max(color.r, max(color.g, color.b));
  if (peak < startCompression) return color;
  float d = 1.0 - startCompression;
  float newPeak = 1.0 - d * d / (peak + d - startCompression);
  color *= newPeak / peak;
  float g = 1.0 - 1.0 / (desaturation * (peak - newPeak) + 1.0);
  return mix(color, vec3(newPeak), g);
}

vec3 toSRGB(vec3 c) {
  c = clamp(c, 0.0, 1.0);
  return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
}

void main() {
  vec2 uv = vUv;
  vec2 d = uv - 0.5;
  vec2 da = d * vec2(uRes.x / uRes.y, 1.0);
  float r = length(da);
  vec3 col;
  col.r = texture2D(tScene, uv - d * uCA * r).r;
  col.g = texture2D(tScene, uv).g;
  col.b = texture2D(tScene, uv + d * uCA * r).b;
  col += texture2D(tBloom, uv).rgb * uBloom;
  col *= uExposure;
  col = neutralTM(col);
  float l = dot(col, vec3(0.2126, 0.7152, 0.0722));
  col *= mix(uShadowTint, uGrade, smoothstep(0.0, 0.65, l));
  col = mix(col, col * col * (3.0 - 2.0 * col), 0.22);
  col *= 1.0 - smoothstep(0.32, 1.2, r) * uVignette;
  vec3 o = toSRGB(col);
  o += (hash12(gl_FragCoord.xy + fract(uTime * 13.0) * 517.0) - 0.5) * uGrain;
  gl_FragColor = vec4(o, 1.0);
}
`;

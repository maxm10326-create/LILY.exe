// Small, allocation-free math helpers shared by the model, simulation and both renderers.

export const TAU = Math.PI * 2;

export const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
export const lerp = (a, b, t) => a + (b - a) * t;
export const smoothstep = (a, b, x) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
export const easeInOutSine = (t) => -(Math.cos(Math.PI * t) - 1) / 2;
export const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
export const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/** Organic bloom curve: slow start, gentle acceleration, a small natural overshoot, then rest. */
export const bloomEase = (t) => easeInOutCubic(t) + 0.085 * Math.sin(Math.PI * Math.pow(t, 1.5)) * t * t * t;

/** Inverse of GSAP's power2.inOut (used to find when the stem reaches a given height). */
export const invPower2InOut = (y) => (y < 0.5 ? Math.sqrt(y / 2) : 1 - Math.sqrt((1 - y) / 2));

/** Deterministic PRNG so the lily looks identical on every device. */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function rnd() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hash1(n) {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

/** Smooth 1D value noise in [-1, 1]. */
export function noise1(x, seed = 0) {
  const i = Math.floor(x);
  const f = x - i;
  const u = f * f * (3 - 2 * f);
  const a = hash1(i + seed * 57.0);
  const b = hash1(i + 1 + seed * 57.0);
  return (a + (b - a) * u) * 2 - 1;
}

/** Damped spring (semi-implicit Euler with fixed sub-steps, stable for large dt). */
export class Spring {
  constructor(freqHz, dampingRatio) {
    const w = TAU * freqHz;
    this.k = w * w;
    this.c = 2 * dampingRatio * w;
    this.x = 0;
    this.v = 0;
  }
  step(dt, target = 0) {
    const n = Math.max(1, Math.ceil(dt / (1 / 120)));
    const h = dt / n;
    for (let i = 0; i < n; i++) {
      this.v += (-this.k * (this.x - target) - this.c * this.v) * h;
      this.x += this.v * h;
    }
  }
  reset() {
    this.x = 0;
    this.v = 0;
  }
}

/** sRGB hex -> linear RGB triple (exact sRGB transfer curve). */
export function hexToLinear(hex) {
  const v = parseInt(hex.replace('#', ''), 16);
  const c = [(v >> 16) & 255, (v >> 8) & 255, v & 255].map((x) => x / 255);
  return c.map((x) => (x <= 0.04045 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4)));
}

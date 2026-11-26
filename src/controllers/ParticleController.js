// ParticleController — owns particle *data*; the active stage draws it.
//  • ambient: floating light motes; positions are a pure function of (seed, time, wind),
//    evaluated in the vertex shader (WebGL) or in JS (2D fallback) — no per-frame CPU cost in 3D.
//  • bursts: a fixed ring buffer of short-lived sparks spawned by touches.

import { mulberry32 } from '../utils/math.js';

export const AMBIENT_BOX = { min: [-1.9, -0.1, -2.2], size: [3.8, 3.7, 3.6] };

export class ParticleController {
  constructor(ambientCount, burstCount) {
    const rnd = mulberry32(4242);
    this.ambientCount = ambientCount;
    this.ambientVisible = ambientCount;
    this.ambient = new Float32Array(ambientCount * 4);
    for (let i = 0; i < ambientCount; i++) {
      this.ambient[i * 4] = rnd();
      this.ambient[i * 4 + 1] = rnd();
      this.ambient[i * 4 + 2] = rnd();
      this.ambient[i * 4 + 3] = rnd();
    }
    this.burstCount = burstCount;
    this.origin = new Float32Array(burstCount * 3);
    this.vel = new Float32Array(burstCount * 3);
    this.birth = new Float32Array(burstCount).fill(-1000);
    this.seed = new Float32Array(burstCount);
    for (let i = 0; i < burstCount; i++) this.seed[i] = rnd();
    this.cursor = 0;
    this.dirty = false;
    this._rnd = mulberry32(99);
  }

  /** Spawn `n` sparks at a world position. `spread` scales their speed. */
  burst(x, y, z, n, time, spread = 1) {
    const r = this._rnd;
    for (let k = 0; k < n; k++) {
      const i = this.cursor;
      this.cursor = (this.cursor + 1) % this.burstCount;
      const th = r() * Math.PI * 2;
      const ph = Math.acos(r() * 2 - 1);
      const sp = (0.12 + r() * 0.28) * spread;
      this.origin[i * 3] = x + (r() - 0.5) * 0.04;
      this.origin[i * 3 + 1] = y + (r() - 0.5) * 0.04;
      this.origin[i * 3 + 2] = z + (r() - 0.5) * 0.04;
      this.vel[i * 3] = Math.sin(ph) * Math.cos(th) * sp;
      this.vel[i * 3 + 1] = Math.abs(Math.cos(ph)) * sp * 0.8 + 0.05;
      this.vel[i * 3 + 2] = Math.sin(ph) * Math.sin(th) * sp;
      this.birth[i] = time + k * 0.008;
    }
    this.dirty = true;
  }

  clearBursts() {
    this.birth.fill(-1000);
    this.dirty = true;
  }

  /** Same motion as the ambient vertex shader (used by the 2D fallback). */
  ambientPosition(i, time, windOffset, out) {
    const a = this.ambient;
    const sx = a[i * 4], sy = a[i * 4 + 1], sz = a[i * 4 + 2], s = a[i * 4 + 3];
    const B = AMBIENT_BOX;
    const wrap = (v, m) => ((v % m) + m) % m;
    out[0] = B.min[0] + wrap(sx * B.size[0] + windOffset * (0.6 + 0.8 * s) + Math.sin(time * 0.3 + s * 20) * 0.12, B.size[0]);
    out[1] = B.min[1] + wrap(sy * B.size[1] + time * (0.025 + 0.04 * s), B.size[1]);
    out[2] = B.min[2] + sz * B.size[2] + Math.cos(time * 0.23 + s * 13) * 0.1;
    return out;
  }
}

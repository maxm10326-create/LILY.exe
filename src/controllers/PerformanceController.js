// PerformanceController — picks a quality tier up front and degrades gracefully at runtime.
// Order of degradation: pixel ratio -> particle count -> 30 fps cap.

import { QUALITY } from '../config.js';

export class PerformanceController {
  constructor(device, forced) {
    this.device = device;
    this.tier = forced && QUALITY[forced] ? forced : this._detect(device);
    this.q = { ...QUALITY[this.tier] };
    this.dpr = Math.min(device.dpr, this.q.dpr);
    this.particleFactor = 1;
    this.capFps = 0; // 0 = native refresh
    this._samples = 0;
    this._sum = 0;
    this._badWindows = 0;
    this._acc = 0;
    this.fps = 60;
    this.onChange = null;
  }

  _detect(d) {
    const gpu = (d.gpu || '').toLowerCase();
    const weakGpu = /mali-4|mali-t[6-7]|adreno \(tm\) [2-4]\d\d|powervr sgx|powervr rogue g[56]|videocore|swiftshader|llvmpipe|softpipe/.test(gpu);
    const midGpu = /mali-t8|mali-g[357]\d|adreno \(tm\) 5\d\d|adreno \(tm\) 6[01]\d|powervr/.test(gpu);
    if (d.caveat || weakGpu || (d.mem && d.mem <= 2) || (d.cores && d.cores <= 2 && d.touch)) return 'low';
    if (d.isIOS) return Math.min(screen.width, screen.height) <= 320 ? 'mid' : 'high';
    if (midGpu || (d.mem && d.mem <= 4) || (d.isAndroid && d.cores && d.cores <= 4)) return 'mid';
    return 'high';
  }

  /** Feed real frame intervals (seconds). Returns true if this frame should be skipped (30 fps cap). */
  frame(dt) {
    if (dt > 0.25) return false; // tab switch, ignore
    this._sum += dt;
    this._samples++;
    if (this._sum >= 1.2) {
      const avg = this._sum / this._samples;
      this.fps = 1 / avg;
      this._sum = 0;
      this._samples = 0;
      const budget = this.capFps ? 1 / this.capFps : 1 / 60;
      if (avg > budget * 1.45) this._badWindows++;
      else this._badWindows = Math.max(0, this._badWindows - 1);
      if (this._badWindows >= 2) {
        this._badWindows = 0;
        this._degrade();
      }
    }
    if (this.capFps) {
      this._acc += dt;
      if (this._acc < 1 / this.capFps - 0.004) return true;
      this._acc = 0;
    }
    return false;
  }

  _degrade() {
    if (this.dpr > 1.01) {
      this.dpr = Math.max(1, this.dpr - 0.25);
    } else if (this.particleFactor > 0.45) {
      this.particleFactor *= 0.6;
    } else if (!this.capFps) {
      this.capFps = 30;
    } else if (this.dpr > 0.76) {
      this.dpr = 0.75;
    } else return;
    this.onChange?.(this);
  }

  /** frame interval accumulated while skipping (30 fps mode) */
  consumeSkipped(dt) {
    this._skipped = (this._skipped || 0) + dt;
  }

  takeSkipped() {
    const s = this._skipped || 0;
    this._skipped = 0;
    return s;
  }
}

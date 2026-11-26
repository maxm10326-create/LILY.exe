// PlantSim — the "physics" of the lily: wind, sway, head inertia, petal flutter and touch impulses.
// Pure numbers, no rendering. Stepped by FlowerController with the paused-aware clock.

import { Spring, noise1 } from '../utils/math.js';
import { LEAF_COUNT } from '../config.js';

export class PlantSim {
  constructor() {
    this.swayX = new Spring(0.48, 0.14);
    this.swayZ = new Spring(0.41, 0.14);
    this.wobX = new Spring(1.25, 0.11);
    this.wobZ = new Spring(1.1, 0.11);
    this.petals = Array.from({ length: 6 }, (_, i) => new Spring(2.0 + i * 0.07, 0.09));
    this.leafFlutter = new Float32Array(LEAF_COUNT);
    this.windOffset = 0;
    this.gust = 0;
    this.lastWind = 0;
  }

  reset() {
    [this.swayX, this.swayZ, this.wobX, this.wobZ, ...this.petals].forEach((s) => s.reset());
    this.leafFlutter.fill(0);
    this.gust = 0;
  }

  step(dt, t, wind) {
    const w = wind;
    this.lastWind = w;
    const nx = 0.55 * Math.sin(t * 0.61) + 0.3 * Math.sin(t * 1.33 + 1.7) + 0.3 * noise1(t * 0.5, 3);
    const nz = 0.5 * Math.sin(t * 0.43 + 0.6) + 0.5 * noise1(t * 0.37, 11);
    this.gust *= Math.exp(-dt * 1.4);
    this.swayX.step(dt, nx * 0.085 * w + 0.03 * w + this.gust);
    this.swayZ.step(dt, nz * 0.04 * w);
    // the heavy flower head lags behind the stem
    this.wobX.step(dt, -this.swayX.v * 0.1 + 0.03 * w * Math.sin(t * 2.1 + 0.3));
    this.wobZ.step(dt, -this.swayZ.v * 0.1 + 0.02 * w * Math.sin(t * 1.7 + 1.1));
    for (let k = 0; k < 6; k++) {
      const f = Math.sin(t * (2.6 + k * 0.31) + k * 1.9) * 0.6 + noise1(t * 1.3 + k * 7.1, k) * 0.4;
      this.petals[k].step(dt, w * 0.05 * f);
    }
    for (let k = 0; k < this.leafFlutter.length; k++) {
      this.leafFlutter[k] =
        w * 0.075 * (Math.sin(t * (1.4 + k * 0.17) + k * 2.3) * 0.6 + noise1(t * 0.9 + k * 3.3, 20 + k) * 0.4);
    }
    this.windOffset += dt * (0.03 + w * 0.16);
  }

  /** A finger touched petal k. `push` is a world-space direction (x, z) away from the touch. */
  touchPetal(k, pushX, pushZ, strength = 1) {
    this.petals[k].v += 3.4 * strength;
    this.petals[(k + 1) % 6].v += 1.3 * strength;
    this.petals[(k + 5) % 6].v += 1.3 * strength;
    this.wobX.v += pushX * 0.9 * strength;
    this.wobZ.v += (pushZ * 0.6 - 0.25) * strength;
    this.swayX.v += pushX * 0.04 * strength;
  }

  /** Swipe / drag anywhere: a breeze in the swipe direction (vx in screen widths per second). */
  breeze(vx) {
    const v = Math.max(-3, Math.min(3, vx));
    this.gust += (v * 0.035 - this.gust) * 0.25;
    this.swayX.v += v * 0.004;
  }
}

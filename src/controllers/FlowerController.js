// FlowerController — glue between state (GSAP), simulation (springs) and geometry (PlantModel).
// Also answers "did the finger hit the flower, and which petal?" for any renderer.

import { PlantModel } from '../core/PlantModel.js';
import { PlantSim } from '../core/PlantSim.js';
import { WIND } from '../config.js';

export class FlowerController {
  constructor(state, geometryTier, reducedMotion, look) {
    this.state = state;
    this.look = look;
    this.model = new PlantModel(geometryTier, look ? look.cur : null);
    this.sim = new PlantSim();
    this.reduced = reducedMotion;
    this._p = [0, 0, 0];
    this._s = [0, 0, 0];
    this.model.update(state, this.sim);
  }

  /** Gentle air while growing, then the WIND setting takes over (phase 6). */
  get windAmount() {
    const s = this.state;
    const ramp = Math.min(1, Math.max(0, (s.wind - WIND.growth) / (WIND.base - WIND.growth)));
    const setting = this.look ? this.look.sceneCur.wind : 0.35;
    const w = WIND.growth + (setting * 1.45 - WIND.growth) * ramp;
    return this.reduced ? w * 0.3 : w;
  }

  step(dt, time) {
    this.sim.step(dt, time, this.windAmount);
    this.model.update(this.state, this.sim);
  }

  reset() {
    this.sim.reset();
  }

  /** Is the bloom far enough to be touched? */
  get touchable() {
    return this.state.bud > 0.35;
  }

  /**
   * Hit test in CSS pixels. Returns { petal, x, y, z } (world point) or null.
   * Generous on purpose: fingers are imprecise and this is not a game.
   */
  hitTest(px, py, cam) {
    if (!this.touchable) return null;
    const m = this.model;
    const p = this._p;
    const s = this._s;
    // radius of the bloom on screen
    const hc = m.headCenter;
    cam.project(hc[0], hc[1], hc[2], s);
    const ppu = cam.pixelsPerUnit(s[2]);
    const open = Math.max(...this.state.petals.map((q) => Math.min(q.o, 1)));
    const headR = ppu * (0.12 + 0.5 * open) * m.head.s;
    let best = -1;
    let bestD = Infinity;
    let bx = 0, by = 0, bz = 0;
    for (let k = 0; k < 6; k++) {
      for (const u of [0.3, 0.55, 0.8, 1.0]) {
        m.petalPoint(k, u, p);
        cam.project(p[0], p[1], p[2], s);
        const d = Math.hypot(s[0] - px, s[1] - py);
        if (d < bestD) {
          bestD = d;
          best = k;
          bx = p[0]; by = p[1]; bz = p[2];
        }
      }
    }
    cam.project(hc[0], hc[1], hc[2], s);
    const dCenter = Math.hypot(s[0] - px, s[1] - py);
    const near = Math.max(30, headR * 0.32);
    if (bestD < near || dCenter < headR * 0.8) {
      return { petal: best, x: bx, y: by, z: bz, center: dCenter < headR * 0.25 };
    }
    return null;
  }

  touch(hit) {
    const hc = this.model.headCenter;
    let dx = hc[0] - hit.x;
    let dz = hc[2] - hit.z;
    const l = Math.hypot(dx, dz) || 1;
    dx /= l;
    dz /= l;
    const k = this.reduced ? 0.4 : 1;
    if (hit.center) {
      for (let i = 0; i < 6; i++) this.sim.petals[i].v += 1.6 * k;
      this.sim.wobZ.v -= 0.35 * k;
    } else {
      this.sim.touchPetal(hit.petal, dx, dz, k);
    }
  }
}

// AnimationController — one GSAP master timeline that drives the whole bloom (phases 1–6).
//
// GSAP is driven manually from the main loop (gsap.updateRoot) with a pause-aware clock, so
// PAUSE freezes every tween and the physics at once and nothing jumps after a background tab.

import gsap from 'gsap';
import { TIMING, WIND } from '../config.js';
import { bloomEase, invPower2InOut } from '../utils/math.js';
import { resetState } from '../core/state.js';
import { STEM_S0 } from '../core/PlantModel.js';

gsap.ticker.remove(gsap.updateRoot);
gsap.ticker.lagSmoothing(0);

export class AnimationController {
  constructor(state, leafDefs, { onPhase, onHint } = {}) {
    this.state = state;
    this.leafDefs = leafDefs;
    this.onPhase = onPhase || (() => {});
    this.onHint = onHint || (() => {});
    this.phase = 0;
    this.started = false;
    this.tl = this._build();
  }

  _phase(n) {
    this.phase = n;
    this.onPhase(n);
  }

  _build() {
    const s = this.state;
    const T = TIMING;
    const tl = gsap.timeline({ paused: true });

    // SCREEN 2 — transition: light, particles, camera
    tl.to(s, { transition: 1, duration: T.transition, ease: 'sine.inOut' }, 0);
    tl.to(s, { particles: 1, duration: 4.2, ease: 'sine.out' }, 0.3);
    tl.to(s, { camera: 1, duration: 10.6, ease: 'sine.inOut' }, 0.2);

    // PHASE 1 — stem
    tl.call(() => this._phase(1), null, T.stemStart);
    tl.to(s, { stem: 1, duration: T.stemDuration, ease: 'power2.inOut' }, T.stemStart);

    // PHASE 2 — leaves unfurl as the stem passes their node
    let firstLeaf = Infinity;
    s.leaves.forEach((leaf, k) => {
      const frac = (this.leafDefs[k].s - STEM_S0) / (1 - STEM_S0);
      const t0 = T.stemStart + T.stemDuration * invPower2InOut(frac) + 0.15;
      firstLeaf = Math.min(firstLeaf, t0);
      tl.to(leaf, { g: 1, duration: T.leafDuration, ease: 'power2.out' }, t0);
    });
    tl.call(() => this._phase(2), null, firstLeaf + 0.4);

    // PHASE 3 — the bud forms, ripens from green to white and the head turns towards us
    tl.call(() => this._phase(3), null, T.budStart);
    tl.to(s, { bud: 1, duration: T.budDuration, ease: 'power2.out' }, T.budStart);
    tl.to(s, { mature: 1, duration: 4.2, ease: 'sine.inOut' }, T.matureStart);
    tl.to(s, { tilt: 1, duration: 5.0, ease: 'sine.inOut' }, T.tiltStart);
    tl.to(s, { glow: 1, duration: 6.5, ease: 'sine.inOut' }, T.tiltStart + 0.6);

    // PHASE 4 — tepals unfold one after another (outer three lead)
    tl.call(() => this._phase(4), null, T.petalStart);
    const jitter = [0, 0.06, 0.14, 0.03, 0.1, 0.17];
    s.petals.forEach((p, k) => {
      const t0 = T.petalStart + (k % 2 ? T.innerPetalDelay : 0) + jitter[k];
      tl.to(p, { o: 1, duration: T.petalDuration, ease: bloomEase }, t0);
    });
    tl.to(s, { stamens: 1, duration: 4.8, ease: 'power2.out' }, T.stamenStart);

    // PHASE 5 — full form, PHASE 6 — wind
    tl.call(() => this._phase(5), null, T.fullForm);
    tl.call(() => this._phase(6), null, T.wind);
    tl.to(s, { wind: WIND.base, duration: 3.5, ease: 'sine.inOut' }, T.wind);
    tl.call(() => this.onHint(), null, T.hint);
    return tl;
  }

  // prefers-reduced-motion keeps the bloom (it is the content) but the CameraRig holds still,
  // parallax/drift are off and wind and touch reactions are much calmer (see FlowerController).
  start() {
    this.started = true;
    this.tl.play(0);
  }

  /** Back to the first frame of the experience and play again. */
  restart() {
    this.tl.pause(0);
    resetState(this.state);
    this.tl.invalidate();
    this.phase = 0;
    this.start();
  }

  /** Debug / screenshot helper: jump to a given second of the timeline. */
  seek(seconds) {
    this.started = true;
    this.tl.seek(seconds, false);
    this.tl.pause();
  }

  get time() {
    return this.tl.time();
  }

  get duration() {
    return this.tl.duration();
  }

  setWindBoost(on) {
    // overwrite 'auto' only replaces a running windBoost tween; the bloom timeline is untouched
    gsap.to(this.state, { windBoost: on ? 1 : 0, duration: on ? 1.6 : 2.2, ease: 'sine.inOut', overwrite: 'auto' });
  }
}

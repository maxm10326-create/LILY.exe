// LILY.exe — application bootstrap and main loop.
//
// Flow: intro + loader  ->  [ START EXPERIENCE ]  ->  transition  ->  bloom (phases 1–6)  ->  interactive.
// Renderer: WebGL2 (three.js, lazy-loaded) with an automatic Canvas 2D fallback.
// The only on-screen control is SETTINGS: species, colours, form, mood, wind, glow, sound.

import '@fontsource/cormorant-garamond/latin-300.css';
import '@fontsource/cormorant-garamond/latin-300-italic.css';
import '@fontsource/ibm-plex-mono/latin-400.css';
import './style.css';

import gsap from 'gsap';
import { detectDevice, readParams } from './utils/device.js';
import { createState } from './core/state.js';
import { CameraRig } from './core/CameraRig.js';
import { LookController } from './core/LookController.js';
import { AnimationController } from './controllers/AnimationController.js';
import { FlowerController } from './controllers/FlowerController.js';
import { ParticleController } from './controllers/ParticleController.js';
import { InteractionController } from './controllers/InteractionController.js';
import { AudioController } from './controllers/AudioController.js';
import { UIController } from './controllers/UIController.js';
import { SettingsPanel } from './controllers/SettingsPanel.js';
import { PerformanceController } from './controllers/PerformanceController.js';
import { Stage2D } from './render/Stage2D.js';

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

class App {
  constructor() {
    this.clock = 0;
    this.last = performance.now();
    this.paused = false;
    this.started = false;
    this.raf = 0;
    this._tmp = [0, 0, 0];
    this._hidden = false;
    this.loop = this.loop.bind(this);
  }

  async boot() {
    const t0 = performance.now();
    this.params = readParams();
    this.device = detectDevice();
    this.reduced = this.device.reducedMotion || this.params.motion === 'reduce';
    this.ui = new UIController();
    this.ui.setProgress(0.12);
    document.documentElement.classList.toggle('reduced-motion', this.reduced);
    if (this.device.inApp) document.documentElement.classList.add('in-app');

    const want3D = this.params.renderer !== '2d' && (this.device.webgl2 || this.params.renderer === 'webgl');
    this.perf = new PerformanceController(this.device, this.params.quality || (want3D ? null : 'flat'));
    const q = this.perf.q;

    // social-preview renders always show the signature lily, never a stored custom one
    this.look = new LookController({ persist: !this.params.shot && !this.params.fresh });
    this.state = createState();
    this.cam = new CameraRig();
    this.cam.look = this.look.cur;
    if (this.params.shot) this.cam.mode = this.params.shot;
    this.particles = new ParticleController(q.particles, q.bursts);
    this.flower = new FlowerController(this.state, want3D ? q.geometry : 'flat', this.reduced, this.look);
    this.anim = new AnimationController(this.state, this.flower.model.leafDefs, {
      onPhase: (n) => this.ui.setPhase(n),
      onHint: () => this.ui.showHint(),
    });
    this.audio = new AudioController();
    this._measure();
    this.ui.setProgress(0.3);

    this.stage = await this._createStage(want3D);
    this.perf.onChange = (p) => {
      this.stage.setPixelRatio(p.dpr);
      this.stage.setParticleFactor(p.particleFactor);
    };

    this.settings = new SettingsPanel(this.ui.el.sheet, this.look, {
      onSound: (on) => this._sound(on),
      onRegrow: () => this.regrow(),
      isSoundOn: () => this.audio.enabled,
    });
    this.ui.onSheet = (open) => {
      this.cam.panelOpen = open;
    };

    this._bindEvents();
    this.raf = requestAnimationFrame(this.loop);

    // fonts + a short minimum so the loader reads as intentional, never as a flash
    await Promise.race([document.fonts?.ready ?? Promise.resolve(), wait(1800)]);
    const elapsed = performance.now() - t0;
    if (elapsed < 1400 && !this.params.shot && this.params.t == null) await wait(1400 - elapsed);
    this.ui.setProgress(1, 'ready');

    if (this.params.debug || navigator.webdriver) window.__LILY = this;

    if (this.params.shot) this._shot();
    else if (this.params.t != null) this.start({ instant: true, at: this.params.t });
    else this.ui.ready(() => this.start());
  }

  async _createStage(want3D) {
    if (want3D) {
      let stage = null;
      try {
        const { Stage3D } = await import('./render/Stage3D.js');
        this.ui.setProgress(0.45);
        stage = new Stage3D(this._canvas(), this.flower, this.particles, this.perf, this.cam, this.look);
        await stage.init((p) => this.ui.setProgress(p));
        stage.onContextLost = () => this._fallbackTo2D('WebGL context lost');
        return stage;
      } catch (err) {
        console.warn('[LILY] WebGL unavailable, using 2D renderer:', err);
        try {
          stage?.dispose();
        } catch {
          /* ignore */
        }
        this._freshCanvas();
        this.flower = new FlowerController(this.state, 'flat', this.reduced, this.look);
      }
    }
    const s2 = new Stage2D(this._canvas(), this.flower, this.particles, this.perf, this.cam, this.look);
    await s2.init((p) => this.ui.setProgress(p));
    document.documentElement.classList.add('renderer-2d');
    return s2;
  }

  _canvas() {
    return document.getElementById('stage');
  }

  _freshCanvas() {
    const old = this._canvas();
    const c = document.createElement('canvas');
    c.id = 'stage';
    old.replaceWith(c);
    return c;
  }

  async _fallbackTo2D(reason) {
    if (this.stage?.kind === '2d') return;
    console.warn('[LILY] switching to 2D renderer:', reason);
    try {
      this.stage?.dispose();
    } catch {
      /* ignore */
    }
    this._freshCanvas();
    this.flower = new FlowerController(this.state, 'flat', this.reduced, this.look);
    const s2 = new Stage2D(this._canvas(), this.flower, this.particles, this.perf, this.cam, this.look);
    await s2.init();
    this.stage = s2;
    document.documentElement.classList.add('renderer-2d');
  }

  _measure() {
    const wrap = this.ui.el.stage;
    const w = Math.max(1, wrap.clientWidth || window.innerWidth);
    const h = Math.max(1, wrap.clientHeight || window.innerHeight);
    this.cam.setViewport(w, h);
    return [w, h];
  }

  _onResize() {
    const [w, h] = this._measure();
    this.stage?.resize(w, h);
  }

  _bindEvents() {
    const ui = this.ui;
    const ro = 'ResizeObserver' in window ? new ResizeObserver(() => this._onResize()) : null;
    if (ro) ro.observe(ui.el.stage);
    window.addEventListener('resize', () => this._onResize());
    window.visualViewport?.addEventListener('resize', () => this._onResize());
    window.addEventListener('orientationchange', () => setTimeout(() => this._onResize(), 250));

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        this._hidden = true;
        cancelAnimationFrame(this.raf);
        this.audio.setActive(false);
      } else if (this._hidden) {
        this._hidden = false;
        this.last = performance.now();
        this.raf = requestAnimationFrame(this.loop);
        this.audio.setActive(true);
      }
    });
    window.addEventListener('pagehide', () => this.audio.setActive(false));

    this.interaction = new InteractionController(ui.el.stage, {
      onTap: (x, y) => this._tap(x, y),
      onDragMove: (dx, dy, w, h) => {
        const k = this.reduced ? 0.6 : 1;
        this.cam.orbitBy((-dx / w) * 2.4 * k, (dy / h) * 1.1 * k);
      },
      onDragEnd: (vx, vy, w, h) => {
        if (this.reduced) return;
        this.cam.fling((-vx / w) * 1.6, (vy / h) * 0.6);
      },
      onParallax: (nx, ny) => {
        this.cam.parallax[0] = nx;
        this.cam.parallax[1] = ny;
      },
      onKeyTouch: () => {
        const hc = this.flower.model.headCenter;
        if (!this.flower.touchable) return;
        this._touchFlower({ petal: Math.floor(Math.random() * 6), x: hc[0], y: hc[1], z: hc[2], center: true });
      },
    });
  }

  /** SOUND switch in the settings (runs inside the click gesture — required on iOS). */
  _sound(on) {
    if (on) {
      const ok = this.audio.enable();
      if (!ok) this.ui.notice('Sound is not available in this browser.');
      return ok;
    }
    this.audio.disable();
    return false;
  }

  start({ instant = false, at = null } = {}) {
    if (this.started) return;
    this.started = true;
    this.ui.hideIntro(instant);
    this.ui.showHud(instant);
    this.interaction.enabled = true;
    if (at != null) {
      this.anim.seek(at);
      this.anim.tl.play();
    } else {
      this.anim.start();
    }
    this.ui.el.stage.focus({ preventScroll: true });
  }

  /** "Regrow" in the settings: the lily grows again from the ground with the current look. */
  regrow() {
    if (!this.started || this._regrowing) return;
    this._regrowing = true;
    this.ui.toggleSheet(false);
    gsap.to(this._canvas(), {
      opacity: 0,
      duration: 0.45,
      delay: 0.3,
      ease: 'sine.in',
      onComplete: () => {
        this.ui.resetHint();
        this.particles.clearBursts();
        this.flower.reset();
        this.anim.restart();
        gsap.to(this._canvas(), { opacity: 1, duration: 0.9, ease: 'sine.out', onComplete: () => (this._regrowing = false) });
      },
    });
  }

  _tap(x, y) {
    if (!this.started) return;
    if (this.ui.sheetOpen) {
      this.ui.toggleSheet(false);
      return;
    }
    const hit = this.flower.hitTest(x, y, this.cam);
    if (hit) {
      this._touchFlower(hit);
      return;
    }
    // elsewhere: a little light where the finger was, and a breath of air
    const hc = this.flower.model.headCenter;
    const d = Math.hypot(this.cam.pos[0] - hc[0], this.cam.pos[1] - hc[1], this.cam.pos[2] - hc[2]);
    const p = this.cam.unproject(x, y, d, this._tmp);
    this.particles.burst(p[0], p[1], p[2], 6, this.clock, 0.55);
    this.flower.sim.breeze((x / this.cam.width - 0.5) * -1.5);
  }

  _touchFlower(hit) {
    this.flower.touch(hit);
    this.particles.burst(hit.x, hit.y, hit.z, hit.center ? 22 : 15, this.clock, hit.center ? 1.15 : 1);
    this.audio.chime(hit.petal + Math.floor(Math.random() * 2), 1);
    this.ui.hideHint();
  }

  loop(now) {
    this.raf = requestAnimationFrame(this.loop);
    let dt = (now - this.last) / 1000;
    this.last = now;
    if (dt > 0.5) dt = 1 / 60;
    if (this.perf.frame(dt)) {
      this.perf.consumeSkipped(dt);
      return;
    }
    dt = Math.min(dt + this.perf.takeSkipped(), 1 / 15);
    if (this.paused) return;
    this.clock += dt;
    gsap.updateRoot(this.clock);
    this.look.update(dt);
    this.flower.step(dt, this.clock);
    this.cam.update(this.state, this.clock, dt, this.reduced);
    this.audio.update(dt, this.flower.windAmount, this.flower.sim.swayX.v);
    try {
      this.stage.render({ state: this.state, time: this.clock, dt });
    } catch (err) {
      console.error('[LILY] render error', err);
      if (this.stage.kind === 'webgl') this._fallbackTo2D('render error');
    }
  }

  /** ?shot=og|icon — renders the finished bloom for social preview images (used by tools/qa.mjs). */
  _shot() {
    document.documentElement.classList.add('shot', `shot-${this.params.shot}`);
    this.ui.hideIntro(true);
    this.started = true;
    this.anim.seek(this.anim.duration);
    gsap.delayedCall(1.2, () => {
      window.__LILY_READY = true;
    });
  }
}

const app = new App();
app.boot().catch((err) => {
  console.error('[LILY] boot failed', err);
  app.ui?.fatal('this browser cannot grow the garden');
});

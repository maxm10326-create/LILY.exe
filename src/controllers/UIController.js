// UIController — intro screen, loader, start button, HUD, controls, hint, notices.
// All interface transitions use GSAP; every control is a real <button> that works with touch,
// mouse and keyboard (nothing relies on hover).

import gsap from 'gsap';
import { TEXT } from '../config.js';

const $ = (sel) => document.querySelector(sel);

export class UIController {
  constructor() {
    this.el = {
      app: $('#app'),
      stage: $('#stage-wrap'),
      intro: $('#intro'),
      loader: $('.loader'),
      bar: $('.loader__bar'),
      label: $('.loader__label'),
      start: $('#start'),
      hud: $('#hud'),
      phase: $('#phase'),
      controls: $('#controls'),
      wind: $('#btn-wind'),
      sound: $('#btn-sound'),
      pause: $('#btn-pause'),
      reset: $('#btn-reset'),
      hint: $('#hint'),
      live: $('#live'),
      notice: $('#notice'),
    };
    this.el.start.textContent = TEXT.start;
    this.el.hint.textContent = TEXT.hint;
    this.el.stage.setAttribute('aria-label', TEXT.canvasLabel);
    this.progress = 0;
    this.hintShown = false;
  }

  setProgress(p, label) {
    this.progress = Math.max(this.progress, Math.min(1, p));
    this.el.bar.style.transform = `scaleX(${this.progress.toFixed(3)})`;
    this.el.loader.setAttribute('aria-valuenow', String(Math.round(this.progress * 100)));
    this.el.label.textContent = label || `loading ${Math.round(this.progress * 100).toString().padStart(2, '0')}%`;
  }

  /** Loader done -> reveal the start button. */
  ready(onStart) {
    const { start, loader } = this.el;
    start.hidden = false;
    start.addEventListener('click', onStart, { once: true });
    gsap.to(loader, { autoAlpha: 0, y: -4, duration: 0.6, delay: 0.2, ease: 'sine.inOut' });
    gsap.fromTo(start, { autoAlpha: 0, y: 8 }, { autoAlpha: 1, y: 0, duration: 1.1, delay: 0.45, ease: 'power2.out' });
  }

  hideIntro(instant = false) {
    const { intro } = this.el;
    this.el.start.disabled = true;
    if (instant) {
      intro.hidden = true;
      return Promise.resolve();
    }
    return new Promise((resolve) => {
      const tl = gsap.timeline({
        onComplete: () => {
          intro.hidden = true;
          resolve();
        },
      });
      tl.to(intro.querySelector('.title'), { letterSpacing: '0.12em', autoAlpha: 0, duration: 1.4, ease: 'power2.in' }, 0);
      tl.to(intro.querySelectorAll('.subtitle, #start, .intro__meta'), { autoAlpha: 0, y: 6, duration: 0.7, stagger: 0.08, ease: 'sine.in' }, 0);
      tl.to(intro, { backgroundColor: 'rgba(8,10,9,0)', duration: 1.6, ease: 'sine.inOut' }, 0.3);
    });
  }

  showHud(instant = false) {
    const { hud, controls } = this.el;
    hud.hidden = false;
    controls.hidden = false;
    if (instant) return;
    gsap.fromTo(hud, { autoAlpha: 0 }, { autoAlpha: 1, duration: 1.6, delay: 1.0, ease: 'sine.out' });
    gsap.fromTo(controls, { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: 1.4, delay: 1.6, ease: 'power2.out' });
  }

  setPhase(n) {
    if (!n) {
      this.el.phase.textContent = '';
      return;
    }
    const name = TEXT.phases[n - 1] || '';
    const txt = `${String(n).padStart(2, '0')} / 06 · ${name}`;
    const el = this.el.phase;
    gsap.to(el, {
      autoAlpha: 0,
      duration: 0.25,
      onComplete: () => {
        el.textContent = txt;
        gsap.to(el, { autoAlpha: 1, duration: 0.5 });
      },
    });
    this.el.live.textContent = `Phase ${n} of 6: ${name.toLowerCase()}`;
  }

  setToggle(btn, on, labelOn, labelOff) {
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    btn.classList.toggle('is-on', on);
    if (labelOn) btn.querySelector('.ctl__label').textContent = on ? labelOn : labelOff;
  }

  showHint() {
    if (this.hintShown) return;
    this.hintShown = true;
    const h = this.el.hint;
    h.hidden = false;
    gsap.fromTo(h, { autoAlpha: 0, y: 6 }, { autoAlpha: 1, y: 0, duration: 1.4, ease: 'sine.out' });
    this._hintTimer = gsap.delayedCall(7, () => this.hideHint());
  }

  hideHint() {
    const h = this.el.hint;
    if (h.hidden) return;
    this._hintTimer?.kill();
    gsap.to(h, { autoAlpha: 0, duration: 0.9, ease: 'sine.in', onComplete: () => (h.hidden = true) });
  }

  resetHint() {
    this._hintTimer?.kill();
    gsap.killTweensOf(this.el.hint);
    this.el.hint.hidden = true;
    this.hintShown = false;
  }

  notice(text, ms = 4200) {
    const n = this.el.notice;
    n.textContent = text;
    n.hidden = false;
    gsap.fromTo(n, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.6 });
    gsap.to(n, { autoAlpha: 0, duration: 0.8, delay: ms / 1000, onComplete: () => (n.hidden = true) });
  }

  fatal(text) {
    this.el.label.textContent = text;
    this.el.bar.style.transform = 'scaleX(0)';
  }
}

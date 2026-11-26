// UIController — intro screen, loader, start button, the single SETTINGS button and its sheet,
// hint and notices. All interface transitions use GSAP; every control is a real <button>
// that works with touch, mouse and keyboard (nothing relies on hover).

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
      fab: $('#btn-settings'),
      sheet: $('#settings'),
      sheetClose: $('#settings .sheet__close'),
      sheetHead: $('#settings .sheet__head'),
      hint: $('#hint'),
      live: $('#live'),
      notice: $('#notice'),
    };
    this.el.start.textContent = TEXT.start;
    this.el.hint.textContent = TEXT.hint;
    this.el.stage.setAttribute('aria-label', TEXT.canvasLabel);
    this.progress = 0;
    this.hintShown = false;
    this.sheetOpen = false;
    this.onSheet = null; // (open) => void
    this._bindSheet();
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
    const { hud, fab } = this.el;
    hud.hidden = false;
    fab.hidden = false;
    if (instant) return;
    gsap.fromTo(hud, { autoAlpha: 0 }, { autoAlpha: 1, duration: 1.6, delay: 1.0, ease: 'sine.out' });
    gsap.fromTo(fab, { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: 1.4, delay: 1.8, ease: 'power2.out' });
  }

  /** Phases are announced to screen readers only (no on-screen phase text). */
  setPhase(n) {
    if (!n) return;
    this.el.live.textContent = `Phase ${n} of 6: ${(TEXT.phases[n - 1] || '').toLowerCase()}`;
  }

  // ------------------------------------------------------------------ settings sheet
  _bindSheet() {
    const { fab, sheet, sheetClose, sheetHead } = this.el;
    fab.addEventListener('click', () => this.toggleSheet(!this.sheetOpen));
    sheetClose.addEventListener('click', () => this.toggleSheet(false));
    sheet.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') this.toggleSheet(false);
    });
    // swipe the sheet header down to close it
    let y0 = null;
    sheetHead.addEventListener('pointerdown', (e) => {
      y0 = e.clientY;
      sheetHead.setPointerCapture?.(e.pointerId);
    });
    sheetHead.addEventListener('pointermove', (e) => {
      if (y0 === null) return;
      const dy = Math.max(0, e.clientY - y0);
      gsap.set(sheet, { y: dy });
    });
    const end = (e) => {
      if (y0 === null) return;
      const dy = e.clientY - y0;
      y0 = null;
      if (dy > 70) this.toggleSheet(false);
      else gsap.to(sheet, { y: 0, duration: 0.3, ease: 'power2.out' });
    };
    sheetHead.addEventListener('pointerup', end);
    sheetHead.addEventListener('pointercancel', end);
  }

  toggleSheet(open) {
    if (open === this.sheetOpen) return;
    const { sheet, fab } = this.el;
    this.sheetOpen = open;
    fab.setAttribute('aria-expanded', open ? 'true' : 'false');
    this.onSheet?.(open);
    gsap.killTweensOf(sheet);
    gsap.killTweensOf(fab);
    if (open) {
      this.hideHint();
      sheet.hidden = false;
      gsap.fromTo(sheet, { yPercent: 100, y: 0, autoAlpha: 1 }, { yPercent: 0, duration: 0.55, ease: 'power3.out' });
      gsap.to(fab, { autoAlpha: 0, y: 8, duration: 0.25 });
      sheet.querySelector('.sheet__close').focus({ preventScroll: true });
    } else {
      gsap.to(sheet, { yPercent: 100, duration: 0.4, ease: 'power2.in', onComplete: () => (sheet.hidden = true) });
      gsap.to(fab, { autoAlpha: 1, y: 0, duration: 0.5, delay: 0.25 });
      fab.focus({ preventScroll: true });
    }
  }

  // ------------------------------------------------------------------ hint / notices
  showHint() {
    if (this.hintShown || this.sheetOpen) return;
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

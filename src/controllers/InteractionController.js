// InteractionController — pointer (touch, pen, mouse) + keyboard input on the stage.
// Tap = touch the flower (or sprinkle light elsewhere). Drag = turn the flower (with inertia).
// Nothing depends on hover; mouse movement only adds an optional parallax on desktop.

export class InteractionController {
  constructor(el, handlers) {
    this.el = el;
    this.h = handlers;
    this.enabled = false;
    this.down = null;
    this._onDown = this._onDown.bind(this);
    this._onMove = this._onMove.bind(this);
    this._onUp = this._onUp.bind(this);
    this._onCancel = this._onCancel.bind(this);
    this._onKey = this._onKey.bind(this);
    this._noGesture = (e) => e.preventDefault();
    this.attach(el);
  }

  attach(el) {
    this.el = el;
    el.addEventListener('pointerdown', this._onDown, { passive: true });
    el.addEventListener('pointermove', this._onMove, { passive: true });
    el.addEventListener('pointerup', this._onUp, { passive: true });
    el.addEventListener('pointercancel', this._onCancel, { passive: true });
    el.addEventListener('keydown', this._onKey);
    // iOS Safari pinch-zoom gestures on the canvas
    el.addEventListener('gesturestart', this._noGesture);
  }

  detach() {
    const el = this.el;
    if (!el) return;
    el.removeEventListener('pointerdown', this._onDown);
    el.removeEventListener('pointermove', this._onMove);
    el.removeEventListener('pointerup', this._onUp);
    el.removeEventListener('pointercancel', this._onCancel);
    el.removeEventListener('keydown', this._onKey);
    el.removeEventListener('gesturestart', this._noGesture);
  }

  _local(e) {
    const r = this.el.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top, r.width, r.height];
  }

  _onDown(e) {
    if (!this.enabled) return;
    const [x, y, w, h] = this._local(e);
    this.down = { id: e.pointerId, x0: x, y0: y, x, y, t0: performance.now(), t: performance.now(), moved: 0 };
    try {
      this.el.setPointerCapture(e.pointerId);
    } catch {
      /* not all browsers allow capture on canvas */
    }
    void w;
    void h;
  }

  _onMove(e) {
    if (!this.enabled) return;
    const [x, y, w, h] = this._local(e);
    const d = this.down;
    if (d && d.id === e.pointerId) {
      const now = performance.now();
      const dt = Math.max(1, now - d.t) / 1000;
      const dx = x - d.x;
      const dy = y - d.y;
      // smoothed velocity (px/s) for the fling when the finger lifts
      d.vx = (d.vx || 0) * 0.6 + (dx / dt) * 0.4;
      d.vy = (d.vy || 0) * 0.6 + (dy / dt) * 0.4;
      d.moved += Math.hypot(dx, dy);
      d.x = x;
      d.y = y;
      d.t = now;
      if (d.moved > 10) this.h.onDragMove?.(dx, dy, w, h);
    } else if (e.pointerType === 'mouse') {
      this.h.onParallax?.(((x / w) * 2 - 1) * 0.6, ((y / h) * 2 - 1) * 0.6);
    }
  }

  _onUp(e) {
    const d = this.down;
    this.down = null;
    if (!this.enabled || !d || d.id !== e.pointerId) return;
    const [x, y, w, h] = this._local(e);
    const dist = Math.hypot(x - d.x0, y - d.y0);
    if (dist < 14 && performance.now() - d.t0 < 450) this.h.onTap?.(x, y);
    else if (d.moved > 10) {
      const fresh = performance.now() - d.t < 80; // finger was still moving when lifted
      this.h.onDragEnd?.(fresh ? d.vx || 0 : 0, fresh ? d.vy || 0 : 0, w, h);
    }
  }

  _onCancel() {
    this.down = null;
  }

  _onKey(e) {
    if (!this.enabled) return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      this.h.onKeyTouch?.();
    }
  }
}

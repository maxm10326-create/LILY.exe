// AudioController — a quiet, fully synthesised soundscape (no audio files, no licences).
//  • wind: filtered noise whose level and brightness follow the simulated wind
//  • rustle: very soft high-passed noise
//  • touch: a small glassy chime from a pentatonic scale into a generated reverb
// The AudioContext is created only inside a user gesture (SOUND button) — never autoplay.

const PENTA = [587.33, 659.25, 739.99, 880.0, 987.77, 1174.66]; // D5 E5 F#5 A5 B5 D6

export class AudioController {
  constructor() {
    this.ctx = null;
    this.enabled = false;
    this.supported = !!(window.AudioContext || window.webkitAudioContext);
    this._acc = 0;
  }

  /** Must be called synchronously from a click/tap handler (iOS requirement). */
  enable() {
    if (!this.supported) return false;
    try {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AC({ latencyHint: 'playback' });
        this._build();
      }
      const ctx = this.ctx;
      // iOS unlock: play one silent sample inside the gesture
      const b = ctx.createBuffer(1, 1, 22050);
      const src = ctx.createBufferSource();
      src.buffer = b;
      src.connect(ctx.destination);
      src.start(0);
      ctx.resume?.();
      const now = ctx.currentTime;
      this.master.gain.cancelScheduledValues(now);
      this.master.gain.setValueAtTime(this.master.gain.value, now);
      this.master.gain.linearRampToValueAtTime(0.9, now + 1.8);
      this.enabled = true;
      return true;
    } catch (err) {
      console.warn('[LILY] audio unavailable:', err);
      this.enabled = false;
      return false;
    }
  }

  disable() {
    if (!this.ctx) return;
    this.enabled = false;
    const now = this.ctx.currentTime;
    this.master.gain.cancelScheduledValues(now);
    this.master.gain.setValueAtTime(this.master.gain.value, now);
    this.master.gain.linearRampToValueAtTime(0, now + 0.6);
    clearTimeout(this._suspendT);
    this._suspendT = setTimeout(() => {
      if (!this.enabled && this.ctx?.state === 'running') this.ctx.suspend();
    }, 800);
  }

  /** Page hidden / visible. */
  setActive(active) {
    if (!this.ctx) return;
    if (!active) this.ctx.suspend?.();
    else if (this.enabled) this.ctx.resume?.();
  }

  _noiseBuffer(seconds, brown) {
    const ctx = this.ctx;
    const len = Math.floor(ctx.sampleRate * seconds);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      if (brown) {
        last = (last + 0.02 * w) / 1.02;
        d[i] = last * 3.5;
      } else d[i] = w * 0.5;
    }
    // crossfade the loop point to avoid a click
    const f = Math.min(2000, len >> 2);
    for (let i = 0; i < f; i++) {
      const t = i / f;
      d[len - f + i] = d[len - f + i] * (1 - t) + d[i] * t;
    }
    return buf;
  }

  _impulse(seconds) {
    const ctx = this.ctx;
    const len = Math.floor(ctx.sampleRate * seconds);
    const buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = buf.getChannelData(c);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2);
    }
    return buf;
  }

  _build() {
    const ctx = this.ctx;
    this.master = ctx.createGain();
    this.master.gain.value = 0;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -18;
    comp.ratio.value = 3;
    this.master.connect(comp).connect(ctx.destination);

    // wind
    const brown = this._noiseBuffer(6, true);
    const white = this._noiseBuffer(4, false);
    const windSrc = ctx.createBufferSource();
    windSrc.buffer = brown;
    windSrc.loop = true;
    this.windFilter = ctx.createBiquadFilter();
    this.windFilter.type = 'lowpass';
    this.windFilter.frequency.value = 420;
    this.windFilter.Q.value = 0.6;
    this.windGain = ctx.createGain();
    this.windGain.gain.value = 0.18;
    windSrc.connect(this.windFilter).connect(this.windGain).connect(this.master);
    windSrc.start();

    // airy layer
    const airSrc = ctx.createBufferSource();
    airSrc.buffer = white;
    airSrc.loop = true;
    this.airFilter = ctx.createBiquadFilter();
    this.airFilter.type = 'bandpass';
    this.airFilter.frequency.value = 1400;
    this.airFilter.Q.value = 0.9;
    this.airGain = ctx.createGain();
    this.airGain.gain.value = 0.012;
    airSrc.connect(this.airFilter).connect(this.airGain).connect(this.master);
    airSrc.start(0, 1.3);

    // reverb send for chimes
    this.reverb = ctx.createConvolver();
    this.reverb.buffer = this._impulse(3.2);
    this.wet = ctx.createGain();
    this.wet.gain.value = 0.55;
    this.reverb.connect(this.wet).connect(this.master);
    this.dry = ctx.createGain();
    this.dry.gain.value = 0.5;
    this.dry.connect(this.master);
  }

  /** Called from the main loop; updates are throttled to ~10 Hz. */
  update(dt, wind, swaySpeed) {
    if (!this.enabled || !this.ctx) return;
    this._acc += dt;
    if (this._acc < 0.1) return;
    this._acc = 0;
    const now = this.ctx.currentTime;
    const motion = Math.min(1, Math.abs(swaySpeed) * 4);
    const lvl = 0.1 + Math.min(wind, 1.4) * 0.16 + motion * 0.05;
    const cut = 300 + Math.min(wind, 1.4) * 520 + motion * 260;
    this.windGain.gain.setTargetAtTime(lvl, now, 0.6);
    this.windFilter.frequency.setTargetAtTime(cut, now, 0.6);
    this.airGain.gain.setTargetAtTime(0.008 + Math.min(wind, 1.4) * 0.018, now, 0.8);
  }

  chime(index = 0, intensity = 1) {
    if (!this.enabled || !this.ctx) return;
    const ctx = this.ctx;
    const now = ctx.currentTime + 0.01;
    const f = PENTA[((index % PENTA.length) + PENTA.length) % PENTA.length];
    const out = ctx.createGain();
    out.gain.value = 0;
    out.connect(this.dry);
    out.connect(this.reverb);
    const peak = 0.05 * intensity;
    out.gain.setValueAtTime(0, now);
    out.gain.linearRampToValueAtTime(peak, now + 0.012);
    out.gain.exponentialRampToValueAtTime(0.0001, now + 2.6);
    // soft bell: fundamental + inharmonic partials
    const partials = [
      [1, 1],
      [2.76, 0.22],
      [5.4, 0.07],
    ];
    for (const [ratio, amp] of partials) {
      const o = ctx.createOscillator();
      o.type = 'sine';
      o.frequency.value = f * ratio;
      const g = ctx.createGain();
      g.gain.value = amp;
      o.connect(g).connect(out);
      o.start(now);
      o.stop(now + 2.7);
    }
  }
}

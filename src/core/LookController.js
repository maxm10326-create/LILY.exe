// LookController — the current "building blocks" of the lily.
// `target` holds what the settings say (sRGB hex + numbers); `cur` follows it smoothly every frame
// (colours blended in linear light), so every change morphs on the living flower instead of jumping.
// Choices persist in localStorage (best effort; private mode simply starts fresh).

import { speciesLook, MOODS, SCENE_DEFAULTS, COLOR_KEYS, NUMBER_KEYS, DEFAULT_SPECIES } from './looks.js';
import { hexToLinear } from '../utils/math.js';

const STORE_KEY = 'lily.settings.v1';
const MOOD_COLORS = ['bgTop', 'bgMid', 'bgGlow', 'bgHaze', 'bokeh', 'keyCol', 'backCol', 'sky', 'ground', 'particle', 'grade'];

export class LookController {
  constructor({ persist = true } = {}) {
    this.persist = persist;
    this.species = DEFAULT_SPECIES;
    this.target = speciesLook(this.species);
    this.scene = { ...SCENE_DEFAULTS };
    this.custom = false;
    if (persist) this._load();
    this.cur = {};
    for (const k of COLOR_KEYS) this.cur[k] = hexToLinear(this.target[k]);
    for (const k of NUMBER_KEYS) this.cur[k] = this.target[k];
    this.cur.version = 0;
    this.mood = {};
    this._moodTarget(true);
    this.sceneCur = { ...this.scene };
    this.version = 0; // bumps while colours are still moving (renderers re-upload colour buffers)
    this.listeners = new Set();
  }

  onChange(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  _emit() {
    for (const fn of this.listeners) fn(this);
    this._save();
  }

  setSpecies(id) {
    this.species = id;
    this.target = speciesLook(id);
    this.custom = false;
    this._emit();
  }

  set(key, value) {
    if (this.target[key] === value) return;
    this.target[key] = value;
    this.custom = true;
    this._emit();
  }

  setMood(id) {
    if (!MOODS[id]) return;
    this.target.mood = id;
    this.custom = true;
    this._emit();
  }

  setScene(key, value) {
    this.scene[key] = value;
    this._emit();
  }

  _moodTarget(snap = false) {
    const m = MOODS[this.target.mood] || MOODS.night;
    const t = (this._mt = this._mt || {});
    for (const k of MOOD_COLORS) t[k] = hexToLinear(m[k]);
    t.keyInt = m.keyInt;
    t.backInt = m.backInt;
    if (snap) {
      for (const k of MOOD_COLORS) this.mood[k] = t[k].slice();
      this.mood.keyInt = t.keyInt;
      this.mood.backInt = t.backInt;
    }
  }

  /** Smoothly follow the targets. Returns true while anything is still changing. */
  update(dt) {
    const k = 1 - Math.exp(-dt * 3.2);
    let moving = false;
    for (const key of NUMBER_KEYS) {
      const d = this.target[key] - this.cur[key];
      if (Math.abs(d) > 1e-4) {
        this.cur[key] += d * k;
        moving = true;
      } else this.cur[key] = this.target[key];
    }
    let colMoving = false;
    for (const key of COLOR_KEYS) {
      const t = hexToLinearCached(this.target[key]);
      const c = this.cur[key];
      for (let i = 0; i < 3; i++) {
        const d = t[i] - c[i];
        if (Math.abs(d) > 1e-4) {
          c[i] += d * k;
          colMoving = true;
        } else c[i] = t[i];
      }
    }
    this._moodTarget();
    const mt = this._mt;
    for (const key of MOOD_COLORS) {
      const c = this.mood[key];
      for (let i = 0; i < 3; i++) c[i] += (mt[key][i] - c[i]) * k;
    }
    this.mood.keyInt += (mt.keyInt - this.mood.keyInt) * k;
    this.mood.backInt += (mt.backInt - this.mood.backInt) * k;
    for (const key of Object.keys(this.scene)) this.sceneCur[key] += (this.scene[key] - this.sceneCur[key]) * k;
    if (colMoving) {
      this.version++;
      this.cur.version = this.version;
    }
    return moving || colMoving;
  }

  _save() {
    if (!this.persist) return;
    try {
      const data = { species: this.species, scene: this.scene, custom: this.custom ? this.target : null };
      localStorage.setItem(STORE_KEY, JSON.stringify(data));
    } catch {
      /* storage unavailable (private mode, in-app browser) — fine */
    }
  }

  _load() {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (!raw) return;
      const data = JSON.parse(raw);
      if (data.species) {
        this.species = data.species;
        this.target = speciesLook(data.species);
      }
      if (data.custom && typeof data.custom === 'object') {
        const base = speciesLook(this.species);
        for (const k of Object.keys(base)) if (data.custom[k] !== undefined && typeof data.custom[k] === typeof base[k]) this.target[k] = data.custom[k];
        this.custom = true;
      }
      if (data.scene) for (const k of Object.keys(this.scene)) if (typeof data.scene[k] === 'number') this.scene[k] = data.scene[k];
    } catch {
      /* corrupted or unavailable storage — start with the defaults */
    }
  }
}

const _hexCache = new Map();
function hexToLinearCached(hex) {
  let v = _hexCache.get(hex);
  if (!v) {
    v = hexToLinear(hex);
    _hexCache.set(hex, v);
  }
  return v;
}

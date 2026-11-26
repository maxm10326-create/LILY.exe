// SettingsPanel — the "building blocks" sheet: species, colours, form and scene.
// Every control writes into the LookController; the flower morphs live while you play.

import { SPECIES, MOODS, COLOR_FIELDS, SLIDERS } from '../core/looks.js';

const el = (tag, attrs = {}, children = []) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') n.className = v;
    else if (k === 'text') n.textContent = v;
    else if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else n.setAttribute(k, v);
  }
  for (const c of children) n.append(c);
  return n;
};

export class SettingsPanel {
  constructor(root, look, { onSound, onRegrow, isSoundOn }) {
    this.root = root;
    this.look = look;
    this.onSound = onSound;
    this.onRegrow = onRegrow;
    this.isSoundOn = isSoundOn;
    this.inputs = {};
    this._build();
    look.onChange(() => this.sync());
    this.sync();
  }

  _section(title, ...content) {
    const id = `set-${title.toLowerCase()}`;
    return el('section', { class: 'set-group', 'aria-labelledby': id }, [el('h3', { id, text: title }), ...content]);
  }

  _slider(def, scene = false) {
    const id = `in-${def.key}`;
    const input = el('input', { id, type: 'range', min: def.min, max: def.max, step: def.step, 'aria-label': def.label });
    input.addEventListener('input', () => {
      const v = parseFloat(input.value);
      if (scene) this.look.setScene(def.key, v);
      else this.look.set(def.key, v);
      this._fill(input);
    });
    this.inputs[def.key] = { input, scene };
    return el('label', { class: 'set-slider', for: id }, [el('span', { text: def.label }), input]);
  }

  _fill(input) {
    const p = (parseFloat(input.value) - parseFloat(input.min)) / (parseFloat(input.max) - parseFloat(input.min));
    input.style.setProperty('--p', `${(p * 100).toFixed(1)}%`);
  }

  _build() {
    const body = this.root.querySelector('.sheet__body');

    // species
    this.chips = SPECIES.map((s) => {
      const L = { ...s.look };
      const dot = el('span', { class: 'chip__dot', 'aria-hidden': 'true' });
      dot.style.background = `radial-gradient(circle at 50% 50%, ${L.center || '#c3cf86'} 0 28%, ${L.petal || '#f7f6f0'} 30% 100%)`;
      const b = el('button', { class: `chip${s.signature ? ' chip--signature' : ''}`, type: 'button', role: 'radio', 'aria-checked': 'false', 'data-id': s.id }, [dot, el('span', { text: s.name })]);
      b.addEventListener('click', () => this.look.setSpecies(s.id));
      return b;
    });
    const chipRow = el('div', { class: 'chips', role: 'radiogroup', 'aria-label': 'Lily' }, this.chips);

    // colours
    const swatches = COLOR_FIELDS.map((f) => {
      const id = `in-col-${f.key}`;
      const input = el('input', { id, type: 'color', 'aria-label': `${f.label} colour` });
      input.addEventListener('input', () => {
        this.look.set(f.key, input.value);
        // picking a tip or spot colour should make it visible
        if (f.amount && this.look.target[f.amount] < 0.4) this.look.set(f.amount, f.amount === 'spots' ? 0.55 : 0.6);
      });
      this.inputs[`col-${f.key}`] = { input, color: f.key };
      return el('label', { class: 'swatch', for: id }, [input, el('span', { text: f.label })]);
    });
    const swatchRow = el('div', { class: 'swatches' }, swatches);

    // moods
    this.moodChips = Object.entries(MOODS).map(([id, m]) => {
      const b = el('button', { class: 'chip chip--small', type: 'button', role: 'radio', 'aria-checked': 'false', 'data-id': id, text: m.name });
      b.addEventListener('click', () => this.look.setMood(id));
      return b;
    });
    const moodRow = el('div', { class: 'chips', role: 'radiogroup', 'aria-label': 'Mood' }, this.moodChips);

    // sound switch + regrow
    this.soundBtn = el('button', { class: 'switch', type: 'button', role: 'switch', 'aria-checked': 'false' }, [
      el('span', { text: 'Sound' }),
      el('span', { class: 'switch__track', 'aria-hidden': 'true' }, [el('span', { class: 'switch__knob' })]),
    ]);
    this.soundBtn.addEventListener('click', () => {
      const on = this.onSound(this.soundBtn.getAttribute('aria-checked') !== 'true');
      this.soundBtn.setAttribute('aria-checked', on ? 'true' : 'false');
    });
    const regrow = el('button', { class: 'set-action', type: 'button', text: 'Regrow' });
    regrow.addEventListener('click', () => this.onRegrow());

    body.append(
      this._section('Lily', chipRow),
      this._section('Color', swatchRow, ...SLIDERS.color.map((d) => this._slider(d))),
      this._section('Form', el('div', { class: 'set-grid' }, SLIDERS.form.map((d) => this._slider(d)))),
      this._section('Scene', moodRow, ...SLIDERS.scene.map((d) => this._slider(d, true)), this.soundBtn),
      el('div', { class: 'set-actions' }, [regrow]),
    );
  }

  /** Reflect the current target values in every control. */
  sync() {
    const t = this.look.target;
    for (const c of this.chips) c.setAttribute('aria-checked', !this.look.custom && c.dataset.id === this.look.species ? 'true' : 'false');
    for (const c of this.chips) c.classList.toggle('is-base', this.look.custom && c.dataset.id === this.look.species);
    for (const c of this.moodChips) c.setAttribute('aria-checked', c.dataset.id === t.mood ? 'true' : 'false');
    for (const [key, ref] of Object.entries(this.inputs)) {
      if (ref.color) {
        if (ref.input.value.toLowerCase() !== t[ref.color].toLowerCase()) ref.input.value = t[ref.color];
        continue;
      }
      const v = ref.scene ? this.look.scene[key] : t[key];
      if (document.activeElement !== ref.input) ref.input.value = String(v);
      this._fill(ref.input);
    }
    this.soundBtn.setAttribute('aria-checked', this.isSoundOn() ? 'true' : 'false');
  }
}

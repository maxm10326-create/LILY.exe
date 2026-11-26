// The animatable bloom state. GSAP tweens these plain numbers; renderers only read them.
import { LEAF_COUNT, WIND } from '../config.js';
import { STEM_S0 } from './PlantModel.js';

export function createState() {
  return {
    transition: 0, // background / light (screen 2)
    particles: 0.18, // ambient particle visibility (faint during the intro)
    glow: 0,
    camera: 0,
    stem: STEM_S0, // PHASE 1 (STEM_S0 = tip at ground level, 1 = full height)
    leaves: Array.from({ length: LEAF_COUNT }, () => ({ g: 0 })), // PHASE 2
    bud: 0, // PHASE 3
    mature: 0,
    tilt: 0,
    petals: Array.from({ length: 6 }, () => ({ o: 0 })), // PHASE 4
    stamens: 0,
    wind: WIND.growth, // PHASE 6 raises it
    windBoost: 0, // WIND button
  };
}

export function resetState(s) {
  const fresh = createState();
  for (const key of Object.keys(fresh)) {
    if (Array.isArray(fresh[key])) fresh[key].forEach((v, i) => Object.assign(s[key][i], v));
    else if (key !== 'windBoost') s[key] = fresh[key];
  }
  s.particles = 0.18;
}

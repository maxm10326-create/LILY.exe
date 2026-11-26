// Central place for everything you might want to tweak: colours, texts, timings, quality tiers.
// Change a value, run `npm run build` (or let GitHub Actions do it) and the site updates.

export const PALETTE = {
  black: '#080A09',
  forest: '#10251B',
  leaf: '#426C4D',
  white: '#F5F4ED',
  light: '#D8D0B5',
};

export const TEXT = {
  title: 'LILY',
  extension: '.exe',
  subtitle: 'A small digital garden.',
  start: '[ START EXPERIENCE ]',
  hint: 'touch the flower',
  phases: ['STEM', 'LEAVES', 'BUD', 'UNFOLDING', 'LILIUM', 'WIND'],
  canvasLabel:
    'A white lily grows from the ground, unfolds its six petals and moves gently in a digital wind. Press Enter to touch the flower.',
};

// Seconds on the bloom timeline (0 = moment the start button is pressed).
export const TIMING = {
  transition: 3.4, // background + light fade-in
  stemStart: 1.2,
  stemDuration: 5.6,
  leafDuration: 2.6,
  budStart: 6.0,
  budDuration: 3.8,
  matureStart: 7.4,
  tiltStart: 8.4,
  petalStart: 10.0,
  petalDuration: 5.2,
  innerPetalDelay: 0.3,
  stamenStart: 11.0,
  fullForm: 15.6,
  wind: 17.0,
  hint: 18.6,
};

export const WIND = {
  growth: 0.12, // gentle air while growing
  base: 0.38, // after the bloom
  boost: 0.95, // added by the WIND button
};

export const LEAF_COUNT = 14; // leaf slots; how many are shown comes from the settings

// Quality tiers chosen by PerformanceController (and degraded at runtime if frames drop).
export const QUALITY = {
  high: { dpr: 1.75, particles: 220, bursts: 120, geometry: 'high', antialias: true },
  mid: { dpr: 1.4, particles: 140, bursts: 90, geometry: 'mid', antialias: true },
  low: { dpr: 1.25, particles: 70, bursts: 60, geometry: 'low', antialias: false },
  flat: { dpr: 1.5, particles: 48, bursts: 40, geometry: 'flat', antialias: false },
};

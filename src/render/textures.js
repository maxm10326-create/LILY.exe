// Procedural textures painted on <canvas> at load time — no image downloads, no licences.
// Texture space: x = along the organ (base -> tip), y = across its width.

import { mulberry32 } from '../utils/math.js';

function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

export function paintPetal(w = 512, h = 128) {
  const c = canvas(w, h);
  const g = c.getContext('2d');
  const rnd = mulberry32(7);
  const mid = h / 2;

  // warm white, greener and creamier towards the throat
  const lg = g.createLinearGradient(0, 0, w, 0);
  lg.addColorStop(0, '#b9c77f');
  lg.addColorStop(0.12, '#dfe3bc');
  lg.addColorStop(0.3, '#f1f0e2');
  lg.addColorStop(0.65, '#f6f5ec');
  lg.addColorStop(1, '#f8f7f1');
  g.fillStyle = lg;
  g.fillRect(0, 0, w, h);

  // nectary furrow: a green-gold channel along the midrib that fades out by ~45%
  for (let x = 0; x < w * 0.48; x++) {
    const t = x / (w * 0.48);
    const half = 16 * (1 - t) + 2;
    const a = Math.pow(1 - t, 1.6) * 0.75;
    const grd = g.createLinearGradient(0, mid - half, 0, mid + half);
    grd.addColorStop(0, 'rgba(170,186,96,0)');
    grd.addColorStop(0.5, `rgba(168,180,82,${a.toFixed(3)})`);
    grd.addColorStop(1, 'rgba(170,186,96,0)');
    g.fillStyle = grd;
    g.fillRect(x, mid - half, 1, half * 2);
  }

  // fine longitudinal veins
  g.lineWidth = 1;
  for (let k = 1; k <= 9; k++) {
    for (const side of [-1, 1]) {
      const y0 = mid + side * k * 6.2;
      g.beginPath();
      for (let x = 0; x <= w; x += 8) {
        const y = y0 + Math.sin(x * 0.02 + k) * 0.8;
        if (x === 0) g.moveTo(x, y);
        else g.lineTo(x, y);
      }
      const fade = 0.13 - k * 0.009;
      const vg = g.createLinearGradient(0, 0, w, 0);
      vg.addColorStop(0, `rgba(120,140,90,${fade.toFixed(3)})`);
      vg.addColorStop(0.7, `rgba(150,160,120,${(fade * 0.5).toFixed(3)})`);
      vg.addColorStop(1, 'rgba(160,165,140,0)');
      g.strokeStyle = vg;
      g.stroke();
    }
  }
  // central vein
  g.strokeStyle = 'rgba(150,165,110,0.18)';
  g.lineWidth = 1.6;
  g.beginPath();
  g.moveTo(0, mid);
  g.lineTo(w * 0.95, mid);
  g.stroke();

  // papillae: tiny raised bumps near the throat
  for (let i = 0; i < 520; i++) {
    const x = Math.pow(rnd(), 1.6) * w * 0.38;
    const y = mid + (rnd() - 0.5) * 2 * (34 - (x / w) * 40);
    const r = 0.6 + rnd() * 1.1;
    g.fillStyle = rnd() < 0.55 ? 'rgba(255,255,248,0.55)' : 'rgba(150,160,95,0.22)';
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
  }
  return c;
}

export function paintLeaf(w = 256, h = 64) {
  const c = canvas(w, h);
  const g = c.getContext('2d');
  const mid = h / 2;
  const lg = g.createLinearGradient(0, 0, w, 0);
  lg.addColorStop(0, '#2b4d33');
  lg.addColorStop(0.5, '#3d6a46');
  lg.addColorStop(1, '#55804f');
  g.fillStyle = lg;
  g.fillRect(0, 0, w, h);
  // edge darkening
  const eg = g.createLinearGradient(0, 0, 0, h);
  eg.addColorStop(0, 'rgba(10,25,15,0.35)');
  eg.addColorStop(0.25, 'rgba(10,25,15,0)');
  eg.addColorStop(0.75, 'rgba(10,25,15,0)');
  eg.addColorStop(1, 'rgba(10,25,15,0.35)');
  g.fillStyle = eg;
  g.fillRect(0, 0, w, h);
  // parallel veins
  g.lineWidth = 1;
  for (let k = 1; k <= 4; k++) {
    for (const side of [-1, 1]) {
      g.strokeStyle = 'rgba(20,45,28,0.35)';
      g.beginPath();
      g.moveTo(0, mid + side * k * 6);
      g.lineTo(w, mid + side * k * 6 * 0.6);
      g.stroke();
    }
  }
  // midrib
  g.strokeStyle = 'rgba(150,190,130,0.55)';
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(0, mid);
  g.lineTo(w, mid);
  g.stroke();
  return c;
}

export function paintStem(w = 128, h = 32) {
  const c = canvas(w, h);
  const g = c.getContext('2d');
  const lg = g.createLinearGradient(0, 0, w, 0);
  lg.addColorStop(0, '#3a3e2a');
  lg.addColorStop(0.18, '#3b5a3c');
  lg.addColorStop(1, '#4f7a4c');
  g.fillStyle = lg;
  g.fillRect(0, 0, w, h);
  for (let y = 2; y < h; y += 4) {
    g.fillStyle = y % 8 === 2 ? 'rgba(170,200,150,0.12)' : 'rgba(10,30,15,0.18)';
    g.fillRect(0, y, w, 1);
  }
  return c;
}

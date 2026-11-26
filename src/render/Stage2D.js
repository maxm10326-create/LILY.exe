// Stage2D — Canvas 2D fallback for devices/browsers without (usable) WebGL2.
// It renders the *same* PlantModel: every surface quad is projected, depth-sorted and flat-shaded
// with the same light directions as the WebGL shader, so the lily keeps its form and motion.

import { clamp, smoothstep } from '../utils/math.js';
import { AMBIENT_BOX } from '../controllers/ParticleController.js';

const KEY = norm([-0.55, 0.78, 0.6]);
const BACK = norm([0.62, 0.45, -0.75]);

function norm(v) {
  const l = Math.hypot(v[0], v[1], v[2]);
  return [v[0] / l, v[1] / l, v[2] / l];
}

// linear -> sRGB byte lookup
const LUT = new Uint8Array(1025);
for (let i = 0; i <= 1024; i++) {
  const x = i / 1024;
  const s = x <= 0.0031308 ? x * 12.92 : 1.055 * Math.pow(x, 1 / 2.4) - 0.055;
  LUT[i] = Math.round(clamp(s, 0, 1) * 255);
}
const enc = (x) => LUT[Math.round(clamp(x / (1 + x * 0.18), 0, 1) * 1024)];

export class Stage2D {
  constructor(canvas, flower, particles, perf, cam, look) {
    this.look = look;
    this.canvas = canvas;
    this.flower = flower;
    this.particles = particles;
    this.perf = perf;
    this.cam = cam;
    this.kind = '2d';
    this.dpr = Math.min(perf.dpr, 1.5);
    this._p = [0, 0, 0];
    this.items = [];
    this.order = [];
  }

  async init(progress = () => {}) {
    const ctx = this.canvas.getContext('2d', { alpha: false });
    if (!ctx) throw new Error('Canvas 2D unavailable');
    this.ctx = ctx;
    this.resize(this.cam.width, this.cam.height);
    progress(0.9);
  }

  setPixelRatio(dpr) {
    this.dpr = Math.min(dpr, 1.5);
    this.resize(this.cam.width, this.cam.height);
  }

  setParticleFactor() {}

  resize(w, h) {
    this.w = w;
    this.h = h;
    this.canvas.width = Math.round(w * this.dpr);
    this.canvas.height = Math.round(h * this.dpr);
  }

  /** project all vertices of a buffer -> screen arrays (x, y, depth) */
  _project(buf, key) {
    const n = buf.count;
    let s = this[key];
    if (!s || s.length !== n * 3) s = this[key] = new Float32Array(n * 3);
    const cam = this.cam;
    const p = this._p;
    const P = buf.pos;
    for (let i = 0; i < n; i++) {
      cam.project(P[i * 3], P[i * 3 + 1], P[i * 3 + 2], p);
      s[i * 3] = p[0];
      s[i * 3 + 1] = p[1];
      s[i * 3 + 2] = p[2];
    }
    return s;
  }

  _shade(nx, ny, nz, wx, wy, wz, base, opt, out) {
    const cam = this.cam;
    let vx = cam.pos[0] - wx, vy = cam.pos[1] - wy, vz = cam.pos[2] - wz;
    const vl = Math.hypot(vx, vy, vz) || 1;
    vx /= vl; vy /= vl; vz /= vl;
    let inner = true;
    if (nx * vx + ny * vy + nz * vz < 0) {
      inner = false;
      if (opt.twoSided) {
        nx = -nx; ny = -ny; nz = -nz;
      }
    }
    const ndl = nx * KEY[0] + ny * KEY[1] + nz * KEY[2];
    const wrap = clamp((ndl + 0.42) / 1.42, 0, 1);
    const hf = 0.26 + 0.74 * smoothstep(-0.2, 1.95, wy);
    const hemi = ny * 0.5 + 0.5;
    const amb = 0.02 + 0.11 * hemi;
    const bs = Math.pow(clamp(-(vx * BACK[0] + vy * BACK[1] + vz * BACK[2]), 0, 1), 3);
    const tr = (Math.max(-ndl, 0) * 0.85 * 1.2 * hf + bs * 1.1) * opt.trans;
    const light = amb * opt.ao + 1.32 * wrap * hf * (0.55 + 0.45 * opt.ao) + tr;
    const tint = inner || !opt.twoSided ? 1 : 0.93;
    const gf = smoothstep(-0.02, 0.38, wy); // ground mist
    out[0] = 0.004 + (base[0] * light * tint - 0.004) * gf;
    out[1] = 0.012 + (base[1] * light * tint - 0.012) * gf;
    out[2] = 0.008 + (base[2] * light * tint * (inner ? 1 : 0.9) - 0.008) * gf;
    return out;
  }

  _quads(buf, scr, kind, baseFn, opt) {
    const P = buf.pos;
    const N = buf.nrm;
    const c = [0, 0, 0];
    for (const g of buf.grids) {
      const row = g.nv + 1;
      for (let i = 0; i < g.nu; i++) {
        for (let j = 0; j < g.nv; j++) {
          const a = g.start + i * row + j;
          const b = a + row;
          const cc = a + 1;
          const d = b + 1;
          const za = scr[a * 3 + 2], zb = scr[b * 3 + 2], zc = scr[cc * 3 + 2], zd = scr[d * 3 + 2];
          if (za <= 0.05 || zb <= 0.05 || zc <= 0.05 || zd <= 0.05) continue;
          if (P[d * 3 + 1] < -0.04) continue; // below the ground mist
          // skip degenerate (collapsed) quads
          const ax = scr[a * 3], ay = scr[a * 3 + 1];
          const dx = scr[d * 3], dy = scr[d * 3 + 1];
          const bx = scr[b * 3], by = scr[b * 3 + 1];
          const cx = scr[cc * 3], cy = scr[cc * 3 + 1];
          const area = Math.abs((dx - ax) * (cy - by) - (dy - ay) * (cx - bx));
          if (area < 0.02) continue;
          const nx = N[a * 3] + N[b * 3] + N[cc * 3] + N[d * 3];
          const ny = N[a * 3 + 1] + N[b * 3 + 1] + N[cc * 3 + 1] + N[d * 3 + 1];
          const nz = N[a * 3 + 2] + N[b * 3 + 2] + N[cc * 3 + 2] + N[d * 3 + 2];
          const nl = Math.hypot(nx, ny, nz) || 1;
          const u = (i + 0.5) / g.nu;
          const v = (j + 0.5) / g.nv;
          const base = baseFn(u, v, a, g);
          opt.ao = opt.aoLen ? opt.aoMin + (1 - opt.aoMin) * smoothstep(0, opt.aoLen, u) : 1;
          this._shade(nx / nl, ny / nl, nz / nl, P[a * 3], P[a * 3 + 1], P[a * 3 + 2], base, opt, c);
          this.items.push({
            z: (za + zb + zc + zd) * 0.25,
            k: kind,
            p: [ax, ay, bx, by, dx, dy, cx, cy],
            col: `rgb(${enc(c[0])},${enc(c[1])},${enc(c[2])})`,
          });
        }
      }
    }
  }

  render(f) {
    const { state, time } = f;
    const ctx = this.ctx;
    const cam = this.cam;
    const w = this.w;
    const h = this.h;
    const model = this.flower.model;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    // background
    const hp = [0, 0, 0];
    const hc = model.headCenter;
    cam.project(hc[0], hc[1], hc[2], hp);
    ctx.fillStyle = '#080a09';
    ctx.fillRect(0, 0, w, h);
    if (state.transition > 0.01) {
      const R = Math.max(w, h) * 1.05;
      const g1 = ctx.createRadialGradient(hp[0], hp[1], 0, hp[0], hp[1], R);
      g1.addColorStop(0, `rgba(16,37,27,${(0.95 * state.transition).toFixed(3)})`);
      g1.addColorStop(1, 'rgba(16,37,27,0)');
      ctx.fillStyle = g1;
      ctx.fillRect(0, 0, w, h);
      const g2 = ctx.createRadialGradient(hp[0], hp[1], 0, hp[0], hp[1], h * 0.55);
      g2.addColorStop(0, `rgba(216,208,181,${(0.08 * state.glow).toFixed(3)})`);
      g2.addColorStop(1, 'rgba(216,208,181,0)');
      ctx.fillStyle = g2;
      ctx.fillRect(0, 0, w, h);
    }

    // ambient motes (behind)
    const P = this.particles;
    const n = Math.min(P.ambientCount, 48);
    const ap = [0, 0, 0];
    const sp = [0, 0, 0];
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < n; i++) {
      P.ambientPosition(i, time, this.flower.sim.windOffset, ap);
      cam.project(ap[0], ap[1], ap[2], sp);
      if (sp[2] < 0.2) continue;
      const s = P.ambient[i * 4 + 3];
      const yy = (ap[1] - AMBIENT_BOX.min[1]) / AMBIENT_BOX.size[1];
      const a = state.particles * smoothstep(0, 0.1, yy) * smoothstep(1, 0.85, yy) * (0.35 + 0.3 * Math.sin(time * (0.8 + s * 1.7) + s * 40));
      if (a <= 0.01) continue;
      const r = (1.2 + s * 1.8) * (4 / sp[2]);
      ctx.fillStyle = `rgba(224,214,184,${a.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(sp[0], sp[1], r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalCompositeOperation = 'source-over';

    // plant: collect, depth-sort, paint
    this.items.length = 0;
    const leafBase = [0.055, 0.16, 0.07];
    const stemBase = [0.07, 0.17, 0.08];
    const LC = this.look ? this.look.cur : null;
    const petalBase = LC ? LC.petal.map((x) => x * 0.82) : [0.74, 0.73, 0.66];
    const centerCol = LC ? LC.center : [0.45, 0.55, 0.2];
    const budTint = LC ? LC.bud : [0.6, 0.78, 0.46];
    const mature = state.mature;
    const pb = [0, 0, 0];
    if (model.stemGrowth > 0.002) {
      const s = this._project(model.stem, '_ss');
      this._quads(model.stem, s, 0, () => stemBase, { twoSided: false, trans: 0.12 });
      const l = this._project(model.leaves, '_ls');
      this._quads(model.leaves, l, 1, (u, v, a) => {
        const t = model.leaves.col[a * 3];
        const rib = Math.exp(-Math.pow((v - 0.5) / 0.08, 2)) * 0.6;
        pb[0] = leafBase[0] * t * (1 + rib + u * 0.3);
        pb[1] = leafBase[1] * t * (1 + rib * 0.6 + u * 0.25);
        pb[2] = leafBase[2] * t * (1 + rib);
        return pb;
      }, { twoSided: true, trans: 0.32, aoLen: 0.15, aoMin: 0.55 });
    }
    if (model.head.s > 0.002) {
      const p = this._project(model.petals, '_ps');
      this._quads(model.petals, p, 2, (u, v) => {
        const ripe = clamp(mature * 1.25 - (1 - u) * 0.25, 0, 1);
        const throat = Math.pow(Math.max(0, 1 - u / 0.32), 2);
        for (let k = 0; k < 3; k++) {
          const c = petalBase[k] + (centerCol[k] * 0.82 - petalBase[k]) * throat;
          pb[k] = budTint[k] * 0.8 + (c - budTint[k] * 0.8) * ripe;
        }
        void v;
        return pb;
      }, { twoSided: true, trans: 0.55, aoLen: 0.3, aoMin: 0.42 });
      const q = this._project(model.parts, '_qs');
      this._quads(model.parts, q, 3, (u, v, a) => {
        const C = model.parts.col;
        pb[0] = C[a * 3]; pb[1] = C[a * 3 + 1]; pb[2] = C[a * 3 + 2];
        return pb;
      }, { twoSided: false, trans: 0.2 });
    }
    const items = this.items;
    items.sort((x, y) => y.z - x.z);
    ctx.lineJoin = 'round';
    ctx.lineWidth = 0.9;
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      const p = it.p;
      ctx.beginPath();
      ctx.moveTo(p[0], p[1]);
      ctx.lineTo(p[2], p[3]);
      ctx.lineTo(p[4], p[5]);
      ctx.lineTo(p[6], p[7]);
      ctx.closePath();
      ctx.fillStyle = it.col;
      ctx.strokeStyle = it.col;
      ctx.fill();
      ctx.stroke();
    }

    // sparks
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < P.burstCount; i++) {
      const age = time - P.birth[i];
      const life = 1.4 + P.seed[i] * 1.3;
      if (age < 0 || age > life) continue;
      const k = (1 - Math.exp(-age * 1.9)) / 1.9;
      const x = P.origin[i * 3] + P.vel[i * 3] * k;
      const y = P.origin[i * 3 + 1] + P.vel[i * 3 + 1] * k + 0.03 * age;
      const z = P.origin[i * 3 + 2] + P.vel[i * 3 + 2] * k;
      cam.project(x, y, z, sp);
      if (sp[2] < 0.2) continue;
      const t = age / life;
      const a = smoothstep(0, 0.05, age) * Math.pow(1 - t, 1.5);
      ctx.fillStyle = `rgba(255,248,222,${(a * 0.9).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(sp[0], sp[1], (1.2 + P.seed[i] * 1.6) * (4 / sp[2]), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalCompositeOperation = 'source-over';

    // vignette
    const vg = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.35, w / 2, h / 2, Math.max(w, h) * 0.75);
    vg.addColorStop(0, 'rgba(8,10,9,0)');
    vg.addColorStop(1, 'rgba(8,10,9,0.6)');
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, w, h);
  }

  dispose() {
    this.items.length = 0;
  }
}

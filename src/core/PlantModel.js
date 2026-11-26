// PlantModel — renderer-independent procedural geometry of the lily.
//
// Every surface (petals, leaves, stem, stamens …) is a parametric grid. Each frame the model
// writes world-space positions, normals and colours into flat typed arrays. The WebGL stage
// uploads those arrays as BufferAttributes; the 2D fallback projects the very same arrays.
// No allocations happen inside update().

import { TAU, clamp, lerp, smoothstep, easeInOutSine, easeOutCubic, mulberry32, hexToLinear } from '../utils/math.js';
import { LEAF_COUNT } from '../config.js';

const RES = {
  high: { petal: [32, 12], leaf: [16, 6], stem: [56, 12], fil: [10, 6], anther: [8, 10], style: [12, 6], lobe: [6, 8], rec: [8, 12] },
  mid: { petal: [24, 10], leaf: [12, 5], stem: [44, 10], fil: [8, 5], anther: [6, 8], style: [10, 5], lobe: [5, 6], rec: [6, 10] },
  low: { petal: [18, 8], leaf: [9, 4], stem: [32, 8], fil: [6, 4], anther: [5, 6], style: [8, 4], lobe: [4, 5], rec: [5, 8] },
  flat: { petal: [12, 5], leaf: [7, 3], stem: [24, 6], fil: [5, 3], anther: [4, 6], style: [6, 3], lobe: [3, 4], rec: [4, 6] },
};

export const STEM_HEIGHT = 2.05;
// The stem starts below the ground (y < 0) so it always rises *out of* the soil mist.
const STEM_ROOT = -0.55;
export const STEM_S0 = -STEM_ROOT / (STEM_HEIGHT - STEM_ROOT); // stem parameter at ground level

/** A set of parametric grids packed into shared typed arrays (one draw call per buffer). */
export class GeoBuffer {
  constructor() {
    this.grids = [];
    this.count = 0;
  }
  addGrid(nu, nv, periodic = false) {
    const g = { start: this.count, nu, nv, periodic };
    this.grids.push(g);
    this.count += (nu + 1) * (nv + 1);
    return g;
  }
  finalize() {
    const n = this.count;
    this.pos = new Float32Array(n * 3);
    this.nrm = new Float32Array(n * 3);
    this.col = new Float32Array(n * 3).fill(1);
    this.uv = new Float32Array(n * 2);
    let tris = 0;
    for (const g of this.grids) tris += g.nu * g.nv * 2;
    this.index = n > 65535 ? new Uint32Array(tris * 3) : new Uint16Array(tris * 3);
    let k = 0;
    for (const g of this.grids) {
      const row = g.nv + 1;
      for (let i = 0; i < g.nu; i++) {
        for (let j = 0; j < g.nv; j++) {
          const a = g.start + i * row + j;
          const b = a + row;
          const c = a + 1;
          const d = b + 1;
          this.index[k++] = a; this.index[k++] = c; this.index[k++] = b;
          this.index[k++] = b; this.index[k++] = c; this.index[k++] = d;
        }
      }
      for (let i = 0; i <= g.nu; i++) {
        for (let j = 0; j <= g.nv; j++) {
          const p = g.start + i * row + j;
          this.uv[p * 2] = i / g.nu;
          this.uv[p * 2 + 1] = j / g.nv;
        }
      }
    }
  }
  setGridColor(g, rgb) {
    const end = g.start + (g.nu + 1) * (g.nv + 1);
    for (let p = g.start; p < end; p++) {
      this.col[p * 3] = rgb[0];
      this.col[p * 3 + 1] = rgb[1];
      this.col[p * 3 + 2] = rgb[2];
    }
  }
  /** Normal = cross(dP/dv, dP/du) by central differences. Degenerate rows copy the previous row. */
  computeNormals(g) {
    const P = this.pos;
    const N = this.nrm;
    const row = g.nv + 1;
    const nu = g.nu;
    const nv = g.nv;
    for (let i = 0; i <= nu; i++) {
      const i0 = i > 0 ? i - 1 : 0;
      const i1 = i < nu ? i + 1 : nu;
      for (let j = 0; j <= nv; j++) {
        let j0;
        let j1;
        if (g.periodic) {
          j0 = j > 0 ? j - 1 : nv - 1;
          j1 = j < nv ? j + 1 : 1;
        } else {
          j0 = j > 0 ? j - 1 : 0;
          j1 = j < nv ? j + 1 : nv;
        }
        const a0 = (g.start + i0 * row + j) * 3;
        const a1 = (g.start + i1 * row + j) * 3;
        const b0 = (g.start + i * row + j0) * 3;
        const b1 = (g.start + i * row + j1) * 3;
        const ux = P[a1] - P[a0], uy = P[a1 + 1] - P[a0 + 1], uz = P[a1 + 2] - P[a0 + 2];
        const vx = P[b1] - P[b0], vy = P[b1 + 1] - P[b0 + 1], vz = P[b1 + 2] - P[b0 + 2];
        let nx = vy * uz - vz * uy;
        let ny = vz * ux - vx * uz;
        let nz = vx * uy - vy * ux;
        const l = Math.hypot(nx, ny, nz);
        const o = (g.start + i * row + j) * 3;
        if (l > 1e-14) {
          N[o] = nx / l; N[o + 1] = ny / l; N[o + 2] = nz / l;
        } else if (i > 0) {
          const q = o - row * 3;
          N[o] = N[q]; N[o + 1] = N[q + 1]; N[o + 2] = N[q + 2];
        } else {
          N[o] = 0; N[o + 1] = 1; N[o + 2] = 0;
        }
      }
    }
    // a fully degenerate first row (e.g. a growing tip) borrows from the next valid row
    if (g.nu > 0) {
      for (let j = 0; j <= nv; j++) {
        const o = (g.start + j) * 3;
        if (N[o] === 0 && N[o + 1] === 1 && N[o + 2] === 0) {
          const q = o + row * 3;
          N[o] = N[q]; N[o + 1] = N[q + 1]; N[o + 2] = N[q + 2];
        }
      }
    }
  }
}

// Default look (Casa Blanca proportions) used when no LookController is attached.
const NEUTRAL_LOOK = {
  open: 0.55, curl: 0.72, width: 1, length: 1, ruffle: 1, cup: 1, size: 1, tube: 0.04, nod: 0,
  leaves: 9, leafWidth: 1, leafLength: 1,
  filament: [0.69, 0.72, 0.53], anther: [0.27, 0.07, 0.016], stigma: [0.27, 0.37, 0.1], stemTint: [1, 1, 1],
};

// Leaf slots fill in this order, so any leaf count is spread evenly along the stem.
const LEAF_ORDER = [0, 7, 3, 10, 5, 12, 1, 8, 4, 11, 2, 9, 6, 13];

export class PlantModel {
  constructor(resKey = 'high', look = null, seed = 11) {
    this.resKey = resKey;
    this.look = look || NEUTRAL_LOOK;
    const R = (this.res = RES[resKey] || RES.high);
    const rnd = mulberry32(seed);
    const jit = (a) => (rnd() * 2 - 1) * a;

    // --- tepals (3 outer + 3 inner, alternating). Shape comes from the look each frame;
    // these are only the small natural irregularities of this particular flower.
    this.petalDefs = [];
    for (let k = 0; k < 6; k++) {
      const outer = k % 2 === 0;
      this.petalDefs.push({
        outer,
        alpha: -Math.PI / 2 + (k * Math.PI) / 3 + jit(0.05),
        lenJ: 1 + jit(0.035),
        widthJ: 1 + jit(0.05),
        r0: outer ? 0.034 : 0.026,
        h0: outer ? 0.0 : 0.012,
        budA: outer ? 0.3 : 0.26,
        budB: outer ? 0.71 : 0.61,
        openJ: jit(0.05),
        curlJ: jit(0.1),
        rufFreq: 15 + rnd() * 5,
        rufPhase: rnd() * TAU,
        groove: outer ? 0.004 : 0.0075,
        twist: jit(0.1),
      });
    }

    // --- leaves: spiral up the stem, but never pointing straight at (or away from) the viewer,
    // where a leaf would read as a blob or vanish behind the stem
    const sides = [0.35, 2.75, -0.55, 3.6, 0.72, 2.45, -0.2, 3.35, 0.55, 2.9, -0.4, 3.05, 0.15, 2.6];
    this.leafDefs = [];
    for (let k = 0; k < LEAF_COUNT; k++) {
      const y = 0.12 + k * 0.088; // node height above the ground
      this.leafDefs.push({
        s: (y - STEM_ROOT) / (STEM_HEIGHT - STEM_ROOT),
        beta: sides[k % sides.length] + jit(0.12),
        len: (0.44 - k * 0.011) * (1 + jit(0.06)),
        width: 0.074 * (1 + jit(0.1)),
        ang: 0.55 + jit(0.12),
        droop: 0.95 + jit(0.25),
        tint: 0.92 + rnd() * 0.16,
        rank: LEAF_ORDER.indexOf(k),
      });
    }

    // --- buffers -------------------------------------------------------------------------
    this.petals = new GeoBuffer();
    this.petalGrids = this.petalDefs.map(() => this.petals.addGrid(R.petal[0], R.petal[1]));
    this.petals.finalize();
    // per-petal random seed (pattern variation in the shader)
    this.petals.seed = new Float32Array(this.petals.count);
    this.petalGrids.forEach((g, k) => this.petals.seed.fill(k / 6 + rnd() * 0.1, g.start, g.start + (g.nu + 1) * (g.nv + 1)));

    this.leaves = new GeoBuffer();
    this.leafGrids = this.leafDefs.map(() => this.leaves.addGrid(R.leaf[0], R.leaf[1]));
    this.leaves.finalize();
    this.leafGrids.forEach((g, k) => {
      const t = this.leafDefs[k].tint;
      this.leaves.setGridColor(g, [t, t, t * 0.97]);
    });

    this.stem = new GeoBuffer();
    this.stemGrid = this.stem.addGrid(R.stem[0], R.stem[1], true);
    this.stem.finalize();

    this.parts = new GeoBuffer();
    this.filGrids = [];
    this.antherGrids = [];
    for (let k = 0; k < 6; k++) this.filGrids.push(this.parts.addGrid(R.fil[0], R.fil[1], true));
    for (let k = 0; k < 6; k++) this.antherGrids.push(this.parts.addGrid(R.anther[0], R.anther[1], true));
    this.styleGrid = this.parts.addGrid(R.style[0], R.style[1], true);
    this.lobeGrids = [0, 1, 2].map(() => this.parts.addGrid(R.lobe[0], R.lobe[1], true));
    this.recGrid = this.parts.addGrid(R.rec[0], R.rec[1], true);
    this.parts.finalize();
    this.parts.setGridColor(this.recGrid, hexToLinear('#5d8a55'));
    this._partColorsVersion = -1;
    this._applyPartColors();

    // --- scratch -------------------------------------------------------------------------
    const maxU = Math.max(R.fil[0], R.style[0], R.stem[0]) + 1;
    this._pts = new Float32Array(maxU * 3);
    this._rad = new Float32Array(maxU);
    this._c = new Float64Array(3);
    this._c2 = new Float64Array(3);
    this._cosV = {};
    this.sway = [0, 0];
    this.tilt = 0;
    this.stemGrowth = 0;
    // head frame (world): origin, x, axis, z, scale
    this.head = { o: [0, 0, 0], x: [1, 0, 0], a: [0, 1, 0], z: [0, 0, 1], s: 0 };
    this.headCenter = [0, STEM_HEIGHT, 0];
  }

  _trig(nv) {
    let t = this._cosV[nv];
    if (!t) {
      t = { c: new Float32Array(nv + 1), s: new Float32Array(nv + 1) };
      for (let j = 0; j <= nv; j++) {
        t.c[j] = Math.cos((TAU * j) / nv);
        t.s[j] = Math.sin((TAU * j) / nv);
      }
      this._cosV[nv] = t;
    }
    return t;
  }

  /** Filament / anther / stigma colours follow the look (only rewritten while they change). */
  _applyPartColors() {
    const L = this.look;
    const v = L.version ?? 0;
    if (v === this._partColorsVersion) return false;
    this._partColorsVersion = v;
    this.filGrids.forEach((g) => this.parts.setGridColor(g, L.filament));
    this.antherGrids.forEach((g) => this.parts.setGridColor(g, L.anther));
    this.parts.setGridColor(this.styleGrid, L.filament);
    this.lobeGrids.forEach((g) => this.parts.setGridColor(g, L.stigma));
    return true;
  }

  /** Stem centre line at parameter s (0 = ground, 1 = top) including wind sway and the nod. */
  centerline(s, out) {
    const a = Math.max(0, (s - STEM_S0) / (1 - STEM_S0)); // 0 at ground, 1 at the top
    let x = 0.045 * Math.sin(a * 2.4) - 0.025 * a;
    let y = STEM_ROOT + (STEM_HEIGHT - STEM_ROOT) * s;
    let z = 0.03 * a;
    // the pedicel arches towards the viewer while the bud ripens; "nod" bends it over like a
    // shepherd's crook so Turk's-cap lilies hang their heads
    const nod = this.look.nod;
    const b = clamp((s - 0.76) / 0.24, 0, 1);
    const bb = b * b * this.tilt;
    z += (0.27 + 0.05 * nod) * bb;
    y -= (0.07 + 0.47 * nod) * bb;
    const s2 = a * a; // rooted at the ground: sway grows with height
    x += this.sway[0] * s2;
    z += this.sway[1] * s2;
    out[0] = x;
    out[1] = y;
    out[2] = z;
  }

  /** Unit tangent of the centre line. */
  tangent(s, out) {
    const h = 0.004;
    const a = Math.max(0, s - h);
    const b = Math.min(1, s + h);
    const c0 = this._c;
    const c1 = this._c2;
    this.centerline(a, c0);
    this.centerline(b, c1);
    let x = c1[0] - c0[0], y = c1[1] - c0[1], z = c1[2] - c0[2];
    const l = Math.hypot(x, y, z) || 1;
    out[0] = x / l;
    out[1] = y / l;
    out[2] = z / l;
  }

  update(st, sim) {
    this.partColorsChanged = this._applyPartColors();
    this.sway[0] = sim.swayX.x;
    this.sway[1] = sim.swayZ.x;
    this.tilt = st.tilt;
    this.stemGrowth = st.stem;
    this._writeStem(st.stem, st.bud);
    for (let k = 0; k < this.leafDefs.length; k++) this._writeLeaf(k, st.leaves[k].g, sim.leafFlutter[k]);
    this._computeHead(st, sim);
    let open = 0;
    for (let k = 0; k < 6; k++) {
      this._writePetal(k, st.petals[k].o, sim.petals[k].x);
      open += clamp(st.petals[k].o, 0, 1) / 6;
    }
    // stamens stay hidden inside the bud until the tepals have parted
    this._writeParts(Math.min(st.stamens, smoothstep(0.12, 0.8, open)));
  }

  // ---------------------------------------------------------------------------------------
  _writeStem(g, bud) {
    const grid = this.stemGrid;
    const P = this.stem.pos;
    const C = this.stem.col;
    const { nu, nv } = grid;
    const row = nv + 1;
    const trig = this._trig(nv);
    const c = [0, 0, 0];
    const t = [0, 0, 0];
    const budCover = smoothstep(0.02, 0.25, bud);
    const s0 = Math.min(g, STEM_S0 * 0.75); // spend the rings on the visible part
    for (let i = 0; i <= nu; i++) {
      const s = s0 + ((g - s0) * i) / nu;
      this.centerline(s, c);
      this.tangent(s, t);
      // frame: B = normalize(T x X), N = B x T
      let bx = 0, by = t[2], bz = -t[1];
      const bl = Math.hypot(bx, by, bz) || 1;
      bx /= bl; by /= bl; bz /= bl;
      const nx = by * t[2] - bz * t[1];
      const ny = bz * t[0] - bx * t[2];
      const nz = bx * t[1] - by * t[0];
      const tip = lerp(Math.sqrt(clamp((g - s) / 0.035, 0, 1)), 1, budCover);
      const r = lerp(0.026, 0.0152, s) * tip;
      // colour: darker, slightly bronze at the base -> fresh green at the top
      const shade = lerp(0.62, 1.0, smoothstep(0.0, 0.5, s));
      const tint = this.look.stemTint;
      for (let j = 0; j <= nv; j++) {
        const o = (grid.start + i * row + j) * 3;
        const cc = trig.c[j], ss = trig.s[j];
        P[o] = c[0] + r * (cc * nx + ss * bx);
        P[o + 1] = c[1] + r * (cc * ny + ss * by);
        P[o + 2] = c[2] + r * (cc * nz + ss * bz);
        C[o] = shade * lerp(1.12, 1.0, s) * tint[0];
        C[o + 1] = shade * tint[1];
        C[o + 2] = shade * 0.96 * tint[2];
      }
    }
    this.stem.computeNormals(grid);
  }

  // ---------------------------------------------------------------------------------------
  _writeLeaf(k, gRaw, flutter) {
    const L = this.leafDefs[k];
    const grid = this.leafGrids[k];
    const P = this.leaves.pos;
    const { nu, nv } = grid;
    const row = nv + 1;
    const LK = this.look;
    // leaf count from the settings: surplus slots shrink away smoothly
    const present = clamp(LK.leaves - L.rank, 0, 1);
    const g = clamp(gRaw, 0, 1) * present;
    const e = easeOutCubic(g);
    const s = Math.min(L.s, Math.max(this.stemGrowth - 0.005, 0));
    const c = [0, 0, 0];
    const t = [0, 0, 0];
    this.centerline(s, c);
    this.tangent(s, t);
    let bx = 0, by = t[2], bz = -t[1];
    const bl = Math.hypot(bx, by, bz) || 1;
    bx /= bl; by /= bl; bz /= bl;
    const nx = by * t[2] - bz * t[1];
    const ny = bz * t[0] - bx * t[2];
    const nz = bx * t[1] - by * t[0];
    const cb = Math.cos(L.beta), sb = Math.sin(L.beta);
    // leaf frame: R (outward), A (stem tangent), T = R x A
    const Rx = cb * nx + sb * bx, Ry = cb * ny + sb * by, Rz = cb * nz + sb * bz;
    const Ax = t[0], Ay = t[1], Az = t[2];
    const Tx = Ry * Az - Rz * Ay, Ty = Rz * Ax - Rx * Az, Tz = Rx * Ay - Ry * Ax;
    const rs = lerp(0.026, 0.0152, s) * 0.75;
    const ox = c[0] + Rx * rs, oy = c[1] + Ry * rs, oz = c[2] + Rz * rs;

    const len = L.len * LK.leafLength * lerp(0.06, 1, e);
    const fold = lerp(2.4, 0.3, e);
    const base = lerp(0.1, L.ang, e);
    let sr = 0, sa = 0, prev = base;
    for (let i = 0; i <= nu; i++) {
      const u = i / nu;
      const ph = base + L.droop * e * Math.pow(u, 1.7) + flutter * u;
      if (i > 0) {
        const m = 0.5 * (ph + prev);
        sr += (Math.sin(m) * len) / nu;
        sa += (Math.cos(m) * len) / nu;
      }
      prev = ph;
      const nr = -Math.cos(ph), na = Math.sin(ph);
      const prof = Math.pow(Math.sin(Math.PI * Math.pow(u, 0.58)), 0.9) + 0.12 * Math.pow(1 - u, 4);
      const hw = 0.5 * L.width * LK.leafWidth * prof * lerp(0.25, 1, e);
      for (let j = 0; j <= nv; j++) {
        const v = -1 + (2 * j) / nv;
        const tt = v * hw;
        const off = fold * Math.abs(tt) + 1.2 * tt * tt;
        const lr = sr + nr * off;
        const la = sa + na * off;
        const o = (grid.start + i * row + j) * 3;
        P[o] = ox + Rx * lr + Ax * la + Tx * tt;
        P[o + 1] = oy + Ry * lr + Ay * la + Ty * tt;
        P[o + 2] = oz + Rz * lr + Az * la + Tz * tt;
      }
    }
    this.leaves.computeNormals(grid);
  }

  // ---------------------------------------------------------------------------------------
  _computeHead(st, sim) {
    const H = this.head;
    const g = st.stem;
    this.centerline(g, H.o);
    const a = [0, 0, 0];
    this.tangent(g, a);
    a[0] += sim.wobX.x;
    a[2] += sim.wobZ.x;
    const al = Math.hypot(a[0], a[1], a[2]) || 1;
    a[0] /= al; a[1] /= al; a[2] /= al;
    // X = normalize(A x Zworld) = (a.y, -a.x, 0)
    let xx = a[1], xy = -a[0];
    const xl = Math.hypot(xx, xy) || 1;
    xx /= xl; xy /= xl;
    H.x[0] = xx; H.x[1] = xy; H.x[2] = 0;
    H.a[0] = a[0]; H.a[1] = a[1]; H.a[2] = a[2];
    // Z = X x A
    H.z[0] = xy * a[2] - 0 * a[1];
    H.z[1] = 0 * a[0] - xx * a[2];
    H.z[2] = xx * a[1] - xy * a[0];
    H.s = Math.pow(clamp(st.bud, 0, 1), 0.85) * this.look.size;
    // visual centre of the bloom (for camera, glow and hit testing)
    const lift = 0.12 * H.s;
    this.headCenter[0] = H.o[0] + a[0] * lift;
    this.headCenter[1] = H.o[1] + a[1] * lift;
    this.headCenter[2] = H.o[2] + a[2] * lift;
  }

  _writePetal(k, oRaw, flex) {
    const D = this.petalDefs[k];
    const grid = this.petalGrids[k];
    const P = this.petals.pos;
    const { nu, nv } = grid;
    const row = nv + 1;
    const H = this.head;
    const s = H.s;
    const ca = Math.cos(D.alpha), sa = Math.sin(D.alpha);
    // petal frame in world: R = ca*X + sa*Z, A = axis, T = -sa*X + ca*Z
    const Rx = ca * H.x[0] + sa * H.z[0], Ry = ca * H.x[1] + sa * H.z[1], Rz = ca * H.x[2] + sa * H.z[2];
    const Tx = -sa * H.x[0] + ca * H.z[0], Ty = -sa * H.x[1] + ca * H.z[1], Tz = -sa * H.x[2] + ca * H.z[2];
    const Ax = H.a[0], Ay = H.a[1], Az = H.a[2];
    const ox = H.o[0], oy = H.o[1], oz = H.o[2];
    // form from the settings ("building blocks")
    const LK = this.look;
    const outer = D.outer;
    const width = (outer ? 0.27 : 0.355) * D.widthJ * LK.width;
    const openA = 0.12 + LK.open * 0.7 - (outer ? 0 : 0.1) + D.openJ;
    const openB = LK.curl * 2.45 * (outer ? 1 : 0.94) + D.curlJ;
    const cup = (outer ? 4.5 : 7.0) * LK.cup;
    const reflex = outer ? 1.6 : 2.6;
    const ruffle = (outer ? 0.005 : 0.009) * LK.ruffle;
    const tube = LK.tube;
    const o = Math.max(0, oRaw);
    const len = (outer ? 0.66 : 0.63) * D.lenJ * LK.length * lerp(0.9, 1.0, clamp(o, 0, 1));
    let sr = D.r0, saxis = D.h0, prev = 0;
    for (let i = 0; i <= nu; i++) {
      const u = i / nu;
      // tips open first, the base follows
      let ou = (o - 0.35 * (1 - u)) / 0.65;
      ou = clamp(ou, 0, 1.3);
      const e = ou <= 1 ? easeInOutSine(ou) : 1 + (ou - 1) * 0.9;
      const ec = Math.min(e, 1);
      const phB = D.budA - D.budB * u;
      const phO = openA + openB * Math.pow(smoothstep(tube, 1.0, u), 1.15);
      const ph = phB + (phO - phB) * e + flex * Math.pow(u, 1.6) * 0.45;
      if (i > 0) {
        const m = 0.5 * (ph + prev);
        sr += (Math.sin(m) * len) / nu;
        saxis += (Math.cos(m) * len) / nu;
        if (sr < 0.004) sr = 0.004;
      }
      prev = ph;
      const nr = -Math.cos(ph), na = Math.sin(ph);
      const prof = Math.pow(Math.sin(Math.PI * Math.pow(u, 0.85)), 0.85) + 0.2 * Math.pow(1 - u, 3);
      const hw = 0.5 * width * prof * lerp(0.62, 1, ec);
      const kB = 0.92 / Math.max(sr, 0.022);
      const kO = cup * (1 - u) * (1 - u) - reflex * u * u;
      const kk = kB + (kO - kB) * ec;
      const ruf = ruffle * ec * smoothstep(0.3, 0.75, u);
      const grv = D.groove * (1 - smoothstep(0.0, 0.55, u)) * (0.4 + 0.6 * ec);
      const tw = D.twist * u * ec;
      const ctw = Math.cos(tw), stw = Math.sin(tw);
      for (let j = 0; j <= nv; j++) {
        const v = -1 + (2 * j) / nv;
        const t = v * hw;
        let a1, a2;
        if (Math.abs(kk) < 1e-4) {
          a1 = t;
          a2 = 0.5 * kk * t * t;
        } else {
          const th = clamp(kk * t, -2.5, 2.5);
          a1 = Math.sin(th) / kk;
          a2 = (1 - Math.cos(th)) / kk;
        }
        const av = Math.abs(v);
        const rf = ruf * Math.sin(u * D.rufFreq + D.rufPhase + (v > 0 ? 1.9 : 0)) * av * av * av;
        const off = a2 + rf - grv * Math.exp(-(v * v) / 0.03);
        // twist rotates the cross-section around the spine
        const lt = a1 * ctw - off * stw;
        const lo = a1 * stw + off * ctw;
        const lr = sr + nr * lo;
        const la = saxis + na * lo;
        const q = (grid.start + i * row + j) * 3;
        P[q] = ox + s * (Rx * lr + Ax * la + Tx * lt);
        P[q + 1] = oy + s * (Ry * lr + Ay * la + Ty * lt);
        P[q + 2] = oz + s * (Rz * lr + Az * la + Tz * lt);
      }
    }
    this.petals.computeNormals(grid);
  }

  // ---------------------------------------------------------------------------------------
  _writeTube(grid, n, refx, refy, refz) {
    const P = this.parts.pos;
    const pts = this._pts;
    const rad = this._rad;
    const { nu, nv } = grid;
    const row = nv + 1;
    const trig = this._trig(nv);
    let nx = refx, ny = refy, nz = refz;
    let tx = 0, ty = 1, tz = 0;
    for (let i = 0; i <= nu; i++) {
      const i0 = i > 0 ? i - 1 : 0;
      const i1 = i < nu ? i + 1 : nu;
      let dx = pts[i1 * 3] - pts[i0 * 3];
      let dy = pts[i1 * 3 + 1] - pts[i0 * 3 + 1];
      let dz = pts[i1 * 3 + 2] - pts[i0 * 3 + 2];
      const dl = Math.hypot(dx, dy, dz);
      if (dl > 1e-9) {
        tx = dx / dl; ty = dy / dl; tz = dz / dl;
      }
      const dt = nx * tx + ny * ty + nz * tz;
      nx -= tx * dt; ny -= ty * dt; nz -= tz * dt;
      let nl = Math.hypot(nx, ny, nz);
      if (nl < 1e-6) {
        // pick any perpendicular
        nx = -tz; ny = 0; nz = tx;
        nl = Math.hypot(nx, ny, nz) || 1;
      }
      nx /= nl; ny /= nl; nz /= nl;
      const bx = ty * nz - tz * ny;
      const by = tz * nx - tx * nz;
      const bz = tx * ny - ty * nx;
      const r = rad[i];
      for (let j = 0; j <= nv; j++) {
        const o = (grid.start + i * row + j) * 3;
        const cc = trig.c[j], ss = trig.s[j];
        P[o] = pts[i * 3] + r * (cc * nx + ss * bx);
        P[o + 1] = pts[i * 3 + 1] + r * (cc * ny + ss * by);
        P[o + 2] = pts[i * 3 + 2] + r * (cc * nz + ss * bz);
      }
    }
    this.parts.computeNormals(grid);
  }

  _writeEllipsoid(grid, cx, cy, cz, A, B, C, a, b, c) {
    const P = this.parts.pos;
    const N = this.parts.nrm;
    const { nu, nv } = grid;
    const row = nv + 1;
    const trig = this._trig(nv);
    for (let i = 0; i <= nu; i++) {
      const th = (Math.PI * i) / nu;
      const ct = Math.cos(th), st = Math.sin(th);
      for (let j = 0; j <= nv; j++) {
        const cp = trig.c[j], sp = -trig.s[j];
        const o = (grid.start + i * row + j) * 3;
        P[o] = cx + A[0] * a * ct + (B[0] * b * cp + C[0] * c * sp) * st;
        P[o + 1] = cy + A[1] * a * ct + (B[1] * b * cp + C[1] * c * sp) * st;
        P[o + 2] = cz + A[2] * a * ct + (B[2] * b * cp + C[2] * c * sp) * st;
        let nx = (A[0] * ct) / a + ((B[0] * cp) / b + (C[0] * sp) / c) * st;
        let ny = (A[1] * ct) / a + ((B[1] * cp) / b + (C[1] * sp) / c) * st;
        let nz = (A[2] * ct) / a + ((B[2] * cp) / b + (C[2] * sp) / c) * st;
        const l = Math.hypot(nx, ny, nz) || 1;
        N[o] = nx / l; N[o + 1] = ny / l; N[o + 2] = nz / l;
      }
    }
  }

  _writeParts(stRaw) {
    const st = clamp(stRaw, 0, 1);
    const H = this.head;
    const s = H.s;
    const pts = this._pts;
    const rad = this._rad;
    const ox = H.o[0], oy = H.o[1], oz = H.o[2];
    const Ax = H.a[0], Ay = H.a[1], Az = H.a[2];

    // filaments + anthers
    for (let k = 0; k < 6; k++) {
      const grid = this.filGrids[k];
      const nu = grid.nu;
      const D = this.petalDefs[k];
      const ca = Math.cos(D.alpha + 0.08), sa = Math.sin(D.alpha + 0.08);
      const Rx = ca * H.x[0] + sa * H.z[0], Ry = ca * H.x[1] + sa * H.z[1], Rz = ca * H.x[2] + sa * H.z[2];
      const Tx = -sa * H.x[0] + ca * H.z[0], Ty = -sa * H.x[1] + ca * H.z[1], Tz = -sa * H.x[2] + ca * H.z[2];
      const len = lerp(0.22, 0.45, st) * (k % 2 ? 0.96 : 1.0);
      let sr = 0.01, sax = 0.018, prev = 0;
      let lastPh = 0;
      for (let i = 0; i <= nu; i++) {
        const u = i / nu;
        const ph = lerp(0.04, 0.3, st) + lerp(0.0, 0.62, st) * Math.pow(u, 1.4);
        if (i > 0) {
          const m = 0.5 * (ph + prev);
          sr += (Math.sin(m) * len) / nu;
          sax += (Math.cos(m) * len) / nu;
        }
        prev = ph;
        lastPh = ph;
        pts[i * 3] = ox + s * (Rx * sr + Ax * sax);
        pts[i * 3 + 1] = oy + s * (Ry * sr + Ay * sax);
        pts[i * 3 + 2] = oz + s * (Rz * sr + Az * sax);
        rad[i] = s * lerp(0.0046, 0.003, u);
      }
      this._writeTube(grid, nu, H.x[0], H.x[1], H.x[2]);

      // anther: versatile, roughly tangential, attached at the filament tip
      const dR = Math.sin(lastPh), dA = Math.cos(lastPh);
      const dx = Rx * dR + Ax * dA, dy = Ry * dR + Ay * dA, dz = Rz * dR + Az * dA;
      const nR = -Math.cos(lastPh), nA = Math.sin(lastPh);
      const ix = Rx * nR + Ax * nA, iy = Ry * nR + Ay * nA, iz = Rz * nR + Az * nA;
      let lx = Tx + 0.35 * dx, ly = Ty + 0.35 * dy, lz = Tz + 0.35 * dz;
      const ll = Math.hypot(lx, ly, lz) || 1;
      lx /= ll; ly /= ll; lz /= ll;
      // B = inner normal orthogonalised, C = L x B
      const dp = ix * lx + iy * ly + iz * lz;
      let bx = ix - lx * dp, by = iy - ly * dp, bz = iz - lz * dp;
      const bl = Math.hypot(bx, by, bz) || 1;
      bx /= bl; by /= bl; bz /= bl;
      const cx = ly * bz - lz * by, cy = lz * bx - lx * bz, cz = lx * by - ly * bx;
      const sz = s * lerp(0.55, 1, st);
      const tip = nu * 3;
      this._writeEllipsoid(
        this.antherGrids[k],
        pts[tip] + dx * 0.004 * s,
        pts[tip + 1] + dy * 0.004 * s,
        pts[tip + 2] + dz * 0.004 * s,
        [lx, ly, lz], [bx, by, bz], [cx, cy, cz],
        0.037 * sz + 1e-5, 0.0105 * sz + 1e-5, 0.0125 * sz + 1e-5,
      );
    }

    // style (pistil)
    {
      const grid = this.styleGrid;
      const nu = grid.nu;
      const Rx = H.z[0], Ry = H.z[1], Rz = H.z[2];
      const len = lerp(0.27, 0.52, st);
      let sr = 0, sax = 0.02, prev = 0, lastPh = 0;
      for (let i = 0; i <= nu; i++) {
        const u = i / nu;
        const ph = 0.03 + 0.13 * u * st;
        if (i > 0) {
          const m = 0.5 * (ph + prev);
          sr += (Math.sin(m) * len) / nu;
          sax += (Math.cos(m) * len) / nu;
        }
        prev = ph;
        lastPh = ph;
        pts[i * 3] = ox + s * (Rx * sr + Ax * sax);
        pts[i * 3 + 1] = oy + s * (Ry * sr + Ay * sax);
        pts[i * 3 + 2] = oz + s * (Rz * sr + Az * sax);
        rad[i] = s * lerp(0.0062, 0.0052, u);
      }
      this._writeTube(grid, nu, H.x[0], H.x[1], H.x[2]);
      const tip = nu * 3;
      const dR = Math.sin(lastPh), dA = Math.cos(lastPh);
      const dx = Rx * dR + Ax * dA, dy = Ry * dR + Ay * dA, dz = Rz * dR + Az * dA;
      const lz = s * lerp(0.6, 1, st);
      for (let m = 0; m < 3; m++) {
        const ang = (m * TAU) / 3 + 0.3;
        const c = Math.cos(ang), sn = Math.sin(ang);
        const px = H.x[0] * c + H.z[0] * sn, py = H.x[1] * c + H.z[1] * sn, pz = H.x[2] * c + H.z[2] * sn;
        // lobe axes: A = direction of the style, B = radial, C = A x B
        const cx = dy * pz - dz * py, cy = dz * px - dx * pz, cz = dx * py - dy * px;
        this._writeEllipsoid(
          this.lobeGrids[m],
          pts[tip] + px * 0.0085 * lz + dx * 0.004 * lz,
          pts[tip + 1] + py * 0.0085 * lz + dy * 0.004 * lz,
          pts[tip + 2] + pz * 0.0085 * lz + dz * 0.004 * lz,
          [dx, dy, dz], [px, py, pz], [cx, cy, cz],
          0.0115 * lz + 1e-5, 0.0105 * lz + 1e-5, 0.0095 * lz + 1e-5,
        );
      }
    }

    // receptacle: small green swelling that hides the stem tip
    this._writeEllipsoid(
      this.recGrid,
      ox - Ax * 0.006 * s, oy - Ay * 0.006 * s, oz - Az * 0.006 * s,
      H.a, H.x, H.z,
      0.034 * s + 1e-5, 0.03 * s + 1e-5, 0.03 * s + 1e-5,
    );
  }

  /** World position of a sample point on petal k at length u (0..1), centred across the width. */
  petalPoint(k, u, out) {
    const g = this.petalGrids[k];
    const i = Math.round(u * g.nu);
    const j = g.nv >> 1;
    const o = (g.start + i * (g.nv + 1) + j) * 3;
    out[0] = this.petals.pos[o];
    out[1] = this.petals.pos[o + 1];
    out[2] = this.petals.pos[o + 2];
    return out;
  }
}
